// Uji v1.22 tanpa browser (node tests/uji_formulir.js):
// impor Google Form "Kirim Naskah" membaca penulis pendamping, bidang ilmu/genre, NIDN, nama pena, jumlah halaman,
// isian lain; proyek lama (diimpor sebelum v1.22) bisa dilengkapi dari barisnya tanpa menggandakan penulis.
global.window = globalThis; globalThis.addEventListener = () => {};
global.document = { addEventListener: () => {}, querySelector: () => null, getElementById: () => null };
require('../js/data.js'); require('../js/core.js'); require('../js/bisnis.js'); require('../js/layanan.js'); globalThis.PBSampul = { _alat: { muat: async () => null } }; require('../js/web.js');
require('../js/dokumen.js'); require('../js/docx.js'); require('../js/tata.js'); require('../js/formulir.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, F = globalThis.PBFormulir;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info === undefined ? '' : JSON.stringify(info)); } else console.log('ok  ', n); };
PB.hariIni = () => '2026-12-16';

const S = globalThis.PBS = { set: { profil: Object.assign({}, D.PROFIL_BAWAAN || {}, { merek: 'LARAYA' }), web: {}, layanan: { items: [] }, impor_form: [] }, proyek: [], penulis: [], keu: [], tmp: {} };
let modalHtml = '';
const U = globalThis.PBU = { esc: (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), kamus: () => Object.fromEntries(S.penulis.map((x) => [x.id, x])), simpan: async () => {}, simpanProyek: async () => {}, simpanSet: async () => {}, toast: () => {}, renderTetap: () => {}, tutupModal: () => {}, modal: (j, h) => { modalHtml = h; }, f: {}, lini: () => ({}), konfirmasi: () => true, salinTeks: () => {}, proyek: (id) => S.proyek.find((p) => p.id === id), dataForm: (f) => f };
globalThis.PBHal = {}; globalThis.PBAksi = {}; globalThis.PBUnggah = {}; globalThis.PBPromo = {}; globalThis.PBHalSaran = { tombol: () => '' };
require('../js/hal-proyek.js'); require('../js/hal-web.js');
const HW = globalThis.PBHalWeb; const AKSI = globalThis.PBAksi;

// kepala kolom persis seperti formulir "Kirim Naskah LARAYA" (isi baris fiktif)
const KEPALA = ['Timestamp', 'Email Address', 'Nama lengkap dan gelar', 'Institusi/afiliasi', 'WhatsApp aktif', 'NIDN/NIP/NUPTK (khusus dosen dan peneliti)', 'Penulis pendamping (bila ada)', 'Jenis naskah', 'Bidang ilmu', 'Asal karya', 'Sumber pendanaan penerbitan', 'Dokumen pendukung yang dibutuhkan', 'Nama pena (bila ada)', 'Genre', 'Target pembaca', 'Pernah dipublikasikan di platform daring?', 'Judul naskah', 'Sinopsis atau ringkasan isi', 'Perkiraan jumlah halaman', 'Status penulisan', 'Dari mana Anda mengetahui LARAYA?', 'Penggunaan AI dalam penyusunan', 'Pernyataan penulis', 'Unggah berkas. Beri nama berkas: JudulSingkat_NamaPenulis.'];
const baris = (o) => KEPALA.map((h) => o[h] || '');
const R1 = baris({ Timestamp: '2026-12-15 13:51:27', 'Email Address': 'dosen.a@contoh.ac.id', 'Nama lengkap dan gelar': 'Andi Pratama, M. Kom.', 'Institusi/afiliasi': 'Politeknik Contoh', 'WhatsApp aktif': '081200000001', 'NIDN/NIP/NUPTK (khusus dosen dan peneliti)': 'Nuptk : 1234567890123456',
  'Penulis pendamping (bila ada)': 'Nama : Budi Santoso, S. Pd., M.T. NAMA : CITRA LESTARI, S.T., M.T. Nama: Dodi Hartono, S.Kom., M.Kom.', 'Jenis naskah': 'Buku ajar', 'Bidang ilmu': 'Ilmu komputer', 'Asal karya': 'Bahan ajar mata kuliah', 'Sumber pendanaan penerbitan': 'Dana pribadi',
  'Dokumen pendukung yang dibutuhkan': 'Invoice dan kuitansi, Surat keterangan terbit, Perjanjian penerbitan', 'Judul naskah': 'Teknologi Contoh di Pendidikan Vokasi', 'Sinopsis atau ringkasan isi': 'Buku ini membahas teknologi contoh.', 'Perkiraan jumlah halaman': '200.0', 'Status penulisan': 'Selesai seluruhnya',
  'Dari mana Anda mengetahui LARAYA?': 'Status/grup WhatsApp, Rekan/kolega', 'Unggah berkas. Beri nama berkas: JudulSingkat_NamaPenulis.': 'https://drive.google.com/open?id=CONTOH1' });

(async () => {
  // ---- 1. tebakan kolom ----
  const m = HW.tebakKolom(KEPALA, 'naskah'); const ke = (k) => KEPALA[m[k]];
  cek('nama → "Nama lengkap dan gelar" (bukan Nama pena / Unggah berkas)', ke('nama') === 'Nama lengkap dan gelar');
  cek('nama pena → "Nama pena (bila ada)"', ke('pena') === 'Nama pena (bila ada)');
  cek('penulis pendamping dipasangkan', ke('pendamping') === 'Penulis pendamping (bila ada)');
  cek('judul → "Judul naskah", jenis → "Jenis naskah"', ke('judul') === 'Judul naskah' && ke('jenis') === 'Jenis naskah');
  cek('bidang, genre, halaman, AI dipasangkan', ke('bidang') === 'Bidang ilmu' && ke('genre') === 'Genre' && ke('halaman') === 'Perkiraan jumlah halaman' && ke('ai') === 'Penggunaan AI dalam penyusunan');
  cek('berkas → kolom unggah (judulnya memuat "JudulSingkat")', /^Unggah berkas/.test(ke('berkas')));
  cek('afiliasi, WA, NIDN, email', ke('afiliasi') === 'Institusi/afiliasi' && ke('wa') === 'WhatsApp aktif' && /^NIDN/.test(ke('nidn')) && ke('email') === 'Email Address');

  // ---- 2. fungsi pembacaan ----
  cek('pisah pendamping berlabel "Nama :" (huruf besar/kecil), gelar tetap utuh, huruf kapital dirapikan', JSON.stringify(F.pisahPendamping(R1[6])) === JSON.stringify(['Budi Santoso, S. Pd., M.T.', 'Citra Lestari, S.T., M.T.', 'Dodi Hartono, S.Kom., M.Kom.']), F.pisahPendamping(R1[6]));
  cek('pisah pendamping: baris baru bernomor', JSON.stringify(F.pisahPendamping('1. Dr. Eka Putri, S.E., M.M.\n2. Fajar, S.Kom.')) === JSON.stringify(['Dr. Eka Putri, S.E., M.M.', 'Fajar, S.Kom.']));
  cek('pisah pendamping: titik koma dan "dan"', JSON.stringify(F.pisahPendamping('Gita, S.Pd.; Hadi Wijaya, M.Si. dan Indah, S.E.')) === JSON.stringify(['Gita, S.Pd.', 'Hadi Wijaya, M.Si.', 'Indah, S.E.']));
  cek('pisah pendamping: hanya koma (gelar tidak dianggap nama)', JSON.stringify(F.pisahPendamping('Joko Susilo, S.E., M.M., Kartika Sari, S.T.')) === JSON.stringify(['Joko Susilo, S.E., M.M.', 'Kartika Sari, S.T.']));
  cek('pisah pendamping: "-" / "Tidak ada" → kosong', !F.pisahPendamping('-').length && !F.pisahPendamping('Tidak ada').length);
  cek('pisah pendamping: NIDN/email di belakang nama dibuang, nama "Wa Ode" utuh', JSON.stringify(F.pisahPendamping('Wa Ode Sari, S.Pd. (wa.ode@contoh.id); Lukman, NIDN: 0011223344')) === JSON.stringify(['Wa Ode Sari, S.Pd.', 'Lukman']), F.pisahPendamping('Wa Ode Sari, S.Pd. (wa.ode@contoh.id); Lukman, NIDN: 0011223344'));
  cek('NIDN: awalan "Nuptk :" dibuang', F.bersihNidn('Nuptk : 1234567890123456') === '1234567890123456' && F.bersihNidn('NIDN 0011') === '0011');
  cek('halaman "200.0" → 200, "1.200" → 1200', F.halamanDari('200.0') === 200 && F.halamanDari('1.200 halaman') === 1200);
  cek('bidang: ilmu komputer → informatika, akuntansi → keuangan, pendidikan → pendidikan, kosong → null', F.tebakBidang('Ilmu komputer') === 'informatika' && F.tebakBidang('Akuntansi') === 'keuangan' && F.tebakBidang('Pendidikan') === 'pendidikan' && F.tebakBidang('') === null);
  cek('bidang: Manajemen → ekonomi, Hukum → hukum, Keperawatan → kesehatan, tak dikenal → umum', F.tebakBidang('Manajemen') === 'ekonomi' && F.tebakBidang('Ilmu Hukum') === 'hukum' && F.tebakBidang('Keperawatan') === 'kesehatan' && F.bidangDari('Astronomi') === 'umum');
  cek('genre: Romansa, Horor, Komedi romantis, Remaja', F.tebakGenre('Romansa') === 'romansa' && F.tebakGenre('Horor') === 'thriller' && F.tebakGenre('Komedi romantis') === 'komedi_romantis' && F.tebakGenre('Remaja') === 'awal_dewasa');
  cek('jenis: buku ajar, novel, antologi, book chapter', F.jenisDari('Buku ajar') === 'buku_ajar' && F.jenisDari('Novel') === 'novel' && F.jenisDari('Antologi cerpen') === 'antologi' && F.jenisDari('Book chapter') === 'book_chapter');

  // ---- 3. impor baris baru ----
  HW.modalImpor('naskah', '', [KEPALA, R1]);
  cek('pratinjau memuat penulis pendamping dan bidang', modalHtml.includes('Citra Lestari, S.T., M.T.') && modalHtml.includes('Teknik &amp; informatika'));
  await AKSI['impor-jalan'](Object.assign({}, m));
  const p1 = S.proyek[0]; const kamus = U.kamus(); const nama = (p) => p.penulis.map((x) => kamus[x.penulis_id].nama);
  cek('satu proyek, empat penulis (utama + 3 pendamping), semua peran penulis', S.proyek.length === 1 && p1.penulis.length === 4 && p1.penulis.every((x) => x.peran === 'penulis'), nama(p1));
  cek('urutan: penulis utama dulu', nama(p1)[0] === 'Andi Pratama' && nama(p1)[2] === 'Citra Lestari');
  cek('jenis buku ajar, lini akademik, bidang informatika', p1.jenis === 'buku_ajar' && p1.lini === 'akademik' && p1.bidang === 'informatika');
  cek('NIDN/NUPTK penulis utama tanpa awalan', kamus[p1.penulis[0].penulis_id].nidn === '1234567890123456');
  cek('gelar pendamping tersimpan', kamus[p1.penulis[1].penulis_id].gelar_belakang === 'S. Pd., M.T.');
  const isian = Object.fromEntries(p1.formulir.isian);
  cek('isian lain yang terisi disimpan (asal karya, pendanaan, dokumen, status, sumber info)', p1.formulir.isian.length === 5 && isian['Asal karya'] === 'Bahan ajar mata kuliah' && isian['Sumber pendanaan penerbitan'] === 'Dana pribadi' && isian['Status penulisan'] === 'Selesai seluruhnya', p1.formulir.isian.map((x) => x[0]));
  cek('isian tidak menyalin kolom yang sudah dipakai (email, WA, judul)', !('Email Address' in isian) && !('WhatsApp aktif' in isian) && !('Judul naskah' in isian));
  cek('halaman, tautan berkas, kunci baris tersimpan', p1.formulir.halaman === 200 && p1.formulir.berkas === 'https://drive.google.com/open?id=CONTOH1' && !!p1.formulir.kunci);

  // ---- 4. impor ulang (tarikan Apps Script, format waktu lain): tidak menggandakan ----
  const R1b = R1.slice(); R1b[0] = '15/12/2026 13:51:27';
  HW.modalImpor('naskah', '', [KEPALA, R1b]);
  cek('tarikan ulang: 0 baris baru, proyek dikenali "sudah lengkap"', modalHtml.includes('<b>0</b> belum pernah diimpor') && modalHtml.includes('sudah lengkap'));
  await AKSI['impor-jalan'](Object.assign({}, m));
  cek('tidak ada proyek atau penulis ganda', S.proyek.length === 1 && S.penulis.length === 4);

  // ---- 5. proyek lama (impor sebelum v1.22): dilengkapi ----
  const lamaO = PB.penulisBaru({ nama: 'Mira Anggraini', gelar_belakang: 'M.Kom.', email: 'mira@contoh.ac.id', nidn: 'NIDN: 0099887766' }); S.penulis.push(lamaO);
  const lamaP = PB.proyekBaru({ judul: 'Jaringan Komputer Terapan', jenis: 'buku_ajar' }); lamaP.penulis = [{ penulis_id: lamaO.id, peran: 'penulis', porsi: '' }]; lamaP.formulir = { waktu: '2026-12-14 08:00:00', berkas: '' }; lamaP.catatan = []; S.proyek.push(lamaP);
  const R2 = baris({ Timestamp: '2026-12-14 08:00:00', 'Email Address': 'mira@contoh.ac.id', 'Nama lengkap dan gelar': 'Mira Anggraini, M.Kom.', 'NIDN/NIP/NUPTK (khusus dosen dan peneliti)': 'NIDN: 0099887766', 'Penulis pendamping (bila ada)': 'Nama : Nanda Putra, S.T.\nNama : Budi Santoso, S. Pd., M.T.', 'Jenis naskah': 'Buku ajar', 'Bidang ilmu': 'Teknik Informatika', 'Asal karya': 'Hibah', 'Judul naskah': 'Jaringan Komputer Terapan', 'Unggah berkas. Beri nama berkas: JudulSingkat_NamaPenulis.': 'https://drive.google.com/open?id=CONTOH2' });
  // kunci impor lama (pemetaan kolom lama: waktu, email, judul, nama sama dengan sekarang)
  S.set.impor_form.push('naskah::' + ['2026-12-14 08:00:00', 'mira@contoh.ac.id', 'Jaringan Komputer Terapan', 'Mira Anggraini, M.Kom.'].map((x) => x.toLowerCase()).join('|'));
  HW.modalImpor('naskah', '', [KEPALA, R1, R2]);
  cek('pratinjau menawarkan melengkapi proyek lama', modalHtml.includes('Proyek yang sudah ada') && modalHtml.includes('name="lengkapi" value="' + lamaP.id + '"') && modalHtml.includes('Nanda Putra'));
  cek('pratinjau menyebut perubahan bidang', modalHtml.includes('Ekonomi &amp; manajemen → Teknik &amp; informatika'));
  const jumlahPenulis = S.penulis.length;
  await AKSI['impor-jalan'](Object.assign({}, m, { lengkapi: lamaP.id }));
  const k2 = U.kamus();
  cek('proyek lama: dua pendamping ditambah, Budi yang sudah ada dipakai ulang', lamaP.penulis.length === 3 && S.penulis.length === jumlahPenulis + 1 && lamaP.penulis.some((x) => k2[x.penulis_id].nama === 'Budi Santoso'), lamaP.penulis.map((x) => k2[x.penulis_id].nama));
  cek('proyek lama: bidang ekonomi (bawaan) → informatika', lamaP.bidang === 'informatika');
  cek('proyek lama: NIDN mentah dirapikan, tautan berkas dan isian terisi, catatan ditambah', lamaO.nidn === '0099887766' && lamaP.formulir.berkas.endsWith('CONTOH2') && lamaP.formulir.isian.some((x) => x[0] === 'Asal karya') && /Dilengkapi dari formulir/.test(lamaP.catatan.slice(-1)[0].teks));
  cek('proyek baru tidak terimpor ulang', S.proyek.length === 2);
  HW.modalImpor('naskah', '', [KEPALA, R1, R2]);
  await AKSI['impor-jalan'](Object.assign({}, m, { lengkapi: lamaP.id }));
  cek('lengkapi dua kali tidak menggandakan penulis', lamaP.penulis.length === 3);

  // ---- 6. suntingan tidak ditimpa ----
  const lamaQ = PB.proyekBaru({ judul: 'Statistika Dasar', jenis: 'buku_ajar' }); lamaQ.bidang = 'pendidikan'; lamaQ.metadata.sinopsis = 'Sinopsis suntingan.'; lamaQ.penulis = [{ penulis_id: lamaO.id, peran: 'penulis', porsi: '' }]; lamaQ.formulir = { waktu: '2026-12-13 10:00:00', berkas: 'x' }; lamaQ.catatan = []; S.proyek.push(lamaQ);
  const R3 = baris({ Timestamp: '2026-12-13 10:00:00', 'Email Address': 'mira@contoh.ac.id', 'Nama lengkap dan gelar': 'Mira Anggraini, M.Kom.', 'Jenis naskah': 'Buku ajar', 'Bidang ilmu': 'Ilmu komputer', 'Judul naskah': 'Statistika Dasar', 'Sinopsis atau ringkasan isi': 'Sinopsis dari formulir.' });
  S.set.impor_form.push('naskah::' + ['2026-12-13 10:00:00', 'mira@contoh.ac.id', 'Statistika Dasar', 'Mira Anggraini, M.Kom.'].map((x) => x.toLowerCase()).join('|'));
  HW.modalImpor('naskah', '', [KEPALA, R3]); await AKSI['impor-jalan'](Object.assign({}, m, { lengkapi: lamaQ.id }));
  cek('bidang dan sinopsis yang sudah disunting tidak diubah', lamaQ.bidang === 'pendidikan' && lamaQ.metadata.sinopsis === 'Sinopsis suntingan.');
  const lamaR = PB.proyekBaru({ judul: 'Tanpa Centang', jenis: 'buku_ajar' }); lamaR.penulis = [{ penulis_id: lamaO.id, peran: 'penulis', porsi: '' }]; lamaR.formulir = { waktu: '2026-12-12 10:00:00', berkas: '' }; lamaR.catatan = []; S.proyek.push(lamaR);
  const R4 = baris({ Timestamp: '2026-12-12 10:00:00', 'Email Address': 'mira@contoh.ac.id', 'Nama lengkap dan gelar': 'Mira Anggraini, M.Kom.', 'Penulis pendamping (bila ada)': 'Oki, S.T.', 'Bidang ilmu': 'Hukum', 'Judul naskah': 'Tanpa Centang' });
  S.set.impor_form.push('naskah::' + ['2026-12-12 10:00:00', 'mira@contoh.ac.id', 'Tanpa Centang', 'Mira Anggraini, M.Kom.'].map((x) => x.toLowerCase()).join('|'));
  HW.modalImpor('naskah', '', [KEPALA, R4]); await AKSI['impor-jalan'](Object.assign({}, m));
  cek('proyek lama yang tidak dicentang tidak diubah', lamaR.penulis.length === 1 && lamaR.bidang === 'ekonomi');

  // ---- 7. novel dengan nama pena, book chapter ----
  const R5 = baris({ Timestamp: '2026-12-16 09:00:00', 'Email Address': 'penulis.novel@contoh.id', 'Nama lengkap dan gelar': 'Putri Ayu Lestari', 'Nama pena (bila ada)': 'Ayu Senja', 'Jenis naskah': 'Novel', 'Genre': 'Romansa, Drama keluarga', 'Judul naskah': 'Hujan di Kota Contoh', 'Penggunaan AI dalam penyusunan': 'Tidak menggunakan AI' });
  const R6 = baris({ Timestamp: '2026-12-16 10:00:00', 'Email Address': 'editor@contoh.ac.id', 'Nama lengkap dan gelar': 'Dr. Rudi Hakim, S.E., M.M.', 'Penulis pendamping (bila ada)': 'Sinta Dewi, S.E., M.Ak.', 'Jenis naskah': 'Book chapter', 'Bidang ilmu': 'Akuntansi', 'Judul naskah': 'Bunga Rampai Akuntansi Contoh' });
  HW.modalImpor('naskah', '', [KEPALA, R5, R6]); cek('pratinjau menampilkan nama pena', modalHtml.includes('nama pena: Ayu Senja'));
  await AKSI['impor-jalan'](Object.assign({}, m));
  const k3 = U.kamus(); const nov = S.proyek.find((p) => p.judul === 'Hujan di Kota Contoh'); const bc = S.proyek.find((p) => p.jenis === 'book_chapter');
  const pn = k3[nov.penulis[0].penulis_id];
  cek('novel: lini novel, genre romansa, pernyataan AI penulis terisi', nov.lini === 'novel' && nov.genre === 'romansa' && nov.metadata.pernyataan_ai_penulis === 'Tidak menggunakan AI');
  cek('novel: nama penulis = nama pena, nama sesuai KTP = nama lengkap', pn.nama === 'Ayu Senja' && pn.nama_ktp === 'Putri Ayu Lestari' && nov.formulir.nama_pena === 'Ayu Senja');
  cek('book chapter: pengirim dan pendamping sebagai editor, bidang keuangan', bc.penulis.length === 2 && bc.penulis.every((x) => x.peran === 'editor') && bc.bidang === 'keuangan');

  // ---- 8. panel isian di tab Ringkasan ----
  const panel = globalThis.PBHalProyek.panelFormulir(p1);
  cek('panel Isian formulir: pendamping, halaman, asal karya, tautan Drive', panel.includes('Isian formulir kirim naskah') && panel.includes('Citra Lestari') && panel.includes('Perkiraan jumlah halaman') && panel.includes('Bahan ajar mata kuliah'));
  cek('panel kosong untuk proyek tanpa formulir', globalThis.PBHalProyek.panelFormulir(PB.proyekBaru({})) === '');
  console.log(gagal ? `\n${gagal} uji gagal` : '\nSemua uji lulus'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
