/* ==========================================================================
   PUBLISHER STUDIO MRK: PEMERIKSA NASKAH (berbasis aturan, tanpa AI)
   Ejaan (kamus kata dasar + pemenggal imbuhan), kata tidak baku, kata depan,
   spasi & tanda baca, kata ganda, kapital, kalimat panjang, sitasi ↔ pustaka,
   rujukan tabel/gambar, penomoran keterangan, struktur bab.
   Hasilnya laporan temuan untuk editor; tidak ada tahap yang dihentikan.
   ========================================================================== */
(function (root) {
  'use strict';
  const D = root.PB_DATA;
  const K = {};
  const teks = (runs) => (runs || []).map((r) => r.x).join('');

  // ---------------- kamus ----------------
  let KAMUS = null;
  K.siapkanKamus = (tambahan) => {
    if (!KAMUS) {
      const dasar = (root.PB_KAMUS_DASAR || '').split('\n');
      KAMUS = new Set(dasar);
      D.KATA_UMUM_TAMBAHAN.forEach((w) => KAMUS.add(w));
      ['yang', 'dan', 'di', 'ke', 'dari', 'pada', 'untuk', 'dengan', 'dalam', 'ini', 'itu', 'atau', 'juga', 'serta', 'oleh', 'karena', 'bahwa', 'agar', 'supaya', 'ia', 'mereka', 'kami', 'kita', 'saya', 'anda', 'dia', 'nya', 'pun', 'lah', 'kah'].forEach((w) => KAMUS.add(w));
    }
    const s = new Set(KAMUS); (tambahan || []).forEach((w) => s.add(String(w).toLowerCase())); return s;
  };

  // Pemenggal imbuhan sederhana: menghasilkan kandidat kata dasar
  const VOKAL = /^[aiueo]/;
  K.kandidatAkar = (w) => {
    const hasil = new Set([w]);
    const akhiran = (x) => {
      const o = [x]; const tambah = (z, daftar) => daftar.forEach((a) => { if (z.endsWith(a) && z.length - a.length > 2) o.push(z.slice(0, -a.length)); });
      tambah(x, ['lah', 'kah', 'tah', 'pun']); o.slice().forEach((z) => tambah(z, ['ku', 'mu', 'nya'])); o.slice().forEach((z) => tambah(z, ['kan', 'an', 'i']));
      return o;
    };
    const awalan = (x) => {
      const o = [];
      const p = (re, ganti) => { const m = x.match(re); if (m) { const sisa = x.slice(m[0].length); if (sisa.length > 1) { o.push(sisa); if (ganti && VOKAL.test(sisa)) o.push(ganti + sisa); } } };
      p(/^(di|ke|se)/); p(/^ter/, 't'); p(/^ber/); p(/^be(?=r)/); p(/^bel(?=ajar)/); p(/^per/); p(/^pe(?=[lrwy])/);
      p(/^meny/, 's'); p(/^peny/, 's'); p(/^meng/, 'k'); p(/^peng/, 'k'); p(/^menge/); p(/^penge/);
      p(/^men/, 't'); p(/^pen/, 't'); p(/^mem/, 'p'); p(/^pem/, 'p'); p(/^me(?=[lrwymn])/); p(/^pe(?=[lrwymn])/);
      p(/^memper/); p(/^diper/); p(/^keber/); p(/^keter/); p(/^seper/); p(/^kese/);
      return o;
    };
    akhiran(w).forEach((a) => { hasil.add(a); awalan(a).forEach((b) => { hasil.add(b); akhiran(b).forEach((c) => hasil.add(c)); awalan(b).forEach((c) => { hasil.add(c); akhiran(c).forEach((d) => hasil.add(d)); }); }); });
    awalan(w).forEach((b) => { hasil.add(b); akhiran(b).forEach((c) => { hasil.add(c); awalan(c).forEach((d) => hasil.add(d)); }); });
    return hasil;
  };
  K.dikenal = (w, kamus) => {
    w = w.toLowerCase();
    if (kamus.has(w)) return true;
    if (w.includes('-')) { const bag = w.split('-').filter(Boolean); if (bag.length && bag.every((b) => K.dikenal(b, kamus))) return true; if (bag.length === 2 && K.dikenal(bag[1], kamus)) return true; }
    const kand = K.kandidatAkar(w);
    for (const c of kand) if (kamus.has(c)) return true;
    // kata majemuk serangkai (dipertanggungjawabkan → tanggung + jawab)
    for (const c of kand) if (c.length >= 8) for (let i = 3; i <= c.length - 3; i++) if (kamus.has(c.slice(0, i)) && kamus.has(c.slice(i))) return true;
    return false;
  };

  // ---------------- satuan teks yang diperiksa ----------------
  // Mengembalikan daftar { lokasi, jenis, teks, runs } dari struktur buku
  K.satuan = (str) => {
    const out = [];
    const dariBlok = (blok, lokasi) => blok.forEach((b, i) => {
      if (b.t === 'tabel') b.baris.forEach((r) => r.forEach((c) => c.paragraf.forEach((ps) => out.push({ lokasi: lokasi + ' (tabel)', jenis: 'tabel', teks: teks(ps), runs: ps }))));
      else if (b.runs) out.push({ lokasi, jenis: b.t, teks: teks(b.runs), runs: b.runs, idx: i });
    });
    (str.depan || []).forEach((d) => dariBlok(d.blok, d.judul));
    (str.bab || []).forEach((b, i) => { out.push({ lokasi: `Bab ${i + 1}`, jenis: 'judul', teks: b.judul, runs: [{ x: b.judul }] }); (b.abstrak || []).forEach((a) => out.push({ lokasi: `Bab ${i + 1} (abstrak)`, jenis: 'abstrak', teks: teks(a.runs), runs: a.runs })); dariBlok(b.blok, `Bab ${i + 1}`); });
    (str.belakang || []).filter((x) => x.jenis !== 'pustaka').forEach((d) => dariBlok(d.blok, d.judul));
    return out;
  };
  const potong = (t, i, n) => { const a = Math.max(0, i - (n || 30)); const b = Math.min(t.length, i + (n || 30)); return (a > 0 ? '…' : '') + t.slice(a, b).replace(/\s+/g, ' ') + (b < t.length ? '…' : ''); };

  // ---------------- aturan bersama pemeriksa dan perbaikan otomatis (v1.25) ----------------
  const SINGKATAN = /\b(dkk|dll|dsb|dst|et al|no|hlm|vol|cf|e\.g|i\.e|s\.e|m\.m|m\.si|s\.pd|m\.pd|dr|ir|prof|h|hj|drs|dra|sdr|bpk|tn|ny|jl|tbk|pt|cv|kab|kec|kel|st|sp|ph\.d|ed|eds|terj|ibid|op\.cit|loc\.cit|pp|p|bab|gbr|tab|ket|sbb|a\.n|u\.p|s\.d|kg|km|cm|mm|rp|fig|al|ca|approx|vs|etc|inc|ltd|co|jr|sr)\.$/i;
  // Awal kalimat berhuruf kecil yang memang awal kalimat. Dilewati: opsi "a. …"/"1) …" dan butir daftar (opsi pilihan ganda
  // memang diawali huruf kecil), paragraf lanjutan (paragraf sebelumnya tidak diakhiri titik, misalnya sesudah rumus atau
  // titik dua), sesudah singkatan, inisial, angka, elipsis, atau alamat web, dan kata berhuruf besar di tengah (iPhone, eKTP).
  K.awalKecil = (t, sebelum) => {
    const out = []; t = String(t || ''); const kataOk = (w) => w && !/\p{Lu}/u.test(w.slice(1)) && !/^(dkk|et|al|dll|dsb|hlm|vol|pp|vs|cf|ibid)\b/.test(w);
    const m0 = (/^\s*/.exec(t) || [''])[0].length; const awal = t.slice(m0);
    const penanda = /^(?:[a-zA-Z]|\d{1,3}|[ivxlcIVXLC]{1,6})[.)]\s/.test(awal) || /^[-•–*·▪]\s/.test(awal) || /^\(\s*[a-z0-9]{1,3}\s*\)/i.test(awal);
    const lanjutan = sebelum != null && !/[.!?…]["”’)]*\s*$/.test(String(sebelum).trim());
    const w0 = awal.match(/^[a-z][\p{L}'’-]*/u); if (w0 && !penanda && !lanjutan && kataOk(w0[0])) out.push(m0);
    const re = /([.!?])(["”’)]*)(\s+)([a-z][\p{L}'’-]*)/gu; let m;
    while ((m = re.exec(t))) {
      const token = t.slice(0, m.index + 1).split(/\s/).pop() || '';
      if (m[2] || SINGKATAN.test(token) || /\d\.$/.test(token) || /(^|[^\p{L}])\p{L}\.$/u.test(token) || /\.\.$|…/.test(token) || /[\/@]|www|https?/i.test(token) || !kataOk(m[4])) continue;
      if (t.slice(0, m.index).lastIndexOf('(') > t.slice(0, m.index).lastIndexOf(')')) continue; // di dalam kurung
      out.push(m.index + 1 + m[2].length + m[3].length);
    }
    return out;
  };
  // kata depan di/ke serangkai: "keluar" (kata kerja baku) dan "kemari" bukan kata depan, kecuali "keluar negeri"
  K.cocokKataDepan = (t, TB) => {
    const re = new RegExp(`\\b(di|ke)(${D.KATA_TEMPAT.filter((w) => !w.includes(' ')).join('|')})\\b`, 'gi'); const out = []; let m;
    while ((m = re.exec(t))) { if (TB && TB[m[0].toLowerCase()]) continue; if (/^keluar$/i.test(m[0]) && !/^\s+negeri/i.test(t.slice(m.index + m[0].length))) continue; out.push({ awal: m.index, akhir: m.index + m[0].length, kata: m[0], ganti: `${m[1]} ${m[2]}` }); }
    return out;
  };
  // awalan di- terpisah: "di gunakan" → "digunakan". Kata benda pe-/ke-…-an ("di pendidikan") dan kata tempat dilewati.
  K.cocokAwalanDi = (t, kamus) => {
    const re = /\bdi\s+([a-z]{3,}(?:kan|i))\b/g; const out = []; let m;
    while ((m = re.exec(t))) { const w = m[1]; if (kamus.has(w) || D.KATA_TEMPAT.includes(w) || /^(me|ber|be|ter|se|pe|ke)/.test(w)) continue; const akar = w.replace(/(kan|i)$/, ''); if (akar.length >= 3 && (kamus.has(akar) || [...K.kandidatAkar(akar)].some((c) => kamus.has(c)))) out.push({ awal: m.index, akhir: m.index + m[0].length, kata: m[0], ganti: 'di' + w }); }
    return out;
  };
  // judul kelompok di dalam daftar pustaka ("Buku dan laporan utama", "Sumber kelembagaan Indonesia"): bukan entri
  K.judulPustaka = (t) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return !!x && x.length < 80 && x.split(' ').length <= 10 && !/\b(1[5-9]\d{2}|20\d{2})\b|n\.\s?d\.|t\.\s?t\./i.test(x) && !/https?:|www\.|doi/i.test(x) && !/[.]$/.test(x); };

  // ---------------- sitasi & pustaka ----------------
  const normNama = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z\s'-]/g, '').trim();
  const RE_TAHUN = /\b(1[89]\d{2}|20\d{2})[a-z]?\b|\b(n\.d\.|t\.t\.|tanpa tahun)/i;
  K.sitasiDari = (t) => {
    const out = [];
    // (Nama, 2020; Nama & Nama, 2019a, hlm. 5)
    const reKurung = /\(([^()]*?\b(?:1[89]\d{2}|20\d{2})[a-z]?[^()]*?)\)/g; let m;
    while ((m = reKurung.exec(t))) {
      m[1].split(/;/).forEach((bag) => {
        const y = bag.match(/\b(1[89]\d{2}|20\d{2})([a-z]?)\b/); if (!y) return;
        const sebelum = bag.slice(0, bag.indexOf(y[0])).replace(/,?\s*$/, '').trim();
        const nama = sebelum.replace(/^(lihat|lih\.|cf\.|misalnya|dalam|seperti|e\.g\.,?)\s+/i, '').split(/\s*(?:&|\bdan\b|\band\b|\bet al\b|\bdkk\b|,)\s*/i)[0].trim();
        if (nama && /^[\p{Lu}]/u.test(nama) && nama.length < 60) out.push({ nama, tahun: y[1] + (y[2] || ''), asli: (sebelum + ', ' + y[0]).trim() });
      });
    }
    // Nama (2020), Nama et al. (2020), Nama dan Nama (2020)
    const reNaratif = /((?:[\p{Lu}][\p{L}'’-]+)(?:\s+(?:van|de|der|von|bin|binti)?\s*[\p{Lu}][\p{L}'’-]+)?)(?:\s+(?:et al\.?|dkk\.?|(?:&|dan|and)\s+[\p{Lu}][\p{L}'’-]+))?\s+\((1[89]\d{2}|20\d{2})([a-z]?)(?:[,:][^)]*)?\)/gu;
    while ((m = reNaratif.exec(t))) {
      let kata = m[1].trim().split(/\s+/); const kms = KAMUS || new Set();
      while (kata.length > 1 && KAMUS && K.dikenal(kata[0].toLowerCase(), kms)) kata.shift();
      const nama = kata.join(' ');
      if (!/^(Tabel|Gambar|Bab|Pasal|Ayat|Undang|Peraturan|Grafik|Lampiran|Tahun)$/i.test(kata[0])) out.push({ nama, tahun: m[2] + (m[3] || ''), asli: m[0].slice(m[0].indexOf(kata[0])) });
    }
    return out;
  };
  K.entriPustaka = (t) => {
    const s = String(t || '').replace(/\s+/g, ' ').trim(); if (!s) return null;
    const y = s.match(/\((1[89]\d{2}|20\d{2})([a-z]?)\)|\b(1[89]\d{2}|20\d{2})([a-z]?)\b|\((n\.d\.|t\.t\.)\)/);
    let nama = s.split(/,|\.\s*\(|\s\(/)[0].trim().replace(/\.$/, '');
    if (/^[\p{Lu}][\p{L}'’-]+\s+[\p{Lu}]\.?$/u.test(nama)) nama = nama.split(/\s+/)[0];
    return { nama, tahun: y ? (y[1] ? y[1] + (y[2] || '') : y[3] ? y[3] + (y[4] || '') : 'n.d.') : '', teks: s };
  };
  const cocokNama = (sit, ent) => {
    const a = normNama(sit.nama), b = normNama(ent.nama); if (!a || !b) return false;
    const a1 = a.split(/\s+/).pop(), b1 = b.split(/\s+/)[0];
    return a === b || b.startsWith(a) || a.startsWith(b) || a1 === b1 || b.split(/\s+/).includes(a1) || a.split(/\s+/).includes(b1);
  };
  const cocok = (sit, ent) => {
    if (!ent.tahun || !sit.tahun) return false;
    if (ent.tahun.replace(/[a-z]$/, '') !== sit.tahun.replace(/[a-z]$/, '')) return false;
    if (ent.tahun.length > 4 && sit.tahun.length > 4 && ent.tahun !== sit.tahun) return false;
    const a = normNama(sit.nama), b = normNama(ent.nama); if (!a || !b) return false;
    const a1 = a.split(/\s+/).pop(), b1 = b.split(/\s+/)[0];
    return a === b || b.startsWith(a) || a.startsWith(b) || a1 === b1 || b.split(/\s+/).includes(a1) || a.split(/\s+/).includes(b1);
  };

  // ---------------- FORMAT DAFTAR PUSTAKA (konsistensi) ----------------
  // Gaya entri: apa = "Nama, A. (2020). Judul."; tahun = "Nama, A. 2020. Judul." (Harvard/gaya lokal);
  // nomor = "[1] ..." (IEEE/Vancouver); akhir = tahun di akhir entri (MLA/Chicago).
  K.GAYA_PUSTAKA = { apa: 'APA (tahun dalam kurung sesudah nama penulis)', tahun: 'tahun tanpa kurung sesudah nama penulis (Harvard)', nomor: 'bernomor (IEEE/Vancouver)', akhir: 'tahun di akhir entri (MLA/Chicago)', lain: 'tidak dikenali' };
  const RE_THN = /\b(1[5-9]\d{2}|20\d{2})[a-z]?\b/;
  K.gayaEntri = (s) => {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    if (/^(\[\d+\]|\d+[.)]\s)/.test(s)) return { gaya: 'nomor' };
    const kur = /\(\s*((?:1[5-9]\d{2}|20\d{2})[a-z]?(?:,[^)]{0,40})?|n\.\s?d\.|t\.\s?t\.|tanpa tahun|in press|dalam proses terbit)\s*\)/i.exec(s);
    if (kur && kur.index >= 2 && kur.index <= 260 && !RE_THN.test(s.slice(0, kur.index))) return { gaya: 'apa', penulis: s.slice(0, kur.index), sesudah: s.slice(kur.index + kur[0].length) };
    const lp = /[.,]\s+((?:1[5-9]\d{2}|20\d{2})[a-z]?|n\.\s?d\.|t\.\s?t\.)[.,]/i.exec(s);
    if (lp && lp.index >= 2 && lp.index <= 260 && !RE_THN.test(s.slice(0, lp.index))) return { gaya: 'tahun', penulis: s.slice(0, lp.index + 1), sesudah: s.slice(lp.index + lp[0].length - 1) };
    if (RE_THN.test(s)) return { gaya: 'akhir' };
    return { gaya: 'lain' };
  };
  const KATA_KECIL = /^(dan|di|ke|dari|yang|untuk|pada|dengan|atau|serta|dalam|terhadap|of|the|and|in|on|for|to|a|an|at|by|with|from|as|vs\.?)$/i;
  const fiturPustaka = (e) => {
    const s = e.teks; const g = K.gayaEntri(s); const f = { gaya: g.gaya, masalah: [] };
    if (g.penulis != null) {
      const pen = g.penulis.replace(/[,\s]+$/, '').replace(/\.{2,}$/, '.');
      if (/,/.test(pen) && /\p{Ll}/u.test(pen) && !/\b(badan|kementerian|dinas|bank|universitas|lembaga|institute|organization|organisasi|association|asosiasi|pusat|direktorat|world)\b/i.test(pen)) f.inisial = /(^|[\s,.-])\p{Lu}\.(?=[\s,.-]|$)/u.test(pen) ? 'inisial' : 'lengkap';
      const ph = pen.match(/(?:,|\s)\s*(&|dan|and)\s+\p{Lu}/u); if (ph) f.penghubung = ph[1];
      if (/\b(et al|dkk)\b/i.test(pen)) f.etal = true;
    }
    if (g.gaya === 'apa') f.titikTahun = /^\s*\./.test(g.sesudah) ? 'ya' : 'tidak';
    if ((e.runs || []).length) f.miring = e.runs.some((r) => r.i && String(r.x).trim()) ? 'ya' : 'tidak';
    const ujung = s.trim();
    if (!/(https?:\/\/\S+|\b10\.\d{4,9}\/\S+)$/i.test(ujung)) f.titik = /\.$/.test(ujung) ? 'ya' : 'tidak';
    const d = s.match(/(https?:\/\/(?:dx\.)?doi\.org\/|doi\s*:\s*|DOI\s+)?(10\.\d{4,9}\/[^\s]+)/i);
    if (d && !(d[1] && /^https:\/\/doi\.org\/$/i.test(d[1]))) f.masalah.push(`DOI ditulis "${d[0].replace(/[.,;]$/, '')}", sebaiknya https://doi.org/${d[2].replace(/[.,;]$/, '')}`);
    if (g.gaya === 'apa' || g.gaya === 'tahun') {
      const ses = g.sesudah || ''; const artikel = /,\s*\d+\s*\(\s*[\w\s.–-]{1,12}\)|\b(vol\.?|volume)\s*\d+/i.test(ses) || /,\s*\d{1,4}\s*,\s*\d+\s*[–-]\s*\d+/.test(ses);
      const halaman = /\d+\s*[–-]\s*\d+|\b(e\d{2,}|article\s+\d+|art\.\s*\d+|artikel\s+\d+)\b/i.test(ses); const tautan = /https?:\/\/|\bdoi\b|\b10\.\d{4,9}\//i.test(ses);
      if (!artikel && /\b(jurnal|journal)\b/i.test(ses)) f.masalah.push('nama jurnal ada, tetapi volume/nomor tidak tertulis');
      else if (artikel && !halaman && !tautan) f.masalah.push('artikel jurnal tanpa halaman (atau nomor artikel/DOI)');
      const segs = ses.replace(/^\s*\.\s*/, '').split(/\.\s+(?=[\p{Lu}\d])/u).map((x) => x.trim()).filter((x) => x.length > 1);
      if (!artikel && !tautan && !/\b(in|dalam)\s+\p{Lu}/u.test(ses) && segs.length < 2) f.masalah.push('penerbit tidak tertulis');
      const kata = (segs[0] || '').replace(/[:.?!].*$/, '').split(/\s+/).filter((w) => /^\p{L}/u.test(w));
      const isi = kata.slice(1).filter((w) => !KATA_KECIL.test(w));
      if (isi.length >= 3) { const kap = isi.filter((w) => /^\p{Lu}/u.test(w)).length; f.judul = kap === isi.length ? 'title' : kap <= Math.ceil(isi.length / 3) ? 'sentence' : null; }
    }
    return f;
  };
  const PESAN_FITUR = {
    inisial: { lengkap: 'nama depan penulis ditulis lengkap, entri lain memakai inisial', inisial: 'nama depan penulis disingkat, entri lain menulis lengkap' },
    penghubung: (v, maj) => `memakai "${v}" di antara nama penulis, entri lain "${maj}"`,
    titikTahun: { tidak: 'tidak ada titik sesudah (tahun)', ya: 'ada titik sesudah (tahun), entri lain tidak' },
    miring: { tidak: 'tidak ada huruf miring (judul buku atau nama jurnal)', ya: 'memakai huruf miring, entri lain tidak' },
    titik: { tidak: 'tidak diakhiri titik', ya: 'diakhiri titik, entri lain tidak' },
    judul: { title: 'judul ditulis Huruf Kapital Tiap Kata, entri lain hanya di awal', sentence: 'judul hanya berhuruf kapital di awal, entri lain Huruf Kapital Tiap Kata' },
  };
  K.cekFormatPustaka = (ent, lokasi, tambah) => {
    if (!ent || ent.length < 2) return;
    const F = ent.map(fiturPustaka); const hitung = (k) => { const c = {}; F.forEach((f) => { if (f[k] != null) c[f[k]] = (c[f[k]] || 0) + 1; }); return c; };
    const mayor = (c, minimal, porsi) => { const n = Object.values(c).reduce((a, b) => a + b, 0); const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return n >= minimal && top && top[1] / n >= porsi ? top[0] : null; };
    // 1. gaya entri
    const cg = hitung('gaya'); delete cg.lain; const dom = mayor(cg, 2, 0.5);
    const nm = (e) => `${e.nama} (${e.tahun || 't.t.'})`;
    if (dom) F.forEach((f, i) => { if (f.gaya !== dom) tambah('pustaka_gaya', 'Gaya entri daftar pustaka tidak seragam', 'peringatan', { lokasi, kata: nm(ent[i]), saran: `gaya entri ini ${K.GAYA_PUSTAKA[f.gaya]}; mayoritas memakai ${K.GAYA_PUSTAKA[dom]}`, konteks: ent[i].teks.slice(0, 160) }, 'Seluruh daftar pustaka sebaiknya memakai satu gaya. Gaya mayoritas dipakai sebagai acuan.'); });
    else if (Object.keys(cg).length > 1) tambah('pustaka_gaya', 'Gaya entri daftar pustaka tidak seragam', 'peringatan', { lokasi, kata: 'Tidak ada gaya mayoritas', saran: Object.entries(cg).map(([g, n]) => `${n} entri ${K.GAYA_PUSTAKA[g]}`).join('; '), konteks: '' }, 'Seluruh daftar pustaka sebaiknya memakai satu gaya. Gaya mayoritas dipakai sebagai acuan.');
    // 2. rincian yang tidak seragam (dibandingkan dengan mayoritas)
    ['inisial', 'penghubung', 'titikTahun', 'miring', 'titik', 'judul'].forEach((k) => {
      const c = hitung(k); const maj = mayor(c, 3, 0.6); if (!maj) return;
      F.forEach((f) => { if (f[k] != null && f[k] !== maj) f.masalah.push(typeof PESAN_FITUR[k] === 'function' ? PESAN_FITUR[k](f[k], maj) : PESAN_FITUR[k][f[k]]); });
    });
    if (dom === 'apa') F.forEach((f) => { if (f.etal) f.masalah.push('memakai "et al."/"dkk." di daftar pustaka; APA 7 menulis hingga 20 nama penulis'); });
    const cm = hitung('miring');
    if (ent.length >= 3 && cm.tidak === ent.length) tambah('pustaka_format', 'Format entri daftar pustaka', 'info', { lokasi, kata: 'Tanpa huruf miring', saran: 'tidak ada huruf miring di seluruh daftar pustaka; miringkan judul buku dan nama jurnal di Word bila naskah ditempel tanpa format', konteks: '' });
    F.forEach((f, i) => { if (f.masalah.length) tambah('pustaka_format', 'Format entri daftar pustaka', 'info', { lokasi, kata: nm(ent[i]), saran: f.masalah.join('; '), konteks: ent[i].teks.slice(0, 160) }, 'Rincian entri yang berbeda dari kebanyakan entri lain atau yang datanya kurang. Dashboard tidak mengubah daftar pustaka; perbaiki di naskah.'); });
  };
  // Sitasi di teks: koma sebelum tahun, "et al." dan "dkk.", "&" dan "dan" di dalam kurung. Posisi tiap bentuk dicatat agar
  // perbaikan otomatis bisa menyeragamkannya. "dan"/"&" hanya dihitung bila kata pertama sitasi adalah nama penulis di daftar
  // pustaka, supaya judul seperti "(Education and Information Technologies, 2024)" tidak dianggap dua nama penulis.
  K.pindaiSitasi = (t, penulis) => {
    const out = []; t = String(t || ''); let m; const re = /\(([^()]*?\b(?:1[89]\d{2}|20\d{2})[a-z]?[^()]*?)\)/g;
    while ((m = re.exec(t))) {
      let off = m.index + 1;
      m[1].split(';').forEach((bag) => {
        const a0 = off; off += bag.length + 1;
        const y = bag.match(/\b(1[89]\d{2}|20\d{2})[a-z]?\b/); if (!y) return; const sebelum = bag.slice(0, y.index);
        if (!/^\s*\p{Lu}/u.test(sebelum) || sebelum.length > 70) return; const kata = '(' + bag.trim() + ')';
        const k = /,\s*$/.exec(sebelum); const sp = /\s+$/.exec(sebelum);
        if (k) out.push({ jenis: 'koma', awal: a0 + k.index, akhir: a0 + sebelum.length, kata });
        else if (sp && /[\p{L}.]$/u.test(sebelum.slice(0, sp.index))) out.push({ jenis: 'tanpa', awal: a0 + sp.index, akhir: a0 + sebelum.length, kata });
        const nama1 = normNama(sebelum.trim().split(/[\s,]+/)[0]);
        if (!penulis || !penulis.size || penulis.has(nama1)) { const h = /\s(&|dan|and)\s/.exec(sebelum); if (h) out.push({ jenis: h[1] === '&' ? 'amp' : 'dan', asli: h[1], awal: a0 + h.index + 1, akhir: a0 + h.index + 1 + h[1].length, kata }); }
      });
    }
    const re2 = /\b(et al\.?|dkk\.?)(?=[\s,)])/g; while ((m = re2.exec(t))) out.push({ jenis: /^et/.test(m[1]) ? 'etal' : 'dkk', awal: m.index, akhir: m.index + m[1].length, kata: m[1], konteks: potong(t, m.index) });
    return out;
  };
  // pasangan bentuk yang dibandingkan; bentuk dengan jumlah lebih sedikit adalah minoritas (seri: bentuk kedua)
  K.PASANGAN_SITASI = [['tanpa', 'koma', 'tanpa koma sebelum tahun; sitasi lain memakai koma', 'memakai koma sebelum tahun; sitasi lain tanpa koma'], ['dkk', 'etal', 'memakai "dkk.", sitasi lain "et al."', 'memakai "et al.", sitasi lain "dkk."'], ['dan', 'amp', 'memakai "dan" di dalam kurung, sitasi lain "&"', 'memakai "&" di dalam kurung, sitasi lain "dan"']];
  K.minoritasSitasi = (semua) => {
    const c = {}; semua.forEach((x) => { c[x.jenis] = (c[x.jenis] || 0) + 1; }); const out = {};
    K.PASANGAN_SITASI.forEach(([a, b, pa, pb]) => { if (!c[a] || !c[b]) return; if (c[a] < c[b]) out[a] = { mayor: b, pesan: pa }; else out[b] = { mayor: a, pesan: pb }; });
    return out;
  };
  K.penulisPustaka = (str) => new Set(K.entriPustakaRuns(str).filter((e) => !e.judul).map((e) => K.entriPustaka(teks(e.runs))).filter((e) => e && e.nama).map((e) => normNama(e.nama.split(/[\s,]+/)[0])).filter(Boolean));
  const cekSitasiTeks = (sat, tambah, penulis) => {
    const semua = []; sat.forEach((s) => { if (s.jenis === 'pustaka' || s.jenis === 'judul') return; K.pindaiSitasi(s.teks, penulis).forEach((x) => semua.push(Object.assign(x, { lokasi: s.lokasi }))); });
    const minor = K.minoritasSitasi(semua); const per = {};
    semua.forEach((x) => { const mm = minor[x.jenis]; if (!mm || (per[x.jenis] = (per[x.jenis] || 0) + 1) > 40) return; tambah('sitasi_format', 'Penulisan sitasi di teks tidak seragam', 'info', { lokasi: x.lokasi, kata: x.kata, saran: mm.pesan, konteks: x.konteks }, 'Bentuk minoritas ditandai; samakan dengan bentuk yang paling banyak dipakai di naskah.'); });
  };

  // ---------------- TABEL & GAMBAR ----------------
  // Ukuran piksel dari data URL (PNG, JPEG, GIF, BMP, WebP) tanpa memuat gambar
  const dariB64 = (b64, n) => { const k = Math.min(b64.length, Math.floor(Math.ceil(n / 3) * 4 / 4) * 4); const x = b64.slice(0, k - (k % 4)); return typeof atob === 'function' ? atob(x) : Buffer.from(x, 'base64').toString('binary'); };
  K.ukuranPiksel = (src) => {
    const m = /^data:image\/(png|jpe?g|gif|bmp|webp);base64,/i.exec(src || ''); if (!m) return null;
    const b64 = src.slice(m[0].length); const j = m[1].toLowerCase();
    try {
      const c = (s, i) => s.charCodeAt(i) & 255; const be16 = (s, i) => (c(s, i) << 8) | c(s, i + 1); const be32 = (s, i) => ((c(s, i) << 24) >>> 0) + (c(s, i + 1) << 16) + (c(s, i + 2) << 8) + c(s, i + 3);
      const le16 = (s, i) => c(s, i) | (c(s, i + 1) << 8); const le24 = (s, i) => le16(s, i) | (c(s, i + 2) << 16); const le32 = (s, i) => (le24(s, i) | (c(s, i + 3) << 24));
      let s;
      if (j === 'png') { s = dariB64(b64, 32); return s.slice(12, 16) === 'IHDR' ? { w: be32(s, 16), h: be32(s, 20) } : null; }
      if (j === 'gif') { s = dariB64(b64, 12); return { w: le16(s, 6), h: le16(s, 8) }; }
      if (j === 'bmp') { s = dariB64(b64, 30); return { w: Math.abs(le32(s, 18)), h: Math.abs(le32(s, 22)) }; }
      if (j === 'webp') {
        s = dariB64(b64, 32); const ch = s.slice(12, 16);
        if (ch === 'VP8X') return { w: 1 + le24(s, 24), h: 1 + le24(s, 27) };
        if (ch === 'VP8 ') return { w: le16(s, 26) & 0x3fff, h: le16(s, 28) & 0x3fff };
        if (ch === 'VP8L') return { w: 1 + (((c(s, 22) & 0x3f) << 8) | c(s, 21)), h: 1 + (((c(s, 24) & 0xf) << 10) | (c(s, 23) << 2) | ((c(s, 22) & 0xc0) >> 6)) };
        return null;
      }
      // JPEG: cari penanda SOF
      for (const n of [65536, 1048576, b64.length]) {
        s = dariB64(b64, n); let i = 2;
        while (i + 9 < s.length) {
          if (c(s, i) !== 0xff) { i++; continue; } const mk = c(s, i + 1);
          if (mk === 0xff || mk === 0x01 || (mk >= 0xd0 && mk <= 0xd8)) { i += mk === 0xff ? 1 : 2; continue; }
          if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { w: be16(s, i + 7), h: be16(s, i + 5) };
          i += 2 + be16(s, i + 2);
        }
        if (n >= b64.length) break;
      }
    } catch (e) { return null; }
    return null;
  };
  const RE_LABEL_KET = /^(Tabel|Gambar|Grafik|Bagan|Table|Figure)\s+\d+(?:\.\d+)*/i;
  const cekTabelGambar = (str, opsi, tambah) => {
    const lebarIsi = opsi.lebar_isi_pt || 320; const tinggiMaks = opsi.tinggi_maks_gambar || 380; const mm = (pt) => Math.round(pt / 72 * 25.4);
    (str.bab || []).forEach((b, bi) => {
      const lok = `Bab ${bi + 1}`; const B = b.blok || []; let nT = 0, nG = 0;
      const ketDi = (i, arah) => { for (const d of arah) { const x = B[i + d]; if (!x) continue; if (x.t === 'caption') return teks(x.runs).trim(); if (x.t === 'tabel' || x.t === 'gambar') return ''; } return ''; };
      const label = (k, cadangan) => ((k.match(RE_LABEL_KET) || [])[0] || cadangan);
      const adaSumber = (i, k, ekstra) => {
        if (/\b(sumber|source)\s*:/i.test(k) || ekstra) return true;
        for (let d = 1; d <= 3; d++) { const x = B[i + d]; if (!x) break; if (['tabel', 'gambar', 'h2', 'h3', 'h4'].includes(x.t)) break; if (x.runs && /^\s*[(*]?\s*(sumber|source)\b/i.test(teks(x.runs))) return true; if (x.t === 'caption' && d > 1) break; }
        return false;
      };
      B.forEach((x, i) => {
        if (x.t === 'tabel') {
          nT++; const k = ketDi(i, [-1, -2, 1]); const lab = label(k, `Tabel ke-${nT} (tanpa keterangan)`); const baris = x.baris || [];
          const kolom = Math.max(1, ...baris.map((r) => r.reduce((n, c) => n + (c.colspan || 1), 0)));
          const pk = Array(kolom).fill(0);
          baris.forEach((r) => { let kk = 0; r.forEach((c) => { const sp = c.colspan || 1; if (!c.lanjut && sp === 1 && kk < kolom) { const t = (c.paragraf || []).map(teks).join(' '); pk[kk] = Math.max(pk[kk], ...t.split(/\s+/).map((w) => w.length)); } kk += sp; }); });
          const minPt = pk.reduce((a, n) => a + Math.max(3, n) * 4.6 + 8, 0);
          if (kolom > 6 || minPt > lebarIsi) {
            const sempit = kolom > 9 || minPt * 0.82 > lebarIsi * 1.35;
            const isiT = { lokasi: lok, kata: lab, saran: `${kolom} kolom, perkiraan lebar minimum ${mm(minPt)} mm, lebar isi halaman ${mm(lebarIsi)} mm`, konteks: k };
            if (sempit) tambah('tabel_lebar', 'Tabel sangat lebar, tetap sempit meski dipaskan otomatis', 'peringatan', isiT, 'Layout memaskan tabel ini ke lebar halaman dengan huruf lebih kecil dan memenggal kata panjang, tetapi isinya tetap rapat. Pertimbangkan menukar baris dan kolom, memecah tabel, menyingkat isi sel, atau memindahkannya ke lampiran.');
            else tambah('tabel_lebar', 'Tabel lebar dipaskan otomatis ke halaman', 'info', isiT, 'Layout memaskan lebar kolom ke halaman, mengecilkan huruf tabel bila perlu, dan memenggal kata panjang. Cek sekilas di pratinjau layout.');
          }
          const datar = baris.some((r) => r.some((c) => (c.colspan || 1) > 1)); const tegak = baris.some((r) => r.some((c) => c.lanjut));
          if (datar || tegak) tambah('sel_gabung', 'Tabel dengan sel gabungan', 'info', { lokasi: lok, kata: lab, saran: [tegak ? 'sel digabung ke bawah' : '', datar ? 'sel digabung ke samping' : ''].filter(Boolean).join(' dan '), konteks: k }, 'Sel gabungan disusun ulang otomatis di PDF dan EPUB. Tetap cek tabel ini di pratinjau layout, terutama bila tabelnya terpotong halaman.');
          if (x.gambar_sel) tambah('gambar_dalam_tabel', 'Gambar di dalam sel tabel tidak ikut tampil', 'peringatan', { lokasi: lok, kata: lab, saran: `${x.gambar_sel} gambar di dalam sel`, konteks: k }, 'Layout hanya membaca teks di dalam sel tabel. Pindahkan gambar ke luar tabel (dengan keterangan sendiri), atau ganti dengan teks.');
          const akhir = baris.length ? baris[baris.length - 1].map((c) => (c.paragraf || []).map(teks).join(' ')).join(' ') : '';
          if (opsi.akademik && !adaSumber(i, k, /^\s*(sumber|source)\b/i.test(akhir))) tambah('tanpa_sumber', 'Tabel atau gambar tanpa baris "Sumber:"', 'info', { lokasi: lok, kata: lab, konteks: k }, 'Tulis "Sumber: ..." tepat di bawah tabel atau gambar, misalnya "Sumber: Badan Pusat Statistik (2023)" atau "Sumber: Data diolah (2024)".');
        }
        if (x.t === 'gambar') {
          nG++; const kb = ketDi(i, [1, 2]); const ka = ketDi(i, [-1]); const k = kb || ka; const lab = label(k, `Gambar ke-${nG} (tanpa keterangan)`);
          if (/^(tabel|table)\b/i.test(kb) || /^(tabel|table)\b/i.test(ka)) tambah('tabel_gambar', 'Tabel berupa gambar (tangkapan layar)', 'peringatan', { lokasi: lok, kata: label(/^(tabel|table)\b/i.test(ka) ? ka : kb, lab), saran: 'ketik ulang sebagai tabel Word', konteks: /^(tabel|table)\b/i.test(ka) ? ka : kb }, 'Tabel yang ditempel sebagai gambar tidak bisa disalin atau diperbesar dengan tajam oleh pembaca, dan sering buram di ebook.');
          if (x.apung) tambah('gambar_apung', 'Gambar mengambang (wrap text) di Word', 'peringatan', { lokasi: lok, kata: lab, saran: 'di Word: klik gambar → Layout Options → In Line with Text', konteks: k }, 'Gambar ini diatur mengambang di Word. Dashboard meletakkannya sesudah paragraf tempat gambar itu dijangkarkan, jadi posisinya bisa bergeser dari yang terlihat di Word.');
          const g = b.gambar && b.gambar[x.rid]; const px = g ? K.ukuranPiksel(g.data) : null;
          if (px && px.w > 0 && px.h > 0) {
            let w = x.cx ? x.cx / 914400 * 72 : px.w * 0.75; let h = x.cy ? x.cy / 914400 * 72 : px.h * 0.75;
            const sk = Math.min(1, lebarIsi / w, tinggiMaks / h); const tampil = w * sk; const ppi = Math.round(px.w / (tampil / 72));
            const isi = { lokasi: lok, kata: lab, saran: `${px.w}×${px.h} piksel untuk lebar tampil ${mm(tampil)} mm (±${ppi} ppi)`, konteks: k };
            if (ppi < 100) tambah('gambar_buram', 'Gambar beresolusi rendah (tampak buram)', 'peringatan', isi, 'Resolusinya terlalu kecil untuk ukuran tampilnya. Minta berkas asli yang lebih besar (lebar minimal ±1.000 piksel untuk gambar selebar halaman), atau perkecil ukuran tampilnya di Word.');
            else if (ppi < 150) tambah('gambar_kurang_tajam', 'Gambar kurang tajam saat diperbesar', 'info', isi, 'Masih terbaca, tetapi kurang tajam bila diperbesar di layar. Gunakan berkas yang lebih besar bila ada.');
          }
          if (opsi.akademik && !adaSumber(i, k, false) && !/^(tabel|table)\b/i.test(k)) tambah('tanpa_sumber', 'Tabel atau gambar tanpa baris "Sumber:"', 'info', { lokasi: lok, kata: lab, konteks: k }, 'Tulis "Sumber: ..." tepat di bawah tabel atau gambar, misalnya "Sumber: Badan Pusat Statistik (2023)" atau "Sumber: Data diolah (2024)".');
        }
      });
    });
  };

  // ---------------- PEMERIKSAAN UTAMA ----------------
  K.periksa = async (str, opsi) => {
    opsi = Object.assign({ akademik: true, kamus: [], abaikan: [], maks_per_kelompok: 200 }, opsi || {});
    const kamus = K.siapkanKamus(opsi.kamus);
    const kel = {}; const tambah = (kode, judul, tingkat, item, keterangan) => { const k = kel[kode] || (kel[kode] = { kode, judul, tingkat, keterangan: keterangan || '', item: [], jumlah: 0 }); k.jumlah++; if (k.item.length < opsi.maks_per_kelompok) k.item.push(item); };
    const sat = K.satuan(str);
    const TB = Object.fromEntries(Object.entries(D.TIDAK_BAKU).filter(([a, b]) => a !== b.toLowerCase()));
    const reTempat = new RegExp(`\\b(di|ke)(${D.KATA_TEMPAT.filter((w) => !w.includes(' ')).join('|')})\\b`, 'gi');
    const kataAsing = {};
    let jumlahKata = 0;
    // Lintasan awal: kata berhuruf kapital di tengah kalimat dianggap nama diri; frekuensi semua kata untuk deteksi salah ketik
    const namaDiri = new Set(); const frek = {};
    sat.forEach((s) => { const t = s.teks || ''; const reN = /[\p{L}][\p{L}'’-]*[\p{L}]/gu; let mm; while ((mm = reN.exec(t))) { const w = mm[0]; const kc = w.toLowerCase(); frek[kc] = (frek[kc] || 0) + 1; const sb = t.slice(0, mm.index).trimEnd(); if (/^[\p{Lu}]/u.test(w) && sb && !/[.!?:"“]$/.test(sb)) namaDiri.add(kc); } });
    K.sitasiDari(sat.map((s) => s.teks).join(' ')).forEach((c) => c.nama.split(/\s+/).forEach((w) => namaDiri.add(w.toLowerCase())));
    for (let si = 0; si < sat.length; si++) {
      const s = sat[si]; const t = s.teks; if (!t || !t.trim()) continue;
      if (si % 150 === 0) await new Promise((r) => setTimeout(r, 0));
      jumlahKata += root.PB ? root.PB.jumlahKata(t) : 0;
      // 1. ejaan: kata tidak dikenal (abaikan huruf miring, nama diri, singkatan, angka)
      let pos = 0;
      (s.runs || []).forEach((r) => {
        const x = r.x || ''; const awal = pos; pos += x.length;
        if (r.i || r.sup || r.sub) return;
        const reK = /[\p{L}][\p{L}'’-]*[\p{L}]|[\p{L}]/gu; let m;
        while ((m = reK.exec(x))) {
          const w = m[0]; if (w.length < 3) continue;
          if (/^[\p{Lu}0-9]+$/u.test(w.replace(/-/g, ''))) continue; // akronim
          const iGlobal = awal + m.index; const sebelum = t.slice(0, iGlobal).trimEnd();
          const awalKalimat = !sebelum || /[.!?:"“]$/.test(sebelum);
          if (/^[\p{Lu}]/u.test(w) && (!awalKalimat || namaDiri.has(w.toLowerCase()))) continue; // nama diri
          if (/https?|www|@/.test(t.slice(Math.max(0, iGlobal - 12), iGlobal + w.length + 3))) continue;
          const kecil = w.toLowerCase().replace(/[’']/g, '');
          if (TB[kecil]) { tambah('tidak_baku', 'Kata tidak baku', 'peringatan', { lokasi: s.lokasi, kata: w, saran: TB[kecil], konteks: potong(t, iGlobal) }, 'Ganti dengan bentuk baku agar istilah konsisten di seluruh buku.'); continue; }
          if (opsi.abaikan.includes('kata:' + kecil)) continue;
          if (!K.dikenal(kecil, kamus)) { const a = kataAsing[kecil] || (kataAsing[kecil] = { kata: kecil, jumlah: 0, lokasi: s.lokasi, konteks: potong(t, iGlobal) }); a.jumlah++; }
        }
      });
      // 2. kata depan di/ke serangkai
      let m;
      K.cocokKataDepan(t, TB).forEach((c) => { m = { 0: c.kata, 1: c.kata.slice(0, 2), 2: c.kata.slice(2), index: c.awal }; tambah('kata_depan', 'Kata depan "di"/"ke" ditulis serangkai', 'peringatan', { lokasi: s.lokasi, kata: m[0], saran: `${m[1]} ${m[2]}`, konteks: potong(t, m.index) }, 'Sebagai kata depan, "di" dan "ke" ditulis terpisah dari kata tempat/arah.'); });
      // 2b. awalan di- ditulis terpisah (di gunakan → digunakan)
      K.cocokAwalanDi(t, kamus).forEach((c) => tambah('awalan_di', 'Awalan "di-" ditulis terpisah', 'peringatan', { lokasi: s.lokasi, kata: c.kata, saran: c.ganti, konteks: potong(t, c.awal) }, 'Sebagai awalan kata kerja, "di-" ditulis serangkai.'));
      // 3. kata ganda
      const reGanda = /\b([\p{L}]{2,})\s+\1\b/giu;
      while ((m = reGanda.exec(t))) tambah('kata_ganda', 'Kata tertulis dua kali', 'peringatan', { lokasi: s.lokasi, kata: m[0], saran: m[1], konteks: potong(t, m.index) });
      // 4. spasi & tanda baca
      if (/\S {2,}\S/.test(t)) tambah('spasi_ganda', 'Spasi ganda', 'info', { lokasi: s.lokasi, konteks: potong(t, t.search(/\S {2,}\S/)) });
      const reSebelum = /\s+([,.;:?!])(?=\s|$)/g;
      while ((m = reSebelum.exec(t))) tambah('spasi_tanda', 'Spasi sebelum tanda baca', 'peringatan', { lokasi: s.lokasi, kata: `"${m[0]}"`, saran: m[1], konteks: potong(t, m.index) });
      const reSesudah = /([\p{L})])([,;])(?=[\p{L}])/gu;
      while ((m = reSesudah.exec(t))) tambah('spasi_sesudah', 'Tidak ada spasi sesudah koma/titik koma', 'peringatan', { lokasi: s.lokasi, kata: m[0], saran: `${m[1]}${m[2]} `, konteks: potong(t, m.index) });
      const reKurung = /\(\s+|\s+\)/g;
      while ((m = reKurung.exec(t))) tambah('spasi_kurung', 'Spasi di dalam tanda kurung', 'info', { lokasi: s.lokasi, kata: m[0].trim(), konteks: potong(t, m.index) });
      const rePersen = /\d\s+%/g; while ((m = rePersen.exec(t))) tambah('persen', 'Spasi sebelum tanda persen', 'info', { lokasi: s.lokasi, kata: m[0], saran: m[0].replace(/\s+/, ''), konteks: potong(t, m.index) });
      const reRp = /\bRp\.\s?\d|\bRp\s+\d/g; while ((m = reRp.exec(t))) tambah('rupiah', 'Penulisan Rp', 'info', { lokasi: s.lokasi, kata: m[0], saran: 'Rp' + m[0].replace(/\D/g, ''), konteks: potong(t, m.index) }, 'Penulisan baku: Rp10.000 (tanpa titik dan spasi setelah Rp).');
      // 5. huruf kapital di awal kalimat
      if (!['tabel', 'judul', 'pustaka', 'caption', 'li'].includes(s.jenis)) {
        const sb = sat[si - 1]; const sebelum = sb && sb.lokasi === s.lokasi && ['p', 'li', 'kutipan'].includes(sb.jenis) ? sb.teks : null;
        K.awalKecil(t, s.jenis === 'p' ? sebelum : '.').forEach((i) => { if (i === 0 && s.jenis !== 'p') return; tambah('kapital', 'Huruf kecil di awal kalimat', 'info', { lokasi: s.lokasi, kata: t.slice(i, i + 20).trim(), saran: t.charAt(i).toUpperCase() + t.slice(i + 1, i + 20).trim(), konteks: potong(t, i) }); });
      }
      // 6. kalimat panjang (akademik)
      if (opsi.akademik && s.jenis === 'p') t.split(/(?<=[.!?])\s+(?=[\p{Lu}])/u).forEach((k) => { const n = root.PB ? root.PB.jumlahKata(k) : 0; if (n > 50) tambah('kalimat_panjang', 'Kalimat sangat panjang (lebih dari 50 kata)', 'info', { lokasi: s.lokasi, kata: n + ' kata', konteks: k.slice(0, 120) + '…' }, 'Kalimat panjang sulit diikuti; pertimbangkan dipecah.'); });
      // 7. tanda kutip tidak berpasangan
      const kutipLurus = (t.match(/"/g) || []).length; const buka = (t.match(/“/g) || []).length; const tutup = (t.match(/”/g) || []).length;
      if (kutipLurus % 2 === 1 || buka !== tutup) tambah('kutip', 'Tanda kutip tidak berpasangan', 'info', { lokasi: s.lokasi, konteks: t.slice(0, 120) });
    }
    // kemungkinan salah ketik: kata jarang yang berjarak satu huruf dari kata yang sering dipakai di naskah ini
    const jarak1 = (a, b) => { if (a === b) return false; const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false; let i = 0; while (i < Math.min(la, lb) && a[i] === b[i]) i++; if (la === lb) { if (a.slice(i + 1) === b.slice(i + 1)) return true; return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); } return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1); };
    const sering = Object.entries(frek).filter(([w, n]) => n >= 3 && w.length >= 5);
    Object.entries(frek).forEach(([w, n]) => {
      if (n > 2 || w.length < 5 || kataAsing[w] || namaDiri.has(w) || kamus.has(w) || opsi.abaikan.includes('kata:' + w)) return;
      // kata berimbuhan yang akarnya dikenal (mengaku, kemenangan, berbahasa) bukan salah ketik; untuk kata seperti itu hanya
      // huruf ganda yang hilang/berlebih yang ditandai ("perusahan" ← "perusahaan")
      const dikenal = K.dikenal(w, kamus);
      const ganda = (a, b) => { if (a.length < b.length) [a, b] = [b, a]; if (a.length !== b.length + 1) return false; for (let i = 0; i < a.length; i++) if (a.slice(0, i) + a.slice(i + 1) === b) return a[i] === a[i - 1] || a[i] === a[i + 1]; return false; };
      const mirip = sering.find(([v, nv]) => nv >= 3 * n && jarak1(w, v) && !kamus.has(w) && (!dikenal || ganda(w, v))); if (!mirip) return;
      const s0 = sat.find((s) => (s.teks || '').toLowerCase().includes(w));
      tambah('mirip', 'Kemungkinan salah ketik (mirip kata lain di naskah ini)', 'peringatan', { lokasi: s0 ? s0.lokasi : '', kata: w, saran: mirip[0], jumlah: n, konteks: s0 ? potong(s0.teks, s0.teks.toLowerCase().indexOf(w)) : '' }, 'Kata ini jarang muncul dan hanya berbeda satu huruf dari kata yang sering dipakai.');
    });
    // kata tidak dikenal: dikelompokkan, yang paling sering di atas
    Object.values(kataAsing).sort((a, b) => b.jumlah - a.jumlah).forEach((a) => tambah('ejaan', 'Kata tidak dikenal (mungkin salah ketik, atau istilah asing yang belum dimiringkan)', 'peringatan', { lokasi: a.lokasi, kata: a.kata, jumlah: a.jumlah, konteks: a.konteks }, 'Periksa satu per satu. Klik "Kenal" untuk menambahkan kata ke kamus penerbit bila memang benar. Istilah asing sebaiknya dicetak miring.'));

    // ---------------- khusus akademik ----------------
    if (opsi.akademik) {
      const babs = str.bab || [];
      // sitasi ↔ pustaka (per bab bila book chapter, atau seluruh buku)
      const kelompokPustaka = [];
      const pustakaBuku = (str.belakang || []).filter((x) => x.jenis === 'pustaka').flatMap((x) => x.blok.filter((b) => b.runs).map((b) => b.runs));
      const pustakaBab = (b) => { const out = []; let dalam = false; b.blok.forEach((x) => { if (x.t === 'h2' && /^(daftar pustaka|referensi|bibliografi|references|kepustakaan)$/i.test(teks(x.runs).trim())) { dalam = true; return; } if (x.t === 'h2') dalam = false; if (x.t === 'pustaka' || (dalam && x.runs)) out.push(x.runs); }); return out; };
      if (opsi.book_chapter) babs.forEach((b, i) => kelompokPustaka.push({ nama: `Bab ${i + 1}`, sitasi: [].concat(...b.blok.filter((x) => x.runs && x.t !== 'pustaka').map((x) => K.sitasiDari(teks(x.runs)))), pustaka: pustakaBab(b) }));
      else kelompokPustaka.push({ nama: 'Buku', sitasi: [].concat(...sat.filter((s) => s.jenis !== 'pustaka' && s.jenis !== 'judul').map((s) => K.sitasiDari(s.teks))), pustaka: pustakaBuku.concat(...babs.map(pustakaBab)) });
      kelompokPustaka.forEach((g) => {
        // judul kelompok di dalam daftar pustaka memisahkan segmen; urutan abjad diperiksa per segmen
        const segmen = [[]]; g.pustaka.forEach((r) => { if (K.judulPustaka(teks(r))) { if (segmen[segmen.length - 1].length) segmen.push([]); return; } const e = K.entriPustaka(teks(r)); if (e) { e.runs = r; segmen[segmen.length - 1].push(e); } });
        const ent = [].concat(...segmen);
        if (!ent.length && g.sitasi.length) { tambah('pustaka_kosong', 'Daftar pustaka tidak ditemukan', 'galat', { lokasi: g.nama, konteks: `${g.sitasi.length} sitasi ditemukan, tetapi tidak ada bagian Daftar Pustaka (Heading 1 "Daftar Pustaka" atau Style Bibliography).` }); return; }
        const dipakai = new Set(); const sudah = new Set();
        g.sitasi.forEach((s) => { const k = normNama(s.nama) + '|' + s.tahun; if (sudah.has(k)) return; sudah.add(k); const e = ent.findIndex((x) => cocok(s, x)); if (e >= 0) { dipakai.add(e); return; }
          // nama penulis cocok tetapi tahunnya lain: satu temuan "tahun berbeda", bukan dua temuan terpisah
          const calon = ent.map((x, i) => (x.tahun && cocokNama(s, x) ? i : -1)).filter((i) => i >= 0);
          if (calon.length) { if (calon.length === 1) dipakai.add(calon[0]); tambah('tahun_beda', 'Tahun sitasi berbeda dengan daftar pustaka', 'peringatan', { lokasi: g.nama, kata: s.asli, saran: 'di daftar pustaka: ' + calon.map((i) => `${ent[i].nama} (${ent[i].tahun})`).join(', '), konteks: ent[calon[0]].teks.slice(0, 140) }, 'Nama penulis ditemukan di daftar pustaka, tetapi dengan tahun lain. Samakan tahunnya di teks atau di daftar pustaka.'); return; }
          tambah('sitasi_hilang', 'Dikutip di teks, tidak ada di daftar pustaka', 'peringatan', { lokasi: g.nama, kata: s.asli }); });
        g.sitasi.forEach((s) => { const e = ent.findIndex((x) => cocok(s, x)); if (e >= 0) dipakai.add(e); });
        ent.forEach((e, i) => { if (!dipakai.has(i)) tambah('pustaka_tak_dikutip', 'Ada di daftar pustaka, tidak ditemukan sitasinya di teks', 'info', { lokasi: g.nama, kata: `${e.nama} (${e.tahun || 'tanpa tahun'})`, konteks: e.teks.slice(0, 140) }); if (!e.tahun) tambah('pustaka_tanpa_tahun', 'Entri pustaka tanpa tahun', 'peringatan', { lokasi: g.nama, konteks: e.teks.slice(0, 140) }); });
        segmen.some((sg) => { const urut = sg.map((e) => normNama(e.nama)); for (let i = 1; i < urut.length; i++) if (urut[i] && urut[i - 1] && urut[i].localeCompare(urut[i - 1]) < 0) { tambah('pustaka_urut', 'Daftar pustaka tidak urut abjad', 'info', { lokasi: g.nama, kata: `"${sg[i - 1].nama}" diikuti "${sg[i].nama}"`, konteks: `"${sg[i - 1].nama}" diikuti "${sg[i].nama}"` }); return true; } return false; });
        K.cekFormatPustaka(ent, g.nama, tambah);
      });
      cekSitasiTeks(sat, tambah, K.penulisPustaka(str));
      // rujukan & penomoran tabel/gambar
      babs.forEach((b, i) => {
        const ket = { Tabel: [], Gambar: [] }; const labelKet = { Tabel: [], Gambar: [] }; const sebut = { Tabel: new Set(), Gambar: new Set() };
        b.blok.forEach((x) => {
          if (!x.runs) return; const t = teks(x.runs);
          if (x.t === 'caption') { const m = t.match(/^(Tabel|Gambar|Grafik|Bagan)\s+(\d+(?:\.\d+)*)/i); if (m) { const j = /tabel/i.test(m[1]) ? 'Tabel' : 'Gambar'; ket[j].push(m[2]); labelKet[j].push(m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()); } else tambah('ket_tanpa_nomor', 'Keterangan tanpa nomor', 'peringatan', { lokasi: `Bab ${i + 1}`, konteks: t.slice(0, 100) }, 'Format keterangan: "Tabel 1.1 Judul" atau "Gambar 2.3 Judul".'); return; }
          const re = /\b(Tabel|Gambar|Grafik|Bagan)\s+(\d+(?:\.\d+)*)/gi; let m;
          while ((m = re.exec(t))) sebut[/tabel/i.test(m[1]) ? 'Tabel' : 'Gambar'].add(m[2]);
        });
        ['Tabel', 'Gambar'].forEach((j) => {
          sebut[j].forEach((n) => { if (!ket[j].includes(n)) tambah('rujukan_hilang', 'Disebut di teks, tetapi tabel/gambarnya tidak ada', 'peringatan', { lokasi: `Bab ${i + 1}`, kata: `${j} ${n}` }); });
          ket[j].forEach((n) => { if (!sebut[j].has(n)) tambah('tak_dirujuk', 'Tabel/gambar tidak pernah dirujuk di teks', 'info', { lokasi: `Bab ${i + 1}`, kata: `${j} ${n}` }); });
          const nomor = ket[j].map((n) => n.split('.').map(Number));
          nomor.forEach((nm, k) => {
            if (nm.length === 1 && !opsi.book_chapter) tambah('nomor_tanpa_bab', 'Nomor tabel/gambar tanpa nomor bab', 'peringatan', { lokasi: `Bab ${i + 1}`, kata: `${labelKet[j][k]} ${ket[j][k]}`, saran: `${labelKet[j][k]} ${i + 1}.${k + 1}` }, 'Di buku akademik, tabel dan gambar dinomori per bab (misalnya Tabel 2.1, Gambar 2.3). Tombol "Rapikan penomoran" menomori ulang semuanya sekaligus, termasuk rujukannya di teks.');
            if (nm.length > 1 && !opsi.book_chapter && nm[0] !== i + 1) tambah('nomor_bab', 'Nomor tabel/gambar tidak sesuai nomor bab', 'peringatan', { lokasi: `Bab ${i + 1}`, kata: `${j} ${ket[j][k]}`, saran: `${j} ${i + 1}.${nm[nm.length - 1]}` });
            const urutan = nm[nm.length - 1]; if (urutan !== k + (nomor[0][nomor[0].length - 1] === 0 ? 0 : 1)) tambah('nomor_loncat', 'Penomoran tabel/gambar tidak berurutan', 'peringatan', { lokasi: `Bab ${i + 1}`, kata: `${j} ${ket[j][k]}`, saran: `urutan ke-${k + 1}` });
          });
        });
        // struktur bab
        const kata = b.blok.filter((x) => x.runs).reduce((n, x) => n + (root.PB ? root.PB.jumlahKata(teks(x.runs)) : 0), 0);
        if (kata < 300) tambah('bab_pendek', 'Bab sangat pendek', 'info', { lokasi: `Bab ${i + 1}`, kata: `${kata} kata`, konteks: b.judul });
        const h2 = b.blok.filter((x) => x.t === 'h2').map((x) => teks(x.runs).trim());
        const bernomor = h2.filter((h) => /^\d+(\.\d+)*\.?\s/.test(h)).length; if (bernomor && bernomor < h2.length) tambah('subbab_nomor', 'Penomoran subbab tidak konsisten', 'info', { lokasi: `Bab ${i + 1}`, konteks: h2.slice(0, 4).join(' / ') }, 'Sebagian subbab bernomor, sebagian tidak.');
        if (opsi.book_chapter) { if (!b.abstrak || !b.abstrak.length) tambah('abstrak', 'Bab tanpa abstrak', 'peringatan', { lokasi: `Bab ${i + 1}`, konteks: b.judul }); if (!b.penulis || !b.penulis.length) tambah('penulis_bab', 'Bab tanpa nama penulis (Style Penulis Bab)', 'peringatan', { lokasi: `Bab ${i + 1}`, konteks: b.judul }); }
      });
      if (!opsi.book_chapter && !(str.belakang || []).some((x) => x.jenis === 'pustaka')) tambah('pustaka_kosong', 'Bagian Daftar Pustaka tidak ditemukan', 'galat', { lokasi: 'Buku', konteks: 'Tambahkan Heading 1 "Daftar Pustaka" di akhir naskah.' });
    }
    cekTabelGambar(str, opsi, tambah);
    const daftar = Object.values(kel).filter((k) => !opsi.abaikan.includes('kel:' + k.kode));
    const urutTingkat = { galat: 0, peringatan: 1, info: 2 };
    daftar.sort((a, b) => urutTingkat[a.tingkat] - urutTingkat[b.tingkat] || b.jumlah - a.jumlah);
    return { tanggal: new Date().toISOString(), kata: jumlahKata, kelompok: daftar, ringkas: { galat: daftar.filter((k) => k.tingkat === 'galat').reduce((n, k) => n + k.jumlah, 0), peringatan: daftar.filter((k) => k.tingkat === 'peringatan').reduce((n, k) => n + k.jumlah, 0), info: daftar.filter((k) => k.tingkat === 'info').reduce((n, k) => n + k.jumlah, 0) } };
  };

  // ---------------- RAPIKAN PENOMORAN TABEL & GAMBAR ----------------
  // bab: [{ lokasi, nomor, blok }]. nomor = nomor bab untuk awalan (Tabel 2.1); null = berurutan tanpa nomor bab (book chapter).
  // Hasil: { keterangan, rujukan, cek }. Gambar, Grafik, dan Bagan berbagi satu urutan (seperti pemeriksaan).
  // Rujukan di teks hanya diubah bila jelas menunjuk satu keterangan di bab yang sama; selebihnya masuk daftar cek manual.
  const RE_KET = /^(\s*)(Tabel|Gambar|Grafik|Bagan)(\s+)(\d+(?:\.\d+)*)/i;
  const jenisDari = (w) => (/^tabel$/i.test(w) ? 'Tabel' : 'Gambar');
  const kapital = (w) => w[0].toUpperCase() + w.slice(1).toLowerCase();
  K.rencanaPenomoran = (bab) => {
    const R = { keterangan: [], rujukan: [], cek: [] };
    const global = { Tabel: {}, Gambar: {} };
    const data = (bab || []).map((b) => {
      const peta = { Tabel: {}, Gambar: {} }; const baruAda = { Tabel: new Set(), Gambar: new Set() }; const hitung = { Tabel: 0, Gambar: 0 }; const mulaiNol = {}; const adaUbah = { Tabel: false, Gambar: false };
      (b.blok || []).forEach((x) => {
        if (x.t !== 'caption' || !x.runs) return; const t = teks(x.runs); const m = t.match(RE_KET);
        if (!m) { R.cek.push({ lokasi: b.lokasi, kata: t.trim().slice(0, 70), alasan: 'Keterangan tanpa nomor, tidak ikut dinomori. Beri nomor di naskah bila perlu.' }); return; }
        const j = jenisDari(m[2]); if (!(j in mulaiNol)) { mulaiNol[j] = /(^|\.)0$/.test(m[4]); if (mulaiNol[j]) hitung[j] = -1; } // penomoran mulai dari x.0 (mis. peta konsep) dipertahankan
        const n = ++hitung[j]; const baru = b.nomor != null ? `${b.nomor}.${n}` : String(n); const lama = m[4];
        (peta[j][lama] || (peta[j][lama] = [])).push(baru); baruAda[j].add(baru);
        (global[j][lama] || (global[j][lama] = [])).push({ lokasi: b.lokasi, baru, label: kapital(m[2]) });
        if (lama !== baru) {
          adaUbah[j] = true; const awal = m[1].length + m[2].length + m[3].length;
          R.keterangan.push({ lokasi: b.lokasi, label: kapital(m[2]), lama, baru, ganti: baru, judul: t.slice(awal + lama.length).replace(/^\s*[.:—–-]?\s*/, '').trim().slice(0, 90), runs: x.runs, blok: x, sel: null, awal, akhir: awal + lama.length });
        }
      });
      return { b, peta, baruAda, adaUbah };
    });
    data.forEach(({ b, peta, baruAda, adaUbah }) => {
      const cek = (kata, alasan, konteks) => R.cek.push({ lokasi: b.lokasi, kata, alasan, konteks });
      const periksaRuns = (runs, blok, sel) => {
        const t = teks(runs); const re = /\b(Tabel|Gambar|Grafik|Bagan)\s+(\d+(?:\.\d+)*)(?![\d\p{L}]|\.\d)/giu; let m;
        while ((m = re.exec(t))) {
          const j = jenisDari(m[1]); const lama = m[2]; const ujung = m.index + m[0].length; const awal = ujung - lama.length;
          const sesudah = t.slice(ujung, ujung + 40); const kata = `${m[1]} ${lama}`; const konteks = potong(t, m.index, 60);
          const tujuan = peta[j][lama];
          const deret = /^\s*(?:,|dan\b|atau\b|hingga\b|sampai\b|s\.\s?d\.?|–|—|-)\s*\d/i.test(sesudah);
          const babLain = /^\s*,?\s*(?:di|pada|dalam)\s+bab\s+/i.test(sesudah);
          if (deret) { if (adaUbah[j]) cek(kata, 'Rujukan berderet (misalnya "Tabel 1 dan 2"); nomor sesudahnya tidak bisa diubah otomatis.', konteks); continue; }
          if (babLain) { cek(kata, 'Menyebut tabel/gambar di bab lain; sesuaikan dengan nomor baru di bab itu.', konteks); continue; }
          if (!tujuan) {
            if (baruAda[j].has(lama)) continue; // sudah memakai nomor baru
            const g = global[j][lama] || [];
            if (g.length === 1 && g[0].baru === lama) continue; // rujukan ke bab lain yang nomornya tetap
            cek(kata, g.length === 1 ? `Tidak ada di bab ini. Kemungkinan menunjuk ${g[0].label} di ${g[0].lokasi}, yang menjadi ${g[0].label} ${g[0].baru}.` : 'Tidak ada keterangan bernomor ini di bab ini; mungkin menunjuk bab lain atau keterangannya hilang.', konteks);
            continue;
          }
          if (tujuan.length > 1) { cek(kata, `Nomor ini dipakai ${tujuan.length} keterangan di bab ini, jadi tidak jelas yang mana.`, konteks); continue; }
          if (tujuan[0] === lama) continue;
          R.rujukan.push({ lokasi: b.lokasi, kata, lama, baru: `${m[1]} ${tujuan[0]}`, ganti: tujuan[0], konteks, runs, blok, sel, awal, akhir: ujung });
        }
      };
      (b.blok || []).forEach((x) => {
        if (x.t === 'caption' || x.t === 'pustaka') return;
        if (x.t === 'tabel') { (x.baris || []).forEach((r, ri) => r.forEach((c, ci) => (c.paragraf || []).forEach((ps, pi) => periksaRuns(ps, x, [ri, ci, pi])))); return; }
        if (x.runs) periksaRuns(x.runs, x, null);
      });
    });
    return R;
  };
  // Ganti teks pada rentang [awal, akhir) dari gabungan runs, menjaga format run tempat teks itu dimulai.
  K.gantiRentang = (runs, awal, akhir, baru) => {
    let pos = 0; const kena = [];
    runs.forEach((r) => { const x = r.x == null ? '' : String(r.x); const a = pos; pos += x.length; if (a < akhir && pos > awal) kena.push({ r, a, x }); });
    if (!kena.length || kena.some((k) => typeof k.r.x !== 'string')) return false;
    kena.forEach((k, i) => { if (i === 0) k.r.x = k.x.slice(0, Math.max(0, awal - k.a)) + baru + k.x.slice(Math.min(k.x.length, akhir - k.a)); else k.r.x = k.x.slice(Math.min(k.x.length, akhir - k.a)); });
    return true;
  };
  K.terapkanPenomoran = (R) => {
    const per = new Map(); R.keterangan.concat(R.rujukan).forEach((e) => { const a = per.get(e.runs) || []; a.push(e); per.set(e.runs, a); });
    let n = 0;
    per.forEach((daftar, runs) => {
      const asli = teks(runs);
      daftar.sort((a, b) => b.awal - a.awal).forEach((e) => { if (asli.slice(e.awal, e.akhir) === e.lama && K.gantiRentang(runs, e.awal, e.akhir, e.ganti)) n++; });
    });
    return n;
  };

  // ---------------- TERAPKAN PERBAIKAN AMAN ----------------
  // Hanya perbaikan mekanis yang tidak mengubah makna: spasi, spasi di sekitar tanda baca, penulisan Rp,
  // dan kata tidak baku → baku dari kamus penerbit. Tebakan ejaan dan isi kalimat tidak pernah diubah otomatis.
  // Hasil: { item: [{ kode, lokasi, lama, ganti, kiri, kanan, dialog, runs, blok, sel, awal, akhir }], per: { kode: jumlah } }
  K.JENIS_PERBAIKAN = { spasi_ganda: 'Spasi ganda', spasi_tanda: 'Spasi sebelum tanda baca', spasi_sesudah: 'Spasi sesudah koma/titik koma', spasi_kurung: 'Spasi di dalam tanda kurung', persen: 'Spasi sebelum tanda persen', rupiah: 'Penulisan Rp', tidak_baku: 'Kata tidak baku → baku', pustaka_miring: 'Daftar pustaka: huruf miring (APA)', pustaka_doi: 'Daftar pustaka: penulisan DOI', pustaka_titik: 'Daftar pustaka: titik di akhir entri', pustaka_spasi: 'Daftar pustaka: spasi ganda', kata_depan: 'Kata depan di/ke dipisah', awalan_di: 'Awalan di- disambung', kapital: 'Huruf kapital di awal kalimat', sitasi_format: 'Sitasi di teks diseragamkan', pustaka_nama: 'Daftar pustaka: nama penulis gaya APA', pustaka_tahun: 'Daftar pustaka: tahun dalam kurung (APA)', pustaka_urut: 'Daftar pustaka: urut abjad' };
  K.rencanaPerbaikan = (str, opsi) => {
    opsi = Object.assign({ abaikan: [], novel: false, boleh: null }, opsi || {});
    const mati = (kode) => opsi.abaikan.includes('kel:' + kode);
    const TB = Object.fromEntries(Object.entries(D.TIDAK_BAKU).filter(([a, b]) => a !== String(b).toLowerCase()));
    const kamus = opsi.kamus ? K.siapkanKamus(opsi.kamus) : null;
    const unit = [];
    const dariBlok = (blok, lokasi) => (blok || []).forEach((b) => {
      if (!b || (opsi.boleh && !opsi.boleh(b))) return;
      if (b.t === 'tabel') (b.baris || []).forEach((r, ri) => r.forEach((c, ci) => (c.paragraf || []).forEach((ps, pi) => unit.push({ lokasi: lokasi + ' (tabel)', runs: ps, blok: b, sel: [ri, ci, pi] }))));
      else if (b.runs && !['judul', 'h1', 'pustaka'].includes(b.t)) unit.push({ lokasi, runs: b.runs, blok: b, sel: null });
    });
    (str.depan || []).forEach((d) => dariBlok(d.blok, d.judul));
    (str.bab || []).forEach((b, i) => { dariBlok(b.abstrak, `Bab ${i + 1} (abstrak)`); dariBlok(b.blok, `Bab ${i + 1}`); });
    (str.belakang || []).filter((x) => x.jenis !== 'pustaka').forEach((d) => dariBlok(d.blok, d.judul));
    const item = []; const per = {};
    // sitasi: bentuk minoritas diseragamkan ke bentuk mayoritas (dihitung dari seluruh naskah)
    const sitasiUnit = new Map();
    if (!mati('sitasi_format')) {
      const penulis = K.penulisPustaka(str); const semua = [];
      unit.forEach((u) => { if (!u.runs.every((r) => typeof r.x === 'string' || r.x == null)) return; K.pindaiSitasi(teks(u.runs), penulis).forEach((x) => { x.u = u; semua.push(x); }); });
      const minor = K.minoritasSitasi(semua); const asliDan = {}; semua.filter((x) => x.jenis === 'dan').forEach((x) => { asliDan[x.asli] = (asliDan[x.asli] || 0) + 1; });
      const kataDan = Object.entries(asliDan).sort((a, b) => b[1] - a[1])[0]; const ganti = { tanpa: ', ', koma: ' ', dkk: 'et al.', etal: 'dkk.', dan: '&', amp: kataDan ? kataDan[0] : 'dan' };
      semua.forEach((x) => { if (!minor[x.jenis]) return; const a = sitasiUnit.get(x.u) || []; a.push({ awal: x.awal, akhir: x.akhir, ganti: ganti[x.jenis] }); sitasiUnit.set(x.u, a); });
    }
    let sebelumU = null;
    unit.forEach((u) => {
      const uSebelum = sebelumU; sebelumU = u;
      if (!u.runs.every((r) => typeof r.x === 'string' || r.x == null)) return;
      const t = teks(u.runs); if (!t.trim()) return;
      const lindung = []; let m;
      const reL = /(https?:\/\/|www\.)\S+|\S+@\S+\.\S+|\b10\.\d{4,9}\/\S+/gi; while ((m = reL.exec(t))) lindung.push([m.index, m.index + m[0].length]);
      const kena = (a, b) => lindung.some(([x, y]) => a < y && b > x);
      const kutip = []; if (opsi.novel) { const reQ = /[“"][^“”"]*[”"]/g; while ((m = reQ.exec(t))) kutip.push([m.index, m.index + m[0].length]); }
      const calon = []; const tambah = (kode, awal, akhir, ganti) => { if (mati(kode) || kena(awal, akhir)) return; calon.push({ kode, awal, akhir, lama: t.slice(awal, akhir), ganti }); };
      const reG = /(\S)( {2,})(?=\S)/g; while ((m = reG.exec(t))) tambah('spasi_ganda', m.index + 1, m.index + 1 + m[2].length, ' ');
      const reT = /(\S)([  ]+)([,.;:?!])(?=\s|$)/g; while ((m = reT.exec(t))) { if (m[3] === ':' && /\d/.test(m[1])) continue; if (/[(\[“"'‘]/.test(m[1])) continue; tambah('spasi_tanda', m.index + 1, m.index + 1 + m[2].length, ''); }
      const reTS = /([\p{L})])( +)([,;])(?=\p{L})/gu; while ((m = reTS.exec(t))) tambah('spasi_tanda', m.index + 1, m.index + 1 + m[2].length + 1, m[3] + ' ');
      const reS = /([\p{L})])([,;])(?=[\p{L}])/gu; while ((m = reS.exec(t))) tambah('spasi_sesudah', m.index + 1, m.index + 2, m[2] + ' ');
      const reK = /\(( +)(?=\S)|(\S)( +)\)/g; while ((m = reK.exec(t))) { if (m[1]) tambah('spasi_kurung', m.index + 1, m.index + 1 + m[1].length, ''); else tambah('spasi_kurung', m.index + 1, m.index + 1 + m[3].length, ''); }
      const reP = /(\d)( +)%/g; while ((m = reP.exec(t))) tambah('persen', m.index + 1, m.index + 1 + m[2].length, '');
      const reR = /\bRp(\.\s*|\s+)(?=\d)/g; while ((m = reR.exec(t))) tambah('rupiah', m.index + 2, m.index + m[0].length, '');
      // kata depan di/ke serangkai → dipisah; awalan di- terpisah → disambung (hanya kata yang akarnya ada di kamus)
      K.cocokKataDepan(t, TB).forEach((c) => tambah('kata_depan', c.awal, c.akhir, /^\p{Lu}/u.test(c.kata) ? c.ganti[0].toUpperCase() + c.ganti.slice(1) : c.ganti));
      if (kamus) K.cocokAwalanDi(t, kamus).forEach((c) => tambah('awalan_di', c.awal, c.akhir, c.ganti));
      // huruf kecil di awal kalimat → kapital, hanya awal kalimat yang pasti (aturan sama dengan pemeriksaan)
      if (!u.sel && !['tabel', 'judul', 'pustaka', 'caption', 'li', 'kode'].includes(u.blok.t)) {
        const sb = uSebelum && !uSebelum.sel && uSebelum.lokasi === u.lokasi && ['p', 'li', 'kutipan'].includes(uSebelum.blok.t) ? teks(uSebelum.runs) : null;
        K.awalKecil(t, u.blok.t === 'p' ? sb : '.').forEach((i) => { if (i === 0 && u.blok.t !== 'p') return; tambah('kapital', i, i + 1, t.charAt(i).toUpperCase()); });
      }
      (sitasiUnit.get(u) || []).forEach((c) => tambah('sitasi_format', c.awal, c.akhir, c.ganti));
      if (!mati('tidak_baku')) {
        let pos = 0;
        u.runs.forEach((r) => {
          const x = r.x || ''; const awal = pos; pos += x.length; if (r.i || r.sup || r.sub) return;
          const reW = /[\p{L}][\p{L}'’-]*[\p{L}]/gu; let w;
          while ((w = reW.exec(x))) {
            const kata = w[0]; const kecil = kata.toLowerCase().replace(/[’']/g, ''); const baku = TB[kecil]; if (!baku || opsi.abaikan.includes('kata:' + kecil)) continue;
            const ig = awal + w.index; const sebelum = t.slice(0, ig).trimEnd(); const awalKalimat = !sebelum || /[.!?:"“]$/.test(sebelum);
            if (/^\p{Lu}/u.test(kata) && !awalKalimat) continue; // nama diri
            const ganti = kata === kata.toUpperCase() && kata.length > 1 ? baku.toUpperCase() : /^\p{Lu}/u.test(kata) ? baku[0].toUpperCase() + baku.slice(1) : baku;
            if (ganti === kata) continue;
            tambah('tidak_baku', ig, ig + kata.length, ganti);
          }
        });
      }
      calon.sort((a, b) => a.awal - b.awal || a.akhir - b.akhir); let batas = -1;
      calon.forEach((c) => {
        if (c.awal < batas) return; batas = c.akhir;
        const kiri = t.slice(Math.max(0, c.awal - 32), c.awal); const kanan = t.slice(c.akhir, c.akhir + 32);
        const dialog = c.kode === 'tidak_baku' && kutip.some(([a, b]) => c.awal > a && c.akhir < b);
        item.push(Object.assign(c, { lokasi: u.lokasi, kiri: (c.awal > 32 ? '…' : '') + kiri, kanan: kanan + (c.akhir + 32 < t.length ? '…' : ''), dialog, runs: u.runs, blok: u.blok, sel: u.sel }));
        per[c.kode] = (per[c.kode] || 0) + 1;
      });
    });
    return { item, per };
  };
  // ---------------- PERBAIKAN MEKANIS DAFTAR PUSTAKA ----------------
  // Huruf miring gaya APA (nama jurnal + volume pada artikel; judul pada buku), DOI → https://doi.org/…, titik di akhir
  // entri, spasi ganda. Hanya untuk entri yang polanya jelas; entri yang tidak lazim dilewati, tidak dipaksa.
  // Ketidaksesuaian isi (sitasi tak ada di pustaka, tahun beda) tidak pernah diubah otomatis.
  K.entriPustakaRuns = (str) => {
    // judul kelompok di dalam daftar pustaka (subjudul, atau baris pendek tanpa tahun) ikut dicatat dengan judul: true sebagai pemisah segmen
    const out = []; const ambil = (blok, lokasi) => (blok || []).forEach((b) => { if (b && b.runs && ['p', 'pustaka'].includes(b.t)) out.push({ runs: b.runs, blok: b, lokasi, judul: K.judulPustaka(teks(b.runs)) }); else if (b && b.runs && /^h[2-6]$/.test(b.t)) out.push({ runs: b.runs, blok: b, lokasi, judul: true }); });
    (str.belakang || []).filter((x) => x.jenis === 'pustaka').forEach((d) => ambil(d.blok, d.judul || 'Daftar Pustaka'));
    (str.bab || []).forEach((b, i) => { let dalam = false; (b.blok || []).forEach((x) => { if (x.t === 'h2') { dalam = /^(daftar pustaka|referensi|bibliografi|references|kepustakaan)$/i.test(teks(x.runs).replace(/^[A-Z\d]+[.)]\s+/, '').trim()); return; } if (dalam && x.runs && ['p', 'pustaka'].includes(x.t)) out.push({ runs: x.runs, blok: x, lokasi: `Bab ${i + 1} (Daftar Pustaka)`, judul: K.judulPustaka(teks(x.runs)) }); else if (dalam && x.runs && /^h[3-6]$/.test(x.t)) out.push({ runs: x.runs, blok: x, lokasi: `Bab ${i + 1} (Daftar Pustaka)`, judul: true }); }); });
    return out;
  };
  // Nama penulis lengkap → gaya APA: "Anju de Alwis, Tapan Sarker" → "de Alwis, A., & Sarker, T.". Hanya daftar nama yang
  // jelas (dipisah koma, tiap nama 2–6 kata, tanpa kurung, angka, et al., atau nama lembaga); selain itu null (dibiarkan).
  const PARTIKEL = /^(de|da|das|do|dos|del|della|di|du|van|von|der|den|ter|la|le|al|el|bin|binti|ibn|abu)$/i;
  const LEMBAGA = /\b(badan|kementerian|dinas|bank|universitas|university|lembaga|institute|institut|organization|organisation|organisasi|association|asosiasi|pusat|direktorat|world|republik|pemerintah|unesco|oecd|commission|council|foundation|department|ministry|office|agency|centre|center|group|consortium)\b/i;
  K.inisial = (w) => w.replace(/\.$/, '').split('-').filter(Boolean).map((x) => x.charAt(0).toUpperCase() + '.').join('-');
  K.namaAPA = (pen) => {
    let s = String(pen || '').replace(/\s+/g, ' ').trim().replace(/[,.\s]+$/, '');
    if (!s || /[()\[\]\d;:]|et al|dkk|\bed(s)?\b|&/i.test(s) || LEMBAGA.test(s)) return null;
    s = s.replace(/,?\s+(?:and|dan)\s+/gi, ', ');
    const nama = s.split(/\s*,\s*/).filter(Boolean); if (!nama.length || nama.length > 20) return null;
    const hasil = [];
    for (const n of nama) {
      const w = n.split(' '); if (w.length < 2 || w.length > 6) return null;
      if (!w.every((x) => /^[\p{L}][\p{L}'’.-]*$/u.test(x))) return null;
      if (w.length === 2 && /^\p{Lu}\.?$/u.test(w[1])) return null; // sudah "Nama I." atau "Nama, I."
      const ip = w.findIndex((x, i) => i > 0 && i < w.length - 1 && PARTIKEL.test(x.replace(/-.*$/, '')));
      // nama Vietnam di metadata ("Mong-Thy Nguyen Thi"): marga umum diikuti Thi/Van di akhir = nama belakang dua kata
      const vn = w.length >= 3 && /^(th[iị]|v[aă]n)$/i.test(w[w.length - 1]) && /^(nguy[eễ]n|tr[aầ]n|l[eê]|ph[aạ]m|ho[aà]ng|hu[yỳ]nh|phan|v[uũ]|v[oõ]|[dđ][aặ]ng|b[uù]i|[dđ][oỗ]|h[oồ]|ng[oô]|d[uư][oơ]ng|l[yý])$/i.test(w[w.length - 2]) ? w.length - 2 : -1;
      const k = ip > 0 ? ip : vn > 0 ? vn : w.length - 1; const belakang = w.slice(k).join(' '); const depan = w.slice(0, k);
      if (!/\p{L}{2}/u.test(belakang)) return null;
      hasil.push(`${belakang}, ${depan.map(K.inisial).join(' ')}`);
    }
    if (hasil.length === 1) return hasil[0];
    return hasil.slice(0, -1).join(', ') + ', & ' + hasil[hasil.length - 1];
  };
  // urutan abjad daftar pustaka per segmen (judul kelompok memisahkan segmen); hanya mengembalikan rencana, tidak mengubah
  K.rencanaUrutPustaka = (str, opsi) => {
    opsi = opsi || {}; const per = new Map();
    K.entriPustakaRuns(str).forEach((e) => { const a = per.get(e.lokasi) || []; a.push(e); per.set(e.lokasi, a); });
    const out = [];
    per.forEach((daftar, lokasi) => {
      const seg = [[]]; daftar.forEach((e) => { if (e.judul) { if (seg[seg.length - 1].length) seg.push([]); return; } seg[seg.length - 1].push(e); });
      seg.forEach((sg) => {
        if (sg.length < 2 || (opsi.boleh && !sg.every((e) => opsi.boleh(e.blok)))) return;
        const kunci = (e) => { const x = K.entriPustaka(teks(e.runs)) || {}; return normNama(x.teks || '') + ' ' + (x.tahun || ''); };
        const urut = sg.map((e, i) => ({ e, i, k: kunci(e) })).sort((a, b) => a.k.localeCompare(b.k) || a.i - b.i).map((x) => x.e);
        if (urut.some((e, i) => e !== sg[i])) out.push({ lokasi, blok: sg.map((e) => e.blok), urut: urut.map((e) => e.blok), contoh: `"${K.entriPustaka(teks(sg.find((e, i) => urut[i] !== e).runs)).nama}" dipindah` });
      });
    });
    return out;
  };
  K.rencanaPustaka = (str, opsi) => {
    opsi = Object.assign({ abaikan: [], boleh: null }, opsi || {}); const mati = (kode) => opsi.abaikan.includes('kel:' + kode);
    const ent = K.entriPustakaRuns(str).filter((e) => (!opsi.boleh || opsi.boleh(e.blok)) && e.runs.every((r) => typeof r.x === 'string' || r.x == null) && !e.judul);
    const gaya = {}; ent.forEach((e) => { const g = K.gayaEntri(teks(e.runs)).gaya; gaya[g] = (gaya[g] || 0) + 1; }); const apaMayor = (gaya.apa || 0) >= Math.max(gaya.tahun || 0, gaya.akhir || 0, gaya.nomor || 0);
    const item = []; const per = {};
    ent.forEach((e) => {
      const t = teks(e.runs); if (!t.trim()) return; const calon = [];
      const tambah = (kode, awal, akhir, ganti, miring) => { if (mati(kode)) return; calon.push({ kode, awal, akhir, lama: t.slice(awal, akhir), ganti, miring: !!miring }); };
      let m; const reS = /(\S)( {2,})(?=\S)/g; while ((m = reS.exec(t))) tambah('pustaka_spasi', m.index + 1, m.index + 1 + m[2].length, ' ');
      const reD = /(?:https?:\/\/(?:dx\.)?doi\.org\/|\bdoi:\s*|\bDOI\s*:?\s*)(10\.\d{4,9}\/[^\s]+?)(?=[.,;]?(?:\s|$))/gi;
      while ((m = reD.exec(t))) { const baru = 'https://doi.org/' + m[1]; if (m[0] !== baru) tambah('pustaka_doi', m.index, m.index + m[0].length, baru); }
      const akhirT = t.replace(/\s+$/, ''); if (akhirT && !/[.!?]$/.test(akhirT) && !/(https?:\/\/\S+|doi\.org\/\S+)$/i.test(akhirT)) tambah('pustaka_titik', akhirT.length - 1, akhirT.length, akhirT.slice(-1) + '.');
      const g = K.gayaEntri(t);
      // gaya APA: tahun dalam kurung sesudah nama ("Nama, A. 2020. Judul" → "Nama, A. (2020). Judul") dan nama penulis "Nama, I."
      if (apaMayor && g.gaya === 'tahun') { const lp = /([.,])\s+((?:1[5-9]\d{2}|20\d{2})[a-z]?|n\.\s?d\.|t\.\s?t\.)([.,])/i.exec(t); if (lp && lp.index >= 2 && lp.index <= 260) tambah('pustaka_tahun', lp.index, lp.index + lp[0].length, (lp[1] === '.' && /\b\p{Lu}$/u.test(t.slice(0, lp.index)) ? '.' : '') + ` (${lp[2]}).`); }
      if (apaMayor && g.gaya === 'apa') { const ujung = g.penulis.replace(/[\s.,]+$/, ''); const a0 = t.length - t.trimStart().length; const pos = t.indexOf(ujung, a0); const baru = K.namaAPA(ujung); if (pos === a0 && baru && baru !== ujung) tambah('pustaka_nama', a0, a0 + ujung.length, baru); }
      // huruf miring APA, hanya bila entri belum punya huruf miring sama sekali
      if (apaMayor && g.gaya === 'apa' && !e.runs.some((r) => r.i)) {
        const kur = /\(\s*(?:(?:1[5-9]\d{2}|20\d{2})[a-z]?(?:,[^)]{0,40})?|n\.\s?d\.|t\.\s?t\.)\s*\)\.?\s*/i.exec(t);
        if (kur) {
          const p0 = kur.index + kur[0].length; const sisa = t.slice(p0);
          const j = /^(.+?[.?!])\s+([^.,()]{3,120}?),\s*(\d+)(\s*\(\d+[^)]*\))?\s*,\s*(?:\d|e\d|[A-Za-z]?\d)/.exec(sisa);
          if (j && !/\b(In|Dalam)\s/.test(j[1])) { const jMulai = p0 + j[0].indexOf(j[2], j[1].length); const vMulai = p0 + j[0].indexOf(j[3], j[0].indexOf(j[2], j[1].length) + j[2].length); tambah('pustaka_miring', jMulai, vMulai + j[3].length, t.slice(jMulai, vMulai + j[3].length), true); }
          else if (!/\b(In|Dalam)\s[A-Z]/.test(sisa) && !/https?:\/\/(?!(?:dx\.)?doi\.org)/.test(sisa) && !/\d+\s*\(\d+\)/.test(sisa)) {
            const b = /^(.+?)(\s*\((?:[^)]*(?:ed\.|Ed\.|edisi|Edisi|cet|Vol)[^)]*)\))?\.\s+\S/.exec(sisa);
            if (b && b[1].length >= 4 && b[1].length <= 250) tambah('pustaka_miring', p0, p0 + b[1].length, b[1], true);
          }
        }
      }
      calon.sort((a, b) => a.awal - b.awal || a.akhir - b.akhir); let batas = -1;
      calon.forEach((c) => { if (c.awal < batas) return; batas = c.akhir; item.push(Object.assign(c, { lokasi: e.lokasi, kiri: (c.awal > 32 ? '…' : '') + t.slice(Math.max(0, c.awal - 32), c.awal), kanan: t.slice(c.akhir, c.akhir + 32) + (c.akhir + 32 < t.length ? '…' : ''), runs: e.runs, blok: e.blok, sel: null })); per[c.kode] = (per[c.kode] || 0) + 1; });
    });
    return { item, per };
  };
  // jadikan miring satu rentang teks (run dipecah bila perlu; teks tidak berubah)
  K.miringkanRentang = (runs, awal, akhir) => {
    if (!runs.every((r) => typeof r.x === 'string' || r.x == null)) return false;
    const baru = []; let pos = 0;
    runs.forEach((r) => { const x = r.x || ''; const a = pos; const b = pos + x.length; pos = b; const p1 = Math.max(a, Math.min(b, awal)); const p2 = Math.max(a, Math.min(b, akhir));
      [[a, p1, false], [p1, p2, true], [p2, b, false]].forEach(([u, v, mir]) => { if (v > u) baru.push(Object.assign({}, r, { x: x.slice(u - a, v - a) }, mir ? { i: 1 } : {})); }); });
    runs.splice(0, runs.length, ...baru); return true;
  };
  // pilih: Set nomor item (indeks di R.item) yang diterapkan. Mengembalikan jumlah perubahan yang benar-benar diterapkan.
  K.terapkanPerbaikan = (R, pilih) => {
    const per = new Map(); R.item.forEach((e, i) => { if (pilih && !pilih.has(i)) return; const a = per.get(e.runs) || []; a.push(e); per.set(e.runs, a); });
    let n = 0;
    per.forEach((daftar, runs) => {
      const asli = teks(runs);
      daftar.sort((a, b) => b.awal - a.awal).forEach((e) => { if (asli.slice(e.awal, e.akhir) === e.lama && (e.miring ? K.miringkanRentang(runs, e.awal, e.akhir) : K.gantiRentang(runs, e.awal, e.akhir, e.ganti))) n++; });
    });
    return n;
  };

  root.PBPeriksa = K;
})(typeof window !== 'undefined' ? window : globalThis);
