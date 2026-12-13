/* ==========================================================================
   PUBLISHER STUDIO MRK: MATERI PROMOSI MULTI-UKURAN
   Tiga ukuran: feed IG 4:5 (1080×1350), story IG / status WA 9:16
   (1080×1920, zona aman atas-bawah 250 px), grup WA 1:1 (1080×1080).
   Setiap gambar memuat kode QR karena tautan di story dan status WA tidak
   bisa diklik. Caption dibuat terpisah untuk Instagram dan WhatsApp.
   Aturan kata: materi undangan penulis dan call for chapter tidak memadukan
   kata "ISBN" dengan harga jasa.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const SP = root.PBSampul;
  const A = SP._alat; const P = {};

  // ---------------- kode QR ----------------
  P.qr = (teks, modul) => {
    const q = root.qrcode(0, 'M'); if (root.qrcode.stringToBytesFuncs && root.qrcode.stringToBytesFuncs['UTF-8']) root.qrcode.stringToBytes = root.qrcode.stringToBytesFuncs['UTF-8'];
    q.addData(String(teks || '')); q.make(); const n = q.getModuleCount(); const m = modul || 8; const pad = 3; const sisi = (n + pad * 2) * m;
    const c = document.createElement('canvas'); c.width = sisi; c.height = sisi; const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, sisi, sisi); ctx.fillStyle = '#111';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) ctx.fillRect((k + pad) * m, (r + pad) * m, m, m);
    return c;
  };

  // ---------------- warna ----------------
  P.temaWeb = (set) => Object.assign({}, D.TEMA_WEB[(set.web && set.web.tema) || 'klasik'] || D.TEMA_WEB.klasik, (set.web && set.web.warna) || {});
  // palet buku: latar gelap dari warna dominan sampul, aksen dari palet sampul
  P.paletBuku = async (p, ctxData, sampul) => {
    const pal = SP.palet(p, ctxData.lini); const dom = (await SP.warnaDominan(sampul)) || pal[0];
    const latar = SP.gelapkan(dom, 8.5); const latar2 = SP.gelapkan(SP.campur(dom, '#000000', 0.35), 12);
    const aksenKand = [pal[1], '#f2c46d', '#ffd48a', '#9fd4c4'].find((x) => SP.kontras(latar, x) >= 3.2) || '#f2c46d';
    return { latar, latar2, aksen: aksenKand, teks: '#ffffff' };
  };

  // ---------------- kanvas & tata letak ----------------
  const kanvas = (ukuran) => { const u = D.PROMO_UKURAN[ukuran] || D.PROMO_UKURAN.feed; const c = document.createElement('canvas'); c.width = u.w; c.height = u.h; const ctx = c.getContext('2d'); const story = u.h / u.w > 1.6; return { c, ctx, W: u.w, H: u.h, aman: { atas: story ? 250 : 70, bawah: u.h - (story ? 260 : 64) }, story, persegi: u.h === u.w }; };
  const latar = (K, w) => {
    const { ctx, W, H } = K; const g = ctx.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, w.latar); g.addColorStop(1, w.latar2 || w.latar); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // bentuk lembut supaya tidak datar
    ctx.save(); ctx.globalAlpha = 0.09; ctx.fillStyle = w.aksen; ctx.beginPath(); ctx.arc(W * 0.92, H * 0.08, W * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.06; ctx.beginPath(); ctx.arc(W * 0.05, H * 0.95, W * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  };
  const kaki = (K, w, merek, situs) => { const { ctx, W } = K; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = A.rgba(w.teks, 0.82); ctx.font = '600 26px "Source Sans 3"'; ctx.fillText([merek, situs].filter(Boolean).join('  ·  '), W / 2, K.aman.bawah + 20); ctx.restore(); };

  // elemen: { h, gambar(ctx, y) }; susun di tengah zona aman, skala turun bila tidak muat
  const E = {
    spasi: (h) => ({ h, gambar: () => {} }),
    label: (teks, warna, s) => { const u = Math.round(30 * s); return { h: u * 1.4, gambar: (ctx, y, W) => { ctx.save(); ctx.font = `700 ${u}px "Source Sans 3"`; ctx.letterSpacing = Math.round(7 * s) + 'px'; ctx.fillStyle = warna; ctx.textAlign = 'center'; ctx.fillText(String(teks).toUpperCase(), W / 2, y + u); ctx.restore(); } }; },
    teks: (ctx, teks, o) => {
      const s = o.s || 1; const font = o.font || 'Source Sans 3'; const berat = o.berat || '400'; const miring = o.miring ? 'italic ' : ''; const lebar = o.lebar || 900;
      const r = A.pas(ctx, String(teks || ''), (u) => `${miring}${berat} ${u}px "${font}"`, lebar, Math.round((o.ukuran || 34) * s), o.baris || 3, Math.round((o.min || 22) * s));
      const lh = r.ukuran * (o.lh || 1.22);
      return { h: r.baris.length * lh + (o.bawah || 0) * s, gambar: (c, y, W) => { c.save(); c.font = `${miring}${berat} ${r.ukuran}px "${font}"`; c.fillStyle = o.warna || '#fff'; c.textAlign = o.rata || 'center'; const x = o.rata === 'left' ? (W - lebar) / 2 : W / 2; r.baris.forEach((b, i) => c.fillText(b, x, y + r.ukuran * 0.95 + i * lh)); c.restore(); } };
    },
    garis: (warna, s) => ({ h: 26 * s, gambar: (ctx, y, W) => { ctx.fillStyle = warna; ctx.fillRect(W / 2 - 60 * s, y + 10 * s, 120 * s, 6 * s); } }),
    gambar: (img, lebar, o) => { if (!img) return E.spasi(0); const h = lebar * img.height / img.width; return { h, gambar: (ctx, y, W) => { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 46; ctx.shadowOffsetY = 20; if (o && o.miring) { ctx.translate(W / 2, y + h / 2); ctx.rotate(o.miring); ctx.drawImage(img, -lebar / 2, -h / 2, lebar, h); } else ctx.drawImage(img, (W - lebar) / 2, y, lebar, h); ctx.restore(); } }; },
    // QR dalam kotak putih + teks di sampingnya
    qr: (ctx, qrC, teks1, teks2, w, s) => {
      if (!qrC) return E.spasi(0); s = Math.min(s, 1.25); const sisi = Math.round(190 * s); const lebarTeks = Math.min(560 * s, 1080 - sisi - 150); const t1 = A.pas(ctx, teks1, (u) => `700 ${u}px "Source Sans 3"`, lebarTeks, Math.round(34 * s), 2, 22);
      // teks kecil (alamat) dibungkus di tanda "/" bila terlalu panjang, maksimal 2 baris
      const u2 = Math.round(23 * s); ctx.font = `400 ${u2}px "Source Sans 3"`; const b2 = []; let sisa = String(teks2 || '');
      while (sisa && b2.length < 2) { if (ctx.measureText(sisa).width <= lebarTeks || b2.length === 1) { b2.push(sisa); break; } let k = sisa.length; while (k > 1 && ctx.measureText(sisa.slice(0, k)).width > lebarTeks) k--; const potong = sisa.lastIndexOf('/', k - 1); const j = potong > 8 ? potong + 1 : k; b2.push(sisa.slice(0, j)); sisa = sisa.slice(j); }
      const h = sisi + 24 * s;
      return { h, gambar: (c, y, W) => {
        const total = sisi + 40 * s + lebarTeks; const x0 = (W - total) / 2; c.save(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x0 - 10 * s, y, sisi + 20 * s, sisi + 20 * s, 18 * s); c.fill(); c.drawImage(qrC, x0, y + 10 * s, sisi, sisi);
        const tx = x0 + sisi + 40 * s; const tinggi = t1.baris.length * t1.ukuran * 1.15 + b2.length * u2 * 1.3 + 6 * s; let ty = y + 10 * s + sisi / 2 - tinggi / 2 + t1.ukuran;
        c.textAlign = 'left'; c.fillStyle = w.teks; c.font = `700 ${t1.ukuran}px "Source Sans 3"`; t1.baris.forEach((b) => { c.fillText(b, tx, ty); ty += t1.ukuran * 1.15; });
        c.font = `400 ${u2}px "Source Sans 3"`; c.fillStyle = A.rgba(w.teks, 0.8); ty += 6 * s - t1.ukuran * 0.15; b2.forEach((b) => { let t = b; while (t.length > 4 && c.measureText(t).width > lebarTeks) t = t.slice(0, -2); c.fillText(t === b ? b : t + '…', tx, ty + u2 * 0.2); ty += u2 * 1.3; });
        c.restore(); } };
    },
    daftar: (ctx, item, o) => {
      const s = o.s || 1; const lebar = o.lebar || 860; const ukuran = Math.round((o.ukuran || 32) * s); ctx.font = `400 ${ukuran}px "Source Sans 3"`;
      const blok = item.filter(Boolean).slice(0, o.maks || 5).map((t) => A.bungkus(ctx, String(t), lebar - 70 * s).slice(0, o.baris || 2)); const lh = ukuran * 1.25; const jarak = 18 * s;
      const h = blok.reduce((a, b) => a + b.length * lh + jarak, 0);
      return { h, gambar: (c, y, W) => { const x = (W - lebar) / 2; let yy = y; blok.forEach((b, i) => { c.save(); c.fillStyle = o.aksen; c.font = `700 ${ukuran}px "Source Sans 3"`; c.textAlign = 'left'; c.fillText(o.nomor ? String(i + 1) : '•', x, yy + ukuran); c.fillStyle = o.warna || '#fff'; c.font = `400 ${ukuran}px "Source Sans 3"`; b.forEach((ln, k) => c.fillText(ln, x + 60 * s, yy + ukuran + k * lh)); c.restore(); yy += b.length * lh + jarak; }); } };
    },
    // sampul + pita label di pojok kiri atas
    sampulLabel: (img, lebar, label, warna, s) => { if (!img) return label ? E.label(label, warna, s) : E.spasi(0); const h = lebar * img.height / img.width; return { h, gambar: (ctx, y, W) => { const x = (W - lebar) / 2; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 46; ctx.shadowOffsetY = 20; ctx.drawImage(img, x, y, lebar, h); ctx.restore(); if (label) P.pita(ctx, x, y, lebar, label, warna, { keluar: true }); } }; },
    angka: (teks, warna, s) => ({ h: 210 * s, gambar: (ctx, y, W) => { ctx.save(); ctx.font = `400 ${Math.round(200 * s)}px "DM Serif Display"`; ctx.fillStyle = warna; ctx.textAlign = 'center'; ctx.fillText(teks, W / 2, y + 175 * s); ctx.restore(); } })
  };
  const susun = (K, buat) => {
    const ruang = K.aman.bawah - K.aman.atas - 40; let el = []; let s = 1;
    for (s = 1.4; s >= 0.55; s -= 0.05) { el = buat(s).filter(Boolean); const total = el.reduce((a, e) => a + e.h, 0) + (el.length - 1) * 24 * s; if (total <= ruang) break; }
    const total = el.reduce((a, e) => a + e.h, 0); const sisa = Math.max(0, ruang - total); const jarak = Math.min(K.persegi ? 34 : 70, sisa / Math.max(1, el.length + 1));
    let y = K.aman.atas + Math.max(0, (sisa - jarak * (el.length - 1)) / 2);
    el.forEach((e) => { e.gambar(K.ctx, y, K.W); y += e.h + jarak; });
  };

  // ---------------- data bersama ----------------
  const kalimat = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s/).slice(0, n).join(' ');
  const pendek = (url) => String(url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  P.dataBuku = async (p, c, sampulSrc) => {
    const profil = c.profil; const url = PB.urlBuku(p, profil) || p.metadata.url_gplay || ''; const harga = Number(p.metadata.harga_jual) || 0;
    const r = PB.penulisProyek(p, c.kamus); const kontributor = []; (p.bab_penulis || []).filter((b) => !['ditolak', 'abstrak'].includes(b.status)).forEach((b) => (b.penulis_ids || []).forEach((id) => { const o = c.kamus[id]; if (o && !kontributor.includes(o)) kontributor.push(o); })); const kutipan = String(p.promosi.kutipan_teks || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
    return { p, c, profil, url, harga, sampul: await A.muat(sampulSrc), w: await P.paletBuku(p, c, sampulSrc), byline: PB.bylineSampul(p, c.kamus), penulis: PB.bookChapter(p) ? kontributor : r.penulis, editor: r.editor, kutipan, poin: p.promosi.poin || [], novel: p.lini === 'novel', qr: url ? P.qr(url) : null, judul: p.judul, sub: p.subjudul };
  };

  // ---------------- materi per buku ----------------
  const fJudul = (d) => (d.p.sampul && d.p.sampul.font_judul) || 'DM Serif Display';
  P.BUKU = {
    segera: { nama: 'Segera terbit (teaser)', buat: (d, uk) => { const K = kanvas(uk); const { ctx, W, H } = K; latar(K, d.w);
      if (d.sampul) { ctx.save(); ctx.globalAlpha = 0.35; ctx.filter = 'blur(28px)'; A.coverFit(ctx, d.sampul, -40, -40, W + 80, H + 80); ctx.restore(); ctx.fillStyle = A.rgba(d.w.latar, 0.55); ctx.fillRect(0, 0, W, H); }
      const lebarSampul = K.persegi ? 300 : K.story ? 520 : 420; const cs = d.sampul ? (() => { const c2 = document.createElement('canvas'); c2.width = d.sampul.width; c2.height = d.sampul.height; const x = c2.getContext('2d'); x.filter = 'blur(10px) saturate(1.1)'; x.drawImage(d.sampul, 0, 0); return c2; })() : null;
      const hariLagi = d.p.metadata.tanggal_terbit ? PB.selisihHari(PB.hariIni(), d.p.metadata.tanggal_terbit) : 0;
      susun(K, (s) => [E.label(hariLagi > 0 ? `Segera terbit · ${hariLagi} hari lagi` : 'Segera terbit', d.w.aksen, s), cs ? E.gambar(cs, lebarSampul * s, { miring: -0.04 }) : null, E.teks(ctx, d.judul, { s, font: fJudul(d), ukuran: 66, baris: 3, lebar: 920 }), E.teks(ctx, d.byline, { s, ukuran: 32, baris: 2, warna: A.rgba('#ffffff', 0.88) }), E.teks(ctx, 'Nantikan di Google Play Books', { s, ukuran: 30, berat: '600', warna: d.w.aksen, baris: 1 })]);
      kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); return K.c; } },
    terbit: { nama: 'Sudah terbit', buat: (d, uk) => { const K = kanvas(uk); const { ctx } = K; latar(K, d.w); const lebarSampul = K.persegi ? 330 : K.story ? 560 : 440;
      susun(K, (s) => [E.label(P.labelBuku(d.p) || 'Sudah terbit', d.w.aksen, s), E.gambar(d.sampul, lebarSampul * s), E.teks(ctx, d.judul, { s, font: fJudul(d), ukuran: 60, baris: 2, lebar: 940 }), E.teks(ctx, d.byline, { s, ukuran: 30, baris: 2, warna: A.rgba('#ffffff', 0.88) }), E.qr(ctx, d.qr, d.harga ? `${PB.rupiah(d.harga)} di Google Play Books` : 'Tersedia di Google Play Books', d.url ? 'Pindai untuk membuka · ' + pendek(d.url) : '', d.w, s)]);
      kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); return K.c; } },
    isi: { nama: 'Isi (kutipan novel / poin akademik)', buat: (d, uk) => { const K = kanvas(uk); const { ctx } = K; latar(K, d.w);
      const kecil = d.sampul ? E.gambar(d.sampul, 150, {}) : null;
      if (d.kutipan.length) susun(K, (s) => [E.teks(ctx, '“', { s, font: 'DM Serif Display', ukuran: 200, baris: 1, warna: A.rgba(d.w.aksen, 0.8), lh: 0.7 }), E.teks(ctx, d.kutipan[0], { s, font: 'Lora', miring: true, ukuran: 52, baris: K.story ? 11 : K.persegi ? 7 : 9, lebar: 900, min: 26, lh: 1.32 }), E.garis(d.w.aksen, s), kecil, E.teks(ctx, d.judul, { s, font: fJudul(d), ukuran: 34, baris: 2 }), E.qr(ctx, d.qr, 'Baca selengkapnya', d.url ? pendek(d.url) : '', d.w, s * 0.8)]);
      else susun(K, (s) => [E.label(d.novel ? 'Tentang buku ini' : 'Untuk siapa buku ini?', d.w.aksen, s), E.teks(ctx, d.judul, { s, font: fJudul(d), ukuran: 52, baris: 2 }), d.poin.length ? E.daftar(ctx, d.poin, { s, aksen: d.w.aksen, nomor: true, maks: 5, ukuran: 34 }) : E.teks(ctx, kalimat(d.p.metadata.sinopsis, 4), { s, ukuran: 34, baris: 9, lh: 1.35 }), kecil, E.qr(ctx, d.qr, d.harga ? PB.rupiah(d.harga) + ' · Google Play Books' : 'Google Play Books', d.url ? pendek(d.url) : '', d.w, s * 0.8)]);
      kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); return K.c; } }
  };
  // carousel feed 5 slide
  P.carouselBuku = (d) => {
    const slide = []; const mk = (fn) => { const K = kanvas('feed'); latar(K, d.w); fn(K); kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); slide.push(K.c); };
    mk((K) => susun(K, (s) => [E.label(d.novel ? 'Novel baru' : 'Buku baru', d.w.aksen, s), E.gambar(d.sampul, 470 * s), E.teks(K.ctx, d.judul, { s, font: fJudul(d), ukuran: 60, baris: 2 }), E.teks(K.ctx, 'Geser untuk tahu lebih banyak →', { s, ukuran: 28, warna: d.w.aksen, berat: '600', baris: 1 })]));
    mk((K) => susun(K, (s) => [E.label(d.novel ? 'Sinopsis' : 'Tentang buku', d.w.aksen, s), E.teks(K.ctx, kalimat(d.p.metadata.sinopsis, 6) || d.judul, { s, ukuran: 40, baris: 14, lh: 1.38, min: 26, lebar: 900 })]));
    const isi = d.kutipan.length ? d.kutipan[0] : ''; const bab = (() => { try { const B = root.PBTata.susunBuku(d.p, d.c.set, d.c.kamus); return B.bab.map((b) => b.judul).filter(Boolean); } catch (e) { return []; } })();
    mk((K) => susun(K, (s) => isi ? [E.teks(K.ctx, '“', { s, font: 'DM Serif Display', ukuran: 180, baris: 1, warna: A.rgba(d.w.aksen, 0.8), lh: 0.7 }), E.teks(K.ctx, isi, { s, font: 'Lora', miring: true, ukuran: 50, baris: 10, min: 26, lh: 1.32 })] : [E.label(d.poin.length ? 'Yang Anda dapatkan' : 'Isi buku', d.w.aksen, s), E.daftar(K.ctx, d.poin.length ? d.poin : bab, { s, aksen: d.w.aksen, nomor: true, maks: d.poin.length ? 5 : 8, ukuran: 32, baris: 2 })]));
    const orang = (PB.bookChapter(d.p) ? d.editor : d.penulis).slice(0, 3);
    mk((K) => susun(K, (s) => [E.label(PB.bookChapter(d.p) ? 'Editor' : orang.length > 1 ? 'Para penulis' : 'Tentang penulis', d.w.aksen, s), ...orang.map((o) => [E.teks(K.ctx, PB.namaLengkap(o), { s, font: 'DM Serif Display', ukuran: 44, baris: 2 }), E.teks(K.ctx, kalimat(o.bio, orang.length > 1 ? 1 : 3) || o.afiliasi || '', { s, ukuran: 28, baris: orang.length > 1 ? 3 : 7, warna: A.rgba('#ffffff', 0.85) })]).flat(), PB.bookChapter(d.p) ? E.teks(K.ctx, `bersama ${d.penulis.length} kontributor`, { s, ukuran: 30, warna: d.w.aksen, berat: '600', baris: 1 }) : null]));
    mk((K) => susun(K, (s) => [E.gambar(d.sampul, 300 * s), E.teks(K.ctx, d.judul, { s, font: fJudul(d), ukuran: 46, baris: 2 }), E.teks(K.ctx, d.harga ? PB.rupiah(d.harga) : 'Tersedia sekarang', { s, font: 'DM Serif Display', ukuran: 64, warna: d.w.aksen, baris: 1 }), E.teks(K.ctx, 'Google Play Books · pemesanan via WhatsApp', { s, ukuran: 30, baris: 2 }), E.qr(K.ctx, d.qr, 'Pindai untuk membeli', d.url ? pendek(d.url) : '', d.w, s)]));
    return slide;
  };
  // caption buku
  P.captionBuku = (d) => {
    const tag = (d.p.metadata.kata_kunci || []).slice(0, 5).map((k) => '#' + k.replace(/[^\p{L}\p{N}]+/gu, '')).concat([d.novel ? '#novelindonesia' : '#bukuakademik', '#ebook']).join(' ');
    const harga = d.harga ? ` (${PB.rupiah(d.harga)})` : ''; const wa = PB.waLink(d.profil.wa || d.profil.telepon, `Halo, saya ingin membeli e-book "${d.judul}".`);
    const ig = `📘 ${d.judul}${d.sub ? ': ' + d.sub : ''}\n${d.byline}\n\n${kalimat(d.p.metadata.sinopsis, 3)}\n\nTersedia di Google Play Books${harga}. Tautan ada di bio, atau pindai kode QR di gambar.\n\n${d.profil.merek}\n${tag}`;
    const waT = `*${d.judul}*${d.sub ? '\n_' + d.sub + '_' : ''}\n${d.byline}\n\n${kalimat(d.p.metadata.sinopsis, 3)}\n\n📖 Detail & cuplikan: ${d.url || '-'}${d.p.metadata.url_gplay ? `\n🛒 Google Play Books${harga}: ${d.p.metadata.url_gplay}` : ''}${wa ? `\n💬 Pesan langsung: ${wa}` : ''}\n\n${d.profil.merek}`;
    return { ig: ig.replace(/\n{3,}/g, '\n\n').trim(), wa: waT.replace(/\n{3,}/g, '\n\n').trim() };
  };

  // ---------------- undangan penulis (lini akademik / novel) ----------------
  P.dataPenerbit = async (set) => { const pr = set.profil; const t = P.temaWeb(set); const logo = await A.muat(pr.logo_putih || pr.logo); return { profil: pr, web: set.web, w: { latar: t.utama, latar2: SP.gelapkan(t.utama, 12), aksen: t.aksen, teks: '#ffffff' }, t, logo, logoPutih: !!pr.logo_putih }; };
  const urlPenulis = (pr) => (PB.urlDasar(pr) ? PB.urlDasar(pr) + 'untuk-penulis/' : pr.form_naskah || '');
  P.undangan = (d, lini, uk) => {
    const K = kanvas(uk); const { ctx } = K; const ak = lini !== 'novel'; const w = Object.assign({}, d.w, ak ? {} : { latar: d.t.novel, latar2: SP.gelapkan(d.t.novel, 12) }); latar(K, w);
    const url = urlPenulis(d.profil); const qr = url ? P.qr(url) : null; const web = d.web;
    const logo = d.logo && d.logoPutih ? E.gambar(d.logo, 150, {}) : null;
    susun(K, (s) => [logo, E.label(ak ? 'Undangan menulis' : 'Punya naskah novel?', w.aksen, s), E.teks(ctx, ak ? 'Terbitkan Buku Akademik Anda' : 'Ceritamu layak dibaca banyak orang', { s, font: 'DM Serif Display', ukuran: 76, baris: 3, lebar: 940 }), E.teks(ctx, ak ? 'Buku ajar · buku referensi · monograf · book chapter' : 'Romansa · drama keluarga · religi · dan genre lain', { s, ukuran: 30, warna: A.rgba('#ffffff', 0.85), baris: 2 }), E.garis(w.aksen, s), E.daftar(ctx, ak ? web.manfaat_akademik : web.manfaat_novel, { s, aksen: w.aksen, maks: 3, ukuran: 34 }), K.persegi ? null : E.teks(ctx, (web.langkah || []).map((x, i) => `${i + 1}. ${x}`).join('   '), { s, ukuran: 26, baris: 3, warna: A.rgba('#ffffff', 0.8), lh: 1.4 }), E.qr(ctx, qr, 'Kirim naskah Anda', url ? pendek(url) : '', w, s)]);
    kaki(K, w, d.profil.merek, PB.domain(d.profil)); return K.c;
  };
  P.captionUndangan = (d, lini) => {
    const ak = lini !== 'novel'; const pr = d.profil; const url = urlPenulis(pr); const wa = PB.waLink(pr.wa || pr.telepon, 'Halo, saya ingin informasi skema penerbitan.');
    const manfaat = (ak ? d.web.manfaat_akademik : d.web.manfaat_novel) || []; const langkah = d.web.langkah || [];
    const ig = `${ak ? '📚 Undangan menulis buku akademik' : '✍️ Punya naskah novel?'}\n\n${ak ? 'Kami membuka pengiriman naskah buku ajar, buku referensi, monograf, dan book chapter.' : 'Kami membuka pengiriman naskah novel untuk terbit digital.'}\n\n${manfaat.map((x) => '✓ ' + x).join('\n')}\n\nCara kirim: tautan di bio atau pindai kode QR.\n\n${pr.merek}\n${ak ? '#dosenmenulis #bukuajar #monograf #bookchapter' : '#penulisnovel #novelindonesia #kirimnaskah'}`;
    const waT = `*${ak ? 'Undangan Menulis Buku Akademik' : 'Kirim Naskah Novel'}* · ${pr.merek}\n\n${ak ? 'Bapak/Ibu dosen dan peneliti, kami membuka pengiriman naskah buku ajar, buku referensi, monograf, dan book chapter.' : 'Kami membuka pengiriman naskah novel untuk terbit digital.'}\n\n${manfaat.map((x) => '✅ ' + x).join('\n')}\n\nAlurnya:\n${langkah.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n📝 Panduan & formulir: ${url || '-'}${wa ? `\n💬 Tanya skema penerbitan: ${wa}` : ''}`;
    const pendekWa = `${ak ? '📚 Dosen, ingin menerbitkan buku ajar/monograf?' : '✍️ Punya naskah novel?'} Kirim naskah ke ${pr.merek}: ${url || '-'}`;
    return { ig: ig.trim(), wa: waT.trim(), status: pendekWa };
  };

  // ---------------- seri call for chapter ----------------
  P.dataCfc = async (p, c, sampulSrc) => { const d = await P.dataBuku(p, c, sampulSrc); const url = PB.urlCfc(p, c.profil) || p.cfc.form_url || ''; d.url = url; d.qr = url ? P.qr(url) : null; d.slot = PB.cfcSlot(p); d.tema = p.cfc.tema || p.judul; d.editorNama = d.editor.map(PB.namaLengkap); return d; };
  const sisaHari = (t) => (t ? PB.selisihHari(PB.hariIni(), t) : null);
  P.CFC = {
    buka: { nama: 'Pembukaan', buat: (d, uk) => { const K = kanvas(uk); const { ctx } = K; latar(K, d.w); const sub = d.slot.subtema;
      susun(K, (s) => [E.teks(ctx, 'CALL FOR CHAPTER', { s, berat: '700', ukuran: 70, baris: 1 }), E.garis(d.w.aksen, s), E.teks(ctx, 'Buku Bunga Rampai · Terbit Digital', { s, ukuran: 28, berat: '600', warna: d.w.aksen, baris: 1 }), E.teks(ctx, d.tema, { s, font: 'DM Serif Display', ukuran: 62, baris: 3, lebar: 940 }), sub.length ? E.daftar(ctx, sub.map((x) => `${x.nama}${x.kuota ? ` (${x.sisa} slot)` : ''}`), { s, aksen: d.w.aksen, maks: K.persegi ? 4 : 6, ukuran: 30, baris: 2 }) : null, d.editorNama.length ? E.teks(ctx, 'Editor: ' + d.editorNama.join(', '), { s, ukuran: 28, baris: 2, warna: A.rgba('#ffffff', 0.88) }) : null, d.p.cfc.jadwal.abstrak ? E.teks(ctx, 'Batas abstrak: ' + PB.tanggalID(d.p.cfc.jadwal.abstrak), { s, ukuran: 32, berat: '700', warna: d.w.aksen, baris: 1 }) : null, E.qr(ctx, d.qr, 'Daftar & ketentuan', d.url ? pendek(d.url) : '', d.w, s)]);
      kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); return K.c; } },
    terbuka: { nama: 'Subtema yang masih terbuka', buat: (d, uk) => { const K = kanvas(uk); const { ctx } = K; latar(K, d.w); const sub = d.slot.subtema.filter((x) => x.sisa > 0);
      const tutup = d.p.cfc.model === 'tertutup';
      susun(K, (s) => [E.label(tutup ? 'Bab yang masih tersedia' : 'Masih terbuka', d.w.aksen, s), E.teks(ctx, d.tema, { s, font: 'DM Serif Display', ukuran: 54, baris: 3 }), E.daftar(ctx, sub.map((x) => (tutup ? x.nama : `${x.nama}: sisa ${x.sisa} slot`)), { s, aksen: d.w.aksen, maks: 6, ukuran: 32, baris: 2 }), E.qr(ctx, d.qr, 'Ambil slot Anda', d.url ? pendek(d.url) : '', d.w, s)]);
      kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); return K.c; } },
    sisa: { nama: 'Sisa slot', buat: (d, uk) => { const K = kanvas(uk); const { ctx } = K; latar(K, d.w);
      susun(K, (s) => [E.label('Call for chapter', d.w.aksen, s), E.teks(ctx, 'Sisa', { s, ukuran: 44, berat: '600', baris: 1 }), E.angka(String(d.slot.sisa), d.w.aksen, s), E.teks(ctx, 'slot bab lagi', { s, ukuran: 44, berat: '600', baris: 1 }), E.teks(ctx, d.tema, { s, font: 'DM Serif Display', ukuran: 46, baris: 3 }), E.qr(ctx, d.qr, 'Daftar sekarang', d.url ? pendek(d.url) : '', d.w, s)]);
      kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); return K.c; } },
    tenggat: { nama: 'Pengingat tenggat abstrak', buat: (d, uk) => { const K = kanvas(uk); const { ctx } = K; latar(K, d.w); const n = sisaHari(d.p.cfc.jadwal.abstrak);
      const besar = n == null ? '—' : n <= 0 ? 'Hari ini' : n === 1 ? 'Besok' : `H-${n}`;
      susun(K, (s) => [E.label((d.p.cfc.perpanjangan || []).length ? 'Tenggat diperpanjang' : 'Tenggat abstrak', d.w.aksen, s), E.angka(besar, d.w.aksen, s), E.teks(ctx, d.p.cfc.jadwal.abstrak ? PB.tanggalID(d.p.cfc.jadwal.abstrak) : 'Isi tanggal batas abstrak di dashboard', { s, ukuran: 40, berat: '700', baris: 1 }), E.teks(ctx, d.tema, { s, font: 'DM Serif Display', ukuran: 48, baris: 3 }), d.slot.kuota ? E.teks(ctx, `${d.slot.sisa} dari ${d.slot.kuota} slot masih tersedia`, { s, ukuran: 30, baris: 1, warna: A.rgba('#ffffff', 0.85) }) : null, E.qr(ctx, d.qr, 'Kirim abstrak', d.url ? pendek(d.url) : '', d.w, s)]);
      kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); return K.c; } },
    kontributor: { nama: 'Pengumuman kontributor', buat: (d, uk) => { const K = kanvas(uk); const { ctx } = K; latar(K, d.w); const nama = d.penulis.map(PB.namaLengkap);
      susun(K, (s) => [E.label('Selamat kepada para kontributor', d.w.aksen, s), E.teks(ctx, d.tema, { s, font: 'DM Serif Display', ukuran: 52, baris: 3 }), E.garis(d.w.aksen, s), E.teks(ctx, nama.join(' · ') || 'Daftar kontributor diisi di tab Naskah', { s, ukuran: 30, baris: K.story ? 14 : 9, lh: 1.45, lebar: 920, min: 20 }), E.teks(ctx, 'Terima kasih atas kontribusinya. Naskah lengkap kami tunggu sesuai jadwal.', { s, ukuran: 28, baris: 2, warna: A.rgba('#ffffff', 0.85) })]);
      kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); return K.c; } },
    terbit: { nama: 'Sudah terbit + kontributor', buat: (d, uk) => { const K = kanvas(uk); const { ctx } = K; latar(K, d.w); const urlB = PB.urlBuku(d.p, d.profil) || d.p.metadata.url_gplay; const qrB = urlB ? P.qr(urlB) : null;
      susun(K, (s) => [E.label('Sudah terbit', d.w.aksen, s), E.gambar(d.sampul, (K.persegi ? 280 : 400) * s), E.teks(ctx, d.judul, { s, font: fJudul(d), ukuran: 52, baris: 2 }), E.teks(ctx, `${d.editorNama.length ? 'Editor: ' + d.editorNama.join(', ') + ' · ' : ''}${d.penulis.length} kontributor`, { s, ukuran: 28, baris: 2, warna: A.rgba('#ffffff', 0.88) }), E.qr(ctx, qrB, 'Tersedia di Google Play Books', urlB ? pendek(urlB) : '', d.w, s)]);
      kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); return K.c; } }
  };
  P.carouselCfc = (d) => {
    const sub = d.slot.subtema; const out = []; for (let i = 0; i < sub.length; i += 3) {
      const K = kanvas('feed'); latar(K, d.w); const grup = sub.slice(i, i + 3);
      susun(K, (s) => [E.label(`Subtema ${i + 1}${grup.length > 1 ? '–' + (i + grup.length) : ''}`, d.w.aksen, s), E.teks(K.ctx, d.tema, { s, ukuran: 30, berat: '600', baris: 2, warna: A.rgba('#ffffff', 0.85) }), ...grup.map((x) => [E.teks(K.ctx, x.nama, { s, font: 'DM Serif Display', ukuran: 44, baris: 2 }), x.deskripsi ? E.teks(K.ctx, x.deskripsi, { s, ukuran: 28, baris: 3, warna: A.rgba('#ffffff', 0.85) }) : null, E.teks(K.ctx, x.kuota ? `${x.sisa} dari ${x.kuota} slot tersedia` : '', { s, ukuran: 26, berat: '700', warna: d.w.aksen, baris: 1 })]).flat()]);
      kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); out.push(K.c);
    }
    return out;
  };
  P.captionCfc = (d, jenis) => {
    const c = d.p.cfc; const sub = d.slot.subtema; const tgl = c.jadwal.abstrak ? PB.tanggalID(c.jadwal.abstrak) : '-'; const wa = PB.waLink(d.profil.wa || d.profil.telepon, `Halo, saya ingin bertanya tentang call for chapter "${d.tema}".`);
    const pembuka = { buka: '📣 CALL FOR CHAPTER', terbuka: '📣 Subtema yang masih terbuka', sisa: `⏳ Sisa ${d.slot.sisa} slot`, tenggat: `⏰ Tenggat abstrak ${tgl}`, kontributor: '🎉 Pengumuman kontributor', terbit: '📘 Sudah terbit' }[jenis] || '📣 CALL FOR CHAPTER';
    const daftarSub = sub.map((x) => `• ${x.nama}${x.kuota ? ` (sisa ${x.sisa})` : ''}`).join('\n');
    if (jenis === 'kontributor' || jenis === 'terbit') { const nama = d.penulis.map(PB.namaLengkap).join(', '); const urlB = PB.urlBuku(d.p, d.profil) || d.p.metadata.url_gplay || ''; const t = `${pembuka}\n\n*${d.tema}*\n${d.editorNama.length ? 'Editor: ' + d.editorNama.join(', ') + '\n' : ''}\nKontributor: ${nama}\n${jenis === 'terbit' && urlB ? '\n📖 ' + urlB : ''}\n\n${d.profil.merek}`; return { ig: t.replace(/\*/g, '') + '\n#bookchapter #bungarampai', wa: t, status: `${pembuka}: ${d.tema}${jenis === 'terbit' && urlB ? ' ' + urlB : ''}` }; }
    const waT = `${pembuka}\n*${d.tema}*\n_Buku bunga rampai · terbit digital_\n\n${c.deskripsi ? c.deskripsi + '\n\n' : ''}Subtema:\n${daftarSub || '-'}\n\n${d.editorNama.length ? 'Editor: ' + d.editorNama.join(', ') + '\n' : ''}📅 Batas abstrak: ${tgl}${c.jadwal.naskah ? '\n📅 Batas naskah lengkap: ' + PB.tanggalID(c.jadwal.naskah) : ''}\n\n📝 Ketentuan & pendaftaran: ${d.url || '-'}${wa ? '\n💬 Tanya: ' + wa : ''}\n\n${d.profil.merek}`;
    return { ig: waT.replace(/\*/g, '').replace(/_/g, '').replace(/📝 Ketentuan & pendaftaran: .*/, '📝 Ketentuan & pendaftaran: tautan di bio') + '\n\n#callforchapter #bookchapter #dosenmenulis', wa: waT, status: `${pembuka}: ${d.tema}. Batas abstrak ${tgl}. ${d.url || ''}`.trim() };
  };

  // ---------------- label sudut & promosi buku berlabel ----------------
  // p.promosi.label: '' / 'OTOMATIS' (ikut status), salah satu D.LABEL_PROMO, 'KUSTOM' (p.promosi.label_kustom + label_warna), atau 'TANPA'
  P.labelOtomatis = (p) => { if (!PB.sudahTerbit(p)) return 'SEGERA TERBIT'; return PB.selisihHari(p.metadata.tanggal_terbit, PB.hariIni()) <= 30 ? 'BARU TERBIT' : 'TERBIT'; };
  P.labelBuku = (p) => {
    const pr = p.promosi || {}; const v = String(pr.label || '').trim();
    if (v === 'TANPA') return '';
    if (v === 'KUSTOM') { const k = String(pr.label_kustom || '').trim(); return k ? k.toUpperCase() : P.labelOtomatis(p); }
    return v && v !== 'OTOMATIS' ? v : P.labelOtomatis(p);
  };
  P.warnaLabel = (p, set) => {
    const teks = P.labelBuku(p); const pr = p.promosi || {};
    if (pr.label === 'KUSTOM' && pr.label_warna) return pr.label_warna;
    const x = (D.LABEL_PROMO || []).find((l) => l.v === teks); return x ? x.warna : P.temaWeb(set).aksen;
  };
  const hurufDi = (warna) => (SP.kontras(warna, '#ffffff') >= SP.kontras(warna, '#1b1b1b') ? '#ffffff' : '#1b1b1b');
  // Pita label di pojok kiri atas area sampul (x, y, lebar w). keluar: pita menonjol ke kiri dengan lipatan
  P.pita = (ctx, x, y, w, teks, warna, o) => {
    teks = String(teks || '').trim().toUpperCase(); if (!teks) return; o = o || {}; warna = warna || '#f2b134';
    ctx.save(); let u = Math.max(12, Math.min(64, w * 0.066)); const maks = w * 0.8; let tw = 0;
    for (; u >= 10; u -= 1) { ctx.font = `700 ${u}px "Source Sans 3"`; ctx.letterSpacing = (u * 0.12).toFixed(1) + 'px'; tw = ctx.measureText(teks).width; if (tw + u * 1.5 <= maks) break; }
    while (tw + u * 1.5 > maks && teks.length > 3) { teks = teks.slice(0, -1); tw = ctx.measureText(teks + '…').width; if (tw + u * 1.5 <= maks) { teks += '…'; break; } }
    const padX = u * 0.75; const padY = u * 0.55; const bw = tw + padX * 2; const bh = u + padY * 2; const lipat = o.keluar ? Math.max(6, u * 0.38) : 0;
    const x0 = x - lipat; const y0 = y + Math.max(8, w * 0.07);
    if (lipat) { ctx.fillStyle = SP.campur(warna, '#000000', 0.45); ctx.beginPath(); ctx.moveTo(x0, y0 + bh); ctx.lineTo(x, y0 + bh); ctx.lineTo(x, y0 + bh + lipat); ctx.closePath(); ctx.fill(); }
    ctx.shadowColor = 'rgba(0,0,0,.38)'; ctx.shadowBlur = u * 0.45; ctx.shadowOffsetY = u * 0.14; ctx.fillStyle = warna; ctx.beginPath(); const r = u * 0.22; ctx.roundRect(x0, y0, bw, bh, [0, r, r, 0]); ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.lineWidth = Math.max(1, u * 0.05); ctx.strokeStyle = hurufDi(warna) === '#ffffff' ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.22)'; ctx.stroke();
    ctx.fillStyle = hurufDi(warna); ctx.font = `700 ${u}px "Source Sans 3"`; ctx.letterSpacing = (u * 0.12).toFixed(1) + 'px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(teks, x0 + padX, y0 + bh / 2 + u * 0.05);
    ctx.restore();
  };
  // sampul dengan label tertanam (ukuran asli, lebar maks 1600 px)
  P.sampulBerlabel = (img, teks, warna) => { if (!img) return null; const k = Math.min(1, 1600 / img.width); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, c.width, c.height); P.pita(ctx, 0, 0, c.width, teks, warna, {}); return c; };
  P.mockupBerlabel = async (p, c, sampulSrc, teks, warna) => { const cv = await SP.mockup(p, c, sampulSrc); if (cv._layar && teks) { const L = cv._layar; const ctx = cv.getContext('2d'); ctx.save(); ctx.beginPath(); ctx.rect(L.x, L.y, L.w, L.h); ctx.clip(); P.pita(ctx, L.x, L.y, L.w, teks, warna, {}); ctx.restore(); } return cv; };
  const infoTersedia = (d) => (PB.sudahTerbit(d.p) ? (d.harga ? `${PB.rupiah(d.harga)} di Google Play Books` : 'Tersedia di Google Play Books') : d.p.metadata.tanggal_terbit ? `Terbit ${PB.tanggalID(d.p.metadata.tanggal_terbit)} di Google Play Books` : 'Segera di Google Play Books');
  P.kartuLabel = (d, uk) => {
    const K = kanvas(uk); const { ctx } = K; latar(K, d.w); const lebar = K.persegi ? 380 : K.story ? 620 : 500;
    susun(K, (s) => [E.sampulLabel(d.sampul, lebar * s, d.label, d.warnaLabel, s), E.teks(ctx, d.judul, { s, font: fJudul(d), ukuran: 58, baris: 2, lebar: 940 }), E.teks(ctx, d.byline, { s, ukuran: 30, baris: 2, warna: A.rgba('#ffffff', 0.88) }), E.qr(ctx, d.qr, infoTersedia(d), d.url ? 'Pindai untuk membuka · ' + pendek(d.url) : '', d.w, s)]);
    kaki(K, d.w, d.profil.merek, PB.domain(d.profil)); return K.c;
  };
  // rak beberapa buku, masing-masing dengan labelnya (maks. 6)
  P.rakLabel = (dp, daftar, uk, judulRak) => {
    const K = kanvas(uk); const { ctx } = K; latar(K, dp.w); const n = Math.min(6, daftar.length); const kolom = n <= 3 ? n : n === 4 ? 2 : 3; const barisN = Math.ceil(n / kolom);
    const urlK = PB.urlDasar(dp.profil) ? PB.urlDasar(dp.profil) + 'katalog/' : ''; const qr = urlK ? P.qr(urlK) : null;
    const grid = (s) => { const jarak = 34 * s; const lebarSel = Math.min(K.persegi ? 300 : 340, (940 - jarak * (kolom - 1)) / kolom) * (n === 1 ? 1.2 : 1) * Math.min(1, s); const tinggiSampul = lebarSel * 1.5; const uJ = Math.round(24 * Math.min(1, s) * (kolom > 2 ? 1 : 1.15)); const tinggiSel = tinggiSampul + uJ * 2.6 + 14; const h = barisN * tinggiSel + (barisN - 1) * jarak;
      return { h, gambar: (c, y, W) => {         daftar.slice(0, n).forEach((b, i) => { const kol = i % kolom; const br = Math.floor(i / kolom); const diBaris = Math.min(kolom, n - br * kolom); const x0 = (W - (diBaris * lebarSel + (diBaris - 1) * jarak)) / 2 + kol * (lebarSel + jarak); const y0 = y + br * (tinggiSel + jarak);
          let hS = tinggiSampul; let yS = y0; if (b.img) { const hA = lebarSel * b.img.height / b.img.width; hS = Math.min(hA, tinggiSampul); const wS = hS * b.img.width / b.img.height; yS = y0 + (tinggiSampul - hS); const xS = x0 + (lebarSel - wS) / 2; c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 30; c.shadowOffsetY = 14; c.drawImage(b.img, xS, yS, wS, hS); c.restore(); if (b.label) P.pita(c, xS, yS, wS, b.label, b.warna, { keluar: true }); }
          else { c.fillStyle = A.rgba('#ffffff', 0.12); c.fillRect(x0, y0, lebarSel, tinggiSampul); if (b.label) P.pita(c, x0, y0, lebarSel, b.label, b.warna, { keluar: true }); }
          c.save(); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.font = `700 ${uJ}px "Source Sans 3"`; const bj = A.bungkus(c, b.judul, lebarSel + jarak * 0.6).slice(0, 2); bj.forEach((t, k) => { let tt = t; if (k === 1 && A.bungkus(c, b.judul, lebarSel + jarak * 0.6).length > 2) tt = t.replace(/\s*\S*$/, '') + '…'; c.fillText(tt, x0 + lebarSel / 2, y0 + tinggiSampul + 14 + uJ + k * uJ * 1.2); }); c.restore(); });
      } }; };
    susun(K, (s) => [E.label(dp.profil.merek || 'Rak buku', dp.w.aksen, s), E.teks(ctx, judulRak || 'Buku pilihan untukmu', { s, font: 'DM Serif Display', ukuran: 62, baris: 2, lebar: 940 }), grid(s), qr ? E.qr(ctx, qr, 'Lihat semua buku', pendek(urlK), dp.w, s * 0.85) : E.teks(ctx, 'E-book di Google Play Books', { s, ukuran: 30, berat: '600', warna: dp.w.aksen, baris: 1 })]);
    kaki(K, dp.w, dp.profil.merek, PB.domain(dp.profil)); return K.c;
  };
  P.captionLabel = (d) => {
    const segera = !PB.sudahTerbit(d.p); const harga = d.harga ? ` (${PB.rupiah(d.harga)})` : ''; const tgl = d.p.metadata.tanggal_terbit ? PB.tanggalID(d.p.metadata.tanggal_terbit) : '';
    const tag = (d.p.metadata.kata_kunci || []).slice(0, 5).map((k) => '#' + k.replace(/[^\p{L}\p{N}]+/gu, '')).concat([d.novel ? '#novelindonesia' : '#bukuakademik', '#ebook']).join(' ');
    const wa = PB.waLink(d.profil.wa || d.profil.telepon, segera ? `Halo, saya ingin dikabari saat buku "${d.judul}" terbit.` : `Halo, saya ingin membeli e-book "${d.judul}".`);
    const ketersediaan = segera ? `Segera hadir di Google Play Books${tgl ? ', ' + tgl : ''}${harga}.` : `Tersedia di Google Play Books${harga}.`;
    const ig = `${d.label ? '🏷️ ' + d.label + '\n' : ''}📘 ${d.judul}${d.sub ? ': ' + d.sub : ''}\n${d.byline}\n\n${kalimat(d.p.metadata.sinopsis, 3)}\n\n${ketersediaan} ${segera ? 'Simpan postingan ini supaya tidak terlewat.' : 'Tautan ada di bio, atau pindai kode QR di gambar.'}\n\n${d.profil.merek}\n${tag}`;
    const waT = `${d.label ? '*' + d.label + '*\n' : ''}*${d.judul}*${d.sub ? '\n_' + d.sub + '_' : ''}\n${d.byline}\n\n${kalimat(d.p.metadata.sinopsis, 3)}\n\n${ketersediaan}\n📖 Detail: ${d.url || '-'}${!segera && d.p.metadata.url_gplay ? `\n🛒 Google Play Books: ${d.p.metadata.url_gplay}` : ''}${wa ? `\n💬 ${segera ? 'Minta dikabari' : 'Pesan langsung'}: ${wa}` : ''}\n\n${d.profil.merek}`;
    const status = `${d.label ? d.label + ': ' : ''}${d.judul}. ${ketersediaan} ${d.url || ''}`.trim();
    return { ig: ig.replace(/\n{3,}/g, '\n\n').trim(), wa: waT.replace(/\n{3,}/g, '\n\n').trim(), status };
  };
  P.captionRak = (dp, daftar, judulRak) => {
    const pr = dp.profil; const urlK = PB.urlDasar(pr) ? PB.urlDasar(pr) + 'katalog/' : '';
    const ig = `📚 ${judulRak || 'Buku pilihan untukmu'}\n\n${daftar.map((b) => `• ${b.judul}${b.byline ? ' · ' + b.byline : ''}${b.label ? ` [${b.label}]` : ''}`).join('\n')}\n\nE-book di Google Play Books. Katalog lengkap: tautan di bio.\n\n${pr.merek}\n#ebook #bukudigital #novelindonesia #bukuakademik`;
    const waT = `*${judulRak || 'Buku pilihan untukmu'}* · ${pr.merek}\n\n${daftar.map((b) => `*${b.judul}*${b.label ? ` (${b.label})` : ''}\n${b.byline || ''}${b.url ? '\n' + b.url : ''}`).join('\n\n')}\n\n${urlK ? '📚 Katalog lengkap: ' + urlK : ''}`;
    const status = `📚 ${judulRak || 'Buku pilihan untukmu'}: ${daftar.map((b) => b.judul + (b.label ? ` (${b.label})` : '')).join(', ')}. ${urlK}`.trim();
    return { ig: ig.trim(), wa: waT.replace(/\n{3,}/g, '\n\n').trim(), status };
  };

  // ---------------- paket ZIP ----------------
  P.teksCaption = (judul, cap) => `${judul}\n${'='.repeat(Math.min(60, judul.length))}\n\n--- INSTAGRAM (feed/carousel) ---\n${cap.ig}\n\n--- WHATSAPP (grup/pribadi) ---\n${cap.wa}\n${cap.status ? `\n--- STATUS WA / STORY (singkat) ---\n${cap.status}\n` : ''}`;
  P.zip = async (berkas, captionTeks, petunjuk) => {
    const zip = new root.JSZip(); for (const b of berkas) zip.file(b.nama, await SP.keBlob(b.c, 'image/jpeg', 0.9));
    zip.file('caption.txt', captionTeks); zip.file('BACA.txt', petunjuk || 'feed/  : unggah ke feed Instagram (4:5). Carousel: unggah berurutan.\nstory/ : story Instagram dan status WhatsApp (9:16).\nwa/    : grup WhatsApp (1:1).\nSetiap gambar memuat kode QR karena tautan di story dan status tidak bisa diklik.\n');
    return zip.generateAsync({ type: 'blob' });
  };

  root.PBPromo = P;
})(window);
