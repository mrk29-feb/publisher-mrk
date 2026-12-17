// Uji v1.26 tanpa browser (node tests/uji_tema_sampul_v126.js):
// warna dan motif sampul mengikuti tema naskah (dihitung dari seluruh naskah, judul berbobot lebih besar),
// emas hanya pada tema yang cocok, tiga palet usulan tetap berbeda, dan prompt Gemini memakai warna tema.
global.window = globalThis; globalThis.addEventListener = () => {};
global.document = { addEventListener: () => {}, querySelector: () => null };
require('../js/data.js'); require('../js/core.js'); require('../js/sampul.js'); require('../js/saran.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, R = globalThis.PBSaran, SP = globalThis.PBSampul;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
const ulang = (t, n) => Array(n).fill(t).join(' ');
const K = (judul, bab, isi, o) => { o = o || {}; const p = PB.proyekBaru({ id: 'x', judul, jenis: o.novel ? 'novel' : 'buku_ajar', penulis: [] }); if (o.novel) { p.lini = 'novel'; p.genre = o.genre || ''; } p.bidang = o.bidang || 'ekonomi';
  return { p, novel: !!o.novel, bab: bab.map((j) => ({ judul: j, paragraf: [isi], sub: [], abstrak: '' })), pengantar: '', semua: ulang(isi, 40), kata_kunci: [], ada_naskah: true }; };
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const EMAS = (h) => ['#c8a24a', '#c9a227', '#d4a84b', '#d9b46b', '#b08d57', '#d1a050', '#e3c27a'].some((e) => { const a = rgb(h), b = rgb(e); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 30; }); // tembaga dan jingga hangat bukan emas
const NAVY_EMAS = (pal) => pal[0] === '#1f3a5f' || pal[0] === '#14284a';
const isiUmum = 'Bab ini membahas konsep dasar, tujuan pembelajaran, dan contoh penerapan di Indonesia dengan data yang mudah dipahami.';

const kasus = [
  ['Ekonomi Kelautan: Perikanan dan Pelabuhan Pesisir', ['Potensi laut Indonesia', 'Nelayan dan perikanan tangkap', 'Pelabuhan dan logistik maritim'], 'kelautan', false],
  ['Teknologi Blockchain untuk Sistem Pembayaran Digital', ['Dasar blockchain', 'Kripto dan dompet digital', 'Keamanan transaksi'], 'fintech', false],
  ['Akuntansi Perpajakan: PPh Badan dan PPN', ['Wajib pajak badan', 'Laporan keuangan fiskal', 'Coretax'], 'akuntansi', false],
  ['Transisi Energi Terbarukan di Kalimantan Timur', ['Pembangkit listrik tenaga surya', 'Energi dan batu bara', 'Kebijakan transisi energi'], 'energi', false],
  ['Tata Kelola Pertambangan Nikel dan Reklamasi', ['Pertambangan mineral', 'Smelter nikel', 'Reklamasi lahan bekas tambang'], 'tambang', false],
  ['Perencanaan Perkotaan dan Infrastruktur Ibu Kota Nusantara', ['Tata ruang', 'Transportasi perkotaan', 'Smart city'], 'kota', false],
  ['Ketahanan Pangan dan Agribisnis Padi', ['Pertanian padi', 'Petani dan sawah', 'Ketahanan pangan'], 'pangan', true],
  ['Gizi dan Stunting: Pendekatan Kesehatan Masyarakat', ['Epidemiologi stunting', 'Posyandu dan puskesmas', 'Sanitasi dan air bersih'], 'kesmas', false],
  ['Hukum Pidana dan Peradilan di Indonesia', ['Asas hukum pidana', 'Undang-undang', 'Pengadilan'], 'hukum', true],
  ['Pariwisata Berkelanjutan dan Ekowisata', ['Destinasi wisata', 'Wisatawan dan homestay', 'Ekowisata desa'], 'pariwisata', false],
  ['Manajemen Keuangan Syariah', ['Prinsip syariah', 'Zakat dan wakaf', 'Akad mudharabah dan murabahah'], 'syariah', true],
  ['Manajemen Investasi dan Pasar Modal', ['Saham dan obligasi', 'Portofolio', 'Reksa dana'], 'keuangan', true]
];
kasus.forEach(([judul, bab, harap, emasBoleh]) => {
  const k = K(judul, bab, isiUmum); const t = R.skorTema(k); const pt = R.paletTema(k);
  cek(`"${judul}": tema teratas ${harap}`, t[0] && t[0].id === harap, t.slice(0, 3).map((x) => `${x.id}:${x.skor}`).join(' '));
  if (!emasBoleh) cek(`"${judul}": palet bawaan tanpa navy-emas dan tanpa emas`, pt && !NAVY_EMAS(pt.palet) && !pt.palet.slice(0, 2).some(EMAS), pt && pt.palet);
  const a = R.artwork(k, { id: 'akademik' }); const latar = a.map((x) => x.palet[0]);
  cek(`"${judul}": tiga palet artwork berbeda, pertama dari tema`, new Set(latar).size === 3 && a[0].palet[0] === pt.palet[0], latar);
});
// frekuensi di seluruh naskah menentukan: judul umum, isi didominasi topik laut
{ const k = K('Pengantar Ekonomi Regional', ['Bab satu', 'Bab dua'], 'Nelayan di pesisir dan pelabuhan menjadi tulang punggung ekonomi laut. Perikanan tangkap dan kapal nelayan.');
  const t = R.skorTema(k); cek('isi naskah ikut dihitung (laut mengalahkan judul umum)', t[0].id === 'kelautan', t.slice(0, 3).map((x) => `${x.id}:${x.skor}`).join(' ')); }
// novel: genre + isi
{ const k = K('Surat Hujan di Toko Buku', ['Gerimis pertama', 'Payung biru'], 'Hujan turun lagi. Ia rindu dan kangen pada surat itu, cinta yang belum selesai. Gerimis membasahi payung.', { novel: true, genre: 'romansa' });
  const t = R.skorTema(k); cek('novel romansa + hujan: dua tema teratas', ['romansa', 'hujan'].includes(t[0].id) && ['romansa', 'hujan'].includes(t[1].id), t.slice(0, 3).map((x) => `${x.id}:${x.skor}`).join(' '));
  const a = R.artwork(k, { id: 'novel' }); cek('novel: suasana dari tema', a[0].suasana === t[0].suasana && new Set(a.map((x) => x.palet[0])).size === 3); }
{ const k = K('Alamat yang Salah di Blok C', ['Salah kirim', 'Tetangga baru'], 'Mereka tertawa terbahak, konyol sekali. Kos di kota itu, kantor dan kafe.', { novel: true, genre: 'komedi_romantis' });
  cek('novel komedi romantis: komedi teratas', R.skorTema(k)[0].id === 'komedi', R.skorTema(k).slice(0, 3).map((x) => `${x.id}:${x.skor}`).join(' ')); }
// tanpa tema yang cocok: tidak ada palet tema, palet bidang tetap
{ const k = K('Pengantar', ['Bab satu'], 'Teks netral tanpa kata pemicu apa pun di sini.'); cek('tanpa tema: paletTema null', R.paletTema(k) === null); }

// palet bawaan sampul: tema dipakai bila belum ada artwork/palet pilihan; proyek lama dengan artwork tidak berubah
const lini = D.LINI ? (Array.isArray(D.LINI) ? D.LINI.find((l) => l.id === 'akademik') : D.LINI.akademik) : null;
const linik = lini || { id: 'akademik', nama: 'Akademik', ukuran: { tinggi_mm: 250, lebar_mm: 176 }, sampul: { warna: '#1f3a5f', warna2: '#c8a24a' } };
const kL = K(kasus[0][0], kasus[0][1], isiUmum); const ptL = R.paletTema(kL);
const p1 = PB.proyekBaru({ id: 'p1', judul: kasus[0][0], jenis: 'buku_ajar', penulis: [] }); p1.bidang = 'ekonomi'; p1.sampul.palet_tema = ptL; p1.sampul.palet_tema_pakai = true;
cek('palet bawaan = palet tema naskah', SP.palet(p1, linik)[0] === ptL.palet[0]);
{ const dp = SP.daftarPalet(p1, linik); cek('"Palet lain" diawali palet tema, lalu palet lain yang berbeda', dp[0].palet[0] === ptL.palet[0] && dp.length >= 8 && dp.filter((d) => d.suasana === 'Tema naskah').length >= 2, dp.slice(0, 4).map((d) => d.nama)); }
const p2 = PB.proyekBaru({ id: 'p2', judul: 'Lama', jenis: 'buku_ajar', penulis: [] }); p2.bidang = 'ekonomi'; p2.sampul.palet_tema = ptL; p2.sampul.palet_tema_pakai = false; p2.sampul.gambar = 'data:x';
cek('proyek lama dengan artwork: palet bidang tetap', SP.palet(p2, linik)[0] === D.BIDANG.find((b) => b.id === 'ekonomi').palet[0]);
p1.sampul.palet = ['#111111', '#222222', '#eeeeee', '#888888']; cek('palet pilihan pengguna tetap menang', SP.palet(p1, linik)[0] === '#111111'); p1.sampul.palet = null;
// prompt Gemini memakai warna tema dan motif tema
const pr = SP.prompt(p1, { lini: linik }, {});
cek('prompt memuat warna tema', pr.includes(ptL.palet[0]) && pr.includes(ptL.palet[1]) && !pr.includes('#c8a24a'), pr);
cek('prompt menyebut tema dan larangan navy-emas', /Tema yang paling menonjol di naskah: .*kelautan/.test(pr) && /jangan menggantinya dengan kombinasi biru tua dan emas/.test(pr));
cek('prompt memakai motif tema bila motif belum dipilih', pr.includes(ptL.motif));

console.log(gagal ? `\n${gagal} UJI GAGAL` : '\nSemua uji lulus'); process.exit(gagal ? 1 : 0);
