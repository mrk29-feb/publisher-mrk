/* ==========================================================================
   PUBLISHER STUDIO MRK: FLYER
   Flyer bergaya penerbit (navy & emas, latar krem, banyak ruang kosong).
   Jenis flyer berupa templat:
     - perintis : promosi layanan. Paket & harga diambil langsung dari
                  Website → Layanan Penerbitan (hanya layanan yang menyala),
                  harga promo + harga normal dicoret bila promo aktif.
     - bebas    : judul, teks, hingga 4 poin, satu gambar, QR ke tautan apa pun.
   Jenis berikutnya (buku baru terbit, call for chapter) cukup ditambahkan
   di F.JENIS dan fungsi blok di bawah.
   Tiga ukuran: feed IG 4:5, story IG / status WA 9:16, A4 (PDF).
   QR dibuat di peramban (js/vendor/qrcode.js), tanpa layanan luar.
   Aturan kata: flyer tidak memakai kata "ISBN" (Perpusnas 11/2025 Pasal 5).
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const F = {};
  const LY = () => root.PBLayanan;
  const n = (v) => Number(v) || 0;
  const SERIF = '"DM Serif Display", "Lora", Georgia, serif';
  const SANS = '"Source Sans 3", "Segoe UI", Arial, sans-serif';

  F.UKURAN = {
    feed: { w: 1080, h: 1350, nama: 'Feed Instagram', ket: '1080 × 1350 px' },
    story: { w: 1080, h: 1920, nama: 'Story IG / Status WA', ket: '1080 × 1920 px' },
    a4: { w: 1654, h: 2339, nama: 'A4 cetak', ket: 'PDF 210 × 297 mm' }
  };
  F.JENIS = {
    perintis: { nama: 'Promosi layanan', ket: 'Paket dan harga diambil otomatis dari Layanan Penerbitan.' },
    bebas: { nama: 'Flyer Bebas', ket: 'Judul, teks, poin, gambar, dan QR ke tautan pilihan Anda.' }
  };
  F.SEGERA = ['Buku baru terbit', 'Call for chapter'];
  F.VERSI = { akademik: { lini: 'akademik', nama: 'Akademik' }, fiksi: { lini: 'novel', nama: 'Fiksi' } };
  F.MAKS_POIN = 4;

  // ---------------- data ----------------
  F.bawaan = (jenis, versi) => {
    const d = { id: PB.id('fl'), jenis: jenis || 'bebas', versi: versi || '', nama: '', label: '', judul: '', sub: '', teks: '', poin: [], gambar: '', paket: [], catatan: '', qr_url: '', qr_teks: 'Lihat paket lengkap', web: false, web_judul: '', web_teks: '', tanggal: PB.hariIni(), slug: '', dibuat: new Date().toISOString() };
    if (d.jenis === 'perintis') {
      d.versi = versi === 'fiksi' ? 'fiksi' : 'akademik';
      if (d.versi === 'fiksi') Object.assign(d, { nama: 'Layanan · Fiksi', label: 'Untuk penulis cerita', judul: 'Terbitkan ceritamu secara digital', sub: 'Novel, cerpen, dan puisi: ditata rapi, nyaman dibaca di ponsel, dan terbit di Google Play Books.' });
      else Object.assign(d, { nama: 'Layanan · Akademik', label: 'Untuk dosen dan peneliti', judul: 'Terbitkan buku Anda secara digital', sub: 'Buku ajar, buku referensi, monograf, dan book chapter: rapi, mudah dikutip, dan terbit di Google Play Books.' });
      d.catatan = 'Semua paket untuk buku digital (e-book).';
      d.web_teks = d.versi === 'fiksi' ? 'Paket penerbitan digital untuk novel, cerpen, dan puisi.' : 'Paket penerbitan digital untuk buku ajar, buku referensi, monograf, dan book chapter.';
    } else Object.assign(d, { jenis: 'bebas', nama: 'Flyer Bebas', judul: 'Judul flyer', teks: 'Tulis pesan singkat di sini.', qr_teks: 'Pindai untuk info lengkap' });
    return d;
  };
  // isi awal: dua flyer layanan (Akademik & Fiksi). true bila ada yang diubah.
  F.siapkan = (set) => {
    if (set.flyer && Array.isArray(set.flyer.items)) { let ubah = false; set.flyer.items.forEach((it) => { if (!Array.isArray(it.poin)) { it.poin = []; ubah = true; } if (!Array.isArray(it.paket)) { it.paket = []; ubah = true; } }); return ubah; }
    set.flyer = { versi: 1, items: [F.bawaan('perintis', 'akademik'), F.bawaan('perintis', 'fiksi')] };
    return true;
  };
  F.cari = (set, id) => ((set.flyer && set.flyer.items) || []).find((x) => x.id === id);
  F.namaTampil = (it) => it.nama || it.judul || 'Flyer';
  F.slug = (it) => it.slug || (PB.slug(it.web_judul || it.judul || 'kabar') + '-' + String(it.id || '').slice(-4).toLowerCase());

  // ---------------- tautan ----------------
  F.urlLayanan = (set) => { const d = PB.urlDasar(set.profil || {}); return d && !/contoh\.id\/$/.test(d) ? d + 'layanan/' : ''; };
  F.urlQr = (it, set) => { const u = String(it.qr_url || '').trim(); if (u) return /^https?:\/\//i.test(u) ? u : 'https://' + u.replace(/^\/+/, ''); return it.jenis === 'perintis' ? F.urlLayanan(set) : ''; };
  F.urlPendek = (u) => String(u || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  F.waTampil = (pr) => String((pr && (pr.wa || pr.telepon)) || '').trim();

  // ---------------- promo & paket (dari Layanan Penerbitan) ----------------
  F.promo = (set, kini) => {
    const L = LY(); const pm = (set.layanan && set.layanan.promo) || {};
    if (!L) return { aktif: false, alasan: 'modul layanan tidak dimuat', data: pm };
    const st = L.statusPromo(pm, kini);
    if (!st.tampil) return { aktif: false, alasan: st.alasan, data: pm, st };
    if (L.adaIsbn([pm.nama, pm.teks].join(' '))) return { aktif: false, alasan: 'teks promo menyebut ISBN', data: pm, st };
    let baris = `Hemat ${st.persen}%` + (st.kuota ? ` untuk ${st.kuota} penulis pertama` : '');
    if (pm.sampai) baris += `, sampai ${PB.tanggalID(pm.sampai)}`;
    if (st.kuota && st.terpakai > 0) baris += ` (tersisa ${st.sisa})`;
    return { aktif: true, nama: String(pm.nama || 'Promo').trim(), persen: st.persen, baris, data: pm, st };
  };
  // layanan yang boleh dipakai di flyer (menyala & tanpa kata ISBN)
  F.layananTersedia = (set) => (LY() ? LY().tampil(set).items : []);
  F.paketDipilih = (it, set) => {
    const semua = F.layananTersedia(set);
    if (it.paket && it.paket.length) return it.paket.map((id) => semua.find((x) => x.id === id)).filter(Boolean).slice(0, 4);
    const lini = (F.VERSI[it.versi] || F.VERSI.akademik).lini;
    const out = semua.filter((x) => x.lini === lini);
    semua.filter((x) => !x.lini).forEach((x) => { if (out.length < 3) out.push(x); });
    return out.slice(0, 4);
  };
  F.barisPaket = (it, set, kini) => {
    const pr = F.promo(set, kini); const L = LY();
    return F.paketDipilih(it, set).map((x) => {
      const ikut = pr.aktif && x.promo !== false; const sat = x.satuan || 'judul';
      const harga = ikut ? L.hargaPromo(x.harga, pr.data) : n(x.harga);
      const bag = [];
      if (sat !== 'judul') bag.push(n(x.hal_maks) ? `maks. ${n(x.hal_maks)} halaman per ${sat}` : `per ${sat}`);
      else if (n(x.hal_termasuk)) bag.push(`${String(x.kata_termasuk || 'hingga').replace(/^termasuk\s+/i, '').trim()} ${n(x.hal_termasuk)} halaman`);
      if (n(x.harga_pertama)) bag.push(`bab 1 ${PB.rupiah(ikut ? L.hargaPromo(x.harga_pertama, pr.data) : n(x.harga_pertama))}`);
      let ket = bag.join(' · '); ket = ket ? ket[0].toUpperCase() + ket.slice(1) : '';
      return { id: x.id, nama: x.nama, ket, harga, normal: ikut && harga < n(x.harga) ? n(x.harga) : 0, satuan: sat === 'judul' ? '' : sat };
    });
  };

  // ---------------- pemeriksaan ----------------
  F.teksSemua = (it) => [it.label, it.judul, it.sub, it.teks, it.catatan, it.qr_teks, it.web_judul, it.web_teks].concat(it.poin || []).join(' \n ');
  F.adaIsbn = (it) => { const L = LY(); return L ? L.adaIsbn(F.teksSemua(it)) : /\bisbn\b/i.test(F.teksSemua(it)); };
  F.periksa = (it, set, kini) => {
    const w = []; const pr = set.profil || {};
    if (F.adaIsbn(it)) w.push('Teks flyer menyebut ISBN. Hapus kata itu (Perpusnas 11/2025 Pasal 5); flyer ini juga tidak ditampilkan di website selama kata itu ada.');
    if (!String(it.judul || '').trim()) w.push('Judul flyer masih kosong.');
    if (it.jenis === 'perintis') {
      const p = F.promo(set, kini); const pm = p.data || {};
      if (!p.aktif) w.push(`${pm.nama || 'Promo'} tidak tampil (${p.alasan}), jadi flyer memakai harga normal tanpa label promo.`);
      const paket = F.paketDipilih(it, set); if (!paket.length) w.push('Belum ada layanan yang menyala di Website → Layanan Penerbitan, jadi daftar paket kosong.');
      if ((it.paket || []).length && paket.length < it.paket.length) w.push('Sebagian paket yang dicentang sudah dimatikan di Layanan Penerbitan dan tidak ikut tampil.');
      if (!it.qr_url && !F.urlLayanan(set)) w.push('Domain website belum diisi di Profil, jadi QR ke laman Layanan Penerbitan belum bisa dibuat.');
      else if (!it.qr_url && LY() && !LY().tampil(set).laman) w.push('Laman Layanan Penerbitan sedang dimatikan, padahal QR mengarah ke sana. Nyalakan lagi di Website → Layanan Penerbitan, atau isi tautan QR sendiri.');
    }
    if (it.jenis === 'bebas' && !String(it.qr_url || '').trim()) w.push('Tautan QR kosong, jadi flyer ini tanpa kode QR. Isi tautan bila ingin pembaca bisa memindai.');
    if ((it.poin || []).length > F.MAKS_POIN) w.push(`Poin lebih dari ${F.MAKS_POIN}; hanya ${F.MAKS_POIN} poin pertama yang dipakai.`);
    if (!F.waTampil(pr)) w.push('Nomor WhatsApp penerbit belum diisi di Profil, jadi nomor tidak muncul di flyer.');
    return w;
  };

  // ---------------- caption ----------------
  F.caption = (it, set, kini) => {
    const pr = set.profil || {}; const url = F.urlQr(it, set); const bar = [];
    bar.push(it.judul); if (it.sub) bar.push(it.sub); if (it.teks) bar.push(it.teks);
    if (it.jenis === 'perintis') {
      const p = F.promo(set, kini); if (p.aktif) bar.push('', `${p.nama}: ${p.baris}.`); else bar.push('');
      F.barisPaket(it, set, kini).forEach((x) => bar.push(`• ${x.nama}: ${PB.rupiah(x.harga)}${x.satuan ? ' per ' + x.satuan : ''}${x.normal ? ` (normal ${PB.rupiah(x.normal)})` : ''}`));
      if (it.catatan) bar.push(it.catatan);
    } else (it.poin || []).slice(0, F.MAKS_POIN).forEach((x, i) => { if (i === 0) bar.push(''); bar.push('• ' + x); });
    bar.push('');
    if (url) bar.push(`${it.qr_teks || 'Info lengkap'}: ${url}`);
    if (F.waTampil(pr)) bar.push(`WhatsApp: ${F.waTampil(pr)}`);
    return bar.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  };

  // ---------------- alat gambar ----------------
  const bulat = (ctx, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  const bungkus = (ctx, t, lebar) => {
    const out = []; String(t || '').split('\n').forEach((par) => { const kata = par.split(/\s+/).filter(Boolean); let kini = ''; kata.forEach((k) => { const coba = kini ? kini + ' ' + k : k; if (ctx.measureText(coba).width > lebar && kini) { out.push(kini); kini = k; } else kini = coba; }); if (kini) out.push(kini); }); return out;
  };
  const potong = (ctx, baris, maks, lebar) => { if (baris.length <= maks) return baris; const b = baris.slice(0, maks); let akhir = b[maks - 1]; while (akhir && ctx.measureText(akhir + '…').width > lebar) akhir = akhir.replace(/\s*\S+$/, ''); b[maks - 1] = (akhir || b[maks - 1]) + '…'; return b; };
  const pas = (ctx, t, fontFn, lebar, awal, maks, min) => { for (let u = awal; u >= min; u -= 2) { ctx.font = fontFn(u); const b = bungkus(ctx, t, lebar); if (b.length <= maks && b.every((x) => ctx.measureText(x).width <= lebar)) return { ukuran: u, baris: b }; } ctx.font = fontFn(min); return { ukuran: min, baris: potong(ctx, bungkus(ctx, t, lebar), maks, lebar) }; };
  const lebarSpasi = (ctx, t, sp) => { let w = 0; for (const ch of t) w += ctx.measureText(ch).width + sp; return Math.max(0, w - sp); };
  const tulisSpasi = (ctx, t, x, y, sp) => { for (const ch of t) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + sp; } };
  const keRgb = (hex) => { const m = String(hex || '').replace('#', ''); const v = m.length === 3 ? m.split('').map((c) => c + c).join('') : m; return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) || 0); };
  const gelap = (hex, f) => '#' + keRgb(hex).map((c) => Math.round(c * f).toString(16).padStart(2, '0')).join('');
  const rgba = (hex, a) => { const [r, g, b] = keRgb(hex); return `rgba(${r},${g},${b},${a})`; };

  F.warna = (set) => {
    const P = root.PBPromo; const t = P && P.temaWeb ? P.temaWeb(set) : { utama: '#1f3a5f', aksen: '#c8a24a', latar: '#faf6ee', tinta: '#1d2230' };
    return { utama: t.utama || '#1f3a5f', aksen: t.aksen || '#c8a24a', emasTua: gelap(t.aksen || '#c8a24a', 0.66), latar: t.latar || '#faf6ee', tinta: t.tinta || '#1d2230', redup: '#5a6070', garis: '#e6dcc6', kartu: '#ffffff', coret: '#8d919c' };
  };

  // QR digambar ke kanvas kecil (modul bulat px) lalu ditempel tanpa penghalusan
  const gambarQr = (env, ctx, teks, x, y, sisi) => {
    const Q = root.qrcode; if (!Q) return false;
    const q = Q(0, 'M'); if (Q.stringToBytesFuncs && Q.stringToBytesFuncs['UTF-8']) Q.stringToBytes = Q.stringToBytesFuncs['UTF-8'];
    q.addData(String(teks)); q.make(); const m = q.getModuleCount(); const tepi = 3; const px = 10; const c = env.kanvas((m + tepi * 2) * px, (m + tepi * 2) * px); const k = c.getContext('2d');
    k.fillStyle = '#ffffff'; k.fillRect(0, 0, c.width, c.height); k.fillStyle = '#111111';
    for (let r = 0; r < m; r++) for (let j = 0; j < m; j++) if (q.isDark(r, j)) k.fillRect((j + tepi) * px, (r + tepi) * px, px, px);
    ctx.save(); ctx.fillStyle = '#ffffff'; bulat(ctx, x, y, sisi, sisi, sisi * 0.07); ctx.fill(); ctx.imageSmoothingEnabled = false; const pd = sisi * 0.04; ctx.drawImage(c, x + pd, y + pd, sisi - pd * 2, sisi - pd * 2); ctx.restore(); return true;
  };

  F.envPeramban = () => ({
    kanvas: (w, h) => { const c = root.document.createElement('canvas'); c.width = w; c.height = h; return c; },
    muat: (src) => root.PBSampul._alat.muat(src),
    siapkanFont: () => (root.PBSampul && root.PBSampul.siapkanFont ? root.PBSampul.siapkanFont() : null)
  });

  // ---------------- menggambar flyer ----------------
  // it: flyer, set: S.set, uk: feed|story|a4, env: {kanvas, muat, siapkanFont}. Hasil: kanvas (c.penuh = true bila isi terlalu panjang)
  F.gambar = async (it, set, uk, env, kini) => {
    env = env || F.envPeramban(); if (env.siapkanFont) await env.siapkanFont();
    const u = F.UKURAN[uk] || F.UKURAN.feed; const c = env.kanvas(u.w, u.h); const ctx = c.getContext('2d');
    const s = u.w / 1080; const W = 1080; const H = u.h / s; ctx.scale(s, s); ctx.textBaseline = 'top';
    const story = uk === 'story'; const a4 = uk === 'a4'; const w = F.warna(set); const pr = set.profil || {};
    const M = 84; const LW = W - M * 2;
    const logo = await env.muat(pr.logo || ''); const gbr = it.jenis === 'bebas' && it.gambar ? await env.muat(it.gambar) : null;

    // latar
    ctx.fillStyle = w.latar; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = w.aksen; ctx.beginPath(); ctx.arc(W + 40, -60, 330, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    // kepala: logo (atau nama merek)
    const atas = story ? 250 : a4 ? 96 : 76; let yIsi;
    if (logo) { const lh = story ? 74 : 64; const lw = Math.min(380, logo.width * lh / logo.height); const lh2 = lw * logo.height / logo.width; ctx.drawImage(logo, M, atas, lw, lh2); yIsi = atas + lh2; }
    else { ctx.font = `400 40px ${SERIF}`; ctx.fillStyle = w.utama; ctx.fillText(pr.merek || '', M, atas); yIsi = atas + 46; }

    // pita bawah (QR + ajakan)
    const url = F.urlQr(it, set); const wa = F.waTampil(pr);
    const bawahAman = story ? 190 : 0; const pad = story ? 50 : a4 ? 56 : 42; const sisiQr = url ? (story ? 214 : a4 ? 196 : 172) : 0;
    const tinggiTeksPita = url ? sisiQr : (wa ? 128 : 92); const tinggiPita = tinggiTeksPita + pad * 2; const yPita = H - bawahAman - tinggiPita;
    ctx.fillStyle = w.utama; ctx.fillRect(0, yPita, W, H - yPita); ctx.fillStyle = w.aksen; ctx.fillRect(0, yPita, W, 6);
    {
      const xT = url ? M + sisiQr + 40 : M; const lebarT = W - M - xT; const baris = [];
      if (url) {
        baris.push({ t: it.qr_teks || 'Info lengkap', f: (u2) => `600 ${u2}px ${SANS}`, u: 30, warna: '#ffffff', jarak: 0 });
        baris.push({ t: F.urlPendek(url), f: (u2) => `700 ${u2}px ${SANS}`, u: 33, warna: w.aksen, jarak: 8 });
      } else {
        baris.push({ t: pr.merek || '', f: (u2) => `400 ${u2}px ${SERIF}`, u: 40, warna: '#ffffff', jarak: 0 });
        const dom = PB.domain(pr); if (dom && !/contoh\.id$/.test(dom)) baris.push({ t: dom, f: (u2) => `700 ${u2}px ${SANS}`, u: 30, warna: w.aksen, jarak: 8 });
      }
      if (wa) baris.push({ t: `WhatsApp ${wa}`, f: (u2) => `400 ${u2}px ${SANS}`, u: 24, warna: 'rgba(255,255,255,.78)', jarak: 14 });
      const siap = baris.map((b) => { const r = pas(ctx, b.t, b.f, lebarT, b.u, 2, Math.round(b.u * 0.7)); return Object.assign(b, { r, h: r.baris.length * r.ukuran * 1.22 }); });
      const total = siap.reduce((a, b) => a + b.h + b.jarak, 0); let y = yPita + pad + (tinggiTeksPita - total) / 2;
      siap.forEach((b) => { y += b.jarak; ctx.font = b.f(b.r.ukuran); ctx.fillStyle = b.warna; b.r.baris.forEach((t, i) => ctx.fillText(t, xT, y + i * b.r.ukuran * 1.22)); y += b.h; });
      if (url) gambarQr(env, ctx, url, M, yPita + pad, sisiQr);
    }

    // isi tengah: blok mengalir, mengecil bila tidak muat, ruang lebih dibagi ke jarak antarblok
    const blok = [];
    const B = (jarak, buat) => blok.push({ jarak, buat });
    if (it.label) B(story ? 70 : 54, (k) => { const uk2 = 22 * k; ctx.font = `700 ${uk2}px ${SANS}`; return { h: uk2 * 1.2, draw: (y) => { ctx.font = `700 ${uk2}px ${SANS}`; ctx.fillStyle = w.emasTua; tulisSpasi(ctx, String(it.label).toUpperCase(), M, y, uk2 * 0.16); } }; });
    B(it.label ? 18 : (story ? 70 : 54), (k) => {
      const r = pas(ctx, it.judul || '', (u2) => `400 ${u2}px ${SERIF}`, LW, Math.round((story ? 96 : 86) * k), 3, Math.round(50 * k)); const lh = r.ukuran * 1.1;
      return { h: r.baris.length * lh + 34 * k, draw: (y) => { ctx.font = `400 ${r.ukuran}px ${SERIF}`; ctx.fillStyle = w.utama; r.baris.forEach((t, i) => ctx.fillText(t, M - 2, y + i * lh)); ctx.fillStyle = w.aksen; ctx.fillRect(M, y + r.baris.length * lh + 26 * k, 72 * k, 5 * k); } };
    });
    const paragraf = (teks, uk0, maks, warna, berat) => (k) => {
      const ukr = uk0 * k; ctx.font = `${berat || 400} ${ukr}px ${SANS}`; const b = potong(ctx, bungkus(ctx, teks, LW), maks, LW); const lh = ukr * 1.38;
      return { h: b.length * lh, draw: (y) => { ctx.font = `${berat || 400} ${ukr}px ${SANS}`; ctx.fillStyle = warna; b.forEach((t, i) => ctx.fillText(t, M, y + i * lh)); } };
    };
    if (it.sub) B(24, paragraf(it.sub, 31, 4, w.redup));

    if (it.jenis === 'perintis') {
      const p = F.promo(set, kini); const paket = F.barisPaket(it, set, kini);
      if (p.aktif) B(36, (k) => {
        const uk2 = 19 * k; const sp = uk2 * 0.14; ctx.font = `700 ${uk2}px ${SANS}`; const lt = lebarSpasi(ctx, p.nama.toUpperCase(), sp); const pw = lt + 36 * k; const ph = 40 * k;
        const uk3 = 25 * k; ctx.font = `600 ${uk3}px ${SANS}`; const sebaris = pw + 18 * k + ctx.measureText(p.baris).width <= LW; const b3 = sebaris ? [p.baris] : potong(ctx, bungkus(ctx, p.baris, LW), 2, LW);
        const h = sebaris ? ph : ph + 12 * k + b3.length * uk3 * 1.3;
        return { h, draw: (y) => {
          ctx.fillStyle = w.aksen; bulat(ctx, M, y, pw, ph, ph / 2); ctx.fill(); ctx.font = `700 ${uk2}px ${SANS}`; ctx.fillStyle = w.utama; tulisSpasi(ctx, p.nama.toUpperCase(), M + 18 * k, y + (ph - uk2) / 2 + 1 * k, sp);
          ctx.font = `600 ${uk3}px ${SANS}`; ctx.fillStyle = w.tinta;
          if (sebaris) ctx.fillText(p.baris, M + pw + 18 * k, y + (ph - uk3) / 2); else b3.forEach((t, i) => ctx.fillText(t, M, y + ph + 12 * k + i * uk3 * 1.3));
        } };
      });
      if (paket.length) B(p.aktif ? 26 : 36, (k) => {
        const px = 34 * k; const py = 24 * k; const rw = 262 * k; const lw = LW - px * 2 - rw - 22 * k;
        const baris = paket.map((x) => {
          const un = 30 * k; ctx.font = `600 ${un}px ${SANS}`; const bn = potong(ctx, bungkus(ctx, x.nama, lw), 2, lw);
          const uk2 = 22 * k; ctx.font = `400 ${uk2}px ${SANS}`; const bk = x.ket ? potong(ctx, bungkus(ctx, x.ket, lw), 2, lw) : [];
          const hk = bn.length * un * 1.2 + (bk.length ? 6 * k + bk.length * uk2 * 1.35 : 0);
          const uh = 40 * k; const hk2 = (x.normal ? 22 * k * 1.3 + 2 * k : 0) + uh * 1.12;
          return { x, bn, bk, un, uk2, uh, hKiri: hk, hKanan: hk2, h: Math.max(hk, hk2) + py * 2 };
        });
        const h = baris.reduce((a, b) => a + b.h, 0) + 8 * k;
        return { h, draw: (y) => {
          ctx.save(); ctx.shadowColor = rgba(w.utama, 0.09); ctx.shadowBlur = 36 * k; ctx.shadowOffsetY = 10 * k; ctx.fillStyle = w.kartu; bulat(ctx, M, y, LW, h, 22 * k); ctx.fill(); ctx.restore();
          ctx.strokeStyle = w.garis; ctx.lineWidth = 2; bulat(ctx, M, y, LW, h, 22 * k); ctx.stroke();
          let yy = y + 4 * k; const xr = M + LW - px;
          baris.forEach((b, i) => {
            if (i) { ctx.fillStyle = w.garis; ctx.fillRect(M + px, yy, LW - px * 2, 1.5); }
            let yk = yy + (b.h - b.hKiri) / 2; ctx.font = `600 ${b.un}px ${SANS}`; ctx.fillStyle = w.tinta; b.bn.forEach((t) => { ctx.fillText(t, M + px, yk); yk += b.un * 1.2; });
            if (b.bk.length) { yk += 6 * k; ctx.font = `400 ${b.uk2}px ${SANS}`; ctx.fillStyle = w.redup; b.bk.forEach((t) => { ctx.fillText(t, M + px, yk); yk += b.uk2 * 1.35; }); }
            let yr = yy + (b.h - b.hKanan) / 2; ctx.textAlign = 'right';
            if (b.x.normal) { const uc = 22 * k; ctx.font = `400 ${uc}px ${SANS}`; ctx.fillStyle = w.coret; const tc = PB.rupiah(b.x.normal); ctx.fillText(tc, xr, yr); const lc = ctx.measureText(tc).width; ctx.fillRect(xr - lc - 2, yr + uc * 0.55, lc + 4, Math.max(1.5, 2 * k)); yr += uc * 1.3 + 2 * k; }
            let xh = xr; if (b.x.satuan) { const us = 22 * k; ctx.font = `400 ${us}px ${SANS}`; ctx.fillStyle = w.redup; const ts = '/' + b.x.satuan; ctx.fillText(ts, xr, yr + b.uh * 0.98 - us * 1.02); xh = xr - ctx.measureText(ts).width - 4 * k; }
            ctx.font = `400 ${b.uh}px ${SERIF}`; ctx.fillStyle = w.utama; ctx.fillText(PB.rupiah(b.x.harga), xh, yr); ctx.textAlign = 'left';
            yy += b.h;
          });
        } };
      });
      if (it.catatan) B(18, paragraf(it.catatan, 21, 2, w.redup));
    } else {
      if (gbr) B(30, (k) => {
        const ia = gbr.height / gbr.width; const maksH = (story ? 640 : a4 ? 520 : 420) * k; let gw = LW, gh = LW * ia; if (gh > maksH) { gh = maksH; gw = gh / ia; }
        return { h: gh, draw: (y) => { ctx.save(); bulat(ctx, M, y, gw, gh, 18 * k); ctx.clip(); ctx.drawImage(gbr, M, y, gw, gh); ctx.restore(); } };
      });
      if (it.teks) B(28, paragraf(it.teks, 31, 7, w.tinta));
      const poin = (it.poin || []).map((x) => String(x || '').trim()).filter(Boolean).slice(0, F.MAKS_POIN);
      if (poin.length) B(26, (k) => {
        const up = 28 * k; ctx.font = `600 ${up}px ${SANS}`; const lw = LW - 34 * k; const isi = poin.map((t) => potong(ctx, bungkus(ctx, t, lw), 2, lw)); const lh = up * 1.3; const sela = 16 * k;
        const h = isi.reduce((a, b) => a + b.length * lh, 0) + sela * (isi.length - 1);
        return { h, draw: (y) => { isi.forEach((b) => { ctx.fillStyle = w.aksen; ctx.beginPath(); ctx.arc(M + 8 * k, y + up * 0.62, 7 * k, 0, Math.PI * 2); ctx.fill(); ctx.font = `600 ${up}px ${SANS}`; ctx.fillStyle = w.tinta; b.forEach((t, i) => ctx.fillText(t, M + 34 * k, y + i * lh)); y += b.length * lh + sela; }); } };
      });
    }

    const y0 = yIsi; const y1 = yPita - (story ? 70 : a4 ? 80 : 50); const ruang = y1 - y0;
    let k = 1; let jadi = [];
    for (k = 1; k >= 0.6; k = Math.round((k - 0.04) * 100) / 100) { jadi = blok.map((b) => Object.assign({ jarak: b.jarak * k }, b.buat(k))); const tot = jadi.reduce((a, b) => a + b.h + b.jarak, 0); if (tot <= ruang) break; }
    const tot = jadi.reduce((a, b) => a + b.h + b.jarak, 0); c.penuh = tot > ruang + 1;
    const sisa = Math.max(0, ruang - tot); const sJarak = jadi.reduce((a, b) => a + b.jarak, 0);
    const g = sJarak ? Math.min(story ? 2.2 : 1.8, 1 + sisa * 0.8 / sJarak) : 1; const pakai = (g - 1) * sJarak;
    let y = y0 + (sisa - pakai) * 0.35;
    jadi.forEach((b) => { y += b.jarak * g; b.draw(y); y += b.h; });
    return c;
  };

  // ---------------- ekspor ----------------
  const keBlob = (c, tipe, q) => new Promise((res) => c.toBlob(res, tipe || 'image/jpeg', q || 0.92));
  F.jpg = async (it, set, uk, env) => keBlob(await F.gambar(it, set, uk, env), 'image/jpeg', 0.92);
  const pdfLib = async () => root.PDFLib || (root.PBU && root.PBU.muatPdfLib ? await root.PBU.muatPdfLib() : null);
  F.pdf = async (it, set, env) => {
    const lib = await pdfLib(); if (!lib) throw new Error('Pustaka PDF belum termuat. Muat ulang halaman lalu coba lagi.');
    const c = await F.gambar(it, set, 'a4', env); const jpg = c.toDataURL('image/jpeg', 0.93);
    const doc = await lib.PDFDocument.create(); doc.setTitle(it.judul || 'Flyer'); doc.setAuthor((set.profil && set.profil.merek) || ''); doc.setCreator('Publisher Studio MRK');
    const img = await doc.embedJpg(jpg); const pg = doc.addPage([595.28, 841.89]); pg.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
    return new Blob([await doc.save()], { type: 'application/pdf' });
  };
  F.namaBerkas = (it) => PB.slug(it.judul || it.nama || 'flyer');
  F.zip = async (it, set) => {
    const zip = new root.JSZip(); const nm = F.namaBerkas(it);
    zip.file(`${nm}-feed.jpg`, await F.jpg(it, set, 'feed')); zip.file(`${nm}-story.jpg`, await F.jpg(it, set, 'story')); zip.file(`${nm}-a4.pdf`, await F.pdf(it, set));
    zip.file('caption.txt', F.caption(it, set));
    zip.file('BACA.txt', `${nm}-feed.jpg  : unggah ke feed Instagram (4:5).\n${nm}-story.jpg : story Instagram dan status WhatsApp (9:16).\n${nm}-a4.pdf   : cetak A4 atau kirim sebagai PDF.\ncaption.txt : teks untuk unggahan dan pesan WhatsApp.\nTautan di story dan status tidak bisa diklik, karena itu setiap flyer memuat kode QR.\n`);
    return zip.generateAsync({ type: 'blob' });
  };

  // ---------------- website: Kabar Terbaru ----------------
  F.diWebsite = (set) => ((set.flyer && set.flyer.items) || []).filter((it) => it.web && String(it.judul || '').trim() && !F.adaIsbn(it));
  // entri untuk daftar kabar (dipakai W.kabar)
  F.kabar = (set) => F.diWebsite(set).map((it) => { const sl = F.slug(it); return { tanggal: it.tanggal || String(it.dibuat || '').slice(0, 10), judul: it.web_judul || it.judul, isi: it.web_teks || it.sub || it.teks || '', tautan: `kabar/${sl}/`, gambar: `kabar/${sl}/thumb.jpg`, flyer: true }; });
  F.periksaSitus = (set) => ((set.flyer && set.flyer.items) || []).filter((it) => it.web && F.adaIsbn(it)).map((it) => `Flyer "${F.namaTampil(it)}" tidak ditampilkan di Kabar Terbaru karena teksnya menyebut ISBN.`);

  const halamanFlyer = (C, it, W, h) => {
    const sl = F.slug(it); const judul = it.web_judul || it.judul; const isi = it.web_teks || it.sub || it.teks || ''; const url = C.dasar ? `${C.dasar}kabar/${sl}/` : '';
    const qr = F.urlQr(it, C.set); const nm = F.namaBerkas(it);
    const teksWa = [judul, isi, url].filter(Boolean).join('\n');
    const IKON_WA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 0a12 12 0 0 0-10.4 18L0 24l6.2-1.6A12 12 0 1 0 12 0zm0 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm5.4-7.3c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-1 1.2-.4.2-.7.1a8 8 0 0 1-4-3.5c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.8.4 3.5 3.5 0 0 0-1.1 2.6 6 6 0 0 0 1.3 3.2 13.8 13.8 0 0 0 5.3 4.7c2 .8 2.7.9 3.7.8.6-.1 1.8-.8 2.1-1.5s.3-1.3.2-1.5-.3-.2-.6-.3z"/></svg>';
    const html = `<div class="halaman-kepala"><div class="wadah"><span class="label"><a href="../" style="color:inherit;text-decoration:none">Kabar terbaru</a> · ${h(PB.tanggalID(it.tanggal))}</span><h1>${h(judul)}</h1>${isi ? `<p>${h(isi)}</p>` : ''}</div></div>
<section class="rapat" style="padding-top:0"><div class="wadah flyer-isi"><figure class="flyer-gambar muncul"><img src="flyer.jpg" alt="Flyer: ${h(judul)}" width="1080" height="1350"></figure>
<div class="flyer-aksi muncul"><h2>Unduh dan bagikan</h2><p class="redup">Silakan simpan atau teruskan flyer ini kepada rekan yang membutuhkan.</p>
<div class="tombol-baris"><a class="tombol" href="flyer.jpg" download="${h(nm)}-feed.jpg">Unduh gambar</a><a class="tombol garis" href="flyer-story.jpg" download="${h(nm)}-story.jpg">Versi story / status</a><a class="tombol garis" href="flyer-a4.pdf" download="${h(nm)}-a4.pdf">PDF A4</a></div>
<div class="tombol-baris"><a class="tombol emas" href="https://wa.me/?text=${h(encodeURIComponent(teksWa))}" target="_blank" rel="noopener">${IKON_WA} Bagikan ke WhatsApp</a>${qr ? `<a class="tombol garis" href="${h(qr)}"${C.dasar && qr.indexOf(C.dasar) === 0 ? '' : ' target="_blank" rel="noopener"'}>${h(it.qr_teks || 'Buka tautan')}</a>` : ''}</div>
<p class="kecil redup" style="margin-top:22px"><a href="../">← Semua kabar</a></p></div></div></section>`;
    return W.halaman(C, { path: `kabar/${sl}/index.html`, judul, deskripsi: isi || judul, isi: html, og: `kabar/${sl}/flyer.jpg` });
  };
  // berkas situs untuk setiap flyer yang dicentang "tampilkan di website"
  F.berkasSitus = async (C, W, env) => {
    const out = {}; const list = F.diWebsite(C.set); if (!list.length) return out; env = env || F.envPeramban(); const h = PB.esc;
    for (const it of list) {
      const sl = F.slug(it); const feed = await F.gambar(it, C.set, 'feed', env);
      out[`kabar/${sl}/flyer.jpg`] = { data: feed.toDataURL('image/jpeg', 0.9) };
      const t = env.kanvas(540, 675); t.getContext('2d').drawImage(feed, 0, 0, 540, 675); out[`kabar/${sl}/thumb.jpg`] = { data: t.toDataURL('image/jpeg', 0.86) };
      out[`kabar/${sl}/flyer-story.jpg`] = { data: (await F.gambar(it, C.set, 'story', env)).toDataURL('image/jpeg', 0.9) };
      try { out[`kabar/${sl}/flyer-a4.pdf`] = { blob: await F.pdf(it, C.set, env) }; } catch (e) { console.warn('PDF flyer dilewati:', e); }
      out[`kabar/${sl}/index.html`] = { teks: halamanFlyer(C, it, W, h) };
    }
    return out;
  };
  F.CSS = '.kabar img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:10px;margin:-6px 0 14px;border:1px solid var(--garis)}.flyer-isi{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:40px;align-items:start}.flyer-gambar{margin:0}.flyer-gambar img{display:block;width:100%;height:auto;border-radius:14px;box-shadow:0 18px 40px rgba(0,0,0,.12)}.flyer-aksi h2{margin-top:0}.flyer-aksi .tombol-baris{margin-top:14px}@media(max-width:820px){.flyer-isi{grid-template-columns:1fr;gap:24px}}';

  root.PBFlyer = F;
})(typeof window !== 'undefined' ? window : globalThis);
