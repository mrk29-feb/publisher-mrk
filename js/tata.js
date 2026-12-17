/* ==========================================================================
   PUBLISHER STUDIO MRK: LAYOUT BUKU (PDF lewat pdfmake, EPUB 3)
   - susunBuku(): data buku dari naskah (.docx atau ZIP Novela) + data proyek
   - pdf(): PDF buku final, dummy ber-watermark untuk ISBN, atau cuplikan
   - epub(): EPUB 3 (novel, opsional untuk akademik)
   Dua lintasan: lintasan 1 mencatat halaman tiap bab, lintasan 2 menulis
   daftar isi, nomor halaman romawi/arab, dan judul berjalan.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const DX = root.PBDocx; const D = root.PB_DATA;
  const T = {};
  const MM = 2.8346;
  const teks = (runs) => (runs || []).map((r) => r.x).join('');
  const escX = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // ---------------- data buku ----------------
  T.lini = (p, set) => { const l = (set.lini || D.LINI_BAWAAN).find((x) => x.id === p.lini) || D.LINI_BAWAAN[0]; const u = p.layout && p.layout.opsi && Number(p.layout.opsi.ukuran_isi); return u ? Object.assign({}, l, { ukuran_isi: u }) : l; };
  // "Seri Literatur Terbuka" sudah memuat kata seri → tidak ditulis "Seri: Seri …"
  T.labelSeri = (seri) => { const s = String(seri || '').trim(); return !s ? '' : /^seri\b/i.test(s) ? s : 'Seri: ' + s; };
  T.susunBuku = (p, set, kamusPenulis) => {
    const lini = T.lini(p, set); const profil = set.profil || PB.profilBawaan();
    const orang = PB.penulisProyek(p, kamusPenulis);
    const B = { judul: p.judul || 'Tanpa Judul', subjudul: p.subjudul || '', seri: String(p.seri || '').trim(), lini, profil, akademik: lini.id !== 'novel', book_chapter: PB.bookChapter(p), depan: [], bab: [], belakang: [], penulis: orang.penulis, editor: orang.editor, p };
    if (B.book_chapter) {
      if (p.naskah_depan && p.naskah_depan.model) { const s = DX.susun(p.naskah_depan.model); s.depan.concat(s.bab).forEach((d) => B.depan.push(Object.assign({ gambar: p.naskah_depan.model.gambar, catatan: p.naskah_depan.model.catatan }, d, { jenis: d.jenis || 'pengantar' }))); }
      (p.bab_penulis || []).filter((b) => b.status !== 'ditolak' && b.naskah && b.naskah.model).forEach((b) => {
        const s = DX.susunBab(b.naskah.model);
        const namaPenulis = (b.penulis_ids || []).map((id) => PB.namaLengkap(kamusPenulis[id])).filter(Boolean);
        B.bab.push({ id: b.id, judul: b.judul || s.judul, penulis: s.penulis.length ? s.penulis : namaPenulis, afiliasi: s.afiliasi, abstrak: s.abstrak, kata_kunci: s.kata_kunci, blok: s.blok, gambar: b.naskah.model.gambar, catatan: b.naskah.model.catatan });
      });
    } else if (p.naskah && p.naskah.model) {
      const s = DX.susun(p.naskah.model); const g = p.naskah.model.gambar; const c = p.naskah.model.catatan;
      B.judul = p.judul || s.judul_buku || B.judul; B.subjudul = p.subjudul || s.subjudul || '';
      s.depan.forEach((d) => B.depan.push(Object.assign({ gambar: g, catatan: c }, d)));
      s.bab.forEach((d, i) => B.bab.push(Object.assign({ id: 'b' + (i + 1), gambar: g, catatan: c }, d)));
      s.belakang.forEach((d) => B.belakang.push(Object.assign({ gambar: g, catatan: c }, d)));
    }
    // Tentang penulis dari data penulis bila naskah tidak memuatnya
    if (!B.belakang.some((x) => x.jenis === 'tentang')) {
      const daftar = (B.book_chapter ? B.editor.concat(B.penulis) : B.penulis.concat(B.editor)).filter((x) => x && x.bio);
      if (daftar.length) B.belakang.push({ jenis: 'tentang', judul: daftar.length > 1 ? 'Tentang Penulis' : (B.book_chapter && B.editor.length && !B.penulis.length ? 'Tentang Editor' : 'Tentang Penulis'), blok: [].concat(...daftar.map((o) => [{ t: 'h3', runs: [{ x: PB.namaLengkap(o) }] }, ...String(o.bio).split(/\n\s*\n/).map((x) => ({ t: 'p', runs: [{ x: x.trim() }] }))])) });
    }
    B.jumlah_kata = [].concat(...B.bab.map((b) => b.blok)).filter((x) => x.runs).reduce((n, x) => n + PB.jumlahKata(teks(x.runs)), 0);
    return B;
  };
  T.struktur = (B) => ({ depan: B.depan, bab: B.bab.map((b) => Object.assign({}, b)), belakang: B.belakang });

  // ---------------- pdfmake & font ----------------
  const muatSkrip = (src) => new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`) && (src.includes('pdfmake') ? root.pdfMake : true)) return res(); const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = () => rej(new Error('Gagal memuat ' + src)); document.head.appendChild(sc); });
  const keBase64 = (buf) => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
  const FONT = {
    'ss4-400.woff': 'fonts/source-serif-4-latin-400-normal.woff', 'ss4-400i.woff': 'fonts/source-serif-4-latin-400-italic.woff', 'ss4-700.woff': 'fonts/source-serif-4-latin-700-normal.woff', 'ss4-700i.woff': 'fonts/source-serif-4-latin-700-italic.woff',
    'ssa-400.woff': 'fonts/source-sans-3-latin-400-normal.woff', 'ssa-400i.woff': 'fonts/source-sans-3-latin-400-italic.woff', 'ssa-700.woff': 'fonts/source-sans-3-latin-700-normal.woff', 'ssa-700i.woff': 'fonts/source-sans-3-latin-700-italic.woff',
    'lora-400.woff': 'fonts/lora-latin-400-normal.woff', 'lora-400i.woff': 'fonts/lora-latin-400-italic.woff', 'lora-700.woff': 'fonts/lora-latin-700-normal.woff', 'lora-700i.woff': 'fonts/lora-latin-700-italic.woff', 'dmserif.woff': 'fonts/dm-serif-display-latin-400-normal.woff'
  };
  T.muatPdfMake = async () => {
    if (!root.pdfMake) await muatSkrip('js/vendor/pdfmake.min.js?v=' + ((root.PB_DATA || {}).VERSI || '')); // ?v= : pdfmake bertambal ikut versi dashboard, bukan salinan lama di cache peramban
    const pm = root.pdfMake; pm.vfs = pm.vfs || {};
    await Promise.all(Object.entries(FONT).map(async ([nama, url]) => { if (pm.vfs[nama]) return; const r = await fetch(url); if (!r.ok) throw new Error('Font tidak ditemukan: ' + url); pm.vfs[nama] = keBase64(await r.arrayBuffer()); }));
    pm.fonts = {
      SourceSerif: { normal: 'ss4-400.woff', italics: 'ss4-400i.woff', bold: 'ss4-700.woff', bolditalics: 'ss4-700i.woff' },
      SourceSans: { normal: 'ssa-400.woff', italics: 'ssa-400i.woff', bold: 'ssa-700.woff', bolditalics: 'ssa-700i.woff' },
      Lora: { normal: 'lora-400.woff', italics: 'lora-400i.woff', bold: 'lora-700.woff', bolditalics: 'lora-700i.woff' },
      DMSerif: { normal: 'dmserif.woff', italics: 'dmserif.woff', bold: 'dmserif.woff', bolditalics: 'dmserif.woff' }
    };
    return pm;
  };
  // Pengukur lebar teks memakai berkas font yang sama dengan PDF (untuk titik penuntun daftar isi)
  const UKUR = { siap: false, ctx: null };
  const FONT_UKUR = { 'SourceSerif-n': 'ss4-400.woff', 'SourceSerif-b': 'ss4-700.woff', 'SourceSerif-i': 'ss4-400i.woff', 'SourceSerif-bi': 'ss4-700i.woff', 'Lora-n': 'lora-400.woff', 'Lora-b': 'lora-700.woff', 'Lora-i': 'lora-400i.woff', 'Lora-bi': 'lora-700i.woff', 'SourceSans-n': 'ssa-400.woff', 'SourceSans-b': 'ssa-700.woff', 'SourceSans-i': 'ssa-400i.woff', 'SourceSans-bi': 'ssa-700i.woff' };
  T.siapkanUkur = async (pm) => {
    if (UKUR.siap) return true; if (typeof FontFace === 'undefined' || !document.fonts) return false;
    try {
      await Promise.all(Object.entries(FONT_UKUR).map(async ([nama, berkas]) => { const b64 = pm.vfs[berkas]; if (!b64) throw new Error('font'); const bin = atob(b64); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); const f = new FontFace('PBM-' + nama, buf.buffer); await f.load(); document.fonts.add(f); }));
      UKUR.ctx = document.createElement('canvas').getContext('2d'); UKUR.siap = true;
    } catch (e) { console.warn('pengukur font', e); UKUR.siap = false; }
    return UKUR.siap;
  };
  T.ukur = (teks, font, ukuran, tebal, miring) => { if (!UKUR.siap) return null; const f = ['SourceSerif', 'Lora', 'SourceSans'].includes(font) ? font : 'SourceSerif'; UKUR.ctx.font = `${ukuran * 10}px "PBM-${f}-${tebal && miring ? 'bi' : miring ? 'i' : tebal ? 'b' : 'n'}"`; return UKUR.ctx.measureText(String(teks)).width / 10; };
  // Satu entri daftar: kolom label (indentasi gantung), judul dibungkus + titik penuntun, nomor halaman di baris terakhir
  T.entriDaftar = (o) => {
    const { label, judul, hal, font, ukuran, tebal, lebar, indent, lebarLabel, sub, margin } = o; const lebarHal = 18; const LH = o.lh || 1.12; const lebarJudul = lebar - indent - lebarLabel - lebarHal - 2;
    const uk = (t) => T.ukur(t, font, ukuran, tebal);
    if (uk('a') == null) return { stack: [{ columns: [{ width: indent + lebarLabel, text: label || '', bold: tebal, fontSize: ukuran }, { width: '*', text: judul, bold: tebal, fontSize: ukuran }, { width: lebarHal, text: hal, alignment: 'right', fontSize: ukuran, bold: tebal }], columnGap: 0, font, lineHeight: LH }], unbreakable: true, margin };
    const aman = 1.03; const baris = []; let kini = '';
    String(judul).replace(/\s+/g, ' ').trim().split(' ').forEach((w) => { const calon = kini ? kini + ' ' + w : w; if (!kini || uk(calon) * aman <= lebarJudul) kini = calon; else { baris.push(kini); kini = w; } }); if (kini) baris.push(kini);
    const titik = T.ukur('.', font, ukuran, false) + 1.6; const MIN = 4;
    const sisaTitik = () => Math.floor((lebarJudul - uk(baris[baris.length - 1] + ' ') * aman - 4) / titik);
    let n = sisaTitik();
    // baris terakhir terlalu penuh: kata terakhir ikut turun bersama titik penuntun (tidak ada baris berisi titik saja)
    if (n < MIN) {
      const akhir = baris[baris.length - 1]; const k = akhir.lastIndexOf(' ');
      if (k > 0) { baris[baris.length - 1] = akhir.slice(0, k); baris.push(akhir.slice(k + 1)); }
      else if (baris.length > 1) { const sb = baris[baris.length - 2]; const j = sb.lastIndexOf(' '); if (j > 0) { baris[baris.length - 2] = sb.slice(0, j); baris[baris.length - 1] = sb.slice(j + 1) + ' ' + akhir; } }
      n = sisaTitik();
    }
    let teksBaris = baris.join('\n');
    if (n < MIN) { teksBaris += '\n'; n = Math.floor((lebarJudul - 4) / titik); baris.push(''); }
    const penulis = sub ? [{ text: '\n' + sub, italics: true, bold: false, fontSize: ukuran - 1.4, color: '#555' }] : [];
    return { stack: [{ columns: [
      { width: indent + lebarLabel, text: label || '', bold: tebal, fontSize: ukuran, margin: [indent, 0, 0, 0], lineHeight: LH },
      { width: lebarJudul, text: [{ text: teksBaris + ' ', bold: tebal }, { text: '.'.repeat(Math.max(0, n)), characterSpacing: 1.6, color: '#8a8a8a', bold: false }, ...penulis], fontSize: ukuran, lineHeight: LH },
      { width: lebarHal + 2, text: '\n'.repeat(baris.length - 1) + hal, alignment: 'right', fontSize: ukuran, bold: tebal, lineHeight: LH }
    ], columnGap: 0, font, lineHeight: LH }], unbreakable: true, margin };
  };
  T.keBlob = (pm, dd) => new Promise((res, rej) => { try { pm.createPdf(dd).getBlob((b) => res(b)); } catch (e) { rej(e); } });

  // Gambar: format non-PNG/JPG diubah lewat kanvas; gambar sangat besar diperkecil
  const CACHE = new Map();
  T.gambarSiap = async (src, maksPx, kualitas) => {
    if (!src) return null; const kunci = src.slice(0, 64) + src.length + ':' + (maksPx || 0) + ':' + (kualitas || 0);
    if (CACHE.has(kunci)) return CACHE.get(kunci);
    const pr = new Promise((res) => {
      const img = new Image(); img.onload = () => {
        const png = /^data:image\/png/.test(src); const jpg = /^data:image\/jpe?g/.test(src); const maks = maksPx || 2200;
        const skala = Math.min(1, maks / Math.max(img.width, img.height));
        if ((png || jpg) && skala === 1 && !kualitas) return res({ data: src, w: img.width, h: img.height });
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * skala)); c.height = Math.max(1, Math.round(img.height * skala));
        const ctx = c.getContext('2d'); if (!png) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); } ctx.drawImage(img, 0, 0, c.width, c.height);
        res({ data: png && !kualitas ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', kualitas || 0.88), w: c.width, h: c.height });
      };
      img.onerror = () => res(null); img.src = src;
    });
    CACHE.set(kunci, pr); if (CACHE.size > 80) CACHE.delete(CACHE.keys().next().value);
    return pr;
  };

  // Kata berhubung dijaga utuh agar perataan kiri-kanan rapi
  const segmen = (t) => String(t).split(/(\S*\p{L}-\p{L}\S*\s?)/u).filter(Boolean).map((x) => (/\p{L}-\p{L}/u.test(x) ? { text: x, noWrap: true } : { text: x }));
  T.runsPdf = (runs, ctx) => {
    const out = [];
    (runs || []).forEach((r) => {
      if (r.fn) { if (ctx) { ctx.catatan.push(r.fn); out.push({ text: String(ctx.catatan.length), sup: true, fontSize: 7 }); } return; }
      const gaya = {}; if (r.b) gaya.bold = true; if (r.i) gaya.italics = true; if (r.sup) gaya.sup = true; if (r.sub) gaya.sub = true; if (r.u) gaya.decoration = 'underline';
      const x = String(r.x).replace(/\t/g, '    ');
      if (gaya.sup || gaya.sub) out.push(Object.assign({ text: x }, gaya)); else segmen(x).forEach((s) => out.push(Object.assign(s, gaya)));
    });
    return out.length ? out : [{ text: '' }];
  };

  // Daftar pustaka rata kanan-kiri dengan perataan sendiri: baris dipecah memakai pengukur font yang sama,
  // lalu hanya spasi antarkata yang dilebarkan. Pergantian gaya (judul jurnal miring, lalu koma) dan potongan
  // URL/DOI tidak diberi celah, dan URL panjang dipecah di "/" "." "-" alih-alih meregangkan baris sebelumnya.
  const RE_URL = /^(https?:\/\/|www\.|doi:|10\.\d{4,}\/)/i;
  T.runsPustaka = (runs, ctx, font, ukuran, lebar1, lebar2) => {
    const dasar = T.runsPdf(runs, ctx);
    if (T.ukur('a', font, ukuran) == null) return dasar;
    const uk = (t, g) => T.ukur(t, font, g.fontSize || ukuran, !!g.bold, !!g.italics);
    const gayaDari = (x) => { const g = {}; ['bold', 'italics', 'sup', 'sub', 'decoration', 'fontSize'].forEach((k) => { if (x[k] !== undefined) g[k] = x[k]; }); return g; };
    if (dasar.some((x) => x.sup || x.sub)) return dasar; // catatan kaki dalam pustaka: biarkan pdfmake
    // kata = rangkaian potongan bergaya tanpa spasi di antaranya
    const kata = []; let kini = null;
    dasar.forEach((x) => {
      const g = gayaDari(x);
      String(x.text).split(/(\s+)/).forEach((t, k) => {
        if (!t) return;
        if (/^\s+$/.test(t)) { kini = null; return; }
        if (!kini) { kini = []; kata.push(kini); }
        kini.push({ teks: t, g });
      });
    });
    const sw = uk(' ', {}); const L1 = lebar1 - 0.8, L2 = lebar2 - 0.8;
    const lebarKata = (w) => w.reduce((a, q) => a + uk(q.teks, q.g), 0);
    const bisaPecah = (w) => { const t = w.map((q) => q.teks).join(''); return t.length > 20 && (RE_URL.test(t) || (/\//.test(t) && /[./].*[./]/.test(t))); };
    // pecah kata URL menjadi atom di titik pecah, gaya per atom dipertahankan
    const atomKata = (w) => { const out = []; w.forEach((q) => q.teks.split(/(?<=\/)|(?=[.\-_?&=#](?=\S))/).filter(Boolean).forEach((t) => out.push({ teks: t, g: q.g }))); return out; };
    const baris = []; let isi = [], x = 0, L = L1;
    const tutup = () => { baris.push({ isi, lebar: x, L: L + 0.8 }); isi = []; x = 0; L = L2; };
    kata.forEach((w) => {
      const lw = lebarKata(w); const jarak = isi.length ? sw : 0;
      if (x + jarak + lw <= L) { isi.push(w); x += jarak + lw; return; }
      if (!bisaPecah(w)) { if (isi.length) tutup(); isi.push(w); x = lw; return; }
      let atom = atomKata(w); let awal = true;
      while (atom.length) {
        const jr = isi.length && awal ? sw : 0; let ambil = [], lb = 0;
        while (ambil.length < atom.length && x + jr + lb + uk(atom[ambil.length].teks, atom[ambil.length].g) <= L) { lb += uk(atom[ambil.length].teks, atom[ambil.length].g); ambil.push(atom[ambil.length]); }
        if (ambil.length && ambil.length < atom.length) {
          // utamakan pecah sesudah "/" bila yang dikorbankan pendek
          let k = ambil.length, buang = 0; while (k > 1 && !/\/$/.test(ambil[k - 1].teks)) { buang += uk(ambil[k - 1].teks, ambil[k - 1].g); k--; }
          if (k < ambil.length && /\/$/.test(ambil[k - 1].teks) && buang <= 30) { ambil = ambil.slice(0, k); lb -= buang; }
          // sisa URL terlalu pendek (mis. "-en") jangan sendirian di baris berikutnya
          if (atom.slice(ambil.length).map((q) => q.teks).join('').length < 5 && ambil.length > 1) { const q = ambil[ambil.length - 1]; lb -= uk(q.teks, q.g); ambil = ambil.slice(0, -1); }
        }
        const cukup = ambil.map((q) => q.teks).join('').length >= 6 || ambil.length === atom.length;
        if (!ambil.length || !cukup) { if (isi.length) { tutup(); awal = true; continue; } ambil = [atom[0]]; lb = uk(atom[0].teks, atom[0].g); }
        isi.push(Object.assign(ambil, { sambung: !awal })); x += jr + lb; atom = atom.slice(ambil.length); awal = false;
        if (atom.length) tutup();
      }
    });
    if (isi.length) tutup();
    // susun inline: spasi antarkata dilebarkan (dua spasi + characterSpacing) kecuali di baris terakhir
    const out = [];
    baris.forEach((b, bi) => {
      const akhir = bi === baris.length - 1; const celah = b.isi.length - 1;
      const ekstra = !akhir && celah > 0 ? Math.max(0, (b.L - 0.8 - b.lebar) / celah) : 0;
      if (!akhir && celah > 0 && ekstra > sw * 4) { /* baris sangat renggang (kata sangat panjang): tetap rata kiri */ }
      b.isi.forEach((w, wi) => {
        if (wi > 0) out.push(ekstra && ekstra <= sw * 4 ? { text: '  ', characterSpacing: ekstra - sw, bold: false, italics: false } : { text: ' ', bold: false, italics: false });
        w.forEach((q) => out.push(Object.assign({ text: q.teks, noWrap: true }, q.g)));
      });
      if (!akhir) out.push({ text: '\n' });
    });
    out.manual = true;
    return out;
  };

  // ---------------- gaya per lini ----------------
  const GAYA = (lini) => {
    const ak = lini.id !== 'novel'; const fi = lini.font_isi === 'Lora' ? 'Lora' : 'SourceSerif'; const fj = lini.font_judul === 'DMSerif' ? 'DMSerif' : 'SourceSans';
    return {
      fi, fj, ak, warna: (lini.sampul && lini.sampul.warna) || '#1f3a5f',
      isi: { font: fi, fontSize: lini.ukuran_isi || 10.5, lineHeight: lini.spasi || 1.35, alignment: 'justify' },
      labelBab: { font: ak ? 'SourceSans' : 'Lora', fontSize: 8.5, characterSpacing: 2.2, color: '#6b6b6b', alignment: 'center' },
      judulBab: { font: fj, fontSize: ak ? 15.5 : 18, bold: ak, alignment: 'center', lineHeight: 1.15 },
      judulDepan: { font: fj, fontSize: ak ? 14 : 16, bold: ak, alignment: 'center' },
      h2: { font: ak ? 'SourceSans' : fi, fontSize: ak ? 11.5 : 11, bold: true, lineHeight: 1.2 },
      h3: { font: ak ? 'SourceSans' : fi, fontSize: 10.5, bold: true, italics: true, lineHeight: 1.2 },
      h4: { font: fi, fontSize: 10.5, bold: true, italics: true },
      caption: { font: ak ? 'SourceSans' : fi, fontSize: 8.6, alignment: 'center', lineHeight: 1.2, color: '#222' },
      kutipan: { font: fi, fontSize: (lini.ukuran_isi || 10.5) - 0.8, italics: true, lineHeight: 1.3, alignment: 'justify' },
      pustaka: { font: fi, fontSize: (lini.ukuran_isi || 10.5) - 1, lineHeight: 1.25, alignment: 'left' },
      tabel: { font: ak ? 'SourceSans' : fi, fontSize: 8.6, lineHeight: 1.15 },
      kecil: { font: ak ? 'SourceSans' : fi, fontSize: 7.6, lineHeight: 1.3, color: '#333' },
      abstrak: { font: fi, fontSize: 9, lineHeight: 1.28, alignment: 'justify' }
    };
  };

  // ---------------- blok → pdfmake ----------------
  // Label di awal judul subbab / soal ("3.5", "A.", "1.", "a."): dipisah agar baris kedua rata dengan teks sesudah nomor
  const RE_LABEL_JUDUL = /^((?:\d+\.)+\d*|\d+|[A-Z]|[IVXLCDM]+)([.)]?)\s+(?=\S)/;
  const RE_SOAL = /^(\d{1,3})([.)])\s+(?=\S)/; const RE_OPSI = /^([a-eA-E])([.)])\s+(?=\S)/;
  const lebarTeks = (t, font, ukuran, tebal, miring) => { const w = T.ukur(t, font, ukuran, tebal, miring); return w == null ? String(t).length * ukuran * 0.52 : w; };
  // runs tanpa awalan sepanjang n karakter
  const potongRuns = (runs, n) => { const out = []; let sisa = n; (runs || []).forEach((r) => { if (r.fn) { out.push(r); return; } const x = String(r.x); if (sisa >= x.length) { sisa -= x.length; return; } out.push(Object.assign({}, r, { x: x.slice(sisa) })); sisa = 0; }); return out; };
  // label + celah selebar w (spasi dengan characterSpacing) sehingga teks sesudahnya mulai tepat di w
  const labelGantung = (label, w, font, ukuran, tebal, miring) => {
    const lw = lebarTeks(label, font, ukuran, tebal, miring); const sw = lebarTeks(' ', font, ukuran, false, false);
    return [{ text: label, bold: !!tebal, italics: !!miring, noWrap: true }, { text: '  ', characterSpacing: Math.max(0, (w - lw - 2 * sw) / 2), bold: false, italics: false }];
  };
  const warnaLini = (G) => (G.warna || '#1f3a5f');
  const campurPutih = (hex, k) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!m) return '#f2f4f7'; const n = parseInt(m[1], 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k)); return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''); };
  T.adalahKotak = (b) => !!(b && b.t === 'p' && (b.kotak || (DX && DX.awalanKotak && DX.awalanKotak(teks(b.runs)))));
  // Paragraf catatan tabel/gambar: diawali Sumber/Source/Keterangan/Ket./Catatan/Note dan berada tepat di bawah tabel atau
  // gambar (boleh sesudah keterangan gambar, atau sesudah catatan lain). Nilai: 'tabel' | 'gambar' | ''.
  T.RE_CATATAN_TABEL = /^\s*[(*]?\s*(sumber(\s+data)?|source|keterangan|ket\.|catatan|note|notes)\s*[:.]/i;
  T.catatanTabel = (blok, i) => {
    const b = blok[i]; if (!b || b.t !== 'p' || b.kotak || !T.RE_CATATAN_TABEL.test(teks(b.runs)) || teks(b.runs).length > 600) return '';
    for (let k = i - 1, n = 0; k >= 0 && n < 3; k--, n++) {
      const x = blok[k]; if (!x) return '';
      if (x.t === 'tabel') return 'tabel';
      if (x.t === 'gambar') return 'gambar';
      if (x.t === 'caption') { const y = blok[k - 1]; if (y && y.t === 'gambar') return 'gambar'; if (y && y.t === 'tabel') return 'tabel'; return ''; }
      if (x.t === 'p' && T.RE_CATATAN_TABEL.test(teks(x.runs))) continue;
      return '';
    }
    return '';
  };
  T.blokPdf = async (blok, ctxBab, G, lebarIsi, opsi) => {
    const out = []; let awal = true; let daftar = null; let capAtas = null; const putusan = (opsi && opsi._putusan) || {};
    const hitung = ctxBab.nomorDaftar || (ctxBab.nomorDaftar = {}); // nomor daftar Word berlanjut antarparagraf (soal 1, 2, 3 meski diselingi opsi a–d)
    const kunci = (node, i, jenis) => { node._k = `${ctxBab.idBab}:${i}`; node._j = jenis; if (jenis === 'p' && (node.style === 'isi' || node.style === 'pustaka' || node.style === 'kutipan')) node._lhDasar = node.lineHeight || (G[node.style] && G[node.style].lineHeight) || G.isi.lineHeight; const d = putusan[node._k]; if (d) { if (d.putus) node.pageBreak = 'before'; if (d.longgar != null && node.table) { node.table.dontBreakRows = false; node.table.keepWithHeaderRows = Math.min(node.table.keepWithHeaderRows || 0, d.longgar); } if (d.lh && node._lhDasar) node.lineHeight = node._lhDasar * d.lh; if (d.tambah) { const m = node.margin ? node.margin.slice() : [0, 0, 0, 0]; m[3] = (m[3] || 0) + d.tambah; node.margin = m; } } return node; };
    // keterangan tabel/gambar; keterangan TABEL ikut aturan "jangan tertinggal di dasar halaman"
    const nodeKet = (b, i, paksa) => {
      // "Gambar 1.1 — Judul | Sumber: …": label tebal, pemisah (—, :, .) dibuang; daftar gambar/tabel memakai judul tanpa "Sumber"
      const t = teks(b.runs).replace(/\s+/g, ' ').trim(); const pk = DX.pecahKeterangan(t); const m = pk.label ? [t, pk.label, pk.judul] : null;
      const id = `c_${ctxBab.idBab}_${i}`; const jenis = m ? (/^tab(el|le)\b/i.test(m[1]) ? 'tabel' : /^(gambar|figure|grafik|bagan|diagram)\b/i.test(m[1]) ? 'gambar' : (paksa || 'gambar')) : (paksa || 'gambar');
      if (G.ak) ctxBab.ket.push({ id, jenis, teks: t, label: m ? m[1] : '', judul: DX.judulRingkas(m ? pk.judul_pendek : t, 95) });
      const n = { id, text: m ? [{ text: m[1] + ' ', bold: true }, { text: m[2] }] : t, style: 'caption', margin: jenis === 'tabel' ? [10, 6, 10, 3] : [10, 2, 10, 8] };
      if (jenis === 'tabel') n.headlineLevel = 2; return n;
    };
    const tutupDaftar = () => { if (daftar) { out.push(daftar.node); daftar = null; } };
    let dalamPustaka = false; // paragraf sesudah subjudul "Daftar Pustaka" di dalam bab (book chapter) diperlakukan sebagai entri pustaka
    const ukIsi = G.isi.fontSize; const indentIsi = 14;
    // soal bernomor "1." diikuti opsi "a." (pilihan ganda) atau sederet soal bernomor: indentasi gantung
    const teksB = (b) => (b && b.runs ? teks(b.runs).replace(/^\s+/, '') : '');
    const soal = (k) => { const b = blok[k]; if (!b || b.t !== 'p' || b.tengah || T.adalahKotak(b)) return false; if (!RE_SOAL.test(teksB(b))) return false; const nx = blok[k + 1]; const pv = blok[k - 1]; return (nx && nx.t === 'p' && (RE_OPSI.test(teksB(nx)) || RE_SOAL.test(teksB(nx)))) || (pv && pv.t === 'p' && (RE_SOAL.test(teksB(pv)) || RE_OPSI.test(teksB(pv)))); };
    let lebarNoSoal = 0; let dalamSoal = false;
    for (let i = 0; i < blok.length; i++) {
      const b = blok[i];
      if (b.t !== 'li') tutupDaftar();
      if (b.t === 'h2' || b.t === 'h3' || b.t === 'h4') {
        dalamSoal = false;
        const id = `h_${ctxBab.idBab}_${i}`; const runs = b.runs.map((r) => Object.assign({}, r, { b: 0 })); const tj = teks(runs).replace(/^\s+/, '');
        const gaya = G[b.t]; const node = { id: `j_${ctxBab.idBab}_${i}`, style: b.t, margin: b.t === 'h2' ? [0, 12, 0, 5] : [0, 9, 0, 4], headlineLevel: 1, alignment: 'left' };
        // judul panjang: rata kiri (tidak diratakan kanan-kiri) dengan indentasi gantung sesudah nomor subbab
        const m = RE_LABEL_JUDUL.exec(tj);
        if (m && G.ak) {
          const label = m[1] + m[2]; const w = lebarTeks(label, gaya.font, gaya.fontSize, gaya.bold, gaya.italics) + gaya.fontSize * 0.55;
          node.text = labelGantung(label, w, gaya.font, gaya.fontSize, gaya.bold, gaya.italics).concat(T.runsPdf(potongRuns(runs, (teks(runs).length - tj.length) + m[0].length)));
          node.margin = [w, node.margin[1], 0, node.margin[3]]; node.leadingIndent = -w;
        } else node.text = T.runsPdf(runs);
        if (b.t === 'h2' && G.ak) { node.id = id; ctxBab.sub.push({ id, teks: teks(b.runs).trim() }); }
        if (b.t === 'h2') dalamPustaka = /^(daftar pustaka|referensi|bibliografi|references|kepustakaan)$/i.test(teks(b.runs).replace(/^[A-Z\d]+[.)]\s+/, '').trim());
        out.push(kunci(node, i, 'h')); awal = true; continue;
      }
      if (b.t === 'pustaka' || (dalamPustaka && b.t === 'p')) { const rp = T.runsPustaka(b.runs, ctxBab, G.pustaka.font, G.pustaka.fontSize, lebarIsi, lebarIsi - 14); out.push(kunci({ text: rp, style: 'pustaka', alignment: rp.manual ? 'left' : 'justify', margin: [14, 0, 0, 4], leadingIndent: -14 }, i, 'p')); continue; }
      // "Sumber: …" / "Keterangan: …" tepat di bawah tabel atau gambar: catatan kecil bergaya tabel (rata kiri di bawah tabel,
      // di tengah di bawah gambar), bukan paragraf isi
      const ct = T.catatanTabel(blok, i);
      if (ct) { out.push(kunci({ text: T.runsPdf(b.runs, ctxBab), style: 'tabel', fontSize: 7.8, lineHeight: 1.2, color: '#333', alignment: ct === 'gambar' ? 'center' : 'left', margin: ct === 'tabel' ? [0, -5, 0, 8] : [10, -6, 10, 8] }, i, 'lain')); awal = true; continue; }
      // kotak (callout): paragraf berawalan "Kotak Wawasan:", "Studi Kasus:", "Catatan:", atau berarsir/berbingkai di Word
      if (T.adalahKotak(b)) {
        const isiK = []; let k = i; let barisK = 0;
        while (k < blok.length && T.adalahKotak(blok[k]) && (k === i || blok[k].kotak)) {
          const bk = blok[k]; const tk = teks(bk.runs); const aw = DX.awalanKotak(tk.replace(/^\s+/, '')); let runs = bk.runs;
          if (aw) { const lead = tk.length - tk.replace(/^\s+/, '').length; runs = [{ x: aw + ' ', b: true }].concat(potongRuns(bk.runs, lead + aw.length).map((r, j) => (j === 0 ? Object.assign({}, r, { x: String(r.x).replace(/^\s+/, '') }) : r))); }
          isiK.push({ text: T.runsPdf(runs, ctxBab), style: 'isi', fontSize: ukIsi - 0.5, margin: [0, 0, 0, isiK.length ? 0 : 0] });
          barisK += Math.max(1, Math.ceil(lebarTeks(teks(runs), G.isi.font, ukIsi - 0.5) * 1.03 / Math.max(60, lebarIsi - 19)));
          k++;
        }
        isiK.forEach((x, j) => { if (j) x.margin = [0, 3, 0, 0]; });
        const warna = warnaLini(G); const latar = campurPutih(warna, 0.92);
        out.push(kunci({ table: { widths: ['*'], body: [[{ stack: isiK, fillColor: latar }]], dontBreakRows: barisK <= 8 }, layout: { hLineWidth: () => 0, vLineWidth: (x) => (x === 0 ? 2.4 : 0), vLineColor: () => warna, paddingLeft: () => 9, paddingRight: () => 8, paddingTop: () => 6, paddingBottom: () => 6 }, margin: [0, 4, 0, 8] }, i, 'kotak'));
        i = k - 1; awal = true; continue;
      }
      if (b.t === 'p' && (soal(i) || (dalamSoal && RE_OPSI.test(teksB(b))))) {
        // soal latihan: nomor rata kiri dengan indentasi gantung; opsi a–e menjorok di bawah teks soal
        const t0 = teks(b.runs); const lead = t0.length - t0.replace(/^\s+/, '').length; const tb = teksB(b);
        const ms = RE_SOAL.exec(tb); const mo = !ms && RE_OPSI.exec(tb);
        if (ms) {
          if (!dalamSoal) { // lebar nomor terpanjang di deretan soal ini
            let n = 0; for (let k = i; k < blok.length && blok[k].t === 'p'; k++) { const x = RE_SOAL.exec(teksB(blok[k])); if (x) n = Math.max(n, lebarTeks(x[1] + x[2], G.isi.font, ukIsi)); else if (!RE_OPSI.test(teksB(blok[k]))) break; }
            lebarNoSoal = n + ukIsi * 0.6;
          }
          dalamSoal = true; const w = lebarNoSoal;
          out.push(kunci({ text: labelGantung(ms[1] + ms[2], w, G.isi.font, ukIsi).concat(T.runsPdf(potongRuns(b.runs, lead + ms[0].length), ctxBab)), style: 'isi', alignment: 'left', margin: [w, 3, 0, 1.5], leadingIndent: -w }, i, 'p'));
        } else {
          const w2 = lebarTeks('m)', G.isi.font, ukIsi) + ukIsi * 0.55;
          out.push(kunci({ text: labelGantung(mo[1] + mo[2], w2, G.isi.font, ukIsi).concat(T.runsPdf(potongRuns(b.runs, lead + mo[0].length), ctxBab)), style: 'isi', alignment: 'left', margin: [lebarNoSoal + w2, 0, 0, 1], leadingIndent: -w2 }, i, 'p'));
        }
        awal = false; continue;
      }
      dalamSoal = false;
      if (b.t === 'p' || b.t === 'abstrak' || b.t === 'katakunci') {
        // akademik: paragraf pertama sesudah judul juga menjorok (kebiasaan buku Indonesia); novel: paragraf pembuka rata
        const jorok = b.tengah ? 0 : (G.ak ? indentIsi : (awal ? 0 : indentIsi));
        out.push(kunci(Object.assign({ text: T.runsPdf(b.runs, ctxBab), style: 'isi', leadingIndent: jorok, alignment: b.tengah ? 'center' : undefined, margin: [0, 0, 0, G.ak ? 3.5 : 1.5] }, b.kecil ? { fontSize: 9.5, color: '#444', margin: [0, 4, 0, 2] } : {}), i, 'p')); awal = false; continue;
      }
      if (b.t === 'li') {
        const tipe = b.ordered ? 'ol' : 'ul';
        // nomor daftar Word dilanjutkan per numId/level (soal bernomor yang diselingi opsi tidak kembali ke 1)
        let mulai = null; let jenisNo = null;
        if (b.ordered && b.num != null) {
          const lv = b.level || 0; const kunciNo = b.num + ':' + lv; hitung[kunciNo] = (hitung[kunciNo] || 0) + 1; mulai = hitung[kunciNo];
          Object.keys(hitung).forEach((x) => { const [nn, l2] = x.split(':'); if (nn === String(b.num) && +l2 > lv) delete hitung[x]; });
          jenisNo = /lowerletter/i.test(b.fmt || '') ? 'lower-alpha' : /upperletter/i.test(b.fmt || '') ? 'upper-alpha' : /lowerroman/i.test(b.fmt || '') ? 'lower-roman' : /upperroman/i.test(b.fmt || '') ? 'upper-roman' : null;
        }
        const sambung = daftar && daftar.tipe === tipe && (mulai == null || (daftar.num === b.num && daftar.level === (b.level || 0) && daftar.berikut === mulai));
        if (!sambung) { tutupDaftar(); const node = { [tipe]: [], style: 'isi', margin: [6, 0, 0, 4] }; if (mulai != null) { node.start = mulai; if (jenisNo) node.type = jenisNo; } daftar = { tipe, num: b.num, level: b.level || 0, node: kunci(node, i, 'li') }; }
        if (mulai != null) daftar.berikut = mulai + 1;
        daftar.node[tipe].push({ text: T.runsPdf(b.runs, ctxBab), margin: [(b.level || 0) * 14, 0, 0, 1.5] }); awal = false; continue;
      }
      if (b.t === 'kutipan') { out.push(kunci({ text: T.runsPdf(b.runs, ctxBab), style: 'kutipan', margin: [22, 3, 22, 6] }, i, 'p')); awal = true; continue; }
      if (b.t === 'pemisah') { out.push(kunci(T.ornamen(lebarIsi, G), i, 'lain')); awal = true; continue; }
      if (b.t === 'penulis_bab' || b.t === 'afiliasi') { out.push(kunci({ text: teks(b.runs), alignment: 'center', italics: b.t === 'afiliasi', fontSize: 9 }, i, 'lain')); continue; }
      if (b.t === 'caption') {
        // keterangan tepat di atas tabel = keterangan tabel (walau tanpa label "Tabel"); keterangan gambar di ATAS
        // gambar (gambar tanpa keterangan di bawahnya) disatukan dengan gambarnya agar tidak terpisah halaman
        const nb = blok[i + 1]; const n = nodeKet(b, i, nb && nb.t === 'tabel' ? 'tabel' : nb && nb.t === 'gambar' ? 'gambar' : null);
        if (!n.headlineLevel && nb && nb.t === 'gambar' && !(blok[i + 2] && blok[i + 2].t === 'caption')) { n.margin = [10, 6, 10, 3]; capAtas = n; continue; }
        out.push(kunci(n, i, n.headlineLevel ? 'cap' : 'p')); awal = true; continue;
      }
      if (b.t === 'gambar') {
        const g = ctxBab.gambar && ctxBab.gambar[b.rid]; const siap = g ? await T.gambarSiap(g.data, opsi.maks_px_gambar, opsi.kualitas_gambar) : null;
        const atas = capAtas; capAtas = null;
        if (!siap) { if (atas) out.push(kunci(atas, i - 1, 'p')); out.push(kunci({ text: '[Gambar tidak dapat ditampilkan: ganti dengan PNG/JPG]', italics: true, color: '#b33', alignment: 'center', margin: [0, 4, 0, 4] }, i, 'lain')); continue; }
        let w = b.cx ? b.cx / 914400 * 72 : siap.w * 0.75; let h = b.cy ? b.cy / 914400 * 72 : siap.h * 0.75;
        const skala = Math.min(1, lebarIsi / w, (opsi.tinggi_maks_gambar || 380) / h); w *= skala; h *= skala;
        const d = putusan[`${ctxBab.idBab}:${i}`]; if (d && d.skala) { w *= d.skala; h *= d.skala; }
        const img = { image: siap.data, width: w, height: h, alignment: 'center', margin: [0, 6, 0, 2] };
        // gambar dan keterangannya (di bawah) tidak boleh terpisah halaman
        const nx = blok[i + 1]; let node;
        if (atas) { node = { stack: [atas, img], unbreakable: true }; node._cap = atas; node._img = img; out.push(kunci(node, i, 'fig')); awal = true; continue; }
        if (nx && nx.t === 'caption' && !/^tabel/i.test(teks(nx.runs).trim())) { const cap = nodeKet(nx, i + 1); node = { stack: [img, cap], unbreakable: true }; node._cap = cap; node._img = img; i++; } else { node = { stack: [img], unbreakable: true }; node._img = img; }
        out.push(kunci(node, i - (node._cap ? 1 : 0), 'fig'));
        awal = true; continue;
      }
      if (b.t === 'karya') {
        const tunggal = b.daftar.length === 1; const lebar = Math.min(tunggal ? 150 : 104, lebarIsi * (tunggal ? 0.62 : 0.42)); const sel = [];
        for (const x of b.daftar) { const g = x.rid && ctxBab.gambar && ctxBab.gambar[x.rid]; const siap = g ? await T.gambarSiap(g.data, 900, 0.88) : null;
          sel.push({ stack: [siap ? { image: siap.data, width: lebar, alignment: 'center', margin: [0, 0, 0, 7] } : { text: '' }, { text: x.judul, font: G.fj, bold: G.fj !== 'DMSerif', fontSize: tunggal ? 14 : 11, alignment: 'center', margin: [0, 0, 0, 3] }, x.tagline ? { text: x.tagline, font: G.fi, italics: true, fontSize: tunggal ? 9.5 : 8.5, alignment: 'center', color: '#555' } : { text: '' }], unbreakable: true, margin: [0, 0, 0, 16] }); }
        if (tunggal) out.push(Object.assign(sel[0], { margin: [20, 6, 20, 12] })); else for (let k = 0; k < sel.length; k += 2) out.push({ columns: [sel[k], sel[k + 1] || { text: '' }], columnGap: 18 });
        awal = true; continue;
      }
      if (b.t === 'rumus') { out.push(kunci({ text: b.teks || '(rumus)', italics: true, alignment: 'center', margin: [0, 4, 0, 6], font: 'SourceSerif' }, i, 'lain')); continue; }
      if (b.t === 'tabel') { out.push(kunci(T.tabelPdf(b, ctxBab, lebarIsi, G), i, 'tab')); awal = true; continue; }
    }
    tutupDaftar();
    // gambar yang dipindah ke sesudah paragraf berikutnya (agar tidak menyisakan ruang kosong besar)
    out.filter((n) => n._k && putusan[n._k] && putusan[n._k].geser).forEach((n) => { const g = putusan[n._k].geser; const a = out.indexOf(n); out.splice(a, 1); out.splice(Math.min(out.length, a + g), 0, n); });
    return out;
  };
  // Sel gabungan ke bawah (vMerge di Word): sel lanjutan disatukan dengan sel asal di atasnya (rowSpan).
  // Hanya bila sel asal ada tepat di atas pada kolom dan lebar yang sama, dan tidak melintasi baris judul tabel.
  T.gabungTabel = (b) => {
    const kepala = b.kepala && b.baris.length > 1 ? 1 : 0;
    const rows = b.baris.map((r) => { let k = 0; return r.map((c) => { const o = { c, k, span: c.colspan || 1, rowSpan: 1, tutup: false }; k += o.span; return o; }); });
    rows.forEach((r, ri) => r.forEach((o) => {
      if (!o.c.lanjut || ri === 0) return;
      for (let u = ri - 1; u >= 0; u--) {
        const a = rows[u].find((x) => x.k === o.k); if (!a || a.span !== o.span) break;
        if (kepala && u < kepala && ri >= kepala) break;
        if (!a.c.lanjut) { a.rowSpan++; o.tutup = true; break; }
        if (!a.tutup) break;
      }
    }));
    return rows;
  };
  // Lebar kolom tabel PDF: selalu dipaskan ke lebar isi halaman, berapa pun jumlah kolom dan panjang isinya.
  // Seperti tabel HTML: tiap kolom minimal selebar kata terpanjangnya (dan tidak terlalu sempit), sisa ruang dibagi menurut
  // panjang isi kolom. Tabel 6 kolom ke atas memakai huruf lebih kecil (7,6 pt; 8 kolom ke atas 7 pt), dan bila kata
  // terpanjang tetap tidak muat, huruf diperkecil sampai 7 pt (8 kolom ke atas 6,6 pt). Kata yang masih lebih lebar dari
  // kolomnya dipenggal dengan tanda hubung (T.penggalSel). Lebar dalam pt tanpa padding sel (4 + 4) dan garis (0,3).
  const teksNode = (v) => (v == null ? '' : typeof v === 'string' ? v : Array.isArray(v) ? v.map(teksNode).join('') : typeof v === 'object' ? teksNode(v.text) : String(v));
  T.UKURAN_TABEL = (kolom, dasar) => (kolom >= 8 ? Math.min(dasar, 7) : kolom >= 6 ? Math.min(dasar, 7.6) : dasar);
  T.lebarKolomTabel = (body, kolom, lebarIsi, font, dasar) => {
    const W = Math.max(40, (lebarIsi || 320) - kolom * 8 - (kolom + 1) * 0.3 - 0.6);
    const isi = Array(kolom).fill(0); const kata = Array(kolom).fill(0); // lebar pada huruf 1 pt
    body.forEach((r) => r.forEach((c, k) => {
      if (!c || k >= kolom || (c.colSpan || 1) > 1) return; const t = teksNode(c.text); if (!t.trim()) return; const tb = !!c.bold;
      t.split('\n').forEach((l) => { isi[k] = Math.max(isi[k], lebarTeks(l.trim(), font, 1, tb)); });
      t.split(/\s+/).forEach((w) => { if (w) kata[k] = Math.max(kata[k], lebarTeks(w, font, 1, tb) * 1.04); });
    }));
    const bagi = (uk) => {
      const maks = isi.map((x) => Math.max(x * uk * 1.03, 6)); const jumlahMaks = maks.reduce((a, x) => a + x, 0);
      if (jumlahMaks <= W) return { lebar: maks.map((x) => x + (W - jumlahMaks) * x / jumlahMaks), muat: true };
      // kolom tidak lebih sempit dari kata terpanjangnya, dan (bila isinya panjang) tidak kurang dari separuh bagian rata
      const min = maks.map((x, k) => Math.min(x + 1.5, Math.max(kata[k] * uk + 1.5, Math.min(x, W / kolom * 0.5))));
      const jumlahMin = min.reduce((a, x) => a + x, 0);
      // tidak muat: kolom berisi pendek (mis. "No") tetap utuh; hanya bagian kolom lebar di atas dasar yang diperkecil
      if (jumlahMin > W) { const dasar = min.map((x) => Math.min(x, W / kolom * 0.6)); const jd = dasar.reduce((a, x) => a + x, 0); const sisa = min.map((x, k) => x - dasar[k]); const js = sisa.reduce((a, x) => a + x, 0) || 1; return { lebar: dasar.map((x, k) => x + sisa[k] * (W - jd) / js), muat: false }; }
      const lebih = maks.map((x, k) => Math.max(0, x - min[k])); const jl = lebih.reduce((a, x) => a + x, 0) || 1;
      return { lebar: min.map((x, k) => x + (W - jumlahMin) * lebih[k] / jl), muat: true };
    };
    const batas = kolom >= 8 ? 6.6 : kolom >= 6 ? 7 : 7.6;
    let uk = T.UKURAN_TABEL(kolom, dasar); let h = bagi(uk);
    while (!h.muat && uk > batas) { uk = Math.max(batas, Math.round((uk - 0.2) * 10) / 10); h = bagi(uk); }
    return { widths: h.lebar.map((x) => Math.floor(x * 100) / 100), fontSize: uk, muat: h.muat };
  };
  // Pemenggalan kata yang lebih lebar dari kolomnya: dipotong di batas suku kata (sebelum konsonan+vokal) sejauh mungkin
  // ke kanan, diberi tanda hubung dan spasi sehingga pdfmake memutus baris di sana. Hanya kata yang memang tidak mungkin
  // muat satu baris yang dipenggal, jadi kedua potongan tidak pernah berada di baris yang sama.
  const VOKAL = /[aiueoAIUEO]/;
  T.penggalKata = (w, maks, ukur, dalam) => {
    if (w.length < 6 || ukur(w) <= (dalam ? maks * 0.97 : maks)) return w; maks *= 0.97; // potongan diberi sedikit kelonggaran
    let pos = -1;
    for (let k = w.length - 3; k >= 2; k--) { if (!/[A-Za-z]/.test(w[k]) || !/[A-Za-z]/.test(w[k - 1])) { if (w[k - 1] === '-' || w[k - 1] === '/') { if (ukur(w.slice(0, k)) <= maks) { pos = k; break; } } continue; } const dg = /^(ng|ny|kh|sy)$/i; const awalSuku = !VOKAL.test(w[k]) && (VOKAL.test(w[k + 1] || '') || (dg.test(w.slice(k, k + 2)) && VOKAL.test(w[k + 2] || ''))) && !dg.test(w.slice(k - 1, k + 1)); if (awalSuku && ukur(w.slice(0, k) + '-') <= maks) { pos = k; break; } }
    if (pos < 0) { pos = w.length - 1; while (pos > 2 && ukur(w.slice(0, pos) + '-') > maks) pos--; if (pos <= 2) return w; }
    const kepala = /[-/]$/.test(w.slice(0, pos)) ? w.slice(0, pos) : w.slice(0, pos) + '-';
    return kepala + ' ' + T.penggalKata(w.slice(pos), maks / 0.97, ukur, true);
  };
  T.penggalSel = (body, widths, font, ukuran) => {
    if (T.ukur('a', font, ukuran) == null) return; // tanpa ukuran huruf sungguhan: pdfmake sendiri memecah kata (tanpa tanda hubung)
    const ganti = (t, tebal, miring, maks) => String(t).replace(/\S{6,}/g, (w) => (/\d/.test(w) || !/[A-Za-z]{4}/.test(w) ? w : T.penggalKata(w, maks, (x) => lebarTeks(x, font, ukuran, tebal, miring))));
    const jalan = (v, maks, tebal, miring) => { if (Array.isArray(v)) v.forEach((x, k) => { if (typeof x === 'string') v[k] = ganti(x, tebal, miring, maks); else jalan(x, maks, tebal, miring); }); else if (v && typeof v === 'object') { const tb = v.bold != null ? v.bold : tebal; const mr = v.italics != null ? v.italics : miring; if (typeof v.text === 'string') v.text = ganti(v.text, tb, mr, maks); else jalan(v.text, maks, tb, mr); } };
    body.forEach((r) => { let k = 0; r.forEach((c) => { const sp = (c && c.colSpan) || 1; if (c && c.text != null && k < widths.length) { const maks = widths.slice(k, k + sp).reduce((a, x) => a + x, 0) + (sp - 1) * 8.3 - 0.5; if (typeof c.text === 'string') c.text = ganti(c.text, !!c.bold, false, maks); else jalan(c.text, maks, !!c.bold, false); } k += 1; }); });
  };
  T.TINGGI_BARIS_PECAH = 120; // pt: baris tabel setinggi ini (± 10 baris teks) boleh terpotong di pergantian halaman
  T.tabelPdf = (b, ctxBab, lebarIsi, G) => {
    const kolom = Math.max(1, ...b.baris.map((r) => r.reduce((n, c) => n + (c.colspan || 1), 0)));
    const peta = T.gabungTabel(b);
    const body = b.baris.map((r, ri) => {
      const baris = [];
      r.forEach((c, ci) => {
        const o = peta[ri][ci];
        if (o.tutup) { for (let k = 0; k < (c.colspan || 1); k++) baris.push({}); return; }
        const isi = c.lanjut ? '' : c.paragraf.map((ps) => T.runsPdf(ps, ctxBab)).reduce((a, x, k) => a.concat(k ? [{ text: '\n' }] : [], x), []);
        const sel = { text: isi, bold: ri === 0 && b.kepala ? true : undefined, fillColor: ri === 0 && b.kepala ? '#eef1f5' : undefined };
        if (o.rowSpan > 1) { sel.rowSpan = o.rowSpan; sel.verticalAlignment = 'middle'; }
        if ((c.colspan || 1) > 1) { sel.colSpan = c.colspan; baris.push(sel); for (let k = 1; k < c.colspan; k++) baris.push({}); } else baris.push(sel);
      });
      while (baris.length < kolom) baris.push({ text: '' });
      return baris.slice(0, kolom);
    });
    const gaya = (G && G.tabel) || { font: 'SourceSans', fontSize: 8.6 };
    const lk = T.lebarKolomTabel(body, kolom, lebarIsi, gaya.font, gaya.fontSize || 8.6);
    if (!lk.muat) T.penggalSel(body, lk.widths, gaya.font, lk.fontSize);
    const hr = b.kepala && body.length > 1 ? 1 : 0;
    // perkiraan tinggi tiap baris (pt): baris yang tinggi boleh terpotong di pergantian halaman (judul kolom diulang)
    // supaya tabel tidak melompat utuh ke halaman berikutnya dan meninggalkan halaman yang hampir kosong
    const fs = lk.fontSize; const lhT = lk.fontSize !== gaya.fontSize ? 1.12 : (gaya.lineHeight || 1.15);
    const tinggiBaris = body.map((r) => {
      let maks = 0; let k = 0;
      r.forEach((c) => { const sp = (c && c.colSpan) || 1; if (c && c.text != null && k < lk.widths.length && !(c.rowSpan > 1)) { const lebar = lk.widths.slice(k, k + sp).reduce((a, x) => a + x, 0) + (sp - 1) * 8.3; const n = teksNode(c.text).split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(lebarTeks(l, gaya.font, fs, !!c.bold) * 1.05 / Math.max(10, lebar))), 0); maks = Math.max(maks, n); } k += 1; });
      return maks * fs * lhT * 1.3 + 5;
    });
    const tinggi = tinggiBaris.slice(hr).some((t) => t > T.TINGGI_BARIS_PECAH);
    // keterangan tabel + judul kolom + baris isi pertama selalu bersama; judul kolom diulang di tiap halaman
    // baris isi pertama yang sangat tinggi tidak "dikunci" bersama judul kolom (blok tak terpecah setinggi itu bisa
    // melompat ke halaman berikutnya atau bahkan melewati batas bawah halaman); cukup judul kolom + awal baris pertama
    const keep = body.length > hr && hr && tinggiBaris[hr] + tinggiBaris[0] <= T.TINGGI_BARIS_PECAH * 1.6 ? 1 : 0;
    const node = { table: { headerRows: hr, keepWithHeaderRows: keep, widths: lk.widths, body, dontBreakRows: !tinggi }, style: 'tabel', margin: [0, 2, 0, 8], layout: { hLineWidth: (i, n) => (i === 0 || i === n.table.body.length || i === (n.table.headerRows || 0) ? 0.8 : 0.3), vLineWidth: () => 0.3, hLineColor: () => '#555', vLineColor: () => '#bbb', paddingLeft: () => 4, paddingRight: () => 4, paddingTop: () => 2.5, paddingBottom: () => 2.5 } };
    if (lk.fontSize !== gaya.fontSize) { node.fontSize = lk.fontSize; node.lineHeight = 1.12; }
    node._tinggiBaris = tinggiBaris; return node;
  };
  T.ornamen = (lebar) => { const c = lebar / 2; return { canvas: [{ type: 'line', x1: c - 34, y1: 5, x2: c - 7, y2: 5, lineWidth: 0.5, lineColor: '#888' }, { type: 'polyline', closePath: true, points: [{ x: c, y: 1 }, { x: c + 4, y: 5 }, { x: c, y: 9 }, { x: c - 4, y: 5 }], color: '#888' }, { type: 'line', x1: c + 7, y1: 5, x2: c + 34, y2: 5, lineWidth: 0.5, lineColor: '#888' }], margin: [0, 8, 0, 8] }; };
  const garisBawah = (lebar, warna) => ({ canvas: [{ type: 'line', x1: lebar / 2 - 22, y1: 0, x2: lebar / 2 + 22, y2: 0, lineWidth: 1.2, lineColor: warna || '#888' }], margin: [0, 6, 0, 18] });

  // ---------------- aturan pemenggalan halaman ----------------
  // Dipanggil pdfmake untuk tiap node saat tata letak (pageBreakBefore, vendor ditambal: posisi per baris, node asli,
  // daftar node linear, dan nilai 'ulang' = tata ulang tanpa memindah node). Node dari blokPdf membawa _k (kunci stabil)
  // dan _j (jenis). Keputusan dicatat di `putusan` agar lintasan berikutnya cukup menerapkannya tanpa menata ulang.
  //  - judul subbab/keterangan tabel ikut pindah bila sesudahnya tidak muat minimal 2 baris paragraf, gambar, atau awal tabel
  //  - paragraf: tidak boleh 1 baris sendirian di dasar halaman (yatim) atau di puncak halaman berikutnya (janda)
  //  - gambar yang terdorong ke halaman berikut: diperkecil sampai 70% agar muat, atau paragraf sesudahnya naik mengisi ruang
  T.pemutus = (o) => {
    const putusan = o.putusan || {}; const wadah = o.wadah; let lhBelajar = o.lh || 14;
    const catatPutusan = (node, isi, hal) => { const d = putusan[node._k] = Object.assign(putusan[node._k] || {}, isi); if (hal) { d._hal = hal; d._rel = !!o.relatif; d._sek = String(node._k).split(':')[0]; } return d; };
    const batas = (p) => p.top - p.verticalRatio * p.pageInnerHeight + p.pageInnerHeight;
    const lhDari = (pos) => { let lh = 0; for (let k = 1; k < pos.length; k++) if (pos[k].pageNumber === pos[k - 1].pageNumber) { const d = pos[k].top - pos[k - 1].top; if (d > 2 && (!lh || d < lh)) lh = d; } return lh; };
    const margin = (n) => { const m = n.margin; if (Array.isArray(m)) return m.length === 2 ? [m[0], m[1], m[0], m[1]] : m.slice(); return typeof m === 'number' ? [m, m, m, m] : [0, 0, 0, 0]; };
    const batasSeksi = (n) => n.pageBreak === 'before' && !n._k;
    const berikut = (daftar, idx) => { for (let g = idx + 1; g < daftar.length && g < idx + 600; g++) { const n = daftar[g]; if (batasSeksi(n)) return null; if (n._k) return n; } return null; };
    const sebelum = (daftar, idx) => { for (let g = idx - 1; g >= 0 && g > idx - 600; g--) { const n = daftar[g]; if (n._k) return n; if (batasSeksi(n)) return null; } return null; };
    const jenisTeks = (j) => j === 'p';
    // halaman tempat node sungguh dimulai: blok tak terpecah (gambar, kotak pendek) dan tabel yang judul kolomnya ikut
    // pindah menyisakan posisi semu di halaman lama (semua di satu "top"), jadi halaman itu baru dihitung bila ada ≥ 2 baris
    const halMulai = (n) => {
      const ps = n.positions; if (!ps || !ps.length) return 0; const akhir = ps[ps.length - 1].pageNumber;
      if (n._j === 'fig') return akhir;
      if (n._j !== 'tab' && n._j !== 'kotak') return ps[0].pageNumber;
      const per = new Map(); ps.forEach((q) => { if (!per.has(q.pageNumber)) per.set(q.pageNumber, new Set()); per.get(q.pageNumber).add(Math.round(q.top)); });
      // tabel yang barisnya boleh terpotong mencatat posisi per baris teks, sedangkan judul kolom (blok tak terpecah)
      // satu posisi saja: judul kolom + minimal 2 baris teks isi, bukan judul kolom dengan secuil baris pertama
      const t = n._j === 'tab' && n.table; const min = t && !t.dontBreakRows && t.headerRows && !t.keepWithHeaderRows ? 3 : 2;
      for (const [pg, tops] of per) if (tops.size >= min || pg === akhir) return pg;
      return akhir;
    };
    T._halMulai = halMulai;
    // pindahkan node (judul/keterangan) ke halaman berikutnya; judul langsung di atasnya ikut pindah bersamanya
    // kini: node yang sedang dinilai pdfmake (true = putus sebelum node itu; node lain diberi pageBreak lalu ditata ulang)
    const pindah = (daftar, idx, node, alasan, kini) => {
      let target = node; let k = idx; const u = node.positions[0].pageNumber;
      for (;;) { const pv = sebelum(daftar, k); if (!pv || pv._j !== 'h' || !pv.positions.length) break; const pl = pv.positions[pv.positions.length - 1]; if (pl.pageNumber !== u || pv.positions[0].verticalRatio < 0.02) break; target = pv; k = daftar.indexOf(pv); }
      catatPutusan(target, { putus: true, alasan }, target.positions[0].pageNumber);
      // node sesudahnya yang dulu diputus sendiri (mis. baris yatim) kini ikut pindah bersama judulnya: putusannya dibatalkan
      const nx = berikut(daftar, idx);
      if (nx && nx.pageBreak === 'before' && putusan[nx._k] && putusan[nx._k].putus) { delete putusan[nx._k].putus; delete nx.pageBreak; nx.pageBreakCalculated = false; target.pageBreak = 'before'; return 'ulang'; }
      if (target === (kini || node)) return true;
      target.pageBreak = 'before'; return 'ulang';
    };
    // tabel yang melompat utuh ke halaman berikutnya padahal halaman ini masih lapang (≥ 30% tinggi halaman):
    // baris boleh terpotong (judul kolom diulang), lalu bila perlu baris isi pertama pun boleh terpotong,
    // sehingga tabel mulai tepat sesudah keterangan/teks sebelumnya. Mengembalikan 'ulang' atau false.
    const longgarkan = (tab, pv) => {
      if (!tab || tab._j !== 'tab' || !tab.table || !pv || !pv.positions || !pv.positions.length) return false;
      const pl = pv.positions[pv.positions.length - 1]; const lh = lhDari(pv.positions) || lhBelajar;
      const ruang = batas(pl) - (pl.top + lh) - margin(pv)[3]; if (ruang < pl.pageInnerHeight * 0.3) return false;
      const t = tab.table; let k;
      if (t.dontBreakRows) k = Math.min(1, t.keepWithHeaderRows || 0); else if ((t.keepWithHeaderRows || 0) > 0 && t.headerRows) k = 0; else return false;
      t.dontBreakRows = false; t.keepWithHeaderRows = Math.min(t.keepWithHeaderRows || 0, k);
      catatPutusan(tab, { longgar: k }, pl.pageNumber); tab.pageBreakCalculated = false; return 'ulang';
    };
    const f = (ni, a1, a2, a3, daftar, idx) => {
      const node = ni._node; const pos = ni.positions;
      if (!node || !node._j || !daftar || !pos || !pos.length || o.mati) return false;
      node._coba = (node._coba || 0) + 1; if (node._coba > 8) return false;
      if (node._j === 'p') { const lh = lhDari(pos); if (lh) lhBelajar = lh; }
      // judul subbab dan keterangan tabel
      if (node._j === 'h' || node._j === 'cap') {
        const u = pos[pos.length - 1].pageNumber;
        // keterangan/judul yang langsung diikuti tabel: tabel dimulai di halaman yang sama bila masih ada ruang
        const nt = berikut(daftar, idx);
        if (nt && nt._j === 'tab' && nt.positions && nt.positions.length && pos[0].pageNumber === u && halMulai(nt) > u) { const r = longgarkan(nt, node); if (r) return r; }
        if (pos[0].verticalRatio < 0.02) return false;
        if (pos[0].pageNumber !== u) return pindah(daftar, idx, node, 'judul terpotong');
        const nx = berikut(daftar, idx); if (!nx || !nx.positions.length) return false;
        if (nx._j === 'fig' && node._j === 'h') return false; // diputuskan oleh gambar
        const np = nx.positions; let cukup;
        if (jenisTeks(nx._j)) { const di = np.filter((p) => p.pageNumber === u).length; cukup = di >= Math.min(2, np.length); }
        else cukup = halMulai(nx) === u;
        if (cukup) return false;
        return pindah(daftar, idx, node, node._j === 'cap' ? 'keterangan tabel' : 'judul subbab');
      }
      // gambar yang terdorong ke halaman berikutnya meninggalkan ruang kosong
      if (node._j === 'fig') {
        const u = halMulai(node); const pv = sebelum(daftar, idx);
        if (!pv || !pv.positions.length || !['p', 'h', 'cap', 'li'].includes(pv._j)) return false;
        const pl = pv.positions[pv.positions.length - 1]; if (pl.pageNumber !== u - 1) return false;
        const lhPv = lhDari(pv.positions) || lhBelajar; const ruang = batas(pl) - (pl.top + lhPv) - margin(pv)[3];
        if (ruang < lhBelajar * 3 && pv._j !== 'h') return false;
        const img = node._img; if (!img) return false;
        const capT = node._cap ? (Array.isArray(node._cap.text) ? node._cap.text.map((x) => x.text).join('') : String(node._cap.text || '')) : '';
        const baris = capT ? Math.max(1, Math.ceil(lebarTeks(capT, 'SourceSans', 8.6) * 1.04 / Math.max(60, (o.lebarIsi || 300) - 20))) : 0;
        const tinggiCap = capT ? baris * 8.6 * 1.2 * 1.3 + 10 : 0; const tinggi = 8 + img.height + tinggiCap;
        const kurang = tinggi - ruang;
        if (kurang > 0 && !node._diskala) {
          const s = (img.height - kurang - 2) / img.height;
          if (s >= 0.7) { img.width *= s; img.height *= s; node._diskala = true; const d = catatPutusan(node, {}, u - 1); d.skala = (d.skala || 1) * s; node.pageBreakCalculated = false; return 'ulang'; }
        }
        // paragraf sesudah gambar naik mengisi ruang; gambar menyusul sesudahnya
        const nx = berikut(daftar, idx);
        if (wadah && nx && ['p', 'li'].includes(nx._j) && (node._geserN || 0) < 6) {
          const ia = wadah.indexOf(node); const ib = wadah.indexOf(nx);
          if (ia >= 0 && ib > ia) { wadah.splice(ia, 1); wadah.splice(ib, 0, node); node._geserN = (node._geserN || 0) + 1; const d = catatPutusan(node, {}, u - 1); d.geser = (d.geser || 0) + 1; node.pageBreakCalculated = false; nx.pageBreakCalculated = false; pv.pageBreakCalculated = false; return 'ulang'; }
        }
        if (pv._j === 'h') return pindah(daftar, daftar.indexOf(pv), pv, 'judul subbab', node);
        return false;
      }
      // tabel sesudah paragraf/teks lain yang melompat ke halaman berikutnya dan meninggalkan ruang kosong besar
      if (node._j === 'tab') {
        const pv = sebelum(daftar, idx); if (!pv || !pv.positions || !pv.positions.length) return false;
        const pl = pv.positions[pv.positions.length - 1]; const u0 = pos[0].pageNumber;
        if (halMulai(node) <= u0 || pos[0].verticalRatio < 0.02) return false;
        const r = longgarkan(node, pv); if (r) return r;
        // tinggal judul kolom dan secuil baris pertama di dasar halaman: tabel (beserta keterangannya) pindah utuh
        if (pl.pageNumber !== u0 || !pos.some((q) => q.pageNumber === u0)) return false;
        if (pv._j === 'cap' || pv._j === 'h') return pv.positions[0].verticalRatio < 0.02 ? false : pindah(daftar, daftar.indexOf(pv), pv, pv._j === 'cap' ? 'keterangan tabel' : 'judul subbab', node);
        catatPutusan(node, { putus: true, alasan: 'awal tabel' }, u0); return true;
      }
      // kotak panjang yang terpotong: minimal 2 baris di halaman pertama
      if (node._j === 'kotak') {
        if (pos[0].verticalRatio < 0.02) return false;
        const u = halMulai(node); const per = new Set(pos.filter((q) => q.pageNumber === u).map((q) => Math.round(q.top)));
        if (pos[pos.length - 1].pageNumber !== u && per.size < 2) { catatPutusan(node, { putus: true, alasan: 'kotak terpotong' }, u); return true; }
        return false;
      }
      // paragraf: baris yatim (1 baris di dasar halaman) dan janda (1 baris di puncak halaman)
      if (node._j === 'p') {
        const u = pos[0].pageNumber; const akhir = pos[pos.length - 1].pageNumber; if (akhir === u) return false;
        const a = pos.filter((p) => p.pageNumber === u).length; const z = pos.filter((p) => p.pageNumber === akhir).length; const n = pos.length;
        if (a === 1 && n >= 2) { if (pos[0].verticalRatio < 0.02) return false; catatPutusan(node, { putus: true, alasan: 'baris yatim' }, u); return true; }
        if (z === 1 && n >= 3 && !node._bulu) {
          if (a >= 3) {
            const lh = lhDari(pos) || lhBelajar; const pa = pos.filter((p) => p.pageNumber === u); const t = pa[pa.length - 1];
            const E = Math.max(0, batas(t) - (t.top + lh)) + 3;
            const dulu = []; for (let g = idx - 1; g >= 0 && g > idx - 600; g--) { const m = daftar[g]; if (batasSeksi(m)) break; if (!m._k || !m.positions.length) continue; const lp = m.positions[m.positions.length - 1].pageNumber; if (lp < u) break; if (lp === u) dulu.push(m); }
            // jarak antarparagraf (maks. 3 pt per celah) dan spasi baris paragraf di halaman itu (maks. 6%) sedikit dilonggarkan
            // sehingga satu baris ikut turun dan 2 baris ada di halaman berikutnya; jarak tidak pernah terlihat seperti baris kosong
            const regang = dulu.filter((m) => m._lhDasar && m.positions[0].pageNumber === u).concat([node]);
            const nBaris = regang.reduce((n, m) => n + m.positions.filter((q) => q.pageNumber === u).length, 0);
            const tb = dulu.length ? Math.min(3, E / dulu.length) : 0; const R = E - tb * dulu.length; const fk = R > 0 ? 1 + R / Math.max(1, nBaris * lh) : 1;
            if (fk <= 1.06 && node._lhDasar) {
              dulu.forEach((m) => { if (!tb) return; const mm = margin(m); mm[3] += tb; m.margin = mm; const d = catatPutusan(m, {}); d.tambah = (d.tambah || 0) + tb; });
              if (fk > 1) regang.forEach((m) => { const d = catatPutusan(m, {}); d.lh = (d.lh || 1) * fk; m.lineHeight = m._lhDasar * d.lh; });
              catatPutusan(node, { janda: true }, akhir); node._bulu = true; node.pageBreakCalculated = false; return 'ulang';
            }
          }
          if (a <= 3 && akhir === u + 1 && pos[0].verticalRatio > 0.02) { catatPutusan(node, { putus: true, alasan: 'baris janda' }, u); return true; }
        }
      }
      return false;
    };
    // posisi setiap id (daftar isi, rentang bab) dicatat ulang sesudah setiap tata ulang, termasuk node yang
    // diberi pageBreak "before" (pdfmake tidak memanggil fungsi pemutus untuk node itu)
    f.catat = (daftar, nHal) => { if (!T._catat) return; const m = {}; let maks = 0; daftar.forEach((n) => { const ni = n.nodeInfo; if (!ni || !ni.startPosition) return; if (ni.id && m[ni.id] === undefined) m[ni.id] = ni.startPosition.pageNumber; maks = Math.max(maks, ni.startPosition.pageNumber); }); Object.assign(T._catat, m); T._catat._total = maks; };
    f.ringkas = true; return f;
  };

  // ---------------- definisi PDF ----------------
  T.definisi = async (B, set, opsi, posisi) => {
    opsi = Object.assign({ sampul: true, belakang: true, dummy: false, cuplikan: false }, opsi || {});
    const p = B.p; const lini = B.lini; const profil = B.profil; const G = GAYA(lini);
    const W = lini.ukuran.lebar_mm * MM, H = lini.ukuran.tinggi_mm * MM; const mg = lini.margin_mm.map((x) => x * MM);
    const lebarIsi = W - mg[0] - mg[2];
    const isi = []; const idHalaman = []; // id node yang dicatat posisinya
    const tandai = (id) => { idHalaman.push(id); return id; };
    const tahun = PB.tahunBuku(p);
    const daftarIsi = []; const daftarKet = [];
    const halBaru = () => ({ text: '', pageBreak: 'before' });
    // 1. sampul
    if (opsi.sampul && opsi.sampulDepan) isi.push({ image: opsi.sampulDepan, width: W, height: H, absolutePosition: { x: 0, y: 0 }, id: tandai('sampul') });
    // 2. halaman judul
    const daftarByline = B.book_chapter ? B.editor.map(PB.namaLengkap) : B.penulis.map(PB.namaLengkap); const banyak = daftarByline.length > 3;
    const byline = (B.book_chapter && daftarByline.length ? 'Editor:\n' : '') + daftarByline.join(banyak ? ', ' : '\n');
    const logo = profil.logo ? await T.gambarSiap(profil.logo, 900) : (profil.ikon ? await T.gambarSiap(profil.ikon, 400) : null); const logoLengkap = !!profil.logo;
    isi.push({ id: tandai('judul'), stack: [
      B.seri ? { text: B.seri.toUpperCase(), font: G.ak ? 'SourceSans' : G.fi, bold: true, fontSize: 8.2, characterSpacing: 1.6, color: G.warna, alignment: 'center', margin: [0, H * 0.16 - 16, 0, 6] } : { text: '' },
      { text: B.judul, font: G.fj, bold: G.ak, fontSize: G.ak ? 19 : 22, alignment: 'center', lineHeight: 1.12, margin: [0, B.seri ? 0 : H * 0.16, 0, 8] },
      B.subjudul ? { text: B.subjudul, font: G.fi, italics: true, fontSize: 11.5, alignment: 'center', margin: [0, 0, 0, 0] } : { text: '' },
      { text: byline, font: G.ak ? 'SourceSans' : G.fi, fontSize: daftarByline.length > 8 ? 8.6 : banyak ? 9.4 : 10.5, alignment: 'center', lineHeight: 1.3, margin: [0, banyak ? 24 : 34, 0, 0] },
      logo ? { image: logo.data, fit: logoLengkap ? [160, 34] : [90, 46], alignment: 'center', margin: [0, H * 0.2, 0, 6] } : { text: '', margin: [0, H * 0.24, 0, 0] },
      logoLengkap ? { text: '' } : { text: profil.merek || '', font: G.ak ? 'SourceSans' : G.fi, fontSize: 10, bold: true, alignment: 'center' },
      profil.nama_pt && profil.nama_pt !== profil.merek ? { text: profil.nama_pt, font: G.ak ? 'SourceSans' : G.fi, fontSize: 8.6, alignment: 'center', color: '#333', margin: [0, 1, 0, 0] } : { text: '' },
      { text: `${profil.kota || ''} ${tahun}`.trim(), font: G.ak ? 'SourceSans' : G.fi, fontSize: 9, alignment: 'center', color: '#444' }
    ], pageBreak: opsi.sampul && opsi.sampulDepan ? 'before' : undefined });
    // 3. halaman balik judul (kolofon): blok judul, peran, penerbit, kotak data buku/KDT, kotak hak cipta
    const cm = (mm) => String(Math.round(mm) / 10).replace('.', ','); // desimal Indonesia: 14,8
    const md = p.metadata; const isbnSah = p.isbn && p.isbn.pakai && PB.isbnSah(p.isbn.nomor);
    const isbnTeks = p.isbn && p.isbn.pakai ? (opsi.dummy || !p.isbn.nomor ? 'ISBN: (dalam proses pengajuan)' : `ISBN: ${p.isbn.nomor} (PDF)`) : '';
    const totalHal = posisi && posisi._total ? `${PB.romawi(posisi._romawi)} + ${posisi._arab} hlm.; ${cm(lini.ukuran.lebar_mm)} × ${cm(lini.ukuran.tinggi_mm)} cm` : `${cm(lini.ukuran.lebar_mm)} × ${cm(lini.ukuran.tinggi_mm)} cm`;
    const namaPolos = (arr) => arr.map((x) => x.nama).filter(Boolean);
    const penulisK = namaPolos(B.penulis); const editorK = B.book_chapter ? namaPolos(B.editor) : (md.penyunting ? [md.penyunting] : namaPolos(B.editor));
    const ukNama = penulisK.length > 12 ? 7.2 : penulisK.length > 6 ? 7.8 : 8.4; const fK = G.ak ? 'SourceSans' : G.fi;
    const peran = (label, nama, uk) => (nama.length ? [{ text: label, bold: true, fontSize: 7.4, color: '#555', margin: [0, 5, 0, 1] }, { text: nama.join(', '), fontSize: uk || 8.4, lineHeight: 1.3 }] : []);
    const blokJudul = [{ text: B.judul, bold: true, fontSize: 10.5, lineHeight: 1.15 }, B.subjudul ? { text: B.subjudul, italics: true, fontSize: 8.6, margin: [0, 1, 0, 0] } : null, B.seri ? { text: T.labelSeri(B.seri), fontSize: 8.2, margin: [0, 2, 0, 0] } : null].filter(Boolean)
      .concat(peran('Penulis', penulisK, ukNama), peran('Editor', editorK), peran('Cover', md.desain_sampul ? [md.desain_sampul] : []));
    // penerbit: logo, nama, kota–provinsi, kontak (alamat lengkap ada di website dan dokumen resmi)
    const kontak = [profil.email ? 'Surel: ' + profil.email : '', profil.website ? 'Laman: ' + PB.domain(profil) : '', profil.instagram ? 'Instagram: @' + String(profil.instagram).replace(/^@/, '') : ''].filter(Boolean);
    const blokPenerbit = [{ text: 'Diterbitkan oleh', italics: true, fontSize: 7.4, color: '#555', margin: [0, 0, 0, 3] }];
    if (logo) blokPenerbit.push({ image: logo.data, fit: logoLengkap ? [84, 24] : [26, 26], alignment: 'center', margin: [0, 0, 0, 3] });
    blokPenerbit.push({ text: [profil.nama_pt || profil.merek || ''].join(''), bold: true, fontSize: 8.2 });
    if (profil.nama_pt && profil.merek && !logoLengkap) blokPenerbit.push({ text: profil.merek, fontSize: 7.8 });
    const tempat = [profil.kota, profil.provinsi].filter(Boolean).join(', '); if (tempat) blokPenerbit.push({ text: tempat, fontSize: 7.8 });
    if (kontak.length) blokPenerbit.push({ text: kontak.join('  ·  '), fontSize: 7.4, color: '#333', margin: [0, 1, 0, 0] });
    if (profil.ikapi) blokPenerbit.push({ text: 'Anggota IKAPI ' + profil.ikapi, fontSize: 7.4 });
    const kdt = []; if (p.isbn && p.isbn.pakai && !opsi.dummy) { if (p.isbn.kdt_gambar) { const k = await T.gambarSiap(p.isbn.kdt_gambar, 1400); if (k) kdt.push({ image: k.data, fit: [lebarIsi, 140], margin: [0, 6, 0, 6] }); } else if (p.isbn.kdt) kdt.push({ table: { widths: ['*'], body: [[{ text: [{ text: 'Katalog Dalam Terbitan (KDT)\n', bold: true }, p.isbn.kdt], fontSize: 7, lineHeight: 1.2 }]] }, layout: { hLineWidth: () => 0.4, vLineWidth: () => 0.4 }, margin: [0, 6, 0, 6] }); }
    // kotak data buku (bila KDT resmi belum ada)
    const tglTerbit = md.tanggal_terbit ? PB.BULAN[+md.tanggal_terbit.slice(5, 7) - 1] + ' ' + tahun : tahun;
    const singkat = (arr) => (arr.length > 2 ? arr[0] + ', dkk.' : arr.join(' dan '));
    const dataBuku = [
      { text: B.book_chapter ? (editorK.length ? singkat(editorK) + (editorK.length > 1 ? ' (Eds.)' : ' (Ed.)') : 'Para penulis') : singkat(penulisK), bold: true },
      { text: B.judul + (B.subjudul ? ': ' + B.subjudul : '') },
      { text: `${md.edisi || 'Edisi pertama'}, ${tglTerbit}`, margin: [10, 0, 0, 0] }, { text: `${profil.kota || ''}: ${profil.merek || ''}, ${tahun}`.replace(/^: /, ''), margin: [10, 0, 0, 0] },
      { text: totalHal, margin: [10, 0, 0, 0] }, B.seri ? { text: `(${B.seri})`, margin: [10, 0, 0, 0] } : null, isbnTeks ? { text: isbnTeks, bold: true, margin: [10, 0, 0, 0] } : null
    ].filter(Boolean);
    // ISBN + barcode di halaman awal e-book (Perpusnas 11/2025, Pasal 16): halaman balik judul
    if (isbnSah && !opsi.dummy && root.PBSampul) { const bc = root.PBSampul.barcode(p.isbn.nomor, 4); if (bc) dataBuku.push({ image: bc.toDataURL('image/png'), fit: [104, 44], margin: [10, 4, 0, 0] }); }
    const kotak = (isiKotak, o) => ({ table: { widths: ['*'], body: [[{ stack: isiKotak, margin: [7, 5, 7, 5] }]] }, layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => '#555', vLineColor: () => '#555' }, margin: (o && o.margin) || [0, 8, 0, 0] });
    // bila KDT resmi ada: KDT dipasang, kotak data diringkas (edisi, halaman, ISBN, barcode tetap wajib tampil)
    const kotakData = [kotak((kdt.length ? dataBuku.slice(2) : dataBuku).map((x) => Object.assign({ alignment: 'left', fontSize: 7.6, lineHeight: 1.25 }, x, x.margin ? { margin: kdt.length ? [0, x.margin[1], 0, x.margin[3]] : x.margin } : {})))].concat(kdt);
    // hak cipta tetap pada penulis; penerbit memegang hak penerbitan edisi digital
    const pemegang = B.book_chapter ? 'Para Penulis' : 'Penulis';
    const hak = [{ text: `Hak cipta © ${tahun} pada ${pemegang}.`, bold: true }, `Hak penerbitan edisi digital pada ${profil.nama_pt || profil.merek || 'penerbit'}.`, { text: 'Hak cipta dilindungi undang-undang. Dilarang memperbanyak, menyebarluaskan, atau mengalihwujudkan sebagian atau seluruh isi buku ini dalam bentuk apa pun tanpa izin tertulis dari penulis dan penerbit.', margin: [0, 3, 0, 0] }];
    if (md.pernyataan_ai) hak.push({ text: md.pernyataan_ai, margin: [0, 3, 0, 0] });
    if (!G.ak) hak.push({ text: 'Buku ini adalah karya fiksi. Nama, tokoh, tempat, dan peristiwa merupakan hasil imajinasi; kemiripan dengan kejadian atau orang nyata adalah kebetulan belaka.', margin: [0, 3, 0, 0] });
    isi.push({ id: tandai('hakcipta'), pageBreak: 'before', font: fK, color: '#1a1a1a', stack: [
      { stack: blokJudul, alignment: 'center', margin: [0, H * 0.035, 0, 8] },
      { stack: blokPenerbit, alignment: 'center', margin: [0, 2, 0, 0] },
      ...kotakData,
      kotak(hak.map((x) => Object.assign({ alignment: 'left', fontSize: 7, lineHeight: 1.22 }, typeof x === 'string' ? { text: x } : x)), { margin: [0, 6, 0, 0] })
    ] });
    // 3b. kutipan UU Hak Cipta (selalu dipasang)
    if (D.KUTIPAN_UU) {
      const u = D.KUTIPAN_UU; const kecilUU = lini.ukuran.lebar_mm < 152; const fu = kecilUU ? 6.4 : 7; const lu = kecilUU ? 1.15 : 1.22; const isiUU = [{ text: u.judul, bold: true, fontSize: 8.6, alignment: 'center', margin: [0, 0, 0, 6] }];
      u.bagian.forEach((bg) => { isiUU.push({ text: bg.judul, bold: true, fontSize: 7.4, margin: [0, 4, 0, 2] }); bg.butir.forEach((t, i) => isiUU.push(bg.butir.length > 1 ? { columns: [{ width: 14, text: `(${i + 1})` }, { width: '*', text: t }], columnGap: 2, fontSize: fu, lineHeight: lu, alignment: 'left', margin: [0, 0, 0, 2] } : { text: t, fontSize: fu, lineHeight: lu, alignment: 'left', margin: [0, 0, 0, 2] })); });
      if (u.catatan) isiUU.push({ text: u.catatan, italics: true, fontSize: fu - 0.4, color: '#444', lineHeight: lu, alignment: 'left', margin: [0, 5, 0, 0] });
      isi.push({ id: tandai('uu'), pageBreak: 'before', font: fK, stack: [kotak(isiUU, { margin: [0, H * (lini.ukuran.lebar_mm < 152 ? 0.01 : 0.06), 0, 0] })] });
    }
    // 4. bagian depan (persembahan, pengantar)
    const ctxKosong = (idBab, g, c) => ({ idBab, catatan: [], sub: [], ket: [], gambar: g, catatanKaki: c });
    for (let i = 0; i < B.depan.length; i++) {
      const d = B.depan[i]; const id = tandai('depan_' + i);
      if (d.jenis === 'persembahan') { isi.push(halBaru()); isi.push({ id, stack: (await T.blokPdf(d.blok, ctxKosong(id, d.gambar), G, lebarIsi, opsi)).map((x) => Object.assign(x, { alignment: 'center', italics: true, leadingIndent: 0 })), margin: [20, H * 0.25, 20, 0] }); continue; }
      isi.push(halBaru()); isi.push({ id, text: d.judul, style: 'judulDepan', margin: [0, 24, 0, 4] }); isi.push(garisBawah(lebarIsi));
      daftarIsi.push({ id, teks: d.judul, romawi: true, level: 0 });
      const ctx = ctxKosong(id, d.gambar, d.catatan); isi.push(...await T.blokPdf(d.blok, ctx, G, lebarIsi, opsi));
    }
    // 5. daftar isi (dan daftar tabel/gambar) diisi nomor dari lintasan 1
    const nomorHal = (id) => { if (!posisi || !posisi[id]) return '000'; const pg = posisi[id]; return pg >= posisi._awalArab ? String(pg - posisi._awalArab + 1) : PB.romawi(pg - posisi._awalRomawi + 1); };
    const tempatDaftar = isi.length; // disisipkan setelah semua entri diketahui
    // 6. bab
    const ctxBabs = [];
    const awalIsi = isi.length; // untuk berkas preliminari ISBN: dipotong mulai dari sini
    const babs = opsi.cuplikan ? B.bab.slice(0, opsi.cuplikan_bab || 1) : B.bab;
    for (let i = 0; i < babs.length; i++) {
      const b = babs[i]; const idBab = tandai('bab_' + i); const ctx = ctxKosong(idBab, b.gambar, b.catatan); ctxBabs.push(ctx);
      isi.push(halBaru());
      const no = b.no_tetap != null ? b.no_tetap : babs.slice(0, i + 1).filter((x) => !x.tanpa_nomor).length; const label = b.tanpa_nomor ? ' ' : `BAB ${no}`;
      isi.push({ id: idBab, text: label, style: 'labelBab', margin: [0, G.ak ? 28 : 40, 0, 6] });
      isi.push({ text: b.judul, style: 'judulBab', margin: [0, 0, 0, 2] });
      isi.push(G.ak ? garisBawah(lebarIsi, lini.sampul && lini.sampul.warna2) : T.ornamen(lebarIsi, G));
      if (B.book_chapter) {
        if (b.penulis && b.penulis.length) isi.push({ text: b.penulis.join(', '), alignment: 'center', bold: true, fontSize: 9.5, font: 'SourceSans', margin: [0, 0, 0, 2] });
        if (b.afiliasi && b.afiliasi.length) isi.push({ text: b.afiliasi.join('\n'), alignment: 'center', italics: true, fontSize: 8.2, font: 'SourceSans', color: '#444', margin: [0, 0, 0, 10] });
        if (b.abstrak && b.abstrak.length) isi.push({ table: { widths: ['*'], body: [[{ stack: [{ text: 'Abstrak', bold: true, font: 'SourceSans', fontSize: 8.6, margin: [0, 0, 0, 2] }, ...b.abstrak.map((a) => ({ text: T.runsPdf(a.runs), style: 'abstrak', margin: [0, 0, 0, 2] })), b.kata_kunci ? { text: [{ text: 'Kata kunci: ', bold: true }, { text: b.kata_kunci, italics: true }], fontSize: 8.4 } : { text: '' }], margin: [6, 5, 6, 5] }]] }, layout: { hLineWidth: (k) => (k === 0 || k === 1 ? 0.5 : 0), vLineWidth: () => 0, hLineColor: () => '#888' }, margin: [0, 0, 0, 12] });
      }
      daftarIsi.push({ id: idBab, label: G.ak && !b.tanpa_nomor ? `Bab ${no}` : '', teks: b.judul, level: 0, penulis: B.book_chapter && b.penulis ? b.penulis.join(', ') : '' });
      isi.push(...await T.blokPdf(b.blok, ctx, G, lebarIsi, opsi));
      if (G.ak && !B.book_chapter) ctx.sub.forEach((s) => { const m = s.teks.match(/^((?:[A-Z]|\d+|[ivxlcdm]+)[.)]|\d+(?:\.\d+)+\.?)\s+(.*)$/i); daftarIsi.push({ id: s.id, label: m ? m[1] : '', teks: m ? m[2] : s.teks, level: 1 }); });
      ctx.ket.forEach((k) => daftarKet.push(k));
      if (ctx.catatan.length && b.catatan) { isi.push({ text: 'Catatan', style: 'h3', margin: [0, 14, 0, 4] }); ctx.catatan.forEach((fid, k) => isi.push({ text: [{ text: `${k + 1}. ` }, ...T.runsPdf(b.catatan[fid] || [])], style: 'kecil', margin: [0, 0, 0, 2] })); }
    }
    const idAkhirBab = tandai('akhir_bab'); isi.push({ id: idAkhirBab, text: '', fontSize: 1 });
    // 7. bagian belakang
    if (!opsi.cuplikan) {
      for (let i = 0; i < B.belakang.length; i++) {
        const d = B.belakang[i]; const id = tandai('bel_' + i);
        isi.push(halBaru()); isi.push({ id, text: d.judul, style: 'judulDepan', margin: [0, 24, 0, 4] }); isi.push(garisBawah(lebarIsi));
        daftarIsi.push({ id, teks: d.judul, level: 0, belakang: true });
        isi.push(...await T.blokPdf(d.blok.map((x) => (d.jenis === 'pustaka' && x.t === 'p' ? Object.assign({}, x, { t: 'pustaka' }) : x)).concat(T.ajakanPenerbit(d, profil)), ctxKosong(id, d.gambar, d.catatan), G, lebarIsi, opsi));
      }
    } else {
      const id = tandai('cuplikan'); isi.push(halBaru());
      isi.push({ id, stack: [{ text: 'Cuplikan', style: 'judulDepan', margin: [0, H * 0.2, 0, 10] }, { text: `Ini adalah cuplikan dari buku "${B.judul}". Edisi lengkap tersedia di Google Play Books${md.url_gplay ? ':' : '.'}`, alignment: 'center', style: 'isi' }, md.url_gplay ? { text: md.url_gplay, alignment: 'center', color: '#1f3a5f', link: md.url_gplay, margin: [0, 6, 0, 0], fontSize: 9 } : { text: '' }, { text: profil.merek + (profil.website ? ' · ' + profil.website : ''), alignment: 'center', margin: [0, 20, 0, 0], style: 'kecil' }] });
    }
    // 8. sampul belakang
    const adaBelakang = opsi.belakang && opsi.sampulBelakang && !opsi.cuplikan;
    if (adaBelakang) { const id = tandai('sampul_belakang'); isi.push({ id, image: opsi.sampulBelakang, width: W, height: H, absolutePosition: { x: 0, y: 0 }, pageBreak: 'before' }); }
    // sisipkan daftar isi
    const blokDaftar = [];
    if (daftarIsi.length) {
      const idDI = tandai('daftar_isi'); blokDaftar.push(halBaru()); blokDaftar.push({ id: idDI, text: 'Daftar Isi', style: 'judulDepan', margin: [0, 24, 0, 4] }); blokDaftar.push(garisBawah(lebarIsi));
      // entri Daftar Isi sendiri (serta Daftar Tabel/Gambar bila ada) disisipkan setelah bagian depan
      const adaKet = (j) => lini.daftar_tabel_gambar && !opsi.cuplikan && daftarKet.some((k) => k.jenis === j);
      const ekstraDI = [{ id: idDI, teks: 'Daftar Isi', romawi: true, level: 0 }].concat(adaKet('tabel') ? [{ id: 'daftar_tabel', teks: 'Daftar Tabel', romawi: true, level: 0 }] : [], adaKet('gambar') ? [{ id: 'daftar_gambar', teks: 'Daftar Gambar', romawi: true, level: 0 }] : []);
      const posBab = daftarIsi.findIndex((e) => !e.romawi); daftarIsi.splice(posBab < 0 ? daftarIsi.length : posBab, 0, ...ekstraDI);
      const fDI = G.ak ? 'SourceSerif' : G.fi; const ukDI = lini.ukuran_isi || 10; const lebarBab = daftarIsi.some((e) => e.label && !e.level) ? (T.ukur('Bab 99', fDI, ukDI, true) || 30) + 6 : 0;
      const lebarSub = daftarIsi.some((e) => e.level && e.label) ? Math.max(...daftarIsi.filter((e) => e.level && e.label).map((e) => (T.ukur(e.label, fDI, ukDI, false) || 12))) + 5 : 0;
      daftarIsi.forEach((e) => blokDaftar.push(T.entriDaftar({ label: e.label, judul: e.teks, hal: nomorHal(e.id), font: fDI, ukuran: ukDI, tebal: !e.level && G.ak, lebar: lebarIsi, indent: e.level ? lebarBab : 0, lebarLabel: e.level ? (e.label ? lebarSub : 0) : (e.label ? lebarBab : 0), sub: e.penulis, margin: [0, e.level ? 1 : 4, 0, 0] })));
      if (lini.daftar_tabel_gambar && !opsi.cuplikan) ['tabel', 'gambar'].forEach((j) => {
        const ent = daftarKet.filter((k) => k.jenis === j); if (!ent.length) return;
        const idD = tandai('daftar_' + j); blokDaftar.push(halBaru()); blokDaftar.push({ id: idD, text: j === 'tabel' ? 'Daftar Tabel' : 'Daftar Gambar', style: 'judulDepan', margin: [0, 24, 0, 4] }); blokDaftar.push(garisBawah(lebarIsi));
        const lebarK = Math.max(...ent.map((e) => lebarTeks(e.label || '', fDI, ukDI, true))) + 8;
        ent.forEach((e) => blokDaftar.push(T.entriDaftar({ label: e.label, judul: e.label ? e.judul : e.teks, hal: nomorHal(e.id), font: fDI, ukuran: ukDI, tebal: false, lebar: lebarIsi, indent: 0, lebarLabel: e.label ? lebarK : 0, margin: [0, 3, 0, 0] })));
      });
    }
    isi.splice(tempatDaftar, 0, ...blokDaftar);
    if (posisi) T._penanda = daftarIsi.map((e, i) => ({ id: e.id, teks: [e.label, e.teks].filter(Boolean).join(' '), level: e.level ? 1 : 0, i, hal: posisi[e.id] || 0 })).sort((a, b) => a.hal - b.hal || a.i - b.i);
    // berkas preliminari (halaman judul, balik judul, prakata, daftar isi) untuk pengajuan ISBN: nomor halaman tetap dari naskah lengkap (lintasan 1)
    if (opsi.preliminari && posisi) isi.splice(awalIsi + blokDaftar.length);
    // nomor halaman & judul berjalan
    const polos = new Set(); const babPerHal = {};
    if (posisi) {
      ['sampul', 'judul', 'hakcipta', 'uu', 'sampul_belakang'].forEach((k) => posisi[k] && polos.add(posisi[k]));
      Object.keys(posisi).filter((k) => /^(bab_|depan_|bel_|daftar_)/.test(k)).forEach((k) => polos.add(posisi[k]));
      const awal = Object.keys(posisi).filter((k) => /^bab_/.test(k)).map((k) => ({ hal: posisi[k], i: +k.slice(4) })).sort((a, b) => a.hal - b.hal);
      for (let h = 1; h <= posisi._total; h++) { const s = awal.filter((x) => x.hal <= h).pop(); if (s && (!posisi.akhir_bab || h <= posisi.akhir_bab)) babPerHal[h] = babs[s.i] ? babs[s.i].judul : ''; }
    }
    const nomorTampil = (c) => { if (!posisi) return String(c); if (c >= posisi._awalArab) return String(c - posisi._awalArab + 1); if (c >= posisi._awalRomawi) return PB.romawi(c - posisi._awalRomawi + 1); return ''; };
    const tanpaNomor = (c) => !posisi || c < (posisi._awalNomor || posisi._awalRomawi || 1) || (posisi.sampul_belakang && c === posisi.sampul_belakang);
    const dd = {
      pageSize: { width: W, height: H }, pageMargins: [mg[0], mg[1] + 6, mg[2], mg[3] + 4],
      info: { title: B.judul, author: B.book_chapter ? B.editor.map((x) => x.nama).join(', ') : B.penulis.map((x) => x.nama).join(', '), subject: md.sinopsis ? md.sinopsis.slice(0, 300) : '', keywords: (md.kata_kunci || []).join(', '), creator: profil.merek || 'Publisher Studio MRK', producer: 'Publisher Studio MRK' },
      defaultStyle: { font: G.fi, fontSize: lini.ukuran_isi || 10.5, lineHeight: lini.spasi || 1.35, color: '#1a1a1a' },
      styles: { isi: G.isi, labelBab: G.labelBab, judulBab: G.judulBab, judulDepan: G.judulDepan, h2: G.h2, h3: G.h3, h4: G.h4, caption: G.caption, kutipan: G.kutipan, pustaka: G.pustaka, tabel: G.tabel, kecil: G.kecil, abstrak: G.abstrak },
      header: (c, total) => {
        if ((adaBelakang && c === total) || tanpaNomor(c) || polos.has(c) || !babPerHal[c]) return null;
        const kiri = c % 2 === 0; return { text: kiri ? B.judul : babPerHal[c], alignment: kiri ? 'left' : 'right', fontSize: 7.4, italics: !G.ak, font: G.ak ? 'SourceSans' : G.fi, color: '#7a7a7a', margin: [mg[0], mg[1] * 0.55, mg[2], 0] };
      },
      footer: (c, total) => {
        if (T._catat) T._catat._halaman = total; // jumlah halaman sebenarnya dari pdfmake
        const belakangIni = adaBelakang && c === total;
        const nomor = belakangIni || tanpaNomor(c) || (posisi && [posisi.sampul, posisi.judul, posisi.hakcipta, posisi.uu].includes(c)) ? null : { text: nomorTampil(c), alignment: 'center', fontSize: 8.5, font: G.ak ? 'SourceSans' : G.fi, color: '#555', margin: [0, mg[3] * 0.35, 0, 0] };
        // PDF bertanda pembeli: nama & nomor pesanan di setiap halaman kecuali sampul
        if (!opsi.tanda_pembeli || belakangIni || (posisi && (c === posisi.sampul || c === posisi.sampul_belakang))) return nomor;
        const tanda = { text: opsi.tanda_pembeli, alignment: 'center', fontSize: 6.4, font: 'SourceSans', color: '#8a8a8a', margin: [mg[0], nomor ? 1 : mg[3] * 0.5, mg[2], 0] };
        return { stack: nomor ? [nomor, tanda] : [tanda] };
      },
      pageBreakBefore: T.pemutus({ putusan: opsi._putusan || (opsi._putusan = {}), wadah: isi, lebarIsi, lh: (lini.ukuran_isi || 10.5) * (lini.spasi || 1.35) * 1.27 }),
      content: isi
    };
    dd._pemutus = { lebarIsi, lh: (lini.ukuran_isi || 10.5) * (lini.spasi || 1.35) * 1.27 };
    if (opsi.dummy && !opsi.preliminari) dd.watermark = { text: 'NASKAH PENGAJUAN ISBN', color: '#9aa7b8', opacity: 0.18, bold: true, fontSize: 30 };
    else if (opsi.tanda_air) dd.watermark = { text: opsi.tanda_air, color: '#9aa7b8', opacity: 0.07, bold: true, fontSize: 22 };
    if (opsi.sampul && opsi.sampulDepan) dd.background = (c) => (c === 1 ? { canvas: [{ type: 'rect', x: 0, y: 0, w: W, h: H, color: '#ffffff' }] } : null);
    return dd;
  };

  // Lintasan 1 (catat posisi) lalu lintasan 2 (final). Mengembalikan blob dan statistik halaman.
  // Lintasan 0: aturan pemenggalan diputuskan per bagian (bab, bagian depan/belakang) dalam dokumen kecil terpisah.
  // Tiap bagian mulai di halaman baru, jadi keputusannya sama dengan di buku utuh, tetapi menata ulang satu bab jauh
  // lebih cepat daripada menata ulang ratusan halaman untuk setiap baris yang dipindah.
  T.putuskanPerBagian = async (pm, B, set, opsi) => {
    const dd = await T.definisi(B, set, opsi, null); const isi = dd.content; const bagian = []; let mulai = 0;
    for (let k = 1; k <= isi.length; k++) if (k === isi.length || isi[k].pageBreak === 'before') { bagian.push(isi.slice(mulai, k)); mulai = k; }
    for (const bg of bagian) {
      if (!bg.some((n) => n && n._k)) continue;
      if (bg[0].pageBreak === 'before') bg[0] = Object.assign({}, bg[0], { pageBreak: undefined });
      await T.keBlob(pm, { pageSize: dd.pageSize, pageMargins: dd.pageMargins, defaultStyle: dd.defaultStyle, styles: dd.styles, content: bg, pageBreakBefore: T.pemutus(Object.assign({ putusan: opsi._putusan, wadah: bg, relatif: true }, dd._pemutus)) });
    }
    return opsi._putusan;
  };
  T.pdf = async (B, set, opsi) => {
    const pm = await T.muatPdfMake(); await T.siapkanUkur(pm);
    opsi = Object.assign({}, opsi, { _putusan: {} });
    if (!opsi.tanpa_aturan_halaman) { try { await T.putuskanPerBagian(pm, B, set, opsi); } catch (e) { console.warn('Aturan halaman per bagian dilewati:', e); opsi._putusan = {}; } }
    T._catat = {}; await T.keBlob(pm, await T.definisi(B, set, opsi, null)); const pos = T._catat; T._catat = null; const adaSB = opsi.belakang && opsi.sampulBelakang && !opsi.cuplikan; if (pos._halaman) { pos._total = Math.max(pos._total || 0, pos._halaman); if (adaSB && !pos.sampul_belakang) pos.sampul_belakang = pos._halaman; }
    const babKeys = Object.keys(pos).filter((k) => /^bab_/.test(k));
    const awalArab = babKeys.length ? Math.min(...babKeys.map((k) => pos[k])) : (pos.akhir_bab || 1);
    const kandidatRomawi = ['daftar_isi', ...Object.keys(pos).filter((k) => /^(depan_|daftar_)/.test(k))].map((k) => pos[k]).filter(Boolean);
    pos._awalArab = awalArab; pos._awalRomawi = 1; pos._awalNomor = kandidatRomawi.length ? Math.min(...kandidatRomawi) : awalArab; // romawi dihitung sejak halaman pertama (sampul), tetapi baru dicetak mulai kata pengantar/daftar isi
    const akhir = pos.sampul_belakang ? pos.sampul_belakang - 1 : pos._total;
    pos._romawi = Math.max(0, awalArab - 1); pos._arab = Math.max(0, akhir - awalArab + 1);
    T._catat = {}; const blob = await T.keBlob(pm, await T.definisi(B, set, opsi, pos)); const pos2 = T._catat; T._catat = null; if (pos2._halaman) { pos2._total = Math.max(pos2._total || 0, pos2._halaman); if (adaSB && !pos2.sampul_belakang) pos2.sampul_belakang = pos2._halaman; }
    // statistik halaman berdasarkan lintasan 2
    const bk = Object.keys(pos2).filter((k) => /^bab_/.test(k)).sort((a, b) => pos2[a] - pos2[b]);
    const awal2 = bk.length ? pos2[bk[0]] : 1; const belakang = Object.keys(pos2).filter((k) => /^bel_|^cuplikan$/.test(k)).map((k) => pos2[k]);
    const akhirInti = (belakang.length ? Math.min(...belakang) : (pos2.sampul_belakang || pos2._total + 1)) - 1;
    const rentangBab = bk.map((k, i) => ({ i: +k.slice(4), dari: pos2[k] - awal2 + 1, sampai: (i + 1 < bk.length ? pos2[bk[i + 1]] - 1 : akhirInti) - awal2 + 1 }));
    // penanda (bookmark) PDF: daftar isi otomatis di Google Play Books dan pembaca PDF
    let blobAkhir = blob; try { if (T._penanda && T._penanda.length && !opsi.preliminari) blobAkhir = await T.tambahPenanda(blob, T._penanda); } catch (e) { console.warn('Penanda PDF dilewati:', e); } T._penanda = null;
    return { blob: blobAkhir, statistik: { halaman_total: pos2._total, halaman_romawi: Math.max(0, awal2 - 1), halaman_arab: Math.max(0, (pos2.sampul_belakang ? pos2.sampul_belakang - 1 : pos2._total) - awal2 + 1), halaman_inti: Math.max(0, akhirInti - awal2 + 1), rentang_bab: rentangBab, ukuran_kb: Math.round(blob.size / 1024), penyesuaian: T.daftarPenyesuaian(opsi._putusan, pos2, awal2) } };
  };

  // ringkasan penyesuaian otomatis untuk tab Layout (nomor halaman isi seperti tercetak)
  T.daftarPenyesuaian = (putusan, pos, awalArab) => {
    const out = [];
    Object.values(putusan || {}).forEach((d) => {
      if (!d._hal) return; const dasar = d._rel ? pos[d._sek] : 1; if (!dasar) return; const abs = (d._rel ? dasar + d._hal - 1 : d._hal) + (d.putus ? 1 : 0);
      const jenis = d.putus ? (d.alasan === 'baris yatim' || d.alasan === 'baris janda' ? 'paragraf pindah utuh agar tidak ada satu baris sendirian' : `${d.alasan || 'judul subbab'} pindah ke halaman berikutnya bersama teks sesudahnya`) : d.janda ? 'jarak antarparagraf dilonggarkan sedikit agar baris terakhir paragraf tidak sendirian' : d.skala ? `gambar diperkecil menjadi ${Math.round(d.skala * 100)}% agar muat` : d.geser ? 'gambar dipindah sesudah paragraf berikutnya agar tidak ada ruang kosong' : d.longgar != null ? 'baris tabel boleh terpotong di pergantian halaman agar tabel mulai tepat sesudah keterangannya' : '';
      if (jenis) out.push({ hal: abs >= awalArab ? abs - awalArab + 1 : PB.romawi(abs), urut: abs, jenis });
    });
    return out.sort((a, b) => a.urut - b.urut).map((x) => ({ hal: x.hal, jenis: x.jenis }));
  };

  // ---------------- v1.24: draf ber-watermark untuk penulis ----------------
  // Teks "DRAF untuk pemeriksaan penulis" + nama penulis digambar miring langsung ke isi setiap halaman (bukan anotasi),
  // sehingga ikut tercetak dan tidak bisa disembunyikan dari menu pembaca PDF. L = pdf-lib.
  const ascii = (t) => String(t || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\x7E]/g, '');
  T.capDraf = async (blob, L, nama) => {
    const doc = await L.PDFDocument.load(blob instanceof Blob ? await blob.arrayBuffer() : blob);
    const fB = await doc.embedFont(L.StandardFonts.HelveticaBold); const fR = await doc.embedFont(L.StandardFonts.Helvetica);
    const t1 = 'DRAF untuk pemeriksaan penulis'; const t2 = ascii(nama || ''); const warna = L.rgb(0.55, 0.12, 0.12);
    doc.getPages().forEach((pg) => {
      const { width: w, height: h } = pg.getSize(); const a = Math.atan2(h, w); const sd = (a * 180) / Math.PI;
      const u1 = Math.min(w * 0.075, (Math.hypot(w, h) * 0.8) / Math.max(1, fB.widthOfTextAtSize(t1, 1)));
      const tulis = (t, f, u, geser) => { const tw = f.widthOfTextAtSize(t, u); const cx = w / 2 + Math.sin(a) * geser; const cy = h / 2 - Math.cos(a) * geser; pg.drawText(t, { x: cx - (Math.cos(a) * tw) / 2, y: cy - (Math.sin(a) * tw) / 2, size: u, font: f, color: warna, opacity: 0.17, rotate: L.degrees(sd) }); };
      tulis(t1, fB, u1, 0);
      if (t2) { const u2 = Math.min(u1 * 0.55, (Math.hypot(w, h) * 0.75) / Math.max(1, fR.widthOfTextAtSize(t2, 1))); tulis(t2, fR, u2, u1 * 1.1); }
      pg.drawText(ascii(`DRAF - ${nama ? nama + ' - ' : ''}tidak untuk disebarkan`), { x: w * 0.06, y: h - Math.min(18, h * 0.025), size: Math.max(5.5, w * 0.012), font: fR, color: warna, opacity: 0.5 });
    });
    doc.setTitle('DRAF - ' + (doc.getTitle() || '')); return new Blob([await doc.save()], { type: 'application/pdf' });
  };

  // ---------------- v1.24: pemeriksaan otomatis (QC) naskah asli vs hasil layout ----------------
  // halaman: [{ teks, gambar }] per halaman PDF (indeks 0 = halaman 1), diambil dengan pdf.js (U.isiHalamanPdf).
  // Setiap paragraf naskah dicari di teks halaman babnya per potongan 6 kata; paragraf yang < 80% potongannya
  // ditemukan dilaporkan "tidak ditemukan". Jumlah kata, gambar dan tabel per bab juga dibandingkan.
  const normQc = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  T.periksaQc = (B, halaman, stat) => {
    const romawi = (stat && stat.halaman_romawi) || 0; const rentang = (stat && stat.rentang_bab) || [];
    const kepala = [B.judul].concat(B.bab.map((b) => b.judul)).map(normQc).filter(Boolean).sort((x, y) => y.length - x.length);
    // kepala halaman (judul buku/bab) dan nomor halaman hanya dibuang di awal atau akhir teks halaman
    const bersihkan = (t, no) => { let s = normQc(t); const n = String(no); for (let u = 0; u < 3; u++) { const s0 = s; if (s.startsWith(n + ' ')) s = s.slice(n.length + 1); if (s.endsWith(' ' + n)) s = s.slice(0, -n.length - 1); kepala.forEach((k) => { if (s.startsWith(k + ' ')) s = s.slice(k.length + 1); if (s.endsWith(' ' + k)) s = s.slice(0, -k.length - 1); }); if (s === s0) break; } return s; };
    const hasil = []; let total = { cek: 0 };
    B.bab.forEach((bab, i) => {
      const r = rentang.find((x) => x.i === i) || rentang[i]; if (!r) return;
      const hal = halaman.slice(romawi + r.dari - 1, romawi + r.sampai); const teksBab = ' ' + hal.map((h, k) => bersihkan(h.teks, r.dari + k)).join(' ') + ' ';
      const kataLayout = teksBab.trim() ? teksBab.trim().split(' ').length : 0; const gambarLayout = hal.reduce((n, h) => n + (h.gambar || 0), 0);
      let kataNaskah = 0, gambarNaskah = 0, tabelNaskah = 0; const hilang = []; const tabelHilang = [];
      const ada = (kata) => { if (kata.length < 3) return true; const pot = []; for (let k = 0; k < kata.length; k += 6) { const c = kata.slice(k, k + 6); if (c.length < 3 && pot.length) { pot[pot.length - 1] = pot[pot.length - 1].concat(c); } else pot.push(c); } const ok = pot.filter((c) => teksBab.includes(' ' + c.join(' ') + ' ')).length; return ok / pot.length >= 0.8; };
      const runsTeks = (runs) => (runs || []).filter((x) => !x.fn).map((x) => x.x).join('');
      (bab.blok || []).forEach((b) => {
        if (b.t === 'gambar') { gambarNaskah++; return; }
        if (b.t === 'tabel') { tabelNaskah++; const sel = (b.baris || []).map((row) => row.map((c) => (c.lanjut ? '' : (c.paragraf || []).map(runsTeks).join(' '))).join(' ')); const kataT = normQc(sel.join(' ')).split(' ').filter(Boolean); kataNaskah += kataT.length; const kepalaT = normQc(sel[0] || '').split(' ').filter(Boolean); if (!ada(kepalaT)) tabelHilang.push(String(sel[0] || '').slice(0, 80)); return; }
        if (b.t === 'rumus' || b.t === 'pemisah' || b.t === 'karya') return;
        const t = runsTeks(b.runs); const kata = normQc(t).split(' ').filter(Boolean); kataNaskah += kata.length;
        if (!ada(kata)) hilang.push({ jenis: b.t === 'li' ? 'butir daftar' : /^h\d/.test(b.t) ? 'judul' : b.t === 'caption' ? 'keterangan' : 'paragraf', teks: t.replace(/\s+/g, ' ').trim().slice(0, 90) });
      });
      const rasio = kataNaskah ? kataLayout / kataNaskah : 1;
      const catatan = [];
      if (hilang.length) catatan.push(`${hilang.length} bagian teks tidak ditemukan di PDF`);
      if (tabelHilang.length) catatan.push(`${tabelHilang.length} tabel tidak ditemukan`);
      if (gambarLayout < gambarNaskah) catatan.push(`gambar di naskah ${gambarNaskah}, di PDF ${gambarLayout}`);
      if (rasio < 0.97) catatan.push(`jumlah kata PDF ${Math.round(rasio * 100)}% dari naskah`);
      const status = catatan.length ? 'cek' : 'aman'; if (status === 'cek') total.cek++;
      hasil.push({ i, judul: bab.judul, dari: r.dari, sampai: r.sampai, kata_naskah: kataNaskah, kata_layout: kataLayout, gambar_naskah: gambarNaskah, gambar_layout: gambarLayout, tabel_naskah: tabelNaskah, tabel_hilang: tabelHilang.length, hilang: hilang.slice(0, 20), jumlah_hilang: hilang.length, catatan, status });
    });
    return { tanggal: new Date().toISOString(), status: hasil.length && !total.cek ? 'aman' : 'cek', bab_cek: total.cek, bab: hasil };
  };
  // Menambah outline (bookmark) ke PDF buatan pdfmake lewat pembaruan inkremental: objek outline baru + katalog yang
  // diperbarui + tabel xref tambahan. Tujuan bookmark memakai named destination yang sudah dibuat pdfmake dari id node.
  T.tambahPenanda = async (blob, item) => {
    const buf = new Uint8Array(await blob.arrayBuffer()); let teks = ''; for (let i = 0; i < buf.length; i += 0x8000) teks += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    const ekor = teks.slice(-1200); const mSx = ekor.match(/startxref\s+(\d+)\s+%%EOF\s*$/); const mSize = ekor.match(/\/Size (\d+)/); const mRoot = ekor.match(/\/Root (\d+) (\d+) R/); if (!mSx || !mSize || !mRoot) return blob;
    const mInfo = ekor.match(/\/Info (\d+ \d+ R)/); const mId = ekor.match(/\/ID \[[^\]]*\]/);
    const adaDest = (id) => teks.indexOf('(' + id + ') [') >= 0; const daftar = item.filter((x) => adaDest(x.id)); if (!daftar.length) return blob;
    const awalKat = teks.lastIndexOf(`\n${mRoot[1]} ${mRoot[2]} obj`); if (awalKat < 0) return blob; const isiKat = teks.slice(awalKat).match(/obj\s*<<([\s\S]*?)>>\s*endobj/); if (!isiKat || /\/Outlines/.test(isiKat[1])) return blob;
    const hex = (s) => { let h = 'FEFF'; for (const ch of String(s)) { const c = ch.codePointAt(0); if (c > 0xffff) { const v = c - 0x10000; h += (0xd800 + (v >> 10)).toString(16).padStart(4, '0') + (0xdc00 + (v & 0x3ff)).toString(16).padStart(4, '0'); } else h += c.toString(16).padStart(4, '0'); } return '<' + h.toUpperCase() + '>'; };
    let n = +mSize[1]; const akar = n++; const node = []; // {no, judul, id, induk, anak[]}
    let terakhir0 = null; daftar.forEach((x) => { const o = { no: n++, judul: x.teks, id: x.id, anak: [] }; if (x.level && terakhir0) { o.induk = terakhir0.no; terakhir0.anak.push(o); } else { o.induk = akar; node.push(o); terakhir0 = o; } });
    const obj = []; const tulis = (no, isi) => obj.push({ no, isi: `${no} 0 obj\n<<\n${isi}\n>>\nendobj\n` });
    const saudara = (arr) => arr.forEach((o, i) => { let d = `/Title ${hex(o.judul)}\n/Parent ${o.induk} 0 R\n/Dest (${o.id})`; if (i > 0) d += `\n/Prev ${arr[i - 1].no} 0 R`; if (i < arr.length - 1) d += `\n/Next ${arr[i + 1].no} 0 R`; if (o.anak.length) { d += `\n/First ${o.anak[0].no} 0 R\n/Last ${o.anak[o.anak.length - 1].no} 0 R\n/Count -${o.anak.length}`; saudara(o.anak); } tulis(o.no, d); });
    saudara(node); const total = daftar.length;
    tulis(akar, `/Type /Outlines\n/First ${node[0].no} 0 R\n/Last ${node[node.length - 1].no} 0 R\n/Count ${total}`);
    tulis(+mRoot[1], `${isiKat[1].trim()}\n/Outlines ${akar} 0 R\n/PageMode /UseOutlines`);
    let pos = buf.length; let tambahan = '\n'; pos += 1; const ofs = {};
    obj.forEach((o) => { ofs[o.no] = pos; tambahan += o.isi; pos += o.isi.length; });
    const nomor = Object.keys(ofs).map(Number).sort((a, b) => a - b); let xref = 'xref\n'; let i = 0;
    while (i < nomor.length) { let j = i; while (j + 1 < nomor.length && nomor[j + 1] === nomor[j] + 1) j++; xref += `${nomor[i]} ${j - i + 1}\n`; for (let k = i; k <= j; k++) xref += `${String(ofs[nomor[k]]).padStart(10, '0')} 00000 n \n`; i = j + 1; }
    const posXref = pos; tambahan += xref + `trailer\n<<\n/Size ${n}\n/Root ${mRoot[1]} ${mRoot[2]} R${mInfo ? `\n/Info ${mInfo[1]}` : ''}${mId ? '\n' + mId[0] : ''}\n/Prev ${mSx[1]}\n>>\nstartxref\n${posXref}\n%%EOF\n`;
    const ext = new Uint8Array(tambahan.length); for (let k = 0; k < tambahan.length; k++) ext[k] = tambahan.charCodeAt(k) & 0xff;
    return new Blob([buf, ext], { type: 'application/pdf' });
  };
  // halaman Karya Lain: tambahkan ajakan ke website dan Instagram penerbit
  T.ajakanPenerbit = (d, profil) => { if (d.jenis !== 'karya' || !profil) return []; const dom = PB.domain(profil); const ig = String(profil.instagram || '').replace(/^@/, ''); if (!dom && !ig) return []; return [{ t: 'p', tengah: true, kecil: true, runs: [{ x: `Temukan buku ${profil.merek || 'kami'} lainnya${dom ? ' di ' + dom : ''}${ig ? (dom ? ' dan' : '') + ' Instagram @' + ig : ''}.`, i: true }] }]; };
  // UUID tetap (format RFC 4122 versi 4) dari id proyek: identitas EPUB yang sah dan stabil antarversi
  T.uuidDari = (s) => { const h = []; let a = 0x811c9dc5; for (let r = 0; r < 4; r++) { for (const ch of String(s) + '#' + r) { a ^= ch.charCodeAt(0); a = Math.imul(a, 0x01000193) >>> 0; } h.push(a.toString(16).padStart(8, '0')); } const x = h.join(''); return `${x.slice(0, 8)}-${x.slice(8, 12)}-4${x.slice(13, 16)}-${'89ab'[parseInt(x[16], 16) % 4]}${x.slice(17, 20)}-${x.slice(20, 32)}`; };
  // ---------------- EPUB 3 ----------------
  const CSS_EPUB = (ak) => `body{font-family:${ak ? '"Source Serif 4",Georgia,serif' : 'Georgia,serif'};line-height:1.6;margin:0 5%;}
h1{font-size:1.45em;text-align:center;margin:2em 0 .2em;font-weight:${ak ? 'bold' : 'normal'};}
.label{text-align:center;font-size:.75em;letter-spacing:.2em;color:#666;margin-top:2.5em;text-indent:0;}
h2{font-size:1.1em;margin:1.4em 0 .4em;} h3{font-size:1em;font-style:italic;margin:1.2em 0 .3em;} h4{font-size:1em;margin:1em 0 .3em;}
p{margin:0;text-indent:1.4em;text-align:justify;} p.awal,p.tengah,p.ket,p.pustaka,li p{text-indent:0;} p.tengah{text-align:center;}
p.ket{text-align:center;font-size:.85em;margin:.4em 0 1em;} p.catatan-tabel{text-indent:0;text-align:left;font-family:sans-serif;font-size:.75em;color:#333;margin:-.6em 0 1em;} p.catatan-tabel.tengah{text-align:center;} p.pustaka{padding-left:1.5em;text-indent:-1.5em;margin-bottom:.4em;text-align:left;}
blockquote{margin:.6em 1.5em;font-style:italic;} figure{margin:1em 0;text-align:center;} figure img{max-width:100%;height:auto;}
.daftarkarya{text-align:center;margin-top:1em;} .karya{display:inline-block;width:42%;margin:0 3% 1.4em;vertical-align:top;text-align:center;} .karya.tunggal{width:70%;} .karya img{width:100%;height:auto;box-shadow:0 2px 6px rgba(0,0,0,.25);} .karya p{text-indent:0;text-align:center;} .karya .kj{font-weight:bold;margin-top:.5em;} .karya .kt{font-style:italic;font-size:.85em;color:#555;}
p.penutupkarya{margin-top:1em;font-size:.9em;font-style:italic;}
table{border-collapse:collapse;width:100%;font-size:.8em;margin:.5em 0 1em;} td,th{border:1px solid #999;padding:.2em .4em;vertical-align:top;} th{background:#eef1f5;} div.tabel-lebar{overflow-x:auto;max-width:100%;margin:.5em 0 1em;} div.tabel-lebar table{font-size:.68em;margin:0;} div.tabel-lebar td,div.tabel-lebar th{padding:.15em .3em;word-break:normal;overflow-wrap:anywhere;hyphens:auto;-webkit-hyphens:auto;}
.pemisah{text-align:center;margin:1.2em 0;text-indent:0;letter-spacing:.4em;} .penulis{text-align:center;font-weight:bold;text-indent:0;} .afiliasi{text-align:center;font-style:italic;font-size:.85em;text-indent:0;}
.abstrak{border-top:1px solid #999;border-bottom:1px solid #999;padding:.5em 0;margin:1em 0;font-size:.9em;} .hakcipta p{text-indent:0;font-size:.8em;margin-bottom:.5em;text-align:left;}
.judulbuku{text-align:center;margin-top:25%;} .judulbuku h1{font-size:1.9em;} .judulbuku p{text-align:center;text-indent:0;}
.sampul{margin:0;padding:0;text-align:center;} .sampul img{max-width:100%;max-height:100%;} sup{font-size:.7em;}
aside.kotak{margin:1em 0;padding:.6em .9em;background:#eef1f5;border-left:4px solid #1f3a5f;font-size:.95em;} aside.kotak p{text-indent:0;margin:.3em 0;} p.soal{text-indent:-1.6em;padding-left:1.6em;text-align:left;} p.opsi{text-indent:-1.4em;padding-left:3em;text-align:left;} .seri{text-transform:uppercase;letter-spacing:.2em;font-size:.75em;color:#666;}`;
  const xhtml = (judul, body, lang) => `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}"><head><meta charset="UTF-8"/><title>${escX(judul)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>${body}</body></html>`;
  const runsHtml = (runs, catat) => (runs || []).map((r) => { if (r.fn) { catat.push(r.fn); return `<sup>${catat.length}</sup>`; } let s = escX(r.x).replace(/\n/g, '<br/>'); if (r.b) s = `<b>${s}</b>`; if (r.i) s = `<i>${s}</i>`; if (r.sup) s = `<sup>${s}</sup>`; if (r.sub) s = `<sub>${s}</sub>`; return s; }).join('');
  // teks halaman balik judul (kolofon) untuk EPUB dan pembaca Kotak Kado.
  // v1.19: ISBN diajukan untuk Digital (PDF), jadi di luar PDF nomornya ditulis "ISBN … (PDF)" agar jelas milik versi PDF
  T.kolofonTeks = (B) => {
    const p = B.p; const md = p.metadata; const th = PB.tahunBuku(p);
    const byline = B.book_chapter ? (B.editor.length ? 'Editor: ' + B.editor.map(PB.namaLengkap).join(', ') : '') : B.penulis.map(PB.namaLengkap).join(', ');
    return [`${B.judul}${B.subjudul ? ': ' + B.subjudul : ''}`, B.seri ? T.labelSeri(B.seri) : '', byline, `${md.edisi || 'Edisi pertama'}, ${th}`, p.isbn && p.isbn.pakai ? (p.isbn.nomor ? `ISBN: ${p.isbn.nomor} (PDF)` : 'ISBN: (dalam proses pengajuan)') : '', p.isbn && p.isbn.kdt ? 'Katalog Dalam Terbitan (KDT): ' + p.isbn.kdt : '', `Diterbitkan oleh ${B.profil.merek || ''}, ${B.profil.nama_pt || ''}. ${[B.profil.kota, B.profil.provinsi].filter(Boolean).join(', ')}. ${[B.profil.email ? 'Surel: ' + B.profil.email : '', B.profil.website ? 'Laman: ' + PB.domain(B.profil) : '', B.profil.instagram ? 'Instagram: @' + String(B.profil.instagram).replace(/^@/, '') : ''].filter(Boolean).join(' · ')}`, `Hak cipta © ${th} pada ${B.book_chapter ? 'Para Penulis' : 'Penulis'}. Hak penerbitan edisi digital pada ${B.profil.nama_pt || B.profil.merek || 'penerbit'}.`, 'Hak cipta dilindungi undang-undang. Dilarang memperbanyak, menyebarluaskan, atau mengalihwujudkan sebagian atau seluruh isi buku ini dalam bentuk apa pun tanpa izin tertulis dari penulis dan penerbit.', md.pernyataan_ai || '', B.akademik ? '' : 'Buku ini adalah karya fiksi. Kemiripan dengan kejadian atau orang nyata adalah kebetulan belaka.'].filter(Boolean);
  };
  // tabel yang terlalu lebar untuk layar ebook (lebih dari 6 kolom, atau kata terpanjang per kolom tidak muat ±320 pt; sama dengan pemeriksaan): huruf lebih
  // kecil dan bisa digeser ke samping, supaya tidak terpotong di pembaca EPUB
  T.tabelLebarEpub = (b) => {
    const baris = b.baris || []; const kolom = Math.max(1, ...baris.map((r) => r.reduce((n, c) => n + (c.colspan || 1), 0))); if (kolom > 6) return true;
    const pk = Array(kolom).fill(0);
    baris.forEach((r) => { let kk = 0; r.forEach((c) => { const sp = c.colspan || 1; if (!c.lanjut && sp === 1 && kk < kolom) { const t = (c.paragraf || []).map((ps) => DX.teks(ps)).join(' '); pk[kk] = Math.max(pk[kk], ...t.split(/\s+/).map((w) => w.length)); } kk += sp; }); });
    return pk.reduce((a, n) => a + Math.max(3, n) * 4.6 + 8, 0) > 320;
  };
  T.epub = async (B, set, opsi) => {
    opsi = opsi || {}; const p = B.p; const zip = new root.JSZip(); const lang = p.bahasa || 'id'; const uid = 'urn:uuid:' + T.uuidDari(p.id);
    zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
    zip.file('META-INF/container.xml', '<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
    const O = zip.folder('OEBPS'); O.file('style.css', CSS_EPUB(B.akademik));
    const item = []; const spine = []; const nav = []; const media = []; let nGambar = 0;
    const simpanGambar = async (src) => { const g = await T.gambarSiap(src, 1600); if (!g) return null; nGambar++; const ext = /^data:image\/png/.test(g.data) ? 'png' : 'jpg'; const nama = `images/g${nGambar}.${ext}`; O.file(nama, g.data.split(',')[1], { base64: true }); media.push(`<item id="g${nGambar}" href="${nama}" media-type="${ext === 'png' ? 'image/png' : 'image/jpeg'}"/>`); return nama; };
    const tambah = (id, href, judul, body, masukNav) => { O.file(href, xhtml(judul, body, lang)); item.push(`<item id="${id}" href="${href}" media-type="application/xhtml+xml"/>`); spine.push(`<itemref idref="${id}"/>`); if (masukNav) nav.push({ href, judul }); };
    const blokHtml = async (blok, gambar, catat) => {
      let html = ''; let awal = true; let daftar = null; const sudahK = new Set();
      const tutup = () => { if (daftar) { html += `</${daftar}>`; daftar = null; } };
      for (const b of blok) {
        if (b.t !== 'li') tutup();
        if (['h2', 'h3', 'h4'].includes(b.t)) { html += `<${b.t}>${runsHtml(b.runs, catat)}</${b.t}>`; awal = true; }
        else if (b.t === 'p' && T.RE_CATATAN_TABEL.test(teks(b.runs)) && T.catatanTabel(blok, blok.indexOf(b))) html += `<p class="catatan-tabel${T.catatanTabel(blok, blok.indexOf(b)) === 'gambar' ? ' tengah' : ''}">${runsHtml(b.runs, catat)}</p>`;
        else if (b.t === 'p' && T.adalahKotak(b)) {
          // kotak wawasan/studi kasus: paragraf kotak berurutan menjadi satu kotak; label di awal ditebalkan
          if (sudahK.has(b)) continue; const isiK = []; let k = blok.indexOf(b);
          for (; k < blok.length && blok[k].t === 'p' && T.adalahKotak(blok[k]); k++) { sudahK.add(blok[k]); const lab = isiK.length ? '' : (DX && DX.awalanKotak ? DX.awalanKotak(teks(blok[k].runs)) : ''); const ps = lab ? potongRuns(blok[k].runs, lab.length) : null; isiK.push(`<p>${ps ? `<b>${escX(lab)}</b>${runsHtml(ps, catat)}` : runsHtml(blok[k].runs, catat)}</p>`); }
          html += `<aside class="kotak" epub:type="sidebar">${isiK.join('')}</aside>`; awal = true;
        }
        else if (b.t === 'p' || b.t === 'abstrak' || b.t === 'katakunci') { const soal = !b.tengah && /^(\d{1,3}[.)]|[a-eA-E][.)])\s+\S/.test(teks(b.runs)) ? (/^\d/.test(teks(b.runs)) ? 'soal' : 'opsi') : ''; const kls = b.tengah ? 'tengah' + (b.kecil ? ' penutupkarya' : '') : soal || (awal && !B.akademik ? 'awal' : ''); html += `<p${kls ? ` class="${kls}"` : ''}>${runsHtml(b.runs, catat)}</p>`; awal = false; }
        else if (b.t === 'li') { const tipe = b.ordered ? 'ol' : 'ul'; if (daftar !== tipe) { tutup(); html += `<${tipe}>`; daftar = tipe; } html += `<li><p>${runsHtml(b.runs, catat)}</p></li>`; }
        else if (b.t === 'kutipan') { html += `<blockquote><p class="awal">${runsHtml(b.runs, catat)}</p></blockquote>`; awal = true; }
        else if (b.t === 'pustaka') html += `<p class="pustaka">${runsHtml(b.runs, catat)}</p>`;
        else if (b.t === 'caption') html += `<p class="ket">${runsHtml(b.runs, catat)}</p>`;
        else if (b.t === 'pemisah') { html += '<p class="pemisah">* * *</p>'; awal = true; }
        else if (b.t === 'gambar') { const g = gambar && gambar[b.rid]; const nama = g ? await simpanGambar(g.data) : null; if (nama) html += `<figure><img src="${nama}" alt="Gambar"/></figure>`; awal = true; }
        else if (b.t === 'karya') { const kartu = []; for (const x of b.daftar) { const g = x.rid && gambar && gambar[x.rid]; const nama = g ? await simpanGambar(g.data) : null; kartu.push(`<div class="karya${b.daftar.length === 1 ? ' tunggal' : ''}">${nama ? `<img src="${nama}" alt="${escX(x.judul)}"/>` : ''}<p class="kj">${escX(x.judul)}</p>${x.tagline ? `<p class="kt">${escX(x.tagline)}</p>` : ''}</div>`); } html += `<div class="daftarkarya">${kartu.join('')}</div>`; awal = true; }
        else if (b.t === 'rumus') html += `<p class="tengah"><i>${escX(b.teks)}</i></p>`;
        else if (b.t === 'tabel') { const peta = T.gabungTabel(b); const lebar = T.tabelLebarEpub(b); html += (lebar ? '<div class="tabel-lebar"><table>' : '<table>') + b.baris.map((r, ri) => '<tr>' + r.map((c, ci) => { const o = peta[ri][ci]; if (o.tutup) return ''; const tag = ri === 0 && b.kepala ? 'th' : 'td'; return `<${tag}${c.colspan > 1 ? ` colspan="${c.colspan}"` : ''}${o.rowSpan > 1 ? ` rowspan="${o.rowSpan}"` : ''}>${c.lanjut ? '' : c.paragraf.map((ps) => runsHtml(ps, catat)).join('<br/>')}</${tag}>`; }).join('') + '</tr>').join('') + (lebar ? '</table></div>' : '</table>'); awal = true; }
      }
      tutup(); return html;
    };
    if (opsi.sampulDepan) { const g = await T.gambarSiap(opsi.sampulDepan, 2560, 0.9); O.file('images/cover.jpg', g.data.split(',')[1], { base64: true }); tambah('sampul', 'cover.xhtml', 'Sampul', '<div class="sampul"><img src="images/cover.jpg" alt="Sampul"/></div>', false); }
    const byline = B.book_chapter ? (B.editor.length ? 'Editor: ' + B.editor.map(PB.namaLengkap).join(', ') : '') : B.penulis.map(PB.namaLengkap).join(', ');
    tambah('judulbuku', 'judul.xhtml', B.judul, `<div class="judulbuku">${B.seri ? `<p class="seri">${escX(B.seri)}</p>` : ''}<h1>${escX(B.judul)}</h1>${B.subjudul ? `<p><i>${escX(B.subjudul)}</i></p>` : ''}<p>${escX(byline)}</p><p>${escX(B.profil.merek || '')}</p>${opsi.tanda ? `<p><i>${escX(opsi.tanda)}</i></p>` : ''}</div>`, false);
    const md = p.metadata; const th = PB.tahunBuku(p);
    const hak = T.kolofonTeks(B);
    let barcodeHtml = ''; if (p.isbn && p.isbn.pakai && PB.isbnSah(p.isbn.nomor) && root.PBSampul) { const bc = root.PBSampul.barcode(p.isbn.nomor, 4); const nama = bc ? await simpanGambar(bc.toDataURL('image/png')) : null; if (nama) barcodeHtml = `<p><img src="${nama}" alt="Barcode ISBN ${escX(p.isbn.nomor)}" style="width:40%;max-width:12em"/></p>`; }
    tambah('hakcipta', 'hakcipta.xhtml', 'Hak Cipta', `<div class="hakcipta">${hak.map((x) => `<p>${escX(x)}</p>`).join('')}${barcodeHtml}</div>`, false);
    if (D.KUTIPAN_UU) { const u = D.KUTIPAN_UU; tambah('uu', 'uu-hak-cipta.xhtml', 'Kutipan UU Hak Cipta', `<div class="hakcipta"><p><b>${escX(u.judul)}</b></p>${u.bagian.map((bg) => `<p><b>${escX(bg.judul)}</b></p>${bg.butir.map((t, i) => `<p>${bg.butir.length > 1 ? `(${i + 1}) ` : ''}${escX(t)}</p>`).join('')}`).join('')}<p><i>${escX(u.catatan)}</i></p></div>`, false); }
    for (let i = 0; i < B.depan.length; i++) { const d = B.depan[i]; const c = []; tambah('depan' + i, `depan${i}.xhtml`, d.judul, `<section>${d.jenis === 'persembahan' ? '' : `<h1>${escX(d.judul)}</h1>`}${await blokHtml(d.blok, d.gambar, c)}</section>`, d.jenis !== 'persembahan'); }
    for (let i = 0; i < B.bab.length; i++) {
      const b = B.bab[i]; const c = [];
      const noE = b.no_tetap != null ? b.no_tetap : B.bab.slice(0, i + 1).filter((x) => !x.tanpa_nomor).length; let kepala = `${b.tanpa_nomor ? '' : `<p class="label">BAB ${noE}</p>`}<h1>${escX(b.judul)}</h1>`;
      if (B.book_chapter) { if (b.penulis && b.penulis.length) kepala += `<p class="penulis">${escX(b.penulis.join(', '))}</p>`; if (b.afiliasi && b.afiliasi.length) kepala += `<p class="afiliasi">${escX(b.afiliasi.join('; '))}</p>`; if (b.abstrak && b.abstrak.length) kepala += `<div class="abstrak"><p class="awal"><b>Abstrak.</b> ${b.abstrak.map((a) => runsHtml(a.runs, c)).join(' ')}</p>${b.kata_kunci ? `<p class="awal"><b>Kata kunci:</b> <i>${escX(b.kata_kunci)}</i></p>` : ''}</div>`; }
      let isi = await blokHtml(b.blok, b.gambar, c);
      if (c.length && b.catatan) isi += '<h3>Catatan</h3>' + c.map((fid, k) => `<p class="awal"><sup>${k + 1}</sup> ${runsHtml(b.catatan[fid] || [], [])}</p>`).join('');
      tambah('bab' + (i + 1), `bab${i + 1}.xhtml`, b.judul, `<section epub:type="chapter">${kepala}${isi}</section>`, true);
    }
    for (let i = 0; i < B.belakang.length; i++) { const d = B.belakang[i]; const c = []; tambah('bel' + i, `belakang${i}.xhtml`, d.judul, `<section><h1>${escX(d.judul)}</h1>${await blokHtml(d.blok.concat(T.ajakanPenerbit(d, B.profil)).map((x) => (d.jenis === 'pustaka' && x.t === 'p' ? Object.assign({}, x, { t: 'pustaka' }) : x)), d.gambar, c)}</section>`, true); }
    if (opsi.sampulBelakang) { const g = await T.gambarSiap(opsi.sampulBelakang, 2560, 0.9); O.file('images/belakang.jpg', g.data.split(',')[1], { base64: true }); media.push('<item id="img-belakang" href="images/belakang.jpg" media-type="image/jpeg"/>'); tambah('belakang', 'sampul-belakang.xhtml', 'Sampul belakang', '<div class="sampul"><img src="images/belakang.jpg" alt="Sampul belakang"/></div>', false); }
    O.file('nav.xhtml', xhtml('Daftar Isi', `<nav epub:type="toc" id="toc"><h1>Daftar Isi</h1><ol>${nav.map((n) => `<li><a href="${n.href}">${escX(n.judul)}</a></li>`).join('')}</ol></nav>`, lang));
    O.file('toc.ncx', `<?xml version="1.0" encoding="UTF-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${uid}"/></head><docTitle><text>${escX(B.judul)}</text></docTitle><navMap>${nav.map((n, i) => `<navPoint id="n${i + 1}" playOrder="${i + 1}"><navLabel><text>${escX(n.judul)}</text></navLabel><content src="${n.href}"/></navPoint>`).join('')}</navMap></ncx>`);
    const kini = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const penulisMeta = (B.book_chapter ? B.editor : B.penulis).map((x) => `<dc:creator>${escX(PB.namaLengkap(x))}</dc:creator>`).join('');
    O.file('content.opf', `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="${lang}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="bookid">${p.isbn && p.isbn.pakai && PB.isbnSah(p.isbn.nomor) ? 'urn:isbn:' + PB.isbnDigit(p.isbn.nomor) : uid}</dc:identifier><dc:title>${escX(B.judul)}</dc:title>${penulisMeta}<dc:language>${lang}</dc:language><dc:publisher>${escX(B.profil.merek || '')}</dc:publisher>
${md.sinopsis ? `<dc:description>${escX(md.sinopsis)}</dc:description>` : ''}${(md.kata_kunci || []).map((k) => `<dc:subject>${escX(k)}</dc:subject>`).join('')}
<meta property="dcterms:modified">${kini}</meta>${opsi.sampulDepan ? '<meta name="cover" content="img-sampul"/>' : ''}
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
<item id="css" href="style.css" media-type="text/css"/>
${opsi.sampulDepan ? '<item id="img-sampul" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>' : ''}
${media.join('\n')}
${item.join('\n')}
</manifest>
<spine toc="ncx">${spine.join('')}</spine>
</package>`);
    return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip', compression: 'DEFLATE' });
  };

  root.PBTata = T;
})(window);
