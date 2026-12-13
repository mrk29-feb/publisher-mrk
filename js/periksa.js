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
  const cocok = (sit, ent) => {
    if (!ent.tahun || !sit.tahun) return false;
    if (ent.tahun.replace(/[a-z]$/, '') !== sit.tahun.replace(/[a-z]$/, '')) return false;
    if (ent.tahun.length > 4 && sit.tahun.length > 4 && ent.tahun !== sit.tahun) return false;
    const a = normNama(sit.nama), b = normNama(ent.nama); if (!a || !b) return false;
    const a1 = a.split(/\s+/).pop(), b1 = b.split(/\s+/)[0];
    return a === b || b.startsWith(a) || a.startsWith(b) || a1 === b1 || b.split(/\s+/).includes(a1) || a.split(/\s+/).includes(b1);
  };

  // ---------------- PEMERIKSAAN UTAMA ----------------
  K.periksa = async (str, opsi) => {
    opsi = Object.assign({ akademik: true, kamus: [], abaikan: [], maks_per_kelompok: 200 }, opsi || {});
    const kamus = K.siapkanKamus(opsi.kamus);
    const kel = {}; const tambah = (kode, judul, tingkat, item, keterangan) => { const k = kel[kode] || (kel[kode] = { kode, judul, tingkat, keterangan: keterangan || '', item: [], jumlah: 0 }); k.jumlah++; if (k.item.length < opsi.maks_per_kelompok) k.item.push(item); };
    const sat = K.satuan(str);
    const TB = Object.fromEntries(Object.entries(D.TIDAK_BAKU).filter(([a, b]) => a !== b.toLowerCase()));
    const reTempat = new RegExp(`\\b(di|ke)(${D.KATA_TEMPAT.filter((w) => !w.includes(' ')).join('|')})\\b`, 'gi');
    const kataAsing = {}; const SINGKATAN = /\b(dkk|dll|dsb|dst|et al|no|hlm|vol|cf|e\.g|i\.e|s\.e|m\.m|m\.si|s\.pd|m\.pd|dr|ir|prof|h|hj|drs|dra|sdr|bpk|tn|ny|jl|tbk|pt|cv|kab|kec|kel|st|sp|ph\.d|ed|eds|terj|ibid|op\.cit|loc\.cit|pp|p|bab|gbr|tab|ket|sbb|a\.n|u\.p|s\.d|kg|km|cm|mm|rp)\.$/i;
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
      let m; reTempat.lastIndex = 0;
      while ((m = reTempat.exec(t))) { if (TB[m[0].toLowerCase()]) continue; tambah('kata_depan', 'Kata depan "di"/"ke" ditulis serangkai', 'peringatan', { lokasi: s.lokasi, kata: m[0], saran: `${m[1]} ${m[2]}`, konteks: potong(t, m.index) }, 'Sebagai kata depan, "di" dan "ke" ditulis terpisah dari kata tempat/arah.'); }
      // 2b. awalan di- ditulis terpisah (di gunakan → digunakan)
      const reDiPisah = /\bdi\s+([a-z]{3,}(?:kan|i))\b/g;
      while ((m = reDiPisah.exec(t))) { const w = m[1]; if (kamus.has(w) || D.KATA_TEMPAT.includes(w) || /^(me|ber|be|ter|se)/.test(w)) continue; const akar = w.replace(/(kan|i)$/, ''); if (akar.length >= 3 && (kamus.has(akar) || [...K.kandidatAkar(akar)].some((c) => kamus.has(c)))) tambah('awalan_di', 'Awalan "di-" ditulis terpisah', 'peringatan', { lokasi: s.lokasi, kata: m[0], saran: 'di' + w, konteks: potong(t, m.index) }, 'Sebagai awalan kata kerja, "di-" ditulis serangkai.'); }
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
        const reKal = /([.!?])\s+([a-z])/g;
        while ((m = reKal.exec(t))) { const sblm = t.slice(Math.max(0, m.index - 12), m.index + 1); if (SINGKATAN.test(sblm.split(/\s/).pop() || '') || /\d\.$/.test(sblm) || /\b[A-Za-z]\.$/.test(sblm)) continue; tambah('kapital', 'Huruf kecil di awal kalimat', 'info', { lokasi: s.lokasi, kata: m[0].trim(), konteks: potong(t, m.index) }); }
        if (/^[a-z]/.test(t.trim()) && s.jenis === 'p') tambah('kapital', 'Huruf kecil di awal kalimat', 'info', { lokasi: s.lokasi, kata: t.trim().slice(0, 20), konteks: potong(t, 0) });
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
      const mirip = sering.find(([v, nv]) => nv >= 3 * n && jarak1(w, v) && !kamus.has(w)); if (!mirip) return;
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
      const pustakaBuku = (str.belakang || []).filter((x) => x.jenis === 'pustaka').flatMap((x) => x.blok.filter((b) => b.runs).map((b) => teks(b.runs)));
      const pustakaBab = (b) => { const out = []; let dalam = false; b.blok.forEach((x) => { if (x.t === 'h2' && /^(daftar pustaka|referensi|bibliografi|references|kepustakaan)$/i.test(teks(x.runs).trim())) { dalam = true; return; } if (x.t === 'h2') dalam = false; if (x.t === 'pustaka' || (dalam && x.runs)) out.push(teks(x.runs)); }); return out; };
      if (opsi.book_chapter) babs.forEach((b, i) => kelompokPustaka.push({ nama: `Bab ${i + 1}`, sitasi: [].concat(...b.blok.filter((x) => x.runs && x.t !== 'pustaka').map((x) => K.sitasiDari(teks(x.runs)))), pustaka: pustakaBab(b) }));
      else kelompokPustaka.push({ nama: 'Buku', sitasi: [].concat(...sat.filter((s) => s.jenis !== 'pustaka' && s.jenis !== 'judul').map((s) => K.sitasiDari(s.teks))), pustaka: pustakaBuku.concat(...babs.map(pustakaBab)) });
      kelompokPustaka.forEach((g) => {
        const ent = g.pustaka.map(K.entriPustaka).filter(Boolean);
        if (!ent.length && g.sitasi.length) { tambah('pustaka_kosong', 'Daftar pustaka tidak ditemukan', 'galat', { lokasi: g.nama, konteks: `${g.sitasi.length} sitasi ditemukan, tetapi tidak ada bagian Daftar Pustaka (Heading 1 "Daftar Pustaka" atau Style Bibliography).` }); return; }
        const dipakai = new Set(); const sudah = new Set();
        g.sitasi.forEach((s) => { const k = normNama(s.nama) + '|' + s.tahun; if (sudah.has(k)) return; sudah.add(k); const e = ent.findIndex((x) => cocok(s, x)); if (e < 0) tambah('sitasi_hilang', 'Dikutip di teks, tidak ada di daftar pustaka', 'peringatan', { lokasi: g.nama, kata: s.asli }); else dipakai.add(e); });
        g.sitasi.forEach((s) => { const e = ent.findIndex((x) => cocok(s, x)); if (e >= 0) dipakai.add(e); });
        ent.forEach((e, i) => { if (!dipakai.has(i)) tambah('pustaka_tak_dikutip', 'Ada di daftar pustaka, tidak ditemukan sitasinya di teks', 'info', { lokasi: g.nama, kata: `${e.nama} (${e.tahun || 'tanpa tahun'})`, konteks: e.teks.slice(0, 140) }); if (!e.tahun) tambah('pustaka_tanpa_tahun', 'Entri pustaka tanpa tahun', 'peringatan', { lokasi: g.nama, konteks: e.teks.slice(0, 140) }); });
        const urut = ent.map((e) => normNama(e.nama)); for (let i = 1; i < urut.length; i++) if (urut[i] && urut[i - 1] && urut[i].localeCompare(urut[i - 1]) < 0) { tambah('pustaka_urut', 'Daftar pustaka tidak urut abjad', 'info', { lokasi: g.nama, konteks: `"${ent[i - 1].nama}" diikuti "${ent[i].nama}"` }); break; }
      });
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
            const urutan = nm[nm.length - 1]; if (urutan !== k + 1) tambah('nomor_loncat', 'Penomoran tabel/gambar tidak berurutan', 'peringatan', { lokasi: `Bab ${i + 1}`, kata: `${j} ${ket[j][k]}`, saran: `urutan ke-${k + 1}` });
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
      const peta = { Tabel: {}, Gambar: {} }; const baruAda = { Tabel: new Set(), Gambar: new Set() }; const hitung = { Tabel: 0, Gambar: 0 }; const adaUbah = { Tabel: false, Gambar: false };
      (b.blok || []).forEach((x) => {
        if (x.t !== 'caption' || !x.runs) return; const t = teks(x.runs); const m = t.match(RE_KET);
        if (!m) { R.cek.push({ lokasi: b.lokasi, kata: t.trim().slice(0, 70), alasan: 'Keterangan tanpa nomor, tidak ikut dinomori. Beri nomor di naskah bila perlu.' }); return; }
        const j = jenisDari(m[2]); const n = ++hitung[j]; const baru = b.nomor != null ? `${b.nomor}.${n}` : String(n); const lama = m[4];
        (peta[j][lama] || (peta[j][lama] = [])).push(baru); baruAda[j].add(baru);
        (global[j][lama] || (global[j][lama] = [])).push({ lokasi: b.lokasi, baru, label: kapital(m[2]) });
        if (lama !== baru) {
          adaUbah[j] = true; const awal = m[1].length + m[2].length + m[3].length;
          R.keterangan.push({ lokasi: b.lokasi, label: kapital(m[2]), lama, baru, ganti: baru, judul: t.slice(awal + lama.length).replace(/^\s*[.:]?\s*/, '').trim().slice(0, 90), runs: x.runs, blok: x, sel: null, awal, akhir: awal + lama.length });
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

  root.PBPeriksa = K;
})(typeof window !== 'undefined' ? window : globalThis);
