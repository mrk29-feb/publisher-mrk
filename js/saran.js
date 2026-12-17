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
  // ---------------- tema naskah → warna sampul ----------------
  // Setiap tema dihitung dari seluruh naskah: judul buku (bobot terbesar), judul bab, subjudul, kata kunci, dan isi
  // (isi dinormalkan per 5.000 kata). Emas hanya dipakai pada tema yang memang cocok (keuangan, syariah, hukum, religi, sejarah).
  // tiap tema: [id, nama, kata pemicu, palet utama, nama warna, palet kedua, nama warna kedua, motif utama, motif kedua]
  const TEMA = [
    ['teknologi', 'teknologi digital', 'teknologi|digital|internet|kecerdasan buatan|artificial intelligence|sistem informasi|perangkat lunak|aplikasi|komputer|siber|cloud|otomasi', ['#13294b', '#3fb6c8', '#eef4f7', '#6c86a3'], 'biru malam dan sian', ['#241a4b', '#7c5cff', '#f1effa', '#4fd1c5'], 'nila dan ungu listrik', 'jaringan sirkuit halus yang menyatu dengan bentuk organik', 'cahaya data mengalir'],
    ['data', 'data dan statistik', 'statistik|regresi|ekonometrika|analisis data|big data|kuantitatif|sampel penelitian|variabel|hipotesis', ['#1b2a41', '#ff7a59', '#f2f4f7', '#5b8bb2'], 'biru grafit dan jingga', ['#22333b', '#5fd3b1', '#f2f5f3', '#8a9ba8'], 'abu biru dan hijau toska', 'titik-titik data yang membentuk pola grafik naik', 'jaringan garis tipis'],
    ['fintech', 'teknologi keuangan', 'fintech|teknologi finansial|teknologi keuangan|pembayaran digital|dompet digital|blockchain|kripto|uang elektronik|qris', ['#0d2b3e', '#21c7a8', '#eef7f6', '#3e7cb1'], 'biru tinta dan hijau toska', ['#1c1f4a', '#ff8c42', '#f4f2f8', '#5a6acf'], 'nila gelap dan jingga', 'kartu digital dan jaringan transaksi bercahaya', 'blok-blok data yang saling terhubung'],
    ['keuangan', 'keuangan dan investasi', 'keuangan|finansial|investasi|saham|pasar modal|perbankan|bank|portofolio|obligasi|reksa dana|valuta|kurs', ['#14284a', '#c8a24a', '#f4f1ea', '#5c7393'], 'biru tua dan emas', ['#1d3557', '#e76f51', '#f1faee', '#457b9d'], 'biru baja dan terakota', 'grafik batang dan garis naik yang elegan', 'koin dan lapisan bertingkat'],
    ['akuntansi', 'akuntansi dan pajak', 'akuntansi|audit|auditor|pajak|perpajakan|laporan keuangan|neraca|laba rugi|jurnal umum|pph|ppn|wajib pajak|coretax', ['#23395b', '#59c3c3', '#f4f6f6', '#8e9aaf'], 'biru tinta dan toska', ['#2e3a2f', '#c9a66b', '#f5f2ea', '#7d8c6f'], 'hijau buku besar dan kuningan', 'lembaran neraca yang tersusun rapi dengan garis kolom', 'kalkulator dan kaca pembesar dalam bentuk geometris'],
    ['syariah', 'ekonomi syariah', 'syariah|islam|islami|zakat|wakaf|halal|muamalah|pesantren|riba|mudharabah|murabahah', ['#0f4c3a', '#c9a227', '#f6f1e3', '#4f8f74'], 'hijau zamrud dan emas', ['#14453d', '#e8c39e', '#f7f3ea', '#5d9c8c'], 'hijau tua dan pasir', 'pola geometris islami dengan cahaya lembut', 'kubah dan lengkung arsitektur'],
    ['hukum', 'hukum dan regulasi', 'hukum|undang-undang|peraturan|pidana|perdata|konstitusi|peradilan|regulasi|yuridis|pengadilan', ['#5a1f2b', '#d9b46b', '#f5eee3', '#8b5a5f'], 'merah marun dan krem', ['#2f3e46', '#cad2c5', '#f5f3ee', '#84a98c'], 'abu batu dan sage', 'timbangan keadilan yang seimbang', 'pilar klasik'],
    ['etika', 'etika dan tata kelola', 'etika|moral|integritas|tata kelola|governance|akuntabilitas|transparansi|korupsi', ['#3d405b', '#e07a5f', '#f4f1de', '#81b29a'], 'nila kusam dan terakota', ['#463f3a', '#e0afa0', '#f4f3ee', '#8a817c'], 'cokelat abu dan merah muda debu', 'timbangan dan cahaya yang menembus kabut', 'kompas di atas peta'],
    ['pendidikan', 'pendidikan', 'pendidikan|pembelajaran|kurikulum|siswa|peserta didik|guru|mengajar|sekolah|literasi|pedagogi', ['#2a2f6b', '#e3a33b', '#f6f3ec', '#6d74b0'], 'nila dan jingga', ['#1f6f8b', '#f6c453', '#f7f7f2', '#99c1b9'], 'biru toska dan kuning cerah', 'buku terbuka yang memancarkan cahaya ilmu', 'tangga menuju cahaya'],
    ['kesehatan', 'kesehatan', 'kesehatan|klinis|medis|pasien|penyakit|rumah sakit|keperawatan|farmasi|obat|dokter|terapi', ['#0f5257', '#7cc6b8', '#f2f7f6', '#4d8c8a'], 'teal dan mint', ['#22577a', '#80ed99', '#f1f8f5', '#38a3a5'], 'biru teduh dan hijau segar', 'siluet manusia dengan garis detak jantung', 'daun dan tetes air bersih'],
    ['kesmas', 'kesehatan masyarakat', 'kesehatan masyarakat|gizi|stunting|epidemiologi|sanitasi|posyandu|puskesmas|imunisasi|air bersih|promosi kesehatan', ['#2a6f6f', '#f4a259', '#f7f4ec', '#8cb369'], 'teal dan jingga hangat', ['#3d5a80', '#ee6c4d', '#f4f1ea', '#98c1d9'], 'biru lembut dan koral', 'tangan-tangan yang melindungi keluarga dan kampung', 'rumah-rumah kecil dengan garis air bersih'],
    ['kelautan', 'kelautan dan maritim', 'laut|kelautan|maritim|pelabuhan|pesisir|perikanan|nelayan|samudra|kapal|pelayaran|terumbu', ['#0f4c6b', '#e9805d', '#f5efe6', '#5e9bb5'], 'biru laut dan koral', ['#023e58', '#7fd1e0', '#eef8fa', '#2a7f9e'], 'biru samudra dan es', 'pelabuhan dengan kapal dan garis gelombang laut', 'kompas dan garis rute laut'],
    ['energi', 'energi', 'energi|listrik|minyak bumi|gas alam|migas|terbarukan|tenaga surya|pembangkit|transisi energi|bahan bakar', ['#1f2a36', '#f2a900', '#f4f4f1', '#5d7083'], 'arang dan kuning energi', ['#0b3c49', '#f97b22', '#f3f6f6', '#3c8d93'], 'petrol dan jingga api', 'garis aliran energi yang menyala dari pembangkit ke kota', 'panel surya dan kincir angin stilistik'],
    ['tambang', 'pertambangan', 'tambang|pertambangan|mineral|batu bara|batubara|nikel|smelter|reklamasi|galian', ['#3a2e28', '#d9822b', '#f3eee8', '#8c7b6b'], 'tanah gelap dan tembaga', ['#2f2f2f', '#b5651d', '#ece6df', '#6f6a64'], 'arang dan karat', 'lapisan tanah berundak dengan urat mineral', 'bentang bekas tambang yang menghijau kembali'],
    ['kota', 'perkotaan dan infrastruktur', 'perkotaan|urban|tata ruang|transportasi|infrastruktur|ibu kota nusantara|ikn|smart city|kota cerdas|permukiman', ['#2b303a', '#ef6f3c', '#eef0f2', '#7d8597'], 'abu beton dan jingga', ['#14213d', '#4cc9f0', '#eef3f8', '#6c7a91'], 'biru malam dan sian kota', 'siluet kota dengan jalur transportasi yang bercahaya', 'denah kota dari atas'],
    ['pangan', 'pertanian dan pangan', 'pertanian|pangan|padi|sawah|perkebunan|sawit|petani|agribisnis|ketahanan pangan|hortikultura|peternakan', ['#3a5a40', '#e9c46a', '#f6f4e8', '#a3b18a'], 'hijau daun dan kuning padi', ['#6a4c2f', '#b5c99a', '#f5f1e6', '#97a97c'], 'cokelat tanah dan hijau muda', 'hamparan sawah atau kebun dengan pola baris', 'butir padi'],
    ['lingkungan', 'lingkungan dan keberlanjutan', 'lingkungan hidup|keberlanjutan|berkelanjutan|esg|ekonomi hijau|iklim|emisi|karbon|hutan|konservasi|sdgs', ['#1f4a3a', '#d8b26e', '#f3efe4', '#7d9b76'], 'hijau hutan dan pasir', ['#2d6a4f', '#b7e4c7', '#f1f8f4', '#52b788'], 'hijau segar dan mint', 'daun dan lanskap hijau yang menyatu dengan garis kota', 'bumi dan tunas'],
    ['pariwisata', 'pariwisata', 'pariwisata|wisata|wisatawan|destinasi|perhotelan|hotel|ekowisata|homestay', ['#006d77', '#ffb4a2', '#fdf6ec', '#83c5be'], 'toska dan salem', ['#0f4c6b', '#f6bd60', '#f7f3e9', '#84a59d'], 'biru laut dan matahari', 'lanskap sungai dan perahu dengan nuansa budaya lokal', 'koper dan peta perjalanan stilistik'],
    ['budaya', 'budaya lokal', 'budaya|adat|tradisi|kearifan lokal|kesenian|tenun|dayak|kutai|banjar|etnografi', ['#6b2d2b', '#e0a458', '#f7efe2', '#a4674b'], 'merah bata dan kunyit', ['#283618', '#dda15e', '#fefae0', '#606c38'], 'hijau zaitun dan kunyit', 'motif tenun yang menjadi pola lanskap', 'rumah adat dalam bentuk garis'],
    ['pemasaran', 'pemasaran', 'pemasaran|marketing|merek|branding|konsumen|pelanggan|promosi|media sosial', ['#3d1f4f', '#ef8a3c', '#f8f1ea', '#8a5aa0'], 'plum dan jingga', ['#ff5d73', '#2b2d42', '#fff5f5', '#8d99ae'], 'merah muda dan arang', 'target dan lingkaran konsentris yang dinamis', 'figur konsumen siluet'],
    ['sdm', 'sumber daya manusia', 'sumber daya manusia|karyawan|pegawai|kepemimpinan|organisasi|motivasi kerja|kinerja|budaya organisasi', ['#264653', '#f4a261', '#f6f1e9', '#2a9d8f'], 'biru hijau tua dan jingga pasir', ['#4a4e69', '#f2cc8f', '#f4f1ee', '#9a8c98'], 'ungu abu dan krem', 'siluet beberapa orang yang bekerja sama membentuk satu kesatuan', 'roda gigi yang saling terkait'],
    ['internasional', 'bisnis internasional', 'internasional|global|globalisasi|ekspor|impor|perdagangan|asean|bimp-eaga|lintas negara|multinasional', ['#1c3d5a', '#e8735a', '#eef3f7', '#6d93b3'], 'biru petrol dan koral', ['#2f4858', '#86bbd8', '#f2f6f8', '#f6ae2d'], 'biru batu dan langit', 'globe dengan garis rute perdagangan yang bercahaya', 'peta dunia stilistik'],
    ['umkm', 'kewirausahaan dan UMKM', 'umkm|usaha kecil|usaha mikro|kewirausahaan|wirausaha|startup|rintisan', ['#7a3423', '#f2b45c', '#fbf1e4', '#c46a45'], 'terakota senja', ['#355070', '#eaac8b', '#f7f1ec', '#b56576'], 'biru senja dan peach', 'etalase toko kecil dengan anak panah pertumbuhan', 'tunas yang tumbuh dari tumpukan koin'],
    ['pembangunan', 'ekonomi pembangunan', 'ekonomi|pembangunan|kebijakan publik|kemiskinan|pertumbuhan ekonomi|daerah|regional|kesejahteraan', ['#33415c', '#f28f3b', '#f3f0ea', '#7d8fa9'], 'biru slate dan jingga', ['#3c6e71', '#d9d9d9', '#f4f4f2', '#284b63'], 'teal tua dan abu', 'grafik makro yang menyatu dengan siluet kota', 'peta wilayah stilistik'],
    ['manajemen', 'manajemen dan strategi', 'manajemen|strategi|strategis|perusahaan|operasional|keputusan|bisnis', ['#2d3047', '#c8553d', '#f4f1ea', '#93a8ac'], 'arang biru dan bata', ['#1f4e5f', '#f2c14e', '#f4f3ee', '#78a1bb'], 'biru petrol dan kuning hangat', 'papan catur dengan bidak strategis', 'persimpangan jalan yang bercabang dengan cahaya di salah satu arah']
  ];
  // novel: [id, nama, kata pemicu, palet, nama warna, suasana, genre yang cocok]
  const TEMA_NOVEL = [
    ['romansa', 'romansa', 'cinta|sayang|rindu|kangen|pacar|kencan|jatuh hati|pelukan|ciuman', ['#3b2a4f', '#f0a6a0', '#fbf1ec', '#8d6c9f'], 'senja ungu dan merah muda', 'hangat, romantis, sinematik', 'romansa komedi_romantis sejarah'],
    ['religi', 'religi', 'doa|iman|salat|sholat|masjid|tuhan|allah|ikhlas|sabar|tasbih|mengaji', ['#1f3d3a', '#e3c27a', '#f7f2e6', '#6f8f85'], 'hijau teduh dan emas pucat', 'teduh, tenang, penuh harapan', 'religi'],
    ['keluarga', 'keluarga', 'ibu|ayah|bapak|emak|adik|kakak|keluarga|nenek|kakek', ['#5b3a29', '#f2b880', '#fbf3e9', '#a26b4d'], 'cokelat hangat dan jingga lembut', 'hangat, nostalgia', 'drama_keluarga'],
    ['misteri', 'misteri', 'rahasia|misteri|curiga|hilang|petunjuk|polisi|saksi|jejak|teka-teki', ['#14181f', '#c94f3d', '#e9e4dc', '#4b5563'], 'gelap pekat dan merah', 'misterius, tegang', 'misteri'],
    ['tegang', 'ketegangan', 'darah|teriak|bayangan|hantu|ngeri|gemetar|mencekam|pisau|terror|teror', ['#0d0d0d', '#8d0801', '#e5e0d8', '#3d3d3d'], 'hitam dan merah darah', 'mencekam, gelap', 'thriller'],
    ['komedi', 'komedi', 'tertawa|ngakak|konyol|lucu|kocak|terbahak|bercanda', ['#2b4c7e', '#ffc857', '#fff8ec', '#e76f51'], 'biru cerah dan kuning', 'ceria, ringan', 'komedi_romantis'],
    ['duka', 'duka dan kehilangan', 'duka|kehilangan|pemakaman|meninggal|air mata|menangis|sedih|kubur|pergi selamanya', ['#2e3440', '#a3b8cc', '#eceff4', '#6b7a8f'], 'abu biru dan perak dingin', 'sendu, sunyi', ''],
    ['hujan', 'hujan', 'hujan|gerimis|basah|payung|mendung|rintik', ['#34495e', '#9cc5e0', '#eef3f7', '#7f8c9a'], 'biru abu dan rintik', 'sendu, tenang', ''],
    ['laut', 'laut dan pantai', 'laut|pantai|ombak|dermaga|perahu|nelayan|pelabuhan|karang', ['#0b4f6c', '#f6bd60', '#f7f3e9', '#4fa3c7'], 'biru laut dan matahari', 'luas, bebas, berangin', ''],
    ['kota', 'kehidupan kota', 'kota|kantor|apartemen|kafe|lampu jalan|macet|stasiun|kereta|kos', ['#1d1f3a', '#ff6f91', '#f5f0f6', '#6c5b7b'], 'malam kota dan neon merah muda', 'urban, hidup, sedikit sepi', ''],
    ['desa', 'desa dan alam', 'desa|kampung|sawah|sungai|hutan|kebun|ladang|bukit|surau', ['#3a5a40', '#f4d58d', '#f6f4ea', '#8a9a5b'], 'hijau kampung dan kuning jerami', 'sederhana, hangat, bersahaja', ''],
    ['fantasi', 'fantasi', 'sihir|naga|kerajaan|ramuan|kutukan|peri|portal|penyihir|pedang', ['#1b1b3a', '#b388eb', '#f3effa', '#4cc9f0'], 'ungu malam dan pendar', 'ajaib, memikat', 'fantasi'],
    ['petualangan', 'petualangan', 'perjalanan|petualangan|gunung|mendaki|peta|ekspedisi|jelajah|hutan belantara', ['#264653', '#e76f51', '#f4f1de', '#e9c46a'], 'hijau gelap dan jingga', 'bersemangat, luas', 'petualangan'],
    ['remaja', 'sekolah dan masa muda', 'sekolah|kelas|osis|seragam|kampus|kuliah|wisuda|kantin', ['#3a86ff', '#ffbe0b', '#fdfcf7', '#8338ec'], 'biru cerah dan kuning', 'segar, muda', 'awal_dewasa'],
    ['sejarah', 'masa lalu', 'zaman|belanda|kolonial|kompeni|perang|sejarah|kuno|keraton|raja', ['#4a3426', '#c2ab5a', '#f5efe6', '#8c6e55'], 'sepia dan kuningan', 'klasik, bernostalgia', 'sejarah'],
    ['sahabat', 'persahabatan', 'sahabat|teman|bersahabat|geng|kawan', ['#2a6f97', '#ff9f1c', '#fdf7ee', '#90be6d'], 'biru cerah dan jingga ceria', 'hangat, akrab', '']
  ];
  const reTema = {}; const pola = (id, kata) => reTema[id] || (reTema[id] = new RegExp('(?<![a-zà-ɏ])(?:' + kata + ')', 'gi'));
  const hitungPola = (re, t) => { re.lastIndex = 0; return (String(t || '').match(re) || []).length; };
  // skor tema dari seluruh naskah, urut dari yang paling menonjol
  R.skorTema = (K) => {
    const p = K.p; const daftar = K.novel ? TEMA_NOVEL : TEMA; const kata = Math.max(1, (K.semua.match(/\S+/g) || []).length);
    const judul = [p.judul, p.subjudul].join(' '); const judulBab = K.bab.map((b) => b.judul).join(' . '); const sub = K.bab.map((b) => b.sub.join(' . ')).join(' . ');
    const kk = (p.metadata && p.metadata.kata_kunci || []).join(' . '); const genre = K.novel ? p.genre || '' : '';
    return daftar.map((x) => {
      const re = pola((K.novel ? 'n_' : 'a_') + x[0], x[2]);
      const isi = hitungPola(re, K.semua) * 5000 / Math.max(5000, kata);
      let skor = hitungPola(re, judul) * 15 + hitungPola(re, judulBab) * 5 + hitungPola(re, sub) * 2 + hitungPola(re, kk) * 4 + hitungPola(re, K.pengantar) * 0.5 + isi;
      // genre yang dipilih editor adalah sinyal kuat untuk novel
      if (K.novel && genre && x[6] && x[6].split(' ').includes(genre)) skor = skor * 1.5 + 20;
      return { id: x[0], nama: x[1], skor: Math.round(skor * 10) / 10, palet: x[3], warna: x[4], palet2: K.novel ? null : x[5], warna2: K.novel ? '' : x[6], motif: K.novel ? [] : [x[7], x[8]], suasana: K.novel ? x[5] : '' };
    }).filter((x) => x.skor >= 3).sort((a, b) => b.skor - a.skor);
  };
  // palet usulan dari tema naskah: palet tema teratas dulu, lalu palet kedua dan tema berikutnya (warna latar berjauhan)
  R.paletTema = (K) => {
    const tema = R.skorTema(K); if (!tema.length) return null;
    const kandidat = []; tema.slice(0, 4).forEach((t) => { kandidat.push({ nama: `Tema naskah: ${t.nama} (${t.warna})`, palet: t.palet.slice(), warna: t.warna, tema: t.nama, suasana_warna: t.suasana }); });
    tema.slice(0, 3).forEach((t) => { if (t.palet2) kandidat.push({ nama: `Tema naskah: ${t.nama} (${t.warna2})`, palet: t.palet2.slice(), warna: t.warna2, tema: t.nama }); });
    const daftar = []; kandidat.forEach((k) => { if (daftar.every((d) => jarak(d.palet[0], k.palet[0]) > 55)) daftar.push(k); });
    const t0 = tema[0];
    return { palet: daftar[0].palet, nama: daftar[0].nama, tema: tema.slice(0, 3).map((t) => t.nama), motif: t0.motif[0] || '', motif2: (tema[1] && tema[1].motif[0]) || t0.motif[1] || '', suasana: t0.suasana || '', daftar: daftar.slice(0, 5), skor: tema.slice(0, 5).map((t) => ({ nama: t.nama, skor: t.skor })) };
  };
  R.artwork = (K, lini) => {
    const p = K.p; const t = [p.judul, p.subjudul, K.kata_kunci.join(' '), K.bab.map((b) => b.judul).join(' '), K.pengantar.slice(0, 3000)].join(' ').toLowerCase();
    if (K.novel) {
      const hitung = BENDA.map((b) => [b, (K.semua.toLowerCase().match(new RegExp('\\b' + b + '\\b', 'g')) || []).length]).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([b]) => b);
      const gen = (D.GENRE_NOVEL.find((g) => g.id === p.genre) || {}).nama || ''; const tema = R.skorTema(K);
      const lama = MOOD_NOVEL.find(([re]) => re.test((gen + ' ' + R.tema(K).join(' ')).toLowerCase())) || MOOD_NOVEL[0];
      const m = tema.length ? [null, tema[0].palet, tema[0].warna, tema[0].suasana] : lama;
      const b1 = hitung[0] || 'jendela', b2 = hitung[1] || 'senja', b3 = hitung[2] || 'jalan';
      const pal = pilihPalet(tema.map((t) => ({ palet: t.palet, warna: t.warna })).concat([{ palet: lama[1], warna: lama[2] }]), 3, p.judul);
      return [
        { nama: 'Simbol tunggal', adegan: `${b1} sebagai simbol utama, diterangi cahaya lembut, banyak ruang kosong di sekitarnya`, suasana: m[3] },
        { nama: 'Adegan sunyi', adegan: `sosok kecil dilihat dari belakang (tanpa wajah) di dekat ${b1}, dengan latar ${b2}`, suasana: m[3] },
        { nama: 'Benda yang bercerita', adegan: `${b1} dan ${b2} tergeletak berdampingan, ${b3} samar di latar belakang, gaya still life sinematik`, suasana: m[3] }
      ].map((k, i) => Object.assign(k, pal[i], { dasar: (tema.length ? `tema naskah: ${tema.slice(0, 3).map((t) => t.nama).join(', ')}; ` : '') + (hitung.length ? `benda yang sering muncul di naskah: ${hitung.slice(0, 5).join(', ')}` : 'naskah belum memuat benda yang sering muncul; memakai simbol umum') }));
    }
    const tema = R.skorTema(K);
    const cocok = tema.length ? tema.slice(0, 2).map((x) => [null, x.motif[0], x.motif[1]]) : MOTIF.filter(([re]) => re.test(t)); const m1 = cocok[0] || MOTIF[MOTIF.length - 1]; const m2 = cocok[1] || m1;
    const bid = D.BIDANG.find((b) => b.id === p.bidang);
    const kandidat = tema.slice(0, 4).map((x) => ({ palet: x.palet, warna: x.warna })).concat(tema.slice(0, 2).map((x) => ({ palet: x.palet2, warna: x.warna2 })));
    if (!kandidat.length) MOOD.filter(([re]) => re.test(t)).forEach((x) => kandidat.push({ palet: x[1], warna: x[2] }));
    if (bid) kandidat.push({ palet: bid.palet, warna: 'palet bidang ilmu' });
    const pal = pilihPalet(kandidat, 3, p.judul);
    return [
      { nama: 'Metafora gabungan', motif: `${m1[1]}, berpadu dengan ${m2 === m1 ? m1[2] : m2[1]}, di atas buku terbuka`, gaya: D.GAYA_ARTWORK[0] },
      { nama: 'Simbol tunggal minimalis', motif: `${m1[2]} sebagai satu simbol besar di tengah, latar gradasi lembut, banyak ruang kosong`, gaya: D.GAYA_ARTWORK[5] || D.GAYA_ARTWORK[0] },
      { nama: 'Lanskap konseptual', motif: `lanskap abstrak tempat ${m2[1]} tumbuh dari garis-garis tipis, kesan luas dan tenang`, gaya: D.GAYA_ARTWORK[4] || D.GAYA_ARTWORK[0] }
    ].map((k, i) => Object.assign(k, pal[i], { dasar: tema.length ? `tema naskah: ${tema.slice(0, 3).map((x) => x.nama).join(', ')}` : cocok.length ? `kata yang dikenali: ${K.kata_kunci.slice(0, 5).join(', ')}` : 'tidak ada kata yang cocok dengan peta motif; memakai motif umum bisnis' }));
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
