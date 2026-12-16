/* ==========================================================================
   PUBLISHER STUDIO MRK: BACA ISIAN GOOGLE FORM KIRIM NASKAH (v1.22)
   Fungsi murni (tanpa DOM): penulis pendamping, bidang ilmu/genre, NIDN,
   jumlah halaman, dan isian lain. Dipakai impor CSV dan "Tarik jawaban baru".
   ========================================================================== */
(function (root) {
  'use strict';
  const F = {}; root.PBFormulir = F;
  const D = () => root.PB_DATA || {};
  const rapi = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  const KOSONG = /^(?:-+|–|—|\.|0|tidak|tidak ada|tdk ada|ga ada|gak ada|belum ada|tanpa|none|nil|n\/?a|na|kosong|sendiri|tidak ada penulis pendamping)\.?$/i;
  F.kosong = (t) => !rapi(t) || KOSONG.test(rapi(t));

  // ---------------- gelar ----------------
  // "S.Pd.", "S. Pd.", "M.T.", "M.Kom.", "Ph.D.", "Dr.", "SE", "MM", "BKP", "CPA"
  const GELAR_RE = /^(?:(?:[A-Z][a-z]{0,4}\.\s?)+[A-Za-z]{0,5}\.?|[A-Z]{2,5}|Ph\.?\s?D\.?|S\d|M\d|Ak|Apt|Dipl\.?\s?\w{0,6}\.?|M[Ss]c|B[Ss]c|Bc|Lc|Hons)\.?$/;
  F.gelar = (t) => GELAR_RE.test(rapi(t));
  // nama huruf kapital semua (FARA TRIADI) → Fara Triadi; gelar tidak diubah
  const judulKata = (s) => s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  F.rapikanNama = (t) => {
    t = rapi(t).replace(/^[,;:.\s]+|[,;\s]+$/g, '');
    const k = t.indexOf(','); const nama = k > 0 ? t.slice(0, k) : t; const sisa = k > 0 ? t.slice(k) : '';
    // gelar depan (Dr., Prof., Ir., H., Hj.) dibiarkan apa adanya
    const m = nama.match(/^((?:(?:Prof|Dr|Drs|Dra|Ir|H|Hj|apt)\.?\s+)*)(.*)$/i);
    let inti = m[2]; if (/\p{Lu}{2}/u.test(inti) && inti === inti.toUpperCase()) inti = judulKata(inti);
    return (m[1] + inti + sisa.replace(/\s*,\s*/g, ', ')).trim();
  };

  // ---------------- penulis pendamping ----------------
  // satu sel bisa berisi "Nama : A, S.Pd., M.T. NAMA : B, S.T." atau baris baru / titik koma / nomor / koma
  const LABEL_NAMA = /\b(?:nama(?:\s+lengkap)?(?:\s+(?:dan|&)\s+gelar)?|penulis(?:\s+pendamping)?(?:\s*(?:ke-?)?\d+)?|anggota(?:\s*\d+)?|co-?author(?:\s*\d+)?)\s*[:=]\s*/gi;
  // ekor setelah nama: "NIDN: 0012…", "email: …", "HP 0812…" (butuh titik dua atau angka, agar nama seperti "Wa Ode" tidak terpotong)
  const EKOR = /\s*[,(;\-–]?\s*\b(?:nidn|nidk|nip|nuptk|nim|email|e-mail|surel|afiliasi|institusi|instansi|no\.?\s*hp|hp|wa|whatsapp|telp|telepon)\b\s*(?:[:=]|\.?\s*\+?\d).*$/i;
  const bersihEkor = (n) => rapi(String(n).replace(/\(?\s*[\w.+-]+@[\w-]+(?:\.[\w-]+)+\s*\)?/g, ' ').replace(EKOR, '').replace(/\(\s*\)/g, ''));
  const potongKoma = (s) => {
    // pisah di koma, gabungkan kembali bagian yang berupa gelar ke nama sebelumnya
    const bag = s.split(',').map(rapi).filter(Boolean); const out = [];
    bag.forEach((b) => { if (out.length && F.gelar(b)) out[out.length - 1] += ', ' + b; else out.push(b); });
    return out;
  };
  F.pisahPendamping = (t) => {
    t = String(t == null ? '' : t).replace(/\r/g, '');
    if (F.kosong(t)) return [];
    let bagian;
    const adaLabel = (t.match(LABEL_NAMA) || []).length;
    if (adaLabel) bagian = t.split(LABEL_NAMA);
    else if (/[\n;]/.test(t)) bagian = t.split(/[\n;]+/);
    else if ((t.match(/(?:^|\s)\d{1,2}\s*[.)]\s+/g) || []).length >= 2) bagian = t.split(/(?:^|\s)\d{1,2}\s*[.)]\s+/);
    else bagian = [t];
    const hasil = [];
    bagian.forEach((b) => {
      b = bersihEkor(rapi(b).replace(/^(?:\d{1,2}\s*[.)]|[-•*–])\s*/, ''));
      if (F.kosong(b)) return;
      // "A, S.T. dan B, M.T." / "A & B"
      b.split(/\s+(?:dan|&)\s+/i).forEach((c) => {
        // tanpa label/baris: nama dipisah koma ("A, S.T., B, M.Kom.")
        potongKoma(c).forEach((n) => { n = bersihEkor(n); if (n && !F.kosong(n) && /\p{L}{2}/u.test(n)) hasil.push(F.rapikanNama(n)); });
      });
    });
    const lihat = new Set(); return hasil.filter((n) => { const k = n.toLowerCase().split(',')[0].replace(/^(?:(?:prof|dr|drs|dra|ir|h|hj)\.?\s+)+/, '').trim(); if (lihat.has(k)) return false; lihat.add(k); return true; });
  };

  // ---------------- NIDN/NIP/NUPTK ----------------
  F.bersihNidn = (t) => {
    t = rapi(t); if (F.kosong(t)) return '';
    const s = t.replace(/\b(?:nidn|nidk|nip|nuptk|nitk)\b\s*[:.\-=]?\s*/gi, '').replace(/^[:.\-\s]+/, '').trim();
    return s || t;
  };
  F.halamanDari = (t) => { const m = String(t == null ? '' : t).replace(/\./g, (x, i, s) => (/\d{3}/.test(s.slice(i + 1, i + 4)) ? '' : x)).match(/\d+(?:[.,]\d+)?/); if (!m) return 0; const n = Math.round(parseFloat(m[0].replace(',', '.'))); return n > 0 && n < 20000 ? n : 0; };

  // ---------------- jenis, bidang ilmu, genre ----------------
  F.jenisDari = (t) => { t = String(t || '').toLowerCase(); if (/antologi|kumpulan\s+(?:cerpen|cerita|puisi|karya)|bunga\s+rampai\s+(?:fiksi|cerpen|puisi)/.test(t)) return 'antologi'; if (/novel|fiksi|cerpen|cerita/.test(t)) return 'novel'; if (/chapter|rampai|\bbab\b/.test(t)) return 'book_chapter'; if (/monograf/.test(t)) return 'monograf'; if (/ajar|teks|modul|diktat/.test(t)) return 'buku_ajar'; return 'buku_referensi'; };
  // urutan penting: yang lebih spesifik dulu (Pendidikan Ekonomi → ekonomi, Manajemen Keuangan → keuangan)
  const PETA_BIDANG = [
    ['keuangan', /akuntansi|keuangan|perbankan|\bbank|pajak|perpajakan|finansial|finance|investasi|pasar modal|asuransi|audit/],
    ['ekonomi', /ekonomi|manajemen|bisnis|kewirausahaan|wirausaha|pemasaran|marketing|\bumkm|koperasi|pariwisata|perhotelan|logistik/],
    ['informatika', /komputer|informatika|teknik|teknologi|sistem informasi|elektro|mesin|sipil|arsitektur|ilmu data|data science|sains data|digital|rekayasa|perangkat lunak|software|jaringan|kecerdasan buatan|artificial|blockchain|robot|internet|siber|cyber|multimedia|telekomunikasi/],
    ['kesehatan', /kesehatan|kedokteran|keperawatan|kebidanan|farmasi|\bgizi|medis|klinis|kesmas|epidemiologi|olahraga/],
    ['hukum', /hukum|perundang|legal|yuridis/],
    ['agama', /agama|islam|syari|teologi|filsafat|tafsir|fikih|fiqih|tasawuf|dakwah|hadis|kristen|katolik|hindu|buddha|pesantren/],
    ['bahasa', /bahasa|sastra|linguistik|literasi|menulis|jurnalistik/],
    ['lingkungan', /pertanian|agribisnis|agroteknologi|agronomi|kehutanan|hutan|perikanan|kelautan|lingkungan|peternakan|biologi|geografi|pertambangan|tambang|iklim|energi terbarukan/],
    ['sosial', /sosial|politik|sosiologi|antropologi|pemerintahan|administrasi publik|administrasi negara|hubungan internasional|komunikasi|psikologi|sejarah|budaya|kebijakan publik|humaniora/],
    ['pendidikan', /pendidikan|pengajaran|pembelajaran|keguruan|kependidikan|pgsd|paud|kurikulum|guru/],
    ['kaltim', /kalimantan|kaltim|mahakam|borneo|\bikn\b/]
  ];
  // null bila tidak ada yang cocok (pemanggil memakai cadangan)
  F.tebakBidang = (t) => { t = String(t || '').toLowerCase(); if (!t.trim()) return null; const ada = (D().BIDANG || []).map((b) => b.id); for (const [id, re] of PETA_BIDANG) if (re.test(t) && (!ada.length || ada.includes(id))) return id; const nama = (D().BIDANG || []).find((b) => b.nama.toLowerCase() === t.trim()); return nama ? nama.id : null; };
  F.bidangDari = (t) => F.tebakBidang(t) || 'umum';
  const PETA_GENRE = [
    ['komedi_romantis', /komedi|rom-?com|humor|lucu/],
    ['sejarah', /sejarah|histori|kolonial|zaman/],
    ['thriller', /thriller|horor|horror|psikologis|ketegangan|suspense|seram/],
    ['misteri', /misteri|detektif|mystery|teka-?teki|kriminal/],
    ['religi', /religi|islami|spiritual|dakwah|hijrah/],
    ['fantasi', /fantasi|fantasy|sihir|fiksi ilmiah|sci-?fi|distopia/],
    ['petualangan', /petualangan|adventure|\baksi\b|action/],
    ['awal_dewasa', /remaja|teen|young adult|\bya\b|awal dewasa|new adult|coming of age|sekolah|kampus/],
    ['romansa', /roman|cinta|romance|percintaan/],
    ['drama_keluarga', /keluarga|drama|persahabatan|slice of life|kehidupan/]
  ];
  F.tebakGenre = (t) => { t = String(t || '').toLowerCase(); if (!t.trim()) return null; const ada = (D().GENRE_NOVEL || []).map((g) => g.id); for (const [id, re] of PETA_GENRE) if (re.test(t) && (!ada.length || ada.includes(id))) return id; return null; };
  F.genreDari = (t) => F.tebakGenre(t) || 'umum';

  // ---------------- kolom formulir ----------------
  // urutan = urutan menebak; kolom yang sudah dipakai tidak dipakai lagi. "kecuali" mencegah salah pasang
  // (mis. "Nama pena" bukan nama penulis, "Unggah berkas. Beri nama berkas: JudulSingkat_…" bukan judul)
  F.KOLOM_NASKAH = [
    { k: 'waktu', n: 'Stempel waktu', re: /stempel|timestamp|waktu/i },
    { k: 'pena', n: 'Nama pena', re: /nama\s*pena|pen\s*name/i },
    { k: 'pendamping', n: 'Penulis pendamping', re: /pendamping|anggota|co-?author|penulis\s+(?:lain|kedua|tambahan)|tim\s+penulis/i },
    { k: 'nama', n: 'Nama lengkap & gelar', re: /nama/i, kecuali: /institusi|instansi|kampus|universitas|buku|judul|bank|pena|pendamping|anggota|unggah|berkas|file/i, wajib: 1 },
    { k: 'afiliasi', n: 'Institusi/afiliasi', re: /institusi|afiliasi|instansi|universitas|kampus/i },
    { k: 'email', n: 'Email', re: /e-?mail|surel/i },
    { k: 'wa', n: 'WhatsApp', re: /whats|\bwa\b|\bhp\b|telepon|ponsel|nomor\s*(?:hp|wa|telepon)/i },
    { k: 'nidn', n: 'NIDN/NIP/NUPTK', re: /nidn|\bnip\b|nuptk/i },
    { k: 'jenis', n: 'Jenis buku / lini', re: /jenis|lini|kategori/i },
    { k: 'bidang', n: 'Bidang ilmu', re: /bidang|rumpun|disiplin|keilmuan/i },
    { k: 'genre', n: 'Genre', re: /genre/i },
    { k: 'judul', n: 'Judul naskah', re: /judul/i, kecuali: /unggah|berkas|beri nama/i, wajib: 1 },
    { k: 'sinopsis', n: 'Sinopsis/ringkasan', re: /sinopsis|ringkasan|abstrak|deskripsi/i },
    { k: 'halaman', n: 'Perkiraan jumlah halaman', re: /halaman|jumlah\s*hal/i },
    { k: 'ai', n: 'Penggunaan AI', re: /\bai\b|kecerdasan buatan|artificial/i },
    { k: 'berkas', n: 'Tautan berkas naskah', re: /unggah|upload|berkas|file|naskah/i, kecuali: /^\s*(?:judul|jenis|status)\b/i },
    { k: 'layanan', n: 'Layanan/paket (opsional; bisa dipilih nanti di proyek)', re: /layanan|paket/i }
  ];

  // Satu baris formulir → data siap pakai. ambil(k) mengembalikan isi kolom yang dipasangkan (string).
  // isian: kolom lain yang tidak dipasangkan (Asal karya, Sumber pendanaan, Status penulisan, dst.)
  F.uraiBaris = (r, m, kepala) => {
    const ambil = (k) => (m[k] === '' || m[k] == null ? '' : rapi(r[m[k]]));
    const jenis = F.jenisDari(ambil('jenis')); const lini = ((D().JENIS_BUKU || {})[jenis] || {}).lini || (jenis === 'novel' || jenis === 'antologi' ? 'novel' : 'akademik');
    const pena = F.kosong(ambil('pena')) ? '' : rapi(ambil('pena'));
    const bidangT = ambil('bidang'); const genreT = ambil('genre');
    const bidang = lini === 'novel' ? null : F.tebakBidang(bidangT) || F.tebakBidang(ambil('judul') + ' ' + ambil('sinopsis')) || 'umum';
    const genre = lini === 'novel' ? F.tebakGenre(genreT) || F.tebakGenre(bidangT) || F.tebakGenre(ambil('judul') + ' ' + ambil('sinopsis')) || 'umum' : null;
    const dipakai = new Set(Object.values(m).filter((x) => x !== '' && x != null).map(Number));
    const isian = (kepala || []).map((h, i) => [rapi(h), rapi(r[i])]).filter(([h, v], i) => !dipakai.has(i) && h && v);
    const ai = ambil('ai');
    return {
      nama: F.rapikanNama(ambil('nama')), pena, pendamping: F.pisahPendamping(ambil('pendamping')),
      data: { email: ambil('email'), wa: ambil('wa'), afiliasi: ambil('afiliasi'), nidn: F.bersihNidn(ambil('nidn')) }, nidn_mentah: ambil('nidn'),
      judul: ambil('judul'), sinopsis: ambil('sinopsis'), jenis, lini, bidang, genre, bidang_teks: bidangT, genre_teks: genreT,
      bidang_cocok: lini === 'novel' ? !!F.tebakGenre(genreT || bidangT) : !!F.tebakBidang(bidangT),
      halaman: F.halamanDari(ambil('halaman')), ai: F.kosong(ai) && !/^tidak/i.test(rapi(ai)) ? '' : ai, waktu: ambil('waktu'), berkas: ambil('berkas'), layanan: ambil('layanan'), isian
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
