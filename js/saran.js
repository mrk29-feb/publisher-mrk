/* ==========================================================================
   PUBLISHER STUDIO MRK: SARAN OTOMATIS (TANPA AI) + PROMPT GEMINI
   Membaca naskah (judul bab, kata pengantar, bab pertama, kata kunci) lalu
   menyusun draf: sinopsis sampul belakang, konsep artwork + palet, kandidat
   kutipan dan poin promosi. Hasilnya DRAF untuk disunting.
   Untuk hasil yang lebih matang, dashboard menyusun prompt berisi konteks
   naskah untuk ditempel ke Gemini (dashboard sendiri tetap tanpa AI).
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const R = {};

  const STOP = new Set(('yang dan di ke dari dalam untuk pada dengan ini itu atau juga tidak akan adalah sebagai oleh karena dapat lebih telah sudah masih bisa harus agar serta antara bagi tentang tersebut setiap secara maka namun tetapi jika bahwa kami kita mereka saya anda ia dia nya para suatu sebuah satu dua tiga hal cara salah banyak berbagai beberapa seperti yaitu yakni merupakan menjadi memiliki melalui terhadap hingga sampai ketika saat bila apabila sehingga begitu lain lainnya sendiri sama baik buku bab bagian maupun pula hanya sangat paling kembali pun tanpa sejak selama atas bawah luar sini sana mana apa siapa bagaimana mengapa kapan dimana olehnya pernah selalu lagi belum sedang kemudian lalu juga demikian adanya tentu misalnya contoh contohnya pertama kedua ketiga pembaca penulis penelitian pembahasan kajian konsep teori dibahas membahas menjelaskan dijelaskan diharapkan bertujuan tujuan disusun menyusun materi perlu memang sangat mampu terkait berikut berbeda tertentu umum utama penting').split(/\s+/));
  const teks = (runs) => (runs || []).map((r) => r.x).join('').replace(/\s+/g, ' ').trim();
  const teksBlok = (bl) => (bl || []).filter((b) => ['p', 'li', 'kutipan', 'abstrak'].includes(b.t)).map((b) => teks(b.runs)).filter(Boolean);
  const kalimat = (t) => String(t || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z"“])/).map((x) => x.trim()).filter(Boolean);
  const potong = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; };
  const huruf = (s) => s.charAt(0).toLowerCase() + s.slice(1);

  // ---------------- konteks naskah ----------------
  R.konteks = (p, set, kamus) => {
    let B = null; try { B = root.PBTata.susunBuku(p, set, kamus); } catch (e) { B = null; }
    const novel = p.lini === 'novel'; const bc = PB.bookChapter(p);
    const bab = B ? B.bab.map((b) => ({ judul: b.judul || '', paragraf: teksBlok(b.blok), sub: (b.blok || []).filter((x) => x.t === 'h2').map((x) => teks(x.runs)), abstrak: (b.abstrak || []).map((x) => teks(x.runs)).join(' ') })) : [];
    const pengantar = B ? B.depan.filter((d) => d.jenis === 'pengantar').map((d) => teksBlok(d.blok).join(' ')).join(' ') : '';
    const semua = bab.map((b) => b.paragraf.join(' ')).join(' ');
    // kata kunci: kata & frasa dua kata yang paling sering (judul bab berbobot 5)
    const hitung = {}; const tambah = (k, w) => { hitung[k] = (hitung[k] || 0) + w; };
    const proses = (t, w) => { const tok = String(t).toLowerCase().replace(/[^a-zÀ-ɏ\s-]/g, ' ').split(/\s+/).filter(Boolean); for (let i = 0; i < tok.length; i++) { const a = tok[i]; if (a.length < 4 || STOP.has(a)) continue; tambah(a, w); const b = tok[i + 1]; if (b && b.length >= 4 && !STOP.has(b)) tambah(a + ' ' + b, w * 1.6); } };
    proses([p.judul, p.subjudul].join(' '), 8); bab.forEach((b) => { proses(b.judul, 5); b.sub.forEach((s) => proses(s, 2)); }); proses(pengantar, 1); proses(semua.slice(0, 60000), 1);
    const kunci = Object.entries(hitung).filter(([k, v]) => v >= 3).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    const top = []; kunci.forEach((k) => { if (top.length < 12 && !top.some((t) => t.includes(k) || k.includes(t))) top.push(k); });
    return { p, B, novel, bc, bab, pengantar, semua, kata_kunci: (p.metadata.kata_kunci || []).concat(top.filter((k) => !(p.metadata.kata_kunci || []).includes(k))).slice(0, 12), ada_naskah: bab.length > 0 };
  };

  // ---------------- draf sinopsis ----------------
  const SASARAN = /(mahasiswa|dosen|peneliti|praktisi|akademisi|pengambil kebijakan|manajer|pelaku usaha|pembaca umum|guru|pengajar|profesional)/i;
  R.sinopsis = (K) => {
    const p = K.p; if (!K.ada_naskah) return '';
    if (K.novel) {
      const awal = (K.bab[0] && K.bab[0].paragraf) || []; const kal = kalimat(awal.slice(0, 6).join(' ')).filter((k) => k.length > 30 && k.length < 220).slice(0, 3);
      const tokoh = R.tokoh(K).slice(0, 2);
      return [kal.join(' '), tokoh.length ? `${tokoh.join(' dan ')} harus menghadapi pilihan yang akan mengubah hidup mereka.` : '', `${p.judul} adalah kisah tentang ${R.tema(K).join(', ') || 'harapan dan keberanian'}.`].filter(Boolean).join('\n\n');
    }
    const topik = (K.kata_kunci.slice(0, 3).join(', ')) || p.judul.toLowerCase();
    const judulBab = K.bab.map((b) => b.judul).filter(Boolean).map(huruf);
    const kalTujuan = kalimat(K.pengantar).filter((k) => /buku ini|bertujuan|disusun|diharapkan|membantu/i.test(k) && k.length < 260).slice(0, 2);
    const kalSasaran = kalimat(K.pengantar + ' ' + ((K.bab[0] && K.bab[0].paragraf.join(' ')) || '')).find((k) => SASARAN.test(k) && k.length < 240);
    const urut = judulBab.length > 2 ? `Pembahasan dimulai dari ${judulBab[0]}, berlanjut ke ${judulBab.slice(1, -1).slice(0, 4).join(', ')}, hingga ${judulBab[judulBab.length - 1]}.` : judulBab.length ? `Pembahasan mencakup ${judulBab.join(' dan ')}.` : '';
    const pembuka = K.bc ? `Buku bunga rampai ini menghimpun ${K.bab.length} bab tentang ${topik} dari para penulis dengan beragam sudut pandang.` : `Buku ini membahas ${topik} secara runtut dan mudah diikuti.`;
    const sasaran = kalSasaran ? kalSasaran : `Buku ini cocok bagi ${p.jenis === 'buku_ajar' ? 'mahasiswa dan dosen' : 'akademisi, mahasiswa, dan praktisi'} yang ingin memahami ${K.kata_kunci[0] || 'bidang ini'} secara lebih mendalam.`;
    return [pembuka + (kalTujuan.length ? ' ' + kalTujuan.join(' ') : ''), urut, sasaran].filter(Boolean).join('\n\n');
  };
  // nama tokoh: kata berhuruf kapital yang sering muncul di tengah kalimat
  R.tokoh = (K) => { const h = {}; (K.semua.match(/(?<=[a-z,;]\s)[A-Z][a-z]{2,}/g) || []).forEach((w) => { if (!/^(Allah|Tuhan|Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu|Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember|Indonesia|Jakarta|Ibu|Bapak|Pak|Bu|Mas|Mbak|Kak)$/.test(w)) h[w] = (h[w] || 0) + 1; }); return Object.entries(h).filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]).map(([w]) => w); };
  const EMOSI = [[/rindu|kangen/, 'rindu'], [/cinta|sayang|kasih/, 'cinta'], [/luka|sakit hati|kecewa|patah/, 'luka yang belum sembuh'], [/keluarga|ibu|ayah|adik|kakak/, 'keluarga'], [/takut|ngeri|cemas/, 'ketakutan'], [/maaf|memaafkan/, 'memaafkan'], [/mimpi|cita-cita/, 'mimpi'], [/rahasia/, 'rahasia'], [/pulang|rumah/, 'pulang'], [/iman|doa|sabar|ikhlas/, 'iman dan keikhlasan']];
  R.tema = (K) => { const t = K.semua.toLowerCase(); return EMOSI.map(([re, n]) => [n, (t.match(new RegExp(re.source, 'g')) || []).length]).filter(([, c]) => c >= 3).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n); };

  // ---------------- konsep artwork + palet ----------------
  const MOTIF = [
    [/keputusan|pilihan|strategi/, 'persimpangan jalan yang bercabang dengan cahaya di salah satu arah', 'timbangan seimbang'],
    [/etika|moral|hukum|adil|keadilan/, 'timbangan keadilan yang seimbang', 'pilar klasik'],
    [/data|statistik|analisis|kuantitatif|regresi/, 'titik-titik data yang membentuk pola grafik naik', 'jaringan garis tipis'],
    [/teknologi|digital|kecerdasan|internet|sistem informasi/, 'jaringan sirkuit halus yang menyatu dengan bentuk organik', 'cahaya data mengalir'],
    [/keuangan|investasi|finansial|perbankan|pasar modal|saham/, 'grafik batang dan garis naik yang elegan', 'koin dan lapisan bertingkat'],
    [/fintech|teknologi keuangan|pembayaran/, 'kartu digital dan jaringan transaksi bercahaya', 'grafik keuangan abstrak'],
    [/internasional|global|ekspor|perdagangan|kawasan/, 'globe dengan garis rute perdagangan yang bercahaya', 'peta dunia stilistik'],
    [/pemasaran|merek|konsumen|digital marketing/, 'target dan lingkaran konsentris yang dinamis', 'figur konsumen siluet'],
    [/sumber daya manusia|karyawan|kepemimpinan|organisasi|tim/, 'siluet beberapa orang yang bekerja sama membentuk satu kesatuan', 'roda gigi yang saling terkait'],
    [/lingkungan hidup|keberlanjutan|\besg\b|ekonomi hijau|iklim/, 'daun dan lanskap hijau yang menyatu dengan garis kota', 'bumi dan tunas'],
    [/syariah|islam|zakat|wakaf/, 'pola geometris islami dengan cahaya lembut', 'kubah dan lengkung arsitektur'],
    [/pendidikan|pembelajaran|kurikulum|mengajar/, 'buku terbuka yang memancarkan cahaya ilmu', 'tangga menuju cahaya'],
    [/kesehatan|klinis|medis|gizi/, 'siluet manusia dengan garis detak jantung', 'daun dan tetes air bersih'],
    [/pariwisata|wisata|budaya/, 'lanskap sungai dan perahu dengan nuansa budaya lokal', 'motif tenun'],
    [/maritim|laut|pelabuhan|logistik/, 'pelabuhan dengan kapal dan kontainer berwarna', 'garis gelombang laut'],
    [/pertanian|pangan|perkebunan/, 'hamparan sawah atau kebun dengan pola baris', 'butir padi'],
    [/ekonomi|pembangunan|kebijakan/, 'grafik makro yang menyatu dengan siluet kota', 'peta wilayah stilistik'],
    [/manajemen|bisnis|usaha|umkm/, 'bangunan kota dan anak panah pertumbuhan', 'papan catur dengan bidak strategis']
  ];
  const BENDA = ['hujan', 'payung', 'surat', 'kunci', 'jendela', 'pintu', 'kopi', 'cangkir', 'sungai', 'laut', 'pantai', 'perahu', 'kereta', 'stasiun', 'bunga', 'mawar', 'melati', 'foto', 'cincin', 'kalung', 'buku', 'gitar', 'lampu', 'lilin', 'bulan', 'bintang', 'senja', 'langit', 'jalan', 'rumah', 'kamar', 'sepeda', 'motor', 'kapal', 'pohon', 'daun', 'tangga', 'masjid', 'sajadah', 'tasbih', 'koper', 'tiket', 'meja', 'kursi', 'paket', 'kardus'];
  const MOOD = [
    [/teknologi|digital|data|sistem/, ['#13294b', '#3fb6c8', '#eef4f7', '#6c86a3'], 'biru malam dan sian'],
    [/lingkungan hidup|keberlanjutan|\besg\b|ekonomi hijau|pertanian/, ['#1f4a3a', '#d8b26e', '#f3efe4', '#7d9b76'], 'hijau hutan dan pasir'],
    [/keuangan|investasi|bank|fintech/, ['#14284a', '#c8a24a', '#f4f1ea', '#5c7393'], 'biru tua dan emas'],
    [/syariah|islam/, ['#0f4c3a', '#c9a227', '#f6f1e3', '#4f8f74'], 'hijau zamrud dan emas'],
    [/etika|hukum|moral/, ['#5a1f2b', '#d9b46b', '#f5eee3', '#8b5a5f'], 'merah marun dan krem'],
    [/pendidikan|pembelajaran/, ['#2a2f6b', '#e3a33b', '#f6f3ec', '#6d74b0'], 'nila dan jingga'],
    [/pariwisata|maritim|laut|budaya/, ['#0f4c6b', '#e9805d', '#f5efe6', '#5e9bb5'], 'biru laut dan koral'],
    [/kesehatan|medis/, ['#0f5257', '#7cc6b8', '#f2f7f6', '#4d8c8a'], 'teal dan mint'],
    [/pemasaran|merek|konsumen/, ['#3d1f4f', '#ef8a3c', '#f8f1ea', '#8a5aa0'], 'plum dan jingga']
  ];
  const MOOD_NOVEL = [
    [/romansa|cinta/, ['#3b2a4f', '#f0a6a0', '#fbf1ec', '#8d6c9f'], 'senja ungu dan merah muda', 'hangat, romantis, sinematik'],
    [/religi|iman|doa/, ['#1f3d3a', '#e3c27a', '#f7f2e6', '#6f8f85'], 'hijau teduh dan emas pucat', 'teduh, tenang, penuh harapan'],
    [/keluarga|rumah|pulang/, ['#5b3a29', '#f2b880', '#fbf3e9', '#a26b4d'], 'cokelat hangat dan jingga lembut', 'hangat, nostalgia'],
    [/misteri|rahasia|takut/, ['#14181f', '#c94f3d', '#e9e4dc', '#4b5563'], 'gelap pekat dan merah', 'misterius, tegang'],
    [/komedi|lucu/, ['#2b4c7e', '#ffc857', '#fff8ec', '#e76f51'], 'biru cerah dan kuning', 'ceria, ringan']
  ];
  // tiga palet yang benar-benar berbeda (warna latar berjauhan), diawali palet yang paling cocok dengan isi naskah
  const rgb = (h) => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const jarak = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  const acak = (t) => { let h = 0; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const pilihPalet = (kandidat, n, kunci) => {
    const pustaka = D.PALET_SAMPUL || []; const geser = acak(kunci) % Math.max(1, pustaka.length);
    const semua = kandidat.concat(pustaka.slice(geser).concat(pustaka.slice(0, geser)).map((q) => ({ palet: q.palet, warna: q.nama.toLowerCase() })));
    const hasil = [];
    semua.forEach((k) => { if (hasil.length < n && k && k.palet && hasil.every((h) => jarak(h.palet[0], k.palet[0]) > 70)) hasil.push(k); });
    while (hasil.length < n) hasil.push(semua[hasil.length]);
    return hasil;
  };
  R.artwork = (K, lini) => {
    const p = K.p; const t = [p.judul, p.subjudul, K.kata_kunci.join(' '), K.bab.map((b) => b.judul).join(' '), K.pengantar.slice(0, 3000)].join(' ').toLowerCase();
    if (K.novel) {
      const hitung = BENDA.map((b) => [b, (K.semua.toLowerCase().match(new RegExp('\\b' + b + '\\b', 'g')) || []).length]).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([b]) => b);
      const gen = (D.GENRE_NOVEL.find((g) => g.id === p.genre) || {}).nama || ''; const m = MOOD_NOVEL.find(([re]) => re.test((gen + ' ' + R.tema(K).join(' ')).toLowerCase())) || MOOD_NOVEL[0];
      const b1 = hitung[0] || 'jendela', b2 = hitung[1] || 'senja', b3 = hitung[2] || 'jalan';
      const pal = pilihPalet([m].concat(MOOD_NOVEL.filter((x) => x !== m)).map((x) => ({ palet: x[1], warna: x[2] })), 3, p.judul);
      return [
        { nama: 'Simbol tunggal', adegan: `${b1} sebagai simbol utama, diterangi cahaya lembut, banyak ruang kosong di sekitarnya`, suasana: m[3] },
        { nama: 'Adegan sunyi', adegan: `sosok kecil dilihat dari belakang (tanpa wajah) di dekat ${b1}, dengan latar ${b2}`, suasana: m[3] },
        { nama: 'Benda yang bercerita', adegan: `${b1} dan ${b2} tergeletak berdampingan, ${b3} samar di latar belakang, gaya still life sinematik`, suasana: m[3] }
      ].map((k, i) => Object.assign(k, pal[i], { dasar: hitung.length ? `benda yang sering muncul di naskah: ${hitung.slice(0, 5).join(', ')}` : 'naskah belum memuat benda yang sering muncul; memakai simbol umum' }));
    }
    const cocok = MOTIF.filter(([re]) => re.test(t)); const m1 = cocok[0] || MOTIF[MOTIF.length - 1]; const m2 = cocok[1] || m1;
    const bid = D.BIDANG.find((b) => b.id === p.bidang);
    const kandidat = MOOD.filter(([re]) => re.test(t)).map((x) => ({ palet: x[1], warna: x[2] }));
    if (bid) kandidat.push({ palet: bid.palet, warna: 'palet bidang ilmu' });
    const pal = pilihPalet(kandidat, 3, p.judul);
    return [
      { nama: 'Metafora gabungan', motif: `${m1[1]}, berpadu dengan ${m2 === m1 ? m1[2] : m2[1]}, di atas buku terbuka`, gaya: D.GAYA_ARTWORK[0] },
      { nama: 'Simbol tunggal minimalis', motif: `${m1[2]} sebagai satu simbol besar di tengah, latar gradasi lembut, banyak ruang kosong`, gaya: D.GAYA_ARTWORK[5] || D.GAYA_ARTWORK[0] },
      { nama: 'Lanskap konseptual', motif: `lanskap abstrak tempat ${m2[1]} tumbuh dari garis-garis tipis, kesan luas dan tenang`, gaya: D.GAYA_ARTWORK[4] || D.GAYA_ARTWORK[0] }
    ].map((k, i) => Object.assign(k, pal[i], { dasar: cocok.length ? `kata yang dikenali: ${K.kata_kunci.slice(0, 5).join(', ')}` : 'tidak ada kata yang cocok dengan peta motif; memakai motif umum bisnis' }));
  };

  // ---------------- kandidat promosi ----------------
  R.kutipan = (K) => {
    const kandidat = [];
    K.bab.forEach((b, bi) => kalimat(b.paragraf.join(' ')).forEach((k) => {
      const n = k.length; if (n < 50 || n > 230) return; let s = 0;
      if (/\b(bukan|melainkan|justru|namun|tetapi|hanya|selalu|tidak pernah|kadang|sering kali)\b/i.test(k)) s += 2;
      if (/\b(kita|setiap|siapa pun|manusia|hidup|keputusan|masa depan|kepercayaan|keberanian|hati)\b/i.test(k)) s += 1;
      if (K.novel && /^["“]/.test(k)) s += 1;
      if (/\d|\(|%|\bTabel\b|\bGambar\b|et al|\[/.test(k)) s -= 4;
      if (/^(Oleh karena|Selain|Hal ini|Dengan demikian|Berdasarkan|Pada bab|Bab ini|Dalam bab|Sebagaimana|Menurut)/.test(k)) s -= 3;
      if (n >= 70 && n <= 170) s += 1;
      if (s >= 2) kandidat.push({ teks: k, skor: s, bab: bi });
    }));
    const out = []; const per = {}; kandidat.sort((a, b) => b.skor - a.skor).forEach((c) => { if (out.length < 8 && (per[c.bab] || 0) < 2) { out.push(c.teks); per[c.bab] = (per[c.bab] || 0) + 1; } });
    return out;
  };
  R.poin = (K) => {
    if (K.novel) return [];
    const out = []; kalimat(K.pengantar).filter((k) => SASARAN.test(k) && k.length < 200).slice(0, 2).forEach((k) => out.push(k.replace(/^Buku ini (diharapkan )?(dapat )?/i, '').replace(/^\w/, (c) => c.toUpperCase())));
    K.bab.slice(0, 5).forEach((b) => { if (b.judul) out.push(`Memahami ${huruf(b.judul.replace(/[.:]$/, ''))}`); });
    return out.slice(0, 7);
  };

  // ---------------- prompt Gemini ----------------
  const ringkasKonteks = (K) => {
    const p = K.p; const daftar = K.bab.map((b, i) => `${i + 1}. ${b.judul}${b.sub.length ? ' (' + b.sub.slice(0, 6).join('; ') + ')' : ''}${b.abstrak ? '\n   Abstrak: ' + potong(b.abstrak, 400) : ''}`).join('\n');
    return [`Judul: ${p.judul}${p.subjudul ? ': ' + p.subjudul : ''}`, `Jenis: ${PB.jenis(p).nama}${K.novel ? ` · genre ${(D.GENRE_NOVEL.find((g) => g.id === p.genre) || {}).nama || '-'}` : ` · bidang ${(D.BIDANG.find((b) => b.id === p.bidang) || {}).nama || '-'}`}`, K.kata_kunci.length ? `Kata kunci: ${K.kata_kunci.slice(0, 10).join(', ')}` : '', daftar ? `Daftar ${K.bc ? 'bab dan abstrak' : 'bab'}:\n${daftar}` : '', K.pengantar ? `Cuplikan kata pengantar:\n${potong(K.pengantar, 1500)}` : '', K.bab[0] && K.bab[0].paragraf.length ? `Cuplikan awal bab pertama:\n${potong(K.bab[0].paragraf.join(' '), 1800)}` : ''].filter(Boolean).join('\n\n');
  };
  R.prompt = (jenis, K) => {
    const novel = K.novel; const k = ringkasKonteks(K);
    if (jenis === 'sinopsis') return `Kamu adalah editor penerbit buku di Indonesia. Tulis sinopsis untuk sampul belakang buku berikut.\n\nKetentuan:\n- 110–160 kata, bahasa Indonesia baku yang luwes.\n- ${novel ? 'Bangun rasa penasaran tanpa membocorkan akhir cerita. Fokus pada tokoh utama, konflik, dan taruhan emosionalnya.' : 'Jelaskan isi, keunggulan, dan siapa pembaca sasarannya. Hindari klaim berlebihan.'}\n- Jangan menyebut harga, ISBN, atau nama penerbit.\n- Berikan 2 versi dengan gaya berbeda, masing-masing diberi judul "Versi 1" dan "Versi 2".\n\n${k}`;
    if (jenis === 'artwork') return `Kamu adalah art director sampul buku. Usulkan 3 konsep artwork untuk sampul ${novel ? 'novel' : 'buku akademik'} berikut.\n\nUntuk setiap konsep, tuliskan:\n1. Nama konsep dan alasannya (kaitkan dengan isi naskah).\n2. ${novel ? 'Adegan atau simbol utama' : 'Motif konseptual (metafora visual, bukan ilustrasi literal)'} dalam satu kalimat.\n3. Suasana dan gaya visual.\n4. Palet 4 warna dalam kode hex (latar, aksen, terang, pendamping).\n\nKetentuan: artwork tanpa teks apa pun, ${novel ? 'hindari wajah tokoh secara detail' : 'kesan profesional dan akademis, bukan gaya iklan atau kartun'}${novel ? '' : ', sisakan ruang tenang karena judul ditaruh di panel bawah'}.\n\n${k}`;
    return `Kamu adalah staf promosi penerbit buku. Dari naskah berikut, siapkan materi promosi.\n\n1. 5 kutipan pendek (maksimal 30 kata) yang diambil PERSIS dari cuplikan naskah, kuat untuk media sosial. Tulis apa adanya tanpa mengubah kata.\n2. ${novel ? '3 kalimat pemikat (hook) untuk story Instagram.' : '4 poin "untuk siapa buku ini" atau "yang akan Anda dapatkan", masing-masing maksimal 10 kata.'}\n3. Caption Instagram (maks. 120 kata, 5–8 tagar relevan) dan caption WhatsApp (maks. 80 kata).\n\nJangan menyebut ISBN atau harga.\n\n${k}`;
  };

  root.PBSaran = R;
})(window);
