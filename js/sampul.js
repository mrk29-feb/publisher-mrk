/* ==========================================================================
   PUBLISHER STUDIO MRK: SAMPUL, BARCODE, PROMPT ARTWORK, KARTU PROMOSI
   Pola Novela Studio: dashboard menyusun prompt → artwork dibuat di Gemini →
   gambar diunggah → dashboard menata tipografi, logo, dan bingkai lini.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA;
  const S = {};

  // ---------------- warna ----------------
  const keRgb = (hex) => { const n = parseInt(String(hex || '#000').replace('#', '').padEnd(6, '0').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const lum = (rgb) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); };
  S.kontras = (a, b) => { const la = lum(Array.isArray(a) ? a : keRgb(a)), lb = lum(Array.isArray(b) ? b : keRgb(b)); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
  S.teksDi = (latar, pilihan) => { const kand = (pilihan || []).concat(['#ffffff', '#111111']); return kand.find((c) => S.kontras(latar, c) >= 4.5) || (lum(Array.isArray(latar) ? latar : keRgb(latar)) > 0.4 ? '#111111' : '#ffffff'); };
  const rgba = (hex, a) => { const [r, g, b] = keRgb(hex); return `rgba(${r},${g},${b},${a})`; };
  const rataArea = (ctx, x, y, w, h) => { try { const d = ctx.getImageData(Math.max(0, x | 0), Math.max(0, y | 0), Math.max(1, w | 0), Math.max(1, h | 0)).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 32) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return [r / n, g / n, b / n]; } catch (e) { return null; } };

  // ---------------- teks di kanvas ----------------
  const bungkus = (ctx, t, lebar) => { const kata = String(t || '').split(/\s+/).filter(Boolean); const baris = []; let kini = ''; kata.forEach((k) => { const coba = kini ? kini + ' ' + k : k; if (ctx.measureText(coba).width > lebar && kini) { baris.push(kini); kini = k; } else kini = coba; }); if (kini) baris.push(kini); return baris; };
  const pas = (ctx, t, fontFn, lebar, awal, maksBaris, min) => { let u = awal; for (; u >= min; u -= 2) { ctx.font = fontFn(u); const b = bungkus(ctx, t, lebar); if (b.length <= maksBaris && b.every((x) => ctx.measureText(x).width <= lebar)) return { ukuran: u, baris: b }; } ctx.font = fontFn(min); return { ukuran: min, baris: bungkus(ctx, t, lebar).slice(0, maksBaris) }; };
  const tulis = (ctx, baris, x, y, tinggi, rata) => { ctx.textAlign = rata || 'left'; baris.forEach((b, i) => ctx.fillText(b, x, y + i * tinggi)); return y + baris.length * tinggi; };
  const muat = (src) => new Promise((res) => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const coverFit = (ctx, img, x, y, w, h, fx, fy) => { const s = Math.max(w / img.width, h / img.height); const iw = img.width * s, ih = img.height * s; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.drawImage(img, x + (w - iw) * (fx == null ? 0.5 : fx), y + (h - ih) * (fy == null ? 0.5 : fy), iw, ih); ctx.restore(); };
  S.siapkanFont = async () => { if (!document.fonts) return; const f = ['700 40px "Source Serif 4"', 'italic 400 40px "Source Serif 4"', '600 40px "Source Sans 3"', '400 40px "Source Sans 3"', '400 40px "DM Serif Display"', '400 40px "Lora"', 'italic 400 40px "Lora"', '700 40px "Playfair Display"', '700 40px "Montserrat"', '700 40px "Libre Baskerville"']; await Promise.all(f.map((x) => document.fonts.load(x).catch(() => null))); };

  // pola geometris pengganti artwork
  const pola = (ctx, x, y, w, h, pal, benih) => {
    let s = benih || 7; const acak = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = pal[0]; ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 9; i++) { ctx.globalAlpha = 0.12 + acak() * 0.25; ctx.fillStyle = pal[(i % 3) + 1] || pal[1]; ctx.beginPath(); ctx.arc(x + acak() * w, y + acak() * h, (0.12 + acak() * 0.35) * w, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 0.35; ctx.strokeStyle = pal[2] || '#fff'; ctx.lineWidth = Math.max(1, w * 0.002);
    for (let i = 0; i < 14; i++) { const yy = y + (i / 14) * h; ctx.beginPath(); ctx.moveTo(x, yy); ctx.bezierCurveTo(x + w * 0.3, yy - h * 0.08, x + w * 0.7, yy + h * 0.08, x + w, yy); ctx.stroke(); }
    ctx.restore();
  };

  // ---------------- data sampul per proyek ----------------
  S.rasio = (lini) => lini.ukuran.tinggi_mm / lini.ukuran.lebar_mm;
  // daftar palet yang bisa dipilih bergiliran: palet bidang/lini dulu, lalu pustaka palet (tanpa duplikat)
  S.daftarPalet = (p, lini) => {
    const bid = lini.id === 'novel' ? null : D.BIDANG.find((b) => b.id === p.bidang);
    const dasar = bid ? { nama: 'Palet bidang ' + bid.nama, palet: bid.palet } : { nama: 'Palet lini ' + lini.nama, palet: [lini.sampul.warna, lini.sampul.warna2, '#f4f1ea', '#93a8ac'] };
    const jauh = (a, b) => { const x = keRgb(a), y = keRgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) > 40; };
    // palet dari tema naskah lebih dulu, lalu palet bidang/lini, lalu pustaka palet
    const tema = ((p.sampul && p.sampul.palet_tema && p.sampul.palet_tema.daftar) || []).map((d) => ({ nama: d.nama, palet: d.palet, suasana: 'Tema naskah' }));
    const awal = tema.concat([dasar]).filter((d, i, a) => a.findIndex((x) => !jauh(x.palet[0], d.palet[0])) === i);
    return awal.concat(D.PALET_SAMPUL.filter((q) => awal.every((d) => jauh(q.palet[0], d.palet[0]))));
  };
  // tiga usulan palet dari warna artwork (k-means sederhana pada piksel yang diperkecil)
  S.paletDariGambar = async (src) => {
    const img = await muat(src); if (!img) return []; const c = document.createElement('canvas'); const s = 64 / Math.max(img.width, img.height); c.width = Math.max(8, Math.round(img.width * s)); c.height = Math.max(8, Math.round(img.height * s));
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; const px = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) px.push([d[i], d[i + 1], d[i + 2]]);
    const k = 6; let pusat = Array.from({ length: k }, (_, i) => px[Math.floor((i + 0.5) * px.length / k)] || [128, 128, 128]); let kel = [];
    for (let it = 0; it < 8; it++) { kel = pusat.map(() => []); px.forEach((q) => { let b = 0, bd = 1e9; pusat.forEach((c2, j) => { const dd = (q[0] - c2[0]) ** 2 + (q[1] - c2[1]) ** 2 + (q[2] - c2[2]) ** 2; if (dd < bd) { bd = dd; b = j; } }); kel[b].push(q); }); pusat = kel.map((g, j) => (g.length ? [0, 1, 2].map((t) => g.reduce((a, q) => a + q[t], 0) / g.length) : pusat[j])); }
    const hex = (q) => '#' + q.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join(''); const L = (q) => lum(q); const sat = (q) => Math.max(...q) - Math.min(...q);
    const war = pusat.map((q, j) => ({ q, n: kel[j].length })).filter((w) => w.n > 0); const urutGelap = war.slice().sort((a, b) => L(a.q) - L(b.q)); const urutJenuh = war.slice().sort((a, b) => sat(b.q) - sat(a.q));
    const gelap = (q, f) => q.map((v) => v * f); const terang = (q) => q.map((v) => v + (255 - v) * 0.85);
    const dasar = urutGelap[0].q; const aksen = urutJenuh.find((w) => Math.abs(L(w.q) - L(dasar)) > 0.18) || urutJenuh[0];
    const kedua = urutGelap[1] ? urutGelap[1].q : dasar; const banyak = war.slice().sort((a, b) => b.n - a.n)[0].q;
    return [
      { nama: 'Dari artwork: gelap & aksen', palet: [hex(L(dasar) > 0.25 ? gelap(dasar, 0.55) : dasar), hex(aksen.q), hex(terang(banyak)), hex(kedua)] },
      { nama: 'Dari artwork: warna dominan', palet: [hex(L(banyak) > 0.3 ? gelap(banyak, 0.45) : banyak), hex(urutJenuh[0].q), hex(terang(aksen.q)), hex(dasar)] },
      { nama: 'Dari artwork: terang & lembut', palet: [hex(terang(banyak)), hex(gelap(aksen.q, 0.8)), hex(gelap(dasar, 0.8)), hex(kedua)] }
    ];
  };
  // palet tema naskah dipakai sebagai bawaan bila belum ada palet pilihan (proyek lama yang sudah punya artwork tetap memakai palet bidang)
  S.paletTemaAktif = (p) => { const sp = p.sampul || {}; return sp.palet_tema_pakai && sp.palet_tema && sp.palet_tema.palet && sp.palet_tema.palet.length ? sp.palet_tema : null; };
  S.palet = (p, lini) => { const sp = p.sampul || {}; if (sp.palet && sp.palet.length) return sp.palet; const pt = S.paletTemaAktif(p); if (pt) return pt.palet; const bid = (lini.id === 'novel' ? null : D.BIDANG.find((b) => b.id === p.bidang)); return bid ? bid.palet : [lini.sampul.warna, lini.sampul.warna2, '#f4f1ea', '#93a8ac']; };
  S.teksSampul = (p, kamus, lini) => {
    const t = (p.sampul && p.sampul.teks) || {};
    // nama: daftar per orang. Byline manual dipisah dengan titik koma (;) atau baris baru.
    const ns = PB.namaSampul(p, kamus, (p.sampul && p.sampul.nama_mode) || 'semua'); const manual = (t.byline || '').trim();
    const nama = manual ? manual.split(/\s*;\s*|\n+/).map((x) => x.trim()).filter(Boolean) : ns.nama;
    const awalan = manual ? '' : ns.awalan;
    // label lini ("AKADEMIKA") tidak lagi dicetak; logo penerbit sudah tampil di sampul
    return { judul: t.judul || p.judul || 'Judul Buku', subjudul: t.subjudul != null ? t.subjudul : (p.subjudul || ''), byline: manual || PB.bylineSampul(p, kamus) || '', nama, awalan, label: t.label != null ? t.label : '', lini: t.lini != null ? t.lini : '', seri: String(p.seri || '').trim() };
  };
  // Susun nama per baris tanpa memotong nama. Bila ada gelar (mengandung koma) atau ≥3 nama: satu nama per baris.
  S.barisNama = (ctx, tx, maxW, fontFn, ukuran, maksBaris) => {
    const nama = (tx.nama && tx.nama.length ? tx.nama : [tx.byline]).filter(Boolean); if (!nama.length) return { baris: [], ukuran };
    const perBaris = nama.length <= 5 && (nama.length >= 3 || nama.some((n) => n.includes(',')));
    const awal = tx.awalan ? tx.awalan + (perBaris ? ':' : ': ') : '';
    const maks = Math.max(maksBaris, perBaris ? Math.min(6, nama.length + (awal ? 1 : 0)) : maksBaris);
    let hasil = null;
    for (let u = ukuran; u >= Math.max(10, ukuran * 0.55); u -= Math.max(1, Math.round(ukuran * 0.04))) {
      ctx.font = fontFn(u); const baris = [];
      if (perBaris) { if (awal) baris.push(awal.trim()); nama.forEach((n) => baris.push(n)); }
      else { let kini = awal; nama.forEach((n, i) => { const tok = n + (i < nama.length - 1 ? ',' : ''); const calon = kini ? kini + (kini.endsWith(' ') ? '' : ' ') + tok : tok; if (!kini.trim() || ctx.measureText(calon).width <= maxW) kini = calon; else { baris.push(kini.trim()); kini = tok; } }); if (kini.trim()) baris.push(kini.trim()); }
      hasil = { baris, ukuran: u }; if (baris.length <= maks && baris.every((b) => ctx.measureText(b).width <= maxW)) return hasil;
    }
    if (nama.length > 1) { ctx.font = fontFn(hasil.ukuran); const dkk = (awal ? awal + ' ' : '') + nama[0] + ', dkk.'; return { baris: [dkk], ukuran: hasil.ukuran }; }
    hasil.baris = hasil.baris.slice(0, maks); return hasil;
  };

  // ---------------- SAMPUL DEPAN ----------------
  S.depan = async (p, ctxData, lebar) => {
    const { lini, profil, kamus } = ctxData; await S.siapkanFont();
    const W = lebar || 1600; const H = Math.round(W * S.rasio(lini));
    const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
    const pal = S.palet(p, lini); const tx = S.teksSampul(p, kamus, lini); const sp = p.sampul || {};
    // > 5 nama (mis. book chapter): semua nama ditulis di pita bawah; logo pindah ke pojok kanan atas
    const namaPita = tx.nama && tx.nama.length > 5 ? { nama: tx.nama.slice(), awalan: tx.awalan } : null; if (namaPita) { tx.nama = []; tx.byline = ''; tx.awalan = ''; }
    const gaya = sp.gaya || lini.sampul.gaya || (lini.id === 'novel' ? 'ilustrasi' : 'pita');
    const art = await muat(sp.gambar); const logo = await muat(profil.logo_putih || profil.logo); const logoGelap = await muat(profil.logo); const ikonImg = await muat(profil.ikon);
    const fJudul = sp.font_judul || lini.sampul.font_judul || 'Source Serif 4'; const fTeks = lini.sampul.font_teks || 'Source Sans 3';
    const fx = sp.fokus_x, fy = sp.fokus_y;
    // logo di latar gelap tanpa versi putih: diberi lencana putih agar tetap terlihat
    const pasangLogo = (img, x, y, maksW, maksH) => { if (!img) return; const s = Math.min(maksW / img.width, maksH / img.height); const w = img.width * s, h = img.height * s; if (img === logoGelap && !profil.logo_putih && S.kontras(pal[0], '#ffffff') > 3) { const m = Math.max(w, h) * 0.12; ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.roundRect(x - w - m, y - h - m, w + 2 * m, h + 2 * m, m); ctx.fill(); } ctx.drawImage(img, x - w, y - h, w, h); };
    // tanda penerbit di sampul depan:
    // - logo lengkap (sudah memuat nama) → logo saja, tanpa nama dicetak ulang;
    // - hanya ikon → ikon di atas nama penerbit; - tanpa gambar → nama saja.
    const merek = profil.merek || ''; const lengkap = profil.logo_putih ? logo : logoGelap; const adaTanda = !!(merek || lengkap || ikonImg);
    const logoPakai = lengkap ? null : ikonImg;
    const lencana = (img, x, yB, w, h) => { const m = Math.max(Math.min(w, h) * 0.35, W * 0.008); ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.roundRect(x - m, yB - h - m, w + 2 * m, h + 2 * m, m); ctx.fill(); return m; };
    const tandaPenerbit = (x, yBawah, rata, maksW, tinggiLogo, warna, ukuranNama) => {
      if (!adaTanda) return; if (namaPita && !tandaPenerbit.atas) { tandaPenerbit.tunda = [maksW, tinggiLogo, warna, ukuranNama]; return; } ctx.save(); ctx.shadowBlur = 0; ctx.textBaseline = 'alphabetic';
      if (lengkap) {
        const lebarMaks = maksW * 1.15; const tinggiMaks = Math.max(tinggiLogo, W * 0.055);
        const sk = Math.min(lebarMaks / lengkap.width, tinggiMaks / lengkap.height); const w = lengkap.width * sk, h = lengkap.height * sk;
        const xKiri = rata === 'kanan' ? x - w : x - w / 2;
        if (!profil.logo_putih && S.kontras(pal[0], '#ffffff') > 3) lencana(lengkap, xKiri, yBawah, w, h);
        ctx.drawImage(lengkap, xKiri, yBawah - h, w, h); ctx.restore(); return;
      }
      const nm = merek ? pas(ctx, merek, (u) => `700 ${u}px "${fTeks}"`, maksW, ukuranNama || Math.round(W * 0.024), 2, Math.round(W * 0.015)) : null;
      const lh = nm ? nm.ukuran * 1.15 : 0; const tinggiNama = nm ? nm.baris.length * lh : 0;
      if (logoPakai) { const sk = Math.min(maksW / logoPakai.width, tinggiLogo / logoPakai.height); const w = logoPakai.width * sk; const hL = logoPakai.height * sk; const badge = S.kontras(pal[0], '#ffffff') > 3 ? Math.max(w, hL) * 0.12 : 0; if (badge) { const xb = rata === 'kanan' ? x - badge - w : x - w / 2; const yb = nm ? yBawah - (nm.baris.length - 1) * lh - nm.ukuran * 0.95 - badge - H * 0.008 : yBawah; ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.roundRect(xb - badge, yb - hL - badge, w + 2 * badge, hL + 2 * badge, badge); ctx.fill(); } pasangLogo(logoPakai, rata === 'kanan' ? x - badge : x + w / 2, nm ? yBawah - (nm.baris.length - 1) * lh - nm.ukuran * 0.95 - badge - H * 0.008 : yBawah, maksW, tinggiLogo); }
      if (nm) { ctx.font = `700 ${nm.ukuran}px "${fTeks}"`; ctx.fillStyle = warna; ctx.letterSpacing = '1px'; tulis(ctx, nm.baris, x, yBawah - (nm.baris.length - 1) * lh, lh, rata === 'kanan' ? 'right' : 'center'); }
      ctx.restore();
    };
    if (gaya === 'pita') {
      const bg = pal[0]; ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      const pitaH = H * 0.07, artY = pitaH; const lb = W * 0.84;
      const tWarna = S.teksDi(bg, [pal[2], '#ffffff']); ctx.textBaseline = 'alphabetic';
      // v1.24: nama penulis diukur lebih dulu; judul + anak judul diperkecil (atau artwork dipendekkan) agar tidak menabrak nama
      const nb = S.barisNama(ctx, tx, (lengkap ? W * 0.54 : adaTanda ? W * 0.58 : W * 0.84), (u) => `600 ${u}px "${fTeks}"`, Math.round(W * 0.032), 3);
      const lhN = nb.ukuran * 1.25; const yNama = H * 0.93 - (nb.baris.length - 1) * lhN; const batas = nb.baris.length ? yNama - nb.ukuran * 0.95 - H * 0.03 : (namaPita ? H * 0.8 : H * 0.9);
      const susun = (artH, u) => {
        const j = pas(ctx, tx.judul, (v) => `700 ${v}px "${fJudul}"`, lb, u, 4, Math.round(W * 0.042)); const lhJ = j.ukuran * 1.12;
        const uS = Math.round(Math.max(W * 0.024, Math.min(W * 0.04, j.ukuran * 0.46)));
        const s = tx.subjudul ? pas(ctx, tx.subjudul, (v) => `italic 400 ${v}px "${fTeks}"`, lb, uS, 3, Math.round(W * 0.022)) : null;
        const yJ = artY + artH + H * 0.075 + j.ukuran * 0.2; let y = yJ + j.baris.length * lhJ; let bawah = y - lhJ + j.ukuran * 0.28;
        if (s) { const yS = y + s.ukuran * 0.35; bawah = yS + (s.baris.length - 1) * s.ukuran * 1.25 + s.ukuran * 0.3; }
        return { j, lhJ, s, yJ, bawah, artH };
      };
      let L = null;
      for (let artH = H * 0.55; artH >= H * 0.37; artH -= H * 0.03) { for (let u = Math.round(W * 0.092); u >= W * 0.042; u -= 4) { L = susun(artH, u); if (L.bawah <= batas) break; } if (L.bawah <= batas) break; }
      const artH = L.artH;
      if (art) coverFit(ctx, art, 0, artY, W, artH, fx, fy); else pola(ctx, 0, artY, W, artH, pal, (tx.judul.length * 13) % 997);
      const warnaPita = pal[1]; ctx.fillStyle = tx.seri ? warnaPita : bg; ctx.fillRect(0, 0, W, pitaH);
      const tPita = S.teksDi(tx.seri ? warnaPita : bg, [pal[2], '#ffffff', '#141414']);
      ctx.fillStyle = tPita; ctx.font = `600 ${Math.round(W * 0.026)}px "${fTeks}"`; ctx.textBaseline = 'middle';
      ctx.save(); ctx.letterSpacing = '4px';
      if (tx.seri) { const ss = pas(ctx, tx.seri.toUpperCase(), (v) => `700 ${v}px "${fTeks}"`, W * 0.86, Math.round(W * 0.028), 1, Math.round(W * 0.016)); ctx.font = `700 ${ss.ukuran}px "${fTeks}"`; ctx.textAlign = 'center'; ctx.fillText(ss.baris[0] || '', W / 2, pitaH / 2); }
      else { ctx.textAlign = 'left'; ctx.fillText(tx.lini, W * 0.07, pitaH / 2); ctx.textAlign = 'right'; ctx.fillText(tx.label, W * 0.93, pitaH / 2); }
      ctx.restore();
      ctx.fillStyle = warnaPita; ctx.fillRect(0, artY + artH, W, H * 0.012);
      ctx.textBaseline = 'alphabetic';
      ctx.font = `700 ${L.j.ukuran}px "${fJudul}"`; ctx.fillStyle = tWarna;
      let y = tulis(ctx, L.j.baris, W * 0.08, L.yJ, L.lhJ, 'left');
      if (L.s) { ctx.font = `italic 400 ${L.s.ukuran}px "${fTeks}"`; ctx.fillStyle = rgba(tWarna, 0.88); y = tulis(ctx, L.s.baris, W * 0.08, y + L.s.ukuran * 0.35, L.s.ukuran * 1.25, 'left'); }
      ctx.fillStyle = tWarna; ctx.font = `600 ${nb.ukuran}px "${fTeks}"`;
      tulis(ctx, nb.baris, W * 0.08, yNama, lhN, 'left');
      tandaPenerbit(W * 0.93, H * 0.945, 'kanan', W * 0.24, H * 0.032, rgba(tWarna, 0.92));
      ctx.fillStyle = warnaPita; ctx.fillRect(W * 0.08, artY + artH + H * 0.035, W * 0.12, H * 0.006);
    } else if (gaya === 'bingkai') {
      if (art) coverFit(ctx, art, 0, 0, W, H, fx, fy); else pola(ctx, 0, 0, W, H, pal, 31);
      const g = ctx.createLinearGradient(0, H * 0.42, 0, H); g.addColorStop(0, rgba(pal[0], 0)); g.addColorStop(0.45, rgba(pal[0], 0.86)); g.addColorStop(1, rgba(pal[0], 0.97)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const tWarna = S.teksDi(pal[0], ['#ffffff', pal[2]]); ctx.strokeStyle = rgba(tWarna, 0.8); ctx.lineWidth = W * 0.004; ctx.strokeRect(W * 0.045, W * 0.045, W - W * 0.09, H - W * 0.09);
      ctx.fillStyle = tWarna; ctx.font = `600 ${Math.round(W * 0.025)}px "${fTeks}"`; ctx.textAlign = 'center'; ctx.save(); ctx.letterSpacing = '4px'; ctx.fillText([tx.lini, tx.label].filter(Boolean).join('  ·  '), W / 2, W * 0.11); ctx.restore();
      // nama penulis dulu, lalu blok judul ditempatkan di atasnya agar tidak bertumpuk
      const nb = S.barisNama(ctx, tx, W * 0.8, (u) => `600 ${u}px "${fTeks}"`, Math.round(W * 0.031), 3); const lhN = nb.ukuran * 1.22;
      const yNama = H * (adaTanda ? (logoPakai ? 0.85 : lengkap ? 0.86 : 0.87) : 0.9) - (nb.baris.length - 1) * lhN; const atasNama = yNama - nb.ukuran;
      const j = pas(ctx, tx.judul, (u) => `700 ${u}px "${fJudul}"`, W * 0.8, Math.round(W * 0.095), 3, Math.round(W * 0.05)); const lhJ = j.ukuran * 1.12;
      const sj = tx.subjudul ? pas(ctx, tx.subjudul, (u) => `italic 400 ${u}px "${fTeks}"`, W * 0.78, Math.round(W * 0.04), 2, 26) : null; const lhS = sj ? sj.ukuran * 1.25 : 0;
      const ekorBlok = j.baris.length * lhJ - j.ukuran * 0.2 + (sj ? sj.ukuran * 0.3 + sj.baris.length * lhS : 0) + W * 0.015 + H * 0.005;
      let y = Math.max(H * 0.3, Math.min(H * 0.66, atasNama - H * 0.045 - ekorBlok));
      ctx.fillStyle = tWarna; ctx.font = `700 ${j.ukuran}px "${fJudul}"`; y = tulis(ctx, j.baris, W / 2, y, lhJ, 'center');
      if (sj) { ctx.font = `italic 400 ${sj.ukuran}px "${fTeks}"`; y = tulis(ctx, sj.baris, W / 2, y + sj.ukuran * 0.3, lhS, 'center'); }
      ctx.fillStyle = pal[1]; ctx.fillRect(W / 2 - W * 0.06, y + W * 0.005, W * 0.12, H * 0.005);
      ctx.fillStyle = tWarna; ctx.font = `600 ${nb.ukuran}px "${fTeks}"`; tulis(ctx, nb.baris, W / 2, yNama, lhN, 'center');
      tandaPenerbit(W / 2, H * 0.935, 'tengah', W * 0.5, H * 0.032, rgba(tWarna, 0.9), Math.round(W * 0.021));
    } else if (gaya === 'tipografi') {
      const ruangPita = namaPita ? 0.12 : 0;
      ctx.fillStyle = pal[0]; ctx.fillRect(0, 0, W, H); pola(ctx, 0, 0, W, H * 0.5, pal, 77);
      const tWarna = S.teksDi(pal[0], ['#ffffff', pal[2]]); ctx.fillStyle = tWarna; ctx.textAlign = 'left';
      ctx.font = `600 ${Math.round(W * 0.026)}px "${fTeks}"`; ctx.fillText([tx.lini, tx.label].filter(Boolean).join('  ·  '), W * 0.08, H * 0.57);
      const nb = S.barisNama(ctx, tx, (lengkap ? W * 0.54 : adaTanda ? W * 0.58 : W * 0.84), (u) => `600 ${u}px "${fTeks}"`, Math.round(W * 0.031), 3); const lhN = nb.ukuran * 1.22;
      const yNama = H * (0.93 - ruangPita) - (nb.baris.length - 1) * lhN; const batas = yNama - nb.ukuran - H * 0.03;
      // judul diperkecil bila blok judul + subjudul akan menabrak nama penulis
      ctx.font = `italic 400 ${Math.round(W * 0.038)}px "${fTeks}"`; const bs = tx.subjudul ? bungkus(ctx, tx.subjudul, W * 0.84).slice(0, 2) : [];
      let j; for (let u = Math.round(W * 0.1); ; u -= 4) { j = pas(ctx, tx.judul, (v) => `700 ${v}px "${fJudul}"`, W * 0.84, u, 4, Math.min(u, Math.round(W * 0.05))); const bawah = H * 0.57 + j.ukuran * 1.2 + (j.baris.length - 1) * j.ukuran * 1.1 + (bs.length ? W * 0.02 + bs.length * W * 0.048 : 0); if (bawah <= batas || u <= W * 0.05) break; }
      ctx.font = `700 ${j.ukuran}px "${fJudul}"`; ctx.fillStyle = tWarna;
      let y = tulis(ctx, j.baris, W * 0.08, H * 0.57 + j.ukuran * 1.2, j.ukuran * 1.1, 'left');
      if (bs.length) { ctx.font = `italic 400 ${Math.round(W * 0.038)}px "${fTeks}"`; y = tulis(ctx, bs, W * 0.08, y + W * 0.02, W * 0.048, 'left'); }
      ctx.font = `600 ${nb.ukuran}px "${fTeks}"`; tulis(ctx, nb.baris, W * 0.08, yNama, lhN, 'left');
      tandaPenerbit(W * 0.93, H * 0.945, 'kanan', W * 0.24, H * 0.032, rgba(tWarna, 0.92));
    } else if (gaya === 'diagonal') {
      // artwork penuh, bidang warna miring di bawah dengan garis aksen
      if (art) coverFit(ctx, art, 0, 0, W, H, fx, fy); else pola(ctx, 0, 0, W, H, pal, 41);
      const yKiri = H * 0.56, yKanan = H * 0.42; ctx.fillStyle = rgba(pal[0], 0.97); ctx.beginPath(); ctx.moveTo(0, yKiri); ctx.lineTo(W, yKanan); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = pal[1]; ctx.lineWidth = H * 0.011; ctx.beginPath(); ctx.moveTo(0, yKiri - H * 0.006); ctx.lineTo(W, yKanan - H * 0.006); ctx.stroke();
      const tWarna = S.teksDi(pal[0], ['#ffffff', pal[2]]); ctx.fillStyle = tWarna; ctx.textAlign = 'left'; const ruangPita = namaPita ? 0.12 : 0;
      const nb = S.barisNama(ctx, tx, (lengkap ? W * 0.56 : adaTanda ? W * 0.6 : W * 0.84), (u) => `600 ${u}px "${fTeks}"`, Math.round(W * 0.031), 3); const lhN = nb.ukuran * 1.22;
      const yNama = H * (0.93 - ruangPita) - (nb.baris.length - 1) * lhN; const batas = (nb.baris.length ? yNama - nb.ukuran : H * (0.93 - ruangPita)) - H * 0.035; const yMulai = yKiri + H * 0.07;
      ctx.font = `italic 400 ${Math.round(W * 0.036)}px "${fTeks}"`; const bs = tx.subjudul ? bungkus(ctx, tx.subjudul, W * 0.84).slice(0, 2) : [];
      let j; for (let u = Math.round(W * 0.098); ; u -= 4) { j = pas(ctx, tx.judul, (v) => `700 ${v}px "${fJudul}"`, W * 0.84, u, 4, Math.min(u, Math.round(W * 0.048))); const bawah = yMulai + (j.baris.length - 1) * j.ukuran * 1.1 + (bs.length ? W * 0.025 + bs.length * W * 0.046 : 0); if (bawah <= batas || u <= W * 0.048) break; }
      ctx.font = `700 ${j.ukuran}px "${fJudul}"`; let y = tulis(ctx, j.baris, W * 0.08, yMulai, j.ukuran * 1.1, 'left');
      if (bs.length) { ctx.font = `italic 400 ${Math.round(W * 0.036)}px "${fTeks}"`; ctx.fillStyle = rgba(tWarna, 0.9); y = tulis(ctx, bs, W * 0.08, y + W * 0.015, W * 0.046, 'left'); ctx.fillStyle = tWarna; }
      ctx.font = `600 ${nb.ukuran}px "${fTeks}"`; tulis(ctx, nb.baris, W * 0.08, yNama, lhN, 'left');
      tandaPenerbit(W * 0.93, H * 0.945, 'kanan', W * 0.24, H * 0.032, rgba(tWarna, 0.92));
    } else if (gaya === 'panel') {
      // artwork penuh, kartu warna di kiri berisi judul dan nama
      if (art) coverFit(ctx, art, 0, 0, W, H, fx, fy); else pola(ctx, 0, 0, W, H, pal, 67);
      const x0 = 0, x1 = W * 0.66, y0 = H * 0.12, y1 = H * (namaPita ? 0.78 : 0.88); const m = W * 0.075;
      ctx.fillStyle = rgba(pal[0], 0.95); ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.fillStyle = pal[1]; ctx.fillRect(x1 - W * 0.012, y0, W * 0.012, y1 - y0);
      const tWarna = S.teksDi(pal[0], ['#ffffff', pal[2]]); const lebar = x1 - m * 2; ctx.textAlign = 'left';
      const tTanda = adaTanda && !namaPita ? H * 0.045 : 0;
      const nb = S.barisNama(ctx, tx, lebar, (u) => `600 ${u}px "${fTeks}"`, Math.round(W * 0.028), 4); const lhN = nb.ukuran * 1.25;
      const yNama = y1 - m * 0.8 - tTanda - (nb.baris.length - 1) * lhN; const batas = (nb.baris.length ? yNama - nb.ukuran : y1 - m - tTanda) - H * 0.03;
      ctx.font = `italic 400 ${Math.round(W * 0.032)}px "${fTeks}"`; const bs = tx.subjudul ? bungkus(ctx, tx.subjudul, lebar).slice(0, 3) : [];
      let j; for (let u = Math.round(W * 0.085); ; u -= 3) { j = pas(ctx, tx.judul, (v) => `700 ${v}px "${fJudul}"`, lebar, u, 6, Math.min(u, Math.round(W * 0.042))); const bawah = y0 + m + j.ukuran + (j.baris.length - 1) * j.ukuran * 1.1 + (bs.length ? W * 0.03 + bs.length * W * 0.042 : 0); if (bawah <= batas || u <= W * 0.042) break; }
      ctx.fillStyle = pal[1]; ctx.fillRect(m, y0 + m * 0.6, W * 0.1, H * 0.005);
      ctx.fillStyle = tWarna; ctx.font = `700 ${j.ukuran}px "${fJudul}"`; let y = tulis(ctx, j.baris, m, y0 + m + j.ukuran, j.ukuran * 1.1, 'left');
      if (bs.length) { ctx.font = `italic 400 ${Math.round(W * 0.032)}px "${fTeks}"`; ctx.fillStyle = rgba(tWarna, 0.9); tulis(ctx, bs, m, y + W * 0.02, W * 0.042, 'left'); ctx.fillStyle = tWarna; }
      ctx.font = `600 ${nb.ukuran}px "${fTeks}"`; tulis(ctx, nb.baris, m, yNama, lhN, 'left');
      tandaPenerbit(x1 - m * 0.7, y1 - m * 0.55, 'kanan', lebar * 0.5, H * 0.03, rgba(tWarna, 0.92));
    } else if (gaya === 'minimal') {
      // latar terang, artwork dalam bingkai di tengah, banyak ruang kosong
      const latar = pal[2] || '#f4f1ea'; ctx.fillStyle = latar; ctx.fillRect(0, 0, W, H); const tWarna = S.teksDi(latar, [pal[0], '#141414']);
      ctx.textAlign = 'center'; ctx.fillStyle = tWarna;
      const j = pas(ctx, tx.judul, (v) => `700 ${v}px "${fJudul}"`, W * 0.8, Math.round(W * 0.085), 3, Math.round(W * 0.045)); ctx.font = `700 ${j.ukuran}px "${fJudul}"`;
      let y = tulis(ctx, j.baris, W / 2, H * 0.1 + j.ukuran, j.ukuran * 1.1, 'center');
      if (tx.subjudul) { const sj = pas(ctx, tx.subjudul, (v) => `italic 400 ${v}px "${fTeks}"`, W * 0.76, Math.round(W * 0.034), 2, Math.round(W * 0.024)); ctx.font = `italic 400 ${sj.ukuran}px "${fTeks}"`; ctx.fillStyle = rgba(tWarna, 0.85); y = tulis(ctx, sj.baris, W / 2, y + sj.ukuran * 0.4, sj.ukuran * 1.25, 'center'); ctx.fillStyle = tWarna; }
      ctx.fillStyle = pal[1]; ctx.fillRect(W / 2 - W * 0.05, y + W * 0.012, W * 0.1, H * 0.004);
      const sisi = W * 0.64; const yArt = Math.max(y + W * 0.06, H * 0.32); const tinggiArt = Math.min(sisi * 1.05, H * (namaPita ? 0.84 : 0.8) - yArt - H * 0.1);
      if (art) coverFit(ctx, art, (W - sisi) / 2, yArt, sisi, tinggiArt, fx, fy); else pola(ctx, (W - sisi) / 2, yArt, sisi, tinggiArt, pal, 23);
      ctx.strokeStyle = rgba(tWarna, 0.25); ctx.lineWidth = W * 0.003; ctx.strokeRect((W - sisi) / 2 - W * 0.015, yArt - W * 0.015, sisi + W * 0.03, tinggiArt + W * 0.03);
      const nb = S.barisNama(ctx, tx, W * 0.8, (u) => `600 ${u}px "${fTeks}"`, Math.round(W * 0.03), 3); ctx.fillStyle = tWarna; ctx.font = `600 ${nb.ukuran}px "${fTeks}"`;
      tulis(ctx, nb.baris, W / 2, yArt + tinggiArt + W * 0.06 + nb.ukuran, nb.ukuran * 1.22, 'center');
      tandaPenerbit(W / 2, H * 0.955, 'tengah', W * 0.4, H * 0.03, rgba(tWarna, 0.9), Math.round(W * 0.021));
    } else { // ilustrasi (novel)
      if (art) coverFit(ctx, art, 0, 0, W, H, fx, fy); else pola(ctx, 0, 0, W, H, pal, 53);
      const posAtas = (sp.posisi_judul || 'atas') === 'atas'; const yJ = posAtas ? H * 0.1 : H * 0.64;
      const area = rataArea(ctx, W * 0.1, yJ, W * 0.8, H * 0.2) || keRgb(pal[0]); const tWarna = sp.warna_judul || S.teksDi(area, ['#ffffff', '#141414', pal[2]]);
      const terang = lum(keRgb(tWarna)) > 0.5; ctx.shadowColor = terang ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.5)'; ctx.shadowBlur = W * 0.018;
      const j = pas(ctx, tx.judul, (u) => `400 ${u}px "${fJudul}"`, W * 0.84, Math.round(W * 0.115), 3, Math.round(W * 0.06)); ctx.font = `400 ${j.ukuran}px "${fJudul}"`; ctx.fillStyle = tWarna;
      let y = tulis(ctx, j.baris, W / 2, yJ + j.ukuran, j.ukuran * 1.08, 'center');
      if (tx.subjudul) { ctx.font = `italic 400 ${Math.round(W * 0.036)}px "${fTeks}"`; tulis(ctx, bungkus(ctx, tx.subjudul, W * 0.8).slice(0, 2), W / 2, y + W * 0.02, W * 0.045, 'center'); }
      const areaB = rataArea(ctx, W * 0.2, H * 0.88, W * 0.6, H * 0.08) || keRgb(pal[0]); ctx.fillStyle = sp.warna_judul || S.teksDi(areaB, ['#ffffff', '#141414']);
      const nb = S.barisNama(ctx, tx, W * 0.84, (u) => `400 ${u}px "${fTeks}"`, Math.round(W * 0.036), 2); ctx.font = `400 ${nb.ukuran}px "${fTeks}"`; ctx.save(); ctx.letterSpacing = nb.baris.length > 1 ? '1px' : '3px'; tulis(ctx, nb.baris, W / 2, H * (adaTanda ? 0.9 : 0.93) - (nb.baris.length - 1) * nb.ukuran * 1.2, nb.ukuran * 1.2, 'center'); ctx.restore(); const warnaTanda = ctx.fillStyle; ctx.shadowBlur = 0;
      tandaPenerbit(W / 2, H * 0.968, 'tengah', W * 0.45, H * 0.026, rgba(warnaTanda, 0.88), Math.round(W * 0.019));
    }
    if (namaPita) {
      // pita nama: lebar penuh, nama mengalir, ukuran mengecil sampai ≤ 4 baris
      ctx.save(); ctx.shadowBlur = 0; ctx.textBaseline = 'alphabetic'; const fN = (u) => `600 ${u}px "${fTeks}"`; const lebar = W * 0.88; let uk = Math.round(W * 0.03); let baris = [];
      const susunBaris = () => { ctx.font = fN(uk); baris = []; let kini = ''; namaPita.nama.forEach((n, i) => { const tok = n + (i < namaPita.nama.length - 1 ? ',' : ''); const calon = kini ? kini + ' ' + tok : tok; if (!kini || ctx.measureText(calon).width <= lebar) kini = calon; else { baris.push(kini); kini = tok; } }); if (kini) baris.push(kini); };
      for (susunBaris(); baris.length > 4 && uk > W * 0.014; uk -= 1) susunBaris();
      const lhP = uk * 1.32; const pad = W * 0.035; const tinggi = baris.length * lhP + pad * 1.6 + (namaPita.awalan ? lhP : 0); const y0 = H - tinggi;
      ctx.fillStyle = rgba(pal[0], 0.94); ctx.fillRect(0, y0, W, tinggi); ctx.fillStyle = pal[1]; ctx.fillRect(0, y0, W, H * 0.006);
      ctx.fillStyle = S.teksDi(pal[0], ['#ffffff', pal[2], '#141414']); ctx.font = fN(uk); let y = y0 + pad * 0.8 + uk;
      if (namaPita.awalan) { ctx.font = `700 ${uk}px "${fTeks}"`; tulis(ctx, [namaPita.awalan], W / 2, y, lhP, 'center'); y += lhP; ctx.font = fN(uk); }
      tulis(ctx, baris, W / 2, y, lhP, 'center'); ctx.restore();
      if (tandaPenerbit.tunda) { tandaPenerbit.atas = true; const [mw, tl, wr, un] = tandaPenerbit.tunda; const yLogo = gaya === 'pita' ? H * 0.07 + H * 0.06 : gaya === 'bingkai' ? W * 0.17 : gaya === 'panel' ? H * 0.085 : H * 0.07; tandaPenerbit(W * 0.93, yLogo, 'kanan', mw * 0.8, tl, wr, un); }
    }
    // pita seri (v1.24) untuk gaya selain "pita" (gaya pita memakai pita atasnya sendiri)
    if (tx.seri && gaya !== 'pita') { ctx.save(); ctx.shadowBlur = 0; const hB = H * 0.045; ctx.fillStyle = rgba(pal[1], 0.96); ctx.fillRect(0, 0, W, hB); ctx.fillStyle = S.teksDi(pal[1], ['#ffffff', '#141414']); ctx.textBaseline = 'middle'; ctx.letterSpacing = '4px'; const ss = pas(ctx, tx.seri.toUpperCase(), (v) => `700 ${v}px "${fTeks}"`, W * 0.86, Math.round(W * 0.024), 1, Math.round(W * 0.014)); ctx.font = `700 ${ss.ukuran}px "${fTeks}"`; ctx.textAlign = 'center'; ctx.fillText(ss.baris[0] || '', W / 2, hB / 2); ctx.restore(); }
    ctx.textAlign = 'left';
    return c;
  };

  // ---------------- BARCODE EAN-13 (ISBN) ----------------
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const Gp = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
  const R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
  const PARITAS = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  S.polaEan = (isbn) => { const d = PB.isbnDigit(isbn); if (d.length !== 13 || !PB.isbnSah(d)) return null; const pr = PARITAS[+d[0]]; let s = '101'; for (let i = 1; i <= 6; i++) s += (pr[i - 1] === 'L' ? L : Gp)[+d[i]]; s += '01010'; for (let i = 7; i <= 12; i++) s += R[+d[i]]; return s + '101'; };
  S.barcode = (isbn, skala) => {
    const pola = S.polaEan(isbn); if (!pola) return null; const m = skala || 4; const d = PB.isbnDigit(isbn);
    const W = (pola.length + 20) * m, H = 70 * m; const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#000';
    const x0 = 11 * m, atas = 14 * m, tinggi = 42 * m;
    for (let i = 0; i < pola.length; i++) if (pola[i] === '1') { const panjang = (i < 3 || (i >= 45 && i < 50) || i >= 92) ? 6 * m : 0; ctx.fillRect(x0 + i * m, atas, m, tinggi + panjang); }
    ctx.font = `${9 * m}px "Source Sans 3", Arial`; ctx.textAlign = 'center';
    ctx.fillText(`ISBN ${PB.isbnTampil(d)}`, W / 2, 10 * m);
    ctx.font = `${8 * m}px "Source Sans 3", Arial`; ctx.fillText(d[0], 6 * m, atas + tinggi + 8 * m);
    ctx.fillText(d.slice(1, 7).split('').join(' '), x0 + 24 * m, atas + tinggi + 8 * m); ctx.fillText(d.slice(7).split('').join(' '), x0 + 70 * m, atas + tinggi + 8 * m);
    return c;
  };
  PB.isbnTampil = (d) => { d = PB.isbnDigit(d); return d.length === 13 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6, 9)}-${d.slice(9, 12)}-${d.slice(12)}` : d; };

  // ---------------- SAMPUL BELAKANG ----------------
  S.belakang = async (p, ctxData, lebar) => {
    const { lini, profil, kamus } = ctxData; await S.siapkanFont();
    const W = lebar || 1600; const H = Math.round(W * S.rasio(lini));
    const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
    const pal = S.palet(p, lini); const sp = p.sampul || {}; const bl = sp.belakang || {}; const tx = S.teksSampul(p, kamus, lini);
    const bg = bl.warna || pal[0]; ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const tWarna = bl.warna_teks || S.teksDi(bg, ['#ffffff', pal[2]]); const fJudul = sp.font_judul || lini.sampul.font_judul || 'Source Serif 4'; const fTeks = lini.sampul.font_teks || 'Source Sans 3';
    ctx.fillStyle = pal[1]; ctx.fillRect(0, 0, W, H * 0.012);
    ctx.fillStyle = tWarna; ctx.textAlign = 'left';
    ctx.font = `700 ${Math.round(W * 0.05)}px "${fJudul}"`; let y = tulis(ctx, bungkus(ctx, tx.judul, W * 0.84).slice(0, 3), W * 0.08, H * 0.1, W * 0.058, 'left');
    const blurb = bl.teks || p.metadata.sinopsis || '';
    const isbnAda = p.isbn && p.isbn.pakai && PB.isbnSah(p.isbn.nomor);
    const batasBawah = H * (isbnAda ? 0.74 : 0.82);
    let ukuran = Math.round(W * 0.03); let baris = [];
    for (; ukuran >= 20; ukuran -= 1) { ctx.font = `400 ${ukuran}px "${fTeks}"`; baris = [].concat(...String(blurb).split(/\n\s*\n/).map((par) => bungkus(ctx, par.replace(/\s+/g, ' '), W * 0.84).concat(['']))); if (y + W * 0.04 + baris.length * ukuran * 1.45 < batasBawah) break; }
    ctx.font = `400 ${ukuran}px "${fTeks}"`; ctx.fillStyle = rgba(tWarna, 0.95); tulis(ctx, baris, W * 0.08, y + W * 0.05, ukuran * 1.45, 'left');
    // bawah: logo, merek, website, lini; barcode
    const gelap = S.kontras(bg, '#ffffff') > 3;
    const lengkap = await muat(gelap ? (profil.logo_putih || profil.logo) : profil.logo);
    if (lengkap) {
      // logo lengkap sudah memuat nama: tidak mencetak nama lagi; tagline di bawahnya
      const s = Math.min((W * 0.4) / lengkap.width, (H * 0.055) / lengkap.height); const w = lengkap.width * s, h = lengkap.height * s;
      if (gelap && !profil.logo_putih) { const m = h * 0.3; ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.roundRect(W * 0.08 - m, H * 0.905 - h - m, w + 2 * m, h + 2 * m, m); ctx.fill(); }
      ctx.drawImage(lengkap, W * 0.08, H * 0.905 - h, w, h);
      if (profil.tagline) { ctx.fillStyle = rgba(tWarna, 0.9); ctx.font = `italic 400 ${Math.round(W * 0.022)}px "${fTeks}"`; ctx.fillText(profil.tagline, W * 0.08, H * 0.935); }
    } else {
      const ik = await muat(profil.ikon);
      if (ik) { const s = Math.min((W * 0.1) / ik.width, (H * 0.05) / ik.height); if (gelap) { const m = W * 0.008; ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.roundRect(W * 0.08 - m, H * 0.9 - ik.height * s - m, ik.width * s + 2 * m, ik.height * s + 2 * m, m); ctx.fill(); } ctx.drawImage(ik, W * 0.08, H * 0.9 - ik.height * s, ik.width * s, ik.height * s); }
      ctx.fillStyle = tWarna; ctx.font = `600 ${Math.round(W * 0.026)}px "${fTeks}"`; ctx.fillText(profil.merek || '', W * 0.08, H * 0.935);
    }
    ctx.fillStyle = tWarna;
    ctx.font = `400 ${Math.round(W * 0.022)}px "${fTeks}"`; ctx.fillText([profil.website, profil.email].filter(Boolean).join('  ·  '), W * 0.08, H * 0.962);
    if (tx.lini) { ctx.textAlign = 'right'; ctx.font = `600 ${Math.round(W * 0.022)}px "${fTeks}"`; ctx.fillText([tx.lini, tx.label].filter(Boolean).join(' · '), W * 0.92, H * 0.962); }
    if (isbnAda) { const bc = S.barcode(p.isbn.nomor, 5); if (bc) { const bw = W * 0.34, bh = bw * bc.height / bc.width; ctx.fillStyle = '#fff'; ctx.fillRect(W * 0.92 - bw - W * 0.015, H * 0.86 - bh - W * 0.015, bw + W * 0.03, bh + W * 0.03); ctx.drawImage(bc, W * 0.92 - bw, H * 0.86 - bh, bw, bh); } }
    ctx.textAlign = 'left';
    return c;
  };

  // ---------------- PROMPT ARTWORK ----------------
  S.KOMPOSISI = {
    pita: 'Ilustrasi akan ditempatkan pada bidang mendatar di bagian atas sampul (sekitar 55% tinggi sampul). Buat komposisi melebar dengan subjek utama di tengah; jangan taruh detail penting di 8% tepi.',
    bingkai: 'Ilustrasi memenuhi seluruh sampul. Bagian bawah 40% akan ditutup gradasi gelap untuk judul, jadi letakkan subjek utama di sepertiga atas dan tengah.',
    tipografi: 'Pola abstrak untuk setengah bagian atas sampul, tanpa subjek yang dominan.',
    ilustrasi: 'Ilustrasi memenuhi seluruh sampul potret. Sisakan ruang yang tenang dan polos di 25% bagian atas untuk judul dan di 10% bagian bawah untuk nama penulis.',
    diagonal: 'Ilustrasi memenuhi seluruh sampul potret, tetapi separuh bawah akan tertutup bidang warna miring. Letakkan subjek utama di 40% bagian atas, sedikit ke kanan.',
    panel: 'Ilustrasi memenuhi seluruh sampul potret; dua pertiga kiri akan tertutup panel teks. Letakkan subjek utama di sepertiga kanan sampul.',
    minimal: 'Satu objek atau adegan sederhana yang kuat di tengah, latar polos atau gradasi lembut, banyak ruang kosong. Gambar akan dipasang dalam bingkai hampir persegi.'
  };
  S.prompt = (p, ctxData, o) => {
    const { lini } = ctxData; o = Object.assign({}, (p.sampul && p.sampul.prompt_opsi) || {}, o || {});
    const novel = lini.id === 'novel'; const gaya = (p.sampul && p.sampul.gaya) || lini.sampul.gaya || (novel ? 'ilustrasi' : 'pita');
    const bid = D.BIDANG.find((b) => b.id === p.bidang) || D.BIDANG[D.BIDANG.length - 1]; const gen = D.GENRE_NOVEL.find((g) => g.id === p.genre);
    const pal = S.palet(p, lini); const r = S.rasio(lini); const sp0 = p.sampul || {};
    const tema = sp0.palet_tema || null; const namaPal = String((sp0.palet && sp0.palet.length ? sp0.palet_nama : S.paletTemaAktif(p) ? tema.nama : '') || '').replace(/^Tema naskah:\s*/, '');
    const lebarPx = 1600, tinggiPx = Math.round(1600 * (gaya === 'pita' ? 0.55 * r : r));
    const ringkas = String(o.inti || p.metadata.sinopsis || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s/).slice(0, 2).join(' ');
    const baris = [
      `Buat satu ilustrasi untuk sampul buku${novel ? ' novel' : ' akademik'} TANPA TEKS APA PUN (tanpa huruf, angka, judul, logo, atau tanda air).`,
      `Ukuran: ${lebarPx} × ${tinggiPx} piksel (rasio ${(tinggiPx / lebarPx).toFixed(2)} : 1, ${tinggiPx > lebarPx ? 'potret' : 'melebar'}).`,
      `Judul buku (hanya sebagai konteks, jangan ditulis): "${p.judul || ''}"${p.subjudul ? ` — ${p.subjudul}` : ''}.`,
      ringkas ? `Inti isi: ${ringkas}` : '',
      novel ? `Genre: ${gen ? gen.nama : 'fiksi'}. Suasana: ${o.suasana || (tema && tema.suasana) || 'hangat, emosional, sinematik'}. ${o.adegan ? 'Adegan/simbol utama: ' + o.adegan + '.' : 'Gunakan satu simbol kuat dari cerita, bukan potret wajah tokoh secara detail.'}`
        : `Bidang ilmu: ${bid.nama}. Motif konseptual (metafora visual, bukan ilustrasi literal): ${o.motif || (tema && tema.motif) || bid.motif[0]}. Kesan: profesional, akademis, tenang, kredibel; bukan gaya iklan atau kartun.`,
      `Gaya visual: ${o.gaya_art || D.GAYA_ARTWORK[0]}.`,
      o.cahaya ? `Pencahayaan: ${o.cahaya}.` : '', o.sudut ? `Sudut pandang: ${o.sudut}.` : '',
      tema && tema.tema && tema.tema.length ? `Tema yang paling menonjol di naskah: ${tema.tema.join(', ')}.` : '',
      `Palet warna utama: ${pal.join(', ')}${namaPal ? ` (${namaPal})` : ''}${novel ? '' : ' (warna latar sampul ' + pal[0] + ')'}. Jadikan warna-warna ini warna dominan; jangan menggantinya dengan kombinasi biru tua dan emas bila warna itu tidak ada di palet.`,
      `Komposisi: ${S.KOMPOSISI[gaya] || S.KOMPOSISI.ilustrasi}`,
      'Larangan: tidak ada teks atau huruf dalam bentuk apa pun, tidak ada logo/merek, tidak ada wajah orang terkenal, tidak ada bingkai atau mockup buku, tidak ada tanda air.',
      o.tambahan ? `Catatan tambahan: ${o.tambahan}` : ''
    ].filter(Boolean);
    return baris.join('\n');
  };
  S.promptLogo = (profil, o) => [`Rancang logo untuk penerbit buku bernama "${(o && o.nama) || profil.merek}".`, `Makna yang ingin ditampilkan: ${(o && o.makna) || 'buku, ilmu, dan kearifan lokal Kalimantan Timur'}.`, 'Gaya: sederhana, modern, mudah dikenali dalam ukuran kecil, satu atau dua warna, latar putih polos, tanpa efek 3D atau bayangan.', 'Hasilkan dua versi: (1) simbol saja, (2) simbol dengan nama penerbit di sampingnya.', 'Tanpa mockup, tanpa tanda air.'].join('\n');

  // ---------------- KARTU PROMOSI 1080×1350 ----------------
  const kartuDasar = (pal) => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const ctx = c.getContext('2d'); const g = ctx.createLinearGradient(0, 0, 1080, 1350); g.addColorStop(0, pal[0]); g.addColorStop(1, rgba(pal[3] || pal[1], 0.95)); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1350); return { c, ctx }; };
  const sampulBayang = (ctx, img, x, y, w) => { const h = w * img.height / img.width; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18; ctx.drawImage(img, x, y, w, h); ctx.restore(); return h; };
  S.kartu = async (p, ctxData, jenis, data) => {
    const { lini, profil, kamus } = ctxData; await S.siapkanFont();
    const pal = S.palet(p, lini); const tx = S.teksSampul(p, kamus, lini); const fJ = (p.sampul && p.sampul.font_judul) || lini.sampul.font_judul || 'Source Serif 4'; const fT = lini.sampul.font_teks || 'Source Sans 3';
    const { c, ctx } = kartuDasar(pal); const tW = S.teksDi(pal[0], ['#ffffff', pal[2]]); ctx.fillStyle = tW; ctx.textAlign = 'center';
    const sampul = await muat(data && data.sampul);
    const kaki = () => { ctx.textAlign = 'center'; ctx.fillStyle = rgba(tW, 0.85); ctx.font = `600 26px "${fT}"`; ctx.fillText([profil.merek, profil.website].filter(Boolean).join('  ·  '), 540, 1300); };
    if (jenis === 'umum') { // segera terbit / sudah terbit / pra-pesan
      ctx.font = `600 34px "${fT}"`; ctx.save(); ctx.letterSpacing = '8px'; ctx.fillText((data.label || 'SUDAH TERBIT').toUpperCase(), 540, 110); ctx.restore();
      let y = 160; if (sampul) y += sampulBayang(ctx, sampul, 540 - 230, 160, 460) + 50; else y = 500;
      const j = pas(ctx, tx.judul, (u) => `700 ${u}px "${fJ}"`, 940, 64, 2, 38); ctx.font = `700 ${j.ukuran}px "${fJ}"`; y = tulis(ctx, j.baris, 540, y + j.ukuran * 0.6, j.ukuran * 1.1, 'center');
      ctx.font = `400 32px "${fT}"`; tulis(ctx, bungkus(ctx, tx.byline, 940).slice(0, 2), 540, y + 18, 40, 'center');
      if (data.sub) { ctx.font = `600 30px "${fT}"`; ctx.fillStyle = pal[1] && S.kontras(pal[0], pal[1]) > 2.5 ? pal[1] : tW; ctx.fillText(data.sub, 540, 1240); }
      kaki(); return c;
    }
    if (jenis === 'kutipan') {
      ctx.font = `400 220px "${fJ}"`; ctx.fillStyle = rgba(tW, 0.25); ctx.fillText('“', 540, 330); ctx.fillStyle = tW;
      const k = pas(ctx, data.teks || '', (u) => `italic 400 ${u}px "${fJ}"`, 900, 58, 9, 30); ctx.font = `italic 400 ${k.ukuran}px "${fJ}"`;
      const yAwal = 640 - (k.baris.length * k.ukuran * 1.3) / 2; tulis(ctx, k.baris, 540, yAwal, k.ukuran * 1.3, 'center');
      if (sampul) { const w = 150; ctx.drawImage(sampul, 90, 1050, w, w * sampul.height / sampul.width); }
      ctx.textAlign = 'left'; ctx.font = `700 34px "${fJ}"`; tulis(ctx, bungkus(ctx, tx.judul, 700).slice(0, 2), sampul ? 270 : 90, 1110, 40, 'left'); ctx.font = `400 26px "${fT}"`; ctx.fillText(tx.byline.slice(0, 60), sampul ? 270 : 90, 1200);
      kaki(); return c;
    }
    if (jenis === 'poin') {
      ctx.font = `600 32px "${fT}"`; ctx.save(); ctx.letterSpacing = '6px'; ctx.fillText((data.judul || 'UNTUK SIAPA BUKU INI?').toUpperCase(), 540, 150); ctx.restore();
      ctx.textAlign = 'left'; let y = 270;
      (data.poin || []).slice(0, 5).forEach((t, i) => { ctx.fillStyle = pal[1] && S.kontras(pal[0], pal[1]) > 2 ? pal[1] : tW; ctx.font = `700 60px "${fJ}"`; ctx.fillText(String(i + 1), 100, y + 46); ctx.fillStyle = tW; const k = pas(ctx, t, (u) => `400 ${u}px "${fT}"`, 790, 40, 3, 28); ctx.font = `400 ${k.ukuran}px "${fT}"`; y = tulis(ctx, k.baris, 190, y + 30, k.ukuran * 1.3, 'left') + 60; });
      if (sampul) { const w = 170; ctx.drawImage(sampul, 1080 - 90 - w, 1050, w, w * sampul.height / sampul.width); }
      ctx.textAlign = 'left'; ctx.font = `700 32px "${fJ}"`; tulis(ctx, bungkus(ctx, tx.judul, 700).slice(0, 2), 100, 1140, 38, 'left');
      kaki(); return c;
    }
    if (jenis === 'cfc') { // call for chapter
      const d = data || {}; ctx.font = `700 74px "${fT}"`; ctx.fillText('CALL FOR CHAPTER', 540, 150);
      ctx.fillStyle = pal[1] && S.kontras(pal[0], pal[1]) > 2 ? pal[1] : tW; ctx.fillRect(440, 180, 200, 6); ctx.fillStyle = tW;
      ctx.font = `600 30px "${fT}"`; ctx.fillText('Buku Bunga Rampai · Terbit Digital', 540, 240);
      const j = pas(ctx, d.tema || tx.judul, (u) => `700 ${u}px "${fJ}"`, 940, 62, 3, 36); ctx.font = `700 ${j.ukuran}px "${fJ}"`; let y = tulis(ctx, j.baris, 540, 340, j.ukuran * 1.12, 'center');
      ctx.textAlign = 'left'; ctx.font = `400 30px "${fT}"`; y += 30;
      if (d.subtopik && d.subtopik.length) { ctx.font = `600 30px "${fT}"`; ctx.fillText('Subtema:', 110, y); y += 44; ctx.font = `400 29px "${fT}"`; d.subtopik.slice(0, 6).forEach((s) => { y = tulis(ctx, bungkus(ctx, '•  ' + s, 860).slice(0, 2), 110, y, 38, 'left') + 4; }); }
      y += 20; const info = [['Editor', d.editor], ['Batas naskah', d.tenggat], ['Kontak', d.kontak]].filter((x) => x[1]);
      info.forEach(([k, v]) => { ctx.font = `600 29px "${fT}"`; ctx.fillText(k, 110, y); ctx.font = `400 29px "${fT}"`; y = tulis(ctx, bungkus(ctx, String(v), 620).slice(0, 2), 360, y, 38, 'left') + 12; });
      const logo = await muat(profil.logo_putih || profil.logo); if (logo) { const s = Math.min(220 / logo.width, 90 / logo.height); ctx.drawImage(logo, 540 - logo.width * s / 2, 1170, logo.width * s, logo.height * s); }
      kaki(); return c;
    }
    return c;
  };
  S.mockup = async (p, ctxData, sampulSrc) => {
    const pal = S.palet(p, ctxData.lini); const c = document.createElement('canvas'); c.width = 1600; c.height = 1600; const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 1600, 1600); g.addColorStop(0, pal[2] || '#f4f1ea'); g.addColorStop(1, rgba(pal[3] || pal[1], 0.7)); ctx.fillStyle = g; ctx.fillRect(0, 0, 1600, 1600);
    const ph = 1300, pw = ph * 0.49, x = (1600 - pw) / 2, y = 150, r = 70;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30; ctx.fillStyle = '#111'; ctx.beginPath(); ctx.roundRect(x, y, pw, ph, r); ctx.fill(); ctx.restore();
    const img = await muat(sampulSrc); const m = 22; ctx.save(); ctx.beginPath(); ctx.roundRect(x + m, y + m, pw - 2 * m, ph - 2 * m, r - 18); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(x + m, y + m, pw - 2 * m, ph - 2 * m);
    if (img) { const w = pw - 2 * m; const h = w * img.height / img.width; ctx.drawImage(img, x + m, y + m + (ph - 2 * m - h) / 2, w, h); c._layar = { x: x + m, y: y + m + (ph - 2 * m - h) / 2, w, h }; }
    ctx.restore(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.roundRect(800 - 70, y + 34, 140, 26, 13); ctx.fill();
    return c;
  };
  // Warna dominan sampul (untuk latar halaman buku di website dan materi promosi)
  S.warnaDominan = async (src) => {
    const img = await muat(src); if (!img) return null; const c = document.createElement('canvas'); c.width = 24; c.height = 36; const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, 24, 36);
    let d; try { d = ctx.getImageData(0, 0, 24, 36).data; } catch (e) { return null; }
    const bin = {}; for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 510; const sat = mx ? (mx - mn) / mx : 0; const w = 0.25 + sat * (1 - Math.abs(l - 0.45) * 1.4); const k = `${r >> 5}_${g >> 5}_${b >> 5}`; const o = bin[k] || (bin[k] = { r: 0, g: 0, b: 0, n: 0, w: 0 }); o.r += r; o.g += g; o.b += b; o.n++; o.w += Math.max(0.05, w); }
    const top = Object.values(bin).sort((a, b) => b.w - a.w)[0]; if (!top) return null;
    const hx = (v) => Math.round(v).toString(16).padStart(2, '0'); return '#' + hx(top.r / top.n) + hx(top.g / top.n) + hx(top.b / top.n);
  };
  // Gelapkan warna sampai teks putih terbaca nyaman (kontras ≥ 7)
  S.gelapkan = (hex, kontrasMin) => { let [r, g, b] = keRgb(hex); for (let i = 0; i < 30 && S.kontras([r, g, b], '#ffffff') < (kontrasMin || 7); i++) { r *= 0.9; g *= 0.9; b *= 0.9; } const hx = (v) => Math.round(v).toString(16).padStart(2, '0'); return '#' + hx(r) + hx(g) + hx(b); };
  S.campur = (a, b, t) => { const x = keRgb(a), y = keRgb(b); const hx = (v) => Math.round(v).toString(16).padStart(2, '0'); return '#' + [0, 1, 2].map((i) => hx(x[i] + (y[i] - x[i]) * t)).join(''); };
  S._alat = { bungkus, pas, tulis, muat, rgba, coverFit, keRgb, lum };
  // ---------------- SAMPUL JADI (dibawa penulis / dari Novela Studio) ----------------
  // Gambar sampul dipakai apa adanya; dashboard hanya menempelkan tanda penerbit (opsional) dan barcode ISBN (belakang).
  S.LOGO_JADI_BAWAAN = { tampil: true, posisi: 'otomatis', versi: 'otomatis', ukuran: 'kecil', v: 2 };
  S.LOGO_BELAKANG_BAWAAN = { tampil: true, posisi: 'otomatis', versi: 'otomatis', ukuran: 'kecil', v: 2 };
  // tingkat "keramaian" sebuah area: rata-rata beda kecerahan antarpiksel bertetangga + sebaran kecerahan
  const keramaian = (ctx, x, y, w, h) => {
    try {
      const d = ctx.getImageData(Math.max(0, x | 0), Math.max(0, y | 0), Math.max(2, w | 0), Math.max(2, h | 0)); const W = d.width, Hh = d.height, a = d.data;
      const L = (i) => 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]; let tepi = 0, n = 0, jum = 0, jum2 = 0; const langkah = Math.max(1, Math.round(Math.min(W, Hh) / 60));
      for (let yy = 0; yy < Hh - langkah; yy += langkah) for (let xx = 0; xx < W - langkah; xx += langkah) { const i = (yy * W + xx) * 4; const l = L(i); tepi += Math.abs(l - L(i + 4 * langkah)) + Math.abs(l - L(i + 4 * W * langkah)); jum += l; jum2 += l * l; n++; }
      if (!n) return 1e9; const rata = jum / n; return tepi / n + Math.sqrt(Math.max(0, jum2 / n - rata * rata)) * 0.5;
    } catch (e) { return 0; }
  };
  const tempelTanda = async (ctx, W, H, profil, o) => {
    if (!o || !o.tampil) return;
    const lengkapW = await muat(profil.logo), lengkapP = await muat(profil.logo_putih), ikon = await muat(profil.ikon);
    const lebarRel = { kecil: 0.2, sedang: 0.28, besar: 0.38 }[o.ukuran] || 0.2;
    const pakaiIkon = !lengkapW && !lengkapP && ikon; const contoh = lengkapW || lengkapP || ikon; if (!contoh) return;
    const maksW = pakaiIkon ? W * lebarRel * 0.4 : W * lebarRel; const maksH = H * 0.07;
    const sk = Math.min(maksW / contoh.width, maksH / contoh.height); const w = contoh.width * sk, h = contoh.height * sk;
    const m = W * 0.1; const letak = (pos) => { const [hor, vert] = String(pos).split('-'); return { x: hor === 'kiri' ? m : hor === 'kanan' ? W - m - w : (W - w) / 2, y: vert === 'atas' ? m : H - m - h }; };
    let pos = o.posisi || 'otomatis';
    if (pos === 'otomatis') {
      // pilih area paling lengang agar tidak menabrak judul, nama, atau elemen yang sudah ada di sampul
      const kandidat = ['kanan-bawah', 'kiri-bawah', 'tengah-bawah', 'kanan-atas', 'kiri-atas', 'tengah-atas'];
      const pd = Math.max(w, h) * 0.35; let terbaik = null;
      kandidat.forEach((k, i) => { const L = letak(k); const skor = keramaian(ctx, L.x - pd, L.y - pd, w + 2 * pd, h + 2 * pd) * (/atas/.test(k) ? 1.25 : 1) * (1 + i * 0.02); if (!terbaik || skor < terbaik.skor) terbaik = { k, skor }; });
      pos = terbaik.k;
    }
    const { x, y } = letak(pos);
    const area = rataArea(ctx, x, y, w, h) || [255, 255, 255]; const gelap = lum(area) < 0.4;
    let img; let lencana = false;
    if (o.versi === 'putih') img = lengkapP || lengkapW || ikon;
    else if (o.versi === 'warna') img = lengkapW || ikon || lengkapP;
    else img = gelap ? (lengkapP || lengkapW || ikon) : (lengkapW || ikon || lengkapP);
    if (gelap && img !== lengkapP && o.versi !== 'warna') lencana = true; // logo berwarna di area gelap: beri latar putih
    if (o.versi === 'warna' && gelap) lencana = true;
    if (lencana) { const pd = h * 0.3; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.roundRect(x - pd, y - pd, w + 2 * pd, h + 2 * pd, pd); ctx.fill(); }
    ctx.save(); if (!lencana && img === lengkapP) { ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = W * 0.01; } ctx.drawImage(img, x, y, w, h); ctx.restore();
  };
  const kanvasDari = async (src, lebar) => { const i = await muat(src); if (!i) return null; const c = document.createElement('canvas'); const s = (lebar || i.width) / i.width; c.width = Math.round(i.width * s); c.height = Math.round(i.height * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c; };
  S.depanJadi = async (p, ctxData, lebar) => {
    const c = await kanvasDari(p.sampul.jadi, lebar); if (!c) return null;
    const o = Object.assign({}, S.LOGO_JADI_BAWAAN, p.sampul.jadi_logo || {}); if (p.sampul.jadi_logo && !p.sampul.jadi_logo.v) Object.assign(o, { posisi: 'otomatis', ukuran: 'kecil' }); // pengaturan v1.4 lama → bawaan baru
    await tempelTanda(c.getContext('2d'), c.width, c.height, ctxData.profil, o);
    return c;
  };
  S.belakangJadi = async (p, ctxData, lebar) => {
    const c = await kanvasDari(p.sampul.jadi_belakang, lebar); if (!c) return null; const ctx = c.getContext('2d'); const W = c.width, H = c.height;
    const o = Object.assign({}, S.LOGO_BELAKANG_BAWAAN, p.sampul.jadi_belakang_logo || {});
    await tempelTanda(ctx, W, H, ctxData.profil, o);
    // barcode ISBN di kotak putih, pojok kanan bawah (bisa dimatikan bila sampul sudah memuat barcode)
    if (p.isbn && p.isbn.pakai && PB.isbnSah(p.isbn.nomor) && p.sampul.jadi_barcode !== false) {
      const bc = S.barcode(p.isbn.nomor, 5); if (bc) { const bw = W * 0.3, bh = bw * bc.height / bc.width, m = W * 0.05, pd = W * 0.012; ctx.fillStyle = '#fff'; ctx.fillRect(W - m - bw - pd, H - m - bh - pd, bw + 2 * pd, bh + 2 * pd); ctx.drawImage(bc, W - m - bw, H - m - bh, bw, bh); }
    }
    return c;
  };
  // pintu tunggal: sampul akhir yang dipakai PDF, EPUB, website, promosi
  S.depanAkhir = async (p, ctxData, lebar) => (p.sampul.jadi ? (await S.depanJadi(p, ctxData, lebar)) : null) || S.depan(p, ctxData, lebar);
  S.belakangAkhir = async (p, ctxData, lebar) => (p.sampul.jadi_belakang ? (await S.belakangJadi(p, ctxData, lebar)) : null) || S.belakang(p, ctxData, lebar);

  S.keBlob = (c, tipe, q) => new Promise((res) => c.toBlob(res, tipe || 'image/jpeg', q || 0.92));
  S.keData = (c, tipe, q) => c.toDataURL(tipe || 'image/jpeg', q || 0.92);

  root.PBSampul = S;
})(window);
