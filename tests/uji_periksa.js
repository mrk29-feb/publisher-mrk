// Uji pemeriksa naskah (node tests/uji_periksa.js)
global.window = globalThis;
require('../js/data.js'); require('../js/core.js'); require('../js/kamus.js'); require('../js/periksa.js');
const K = globalThis.PBPeriksa; const kamus = K.siapkanKamus([]);
let gagal = 0; const cek = (nama, kondisi) => { if (!kondisi) { gagal++; console.log('GAGAL:', nama); } else console.log('ok  ', nama); };
['mempermainkan', 'perekonomian', 'menganalisis', 'pembelajaran', 'keberlanjutan', 'diterapkan', 'menyusun', 'pengukuran', 'memengaruhi', 'kata-kata', 'bermain-main', 'perusahaannya', 'dilakukannya', 'ketersediaan', 'penyelenggaraan', 'berdasarkan', 'mempertimbangkan', 'pertumbuhan', 'mengoptimalkan', 'penelitian'].forEach((w) => cek('dikenal ' + w, K.dikenal(w, kamus)));
['pertumbuahn', 'kebijkan'].forEach((w) => cek('tidak dikenal ' + w, !K.dikenal(w, kamus)));
const s = K.sitasiDari('Menurut Porter (1985) dan Kotler et al. (2016), strategi penting (Barney, 1991; Teece & Pisano, 1997, hlm. 5). Lihat Tabel 1.2.');
cek('sitasi 4', s.length === 4); cek('nama naratif Porter', s.some((x) => x.nama === 'Porter')); console.log(s);
const e = K.entriPustaka('Kotler, P., & Keller, K. L. (2016). Marketing management. Pearson.'); cek('entri kotler 2016', e.nama === 'Kotler' && e.tahun === '2016');
const e2 = K.entriPustaka('Badan Pusat Statistik. (2020). Statistik Indonesia. BPS.'); cek('entri BPS', e2.nama === 'Badan Pusat Statistik' && e2.tahun === '2020');
const R = (x) => [{ x }];
const str = { depan: [], bab: [{ judul: 'Pendahuluan', blok: [
  { t: 'p', runs: R('Analisa ini dilakukan dikantor dengan  spasi ganda , dan dan  hasilnya di gunakan oleh perusahan (Barney, 1991). Menurut Porter (1985) kebijkan itu penting.') },
  { t: 'p', runs: [{ x: 'Istilah ' }, { x: 'competitive advantage', i: 1 }, { x: ' dipakai. Lihat Tabel 1.2 dan Gambar 1.1.' }] },
  { t: 'p', runs: R('Perusahaan besar dan perusahaan kecil sama-sama perusahaan yang diteliti.') }, { t: 'caption', runs: R('Tabel 1.1 Data responden') }, { t: 'tabel', baris: [[{ paragraf: [R('A')] }]] }
] }], belakang: [{ jenis: 'pustaka', judul: 'Daftar Pustaka', blok: [{ t: 'pustaka', runs: R('Barney, J. (1991). Firm resources. Journal of Management.') }, { t: 'pustaka', runs: R('Ansoff, H. I. (1965). Corporate strategy. McGraw-Hill.') }] }] };
K.periksa(str, { akademik: true }).then((h) => {
  const kode = h.kelompok.map((k) => k.kode); console.log(kode.join(', '));
  ['tidak_baku', 'kata_depan', 'awalan_di', 'kata_ganda', 'spasi_ganda', 'spasi_tanda', 'ejaan', 'sitasi_hilang', 'pustaka_tak_dikutip', 'rujukan_hilang'].forEach((k) => cek('temuan ' + k, kode.includes(k)));
  const ej = h.kelompok.find((k) => k.kode === 'ejaan'); console.log('ejaan:', ej && ej.item.map((x) => x.kata));
  cek('competitive (miring) tidak dilaporkan', !(ej && ej.item.some((x) => x.kata === 'competitive')));
  const mi = h.kelompok.find((k) => k.kode === 'mirip'); console.log('mirip:', mi && mi.item.map((x) => x.kata + '->' + x.saran)); cek('perusahan dilaporkan mirip', !!(mi && mi.item.some((x) => x.kata === 'perusahan')));
  cek('Barney tidak dilaporkan', !(ej && ej.item.some((x) => x.kata === 'barney')));
  console.log(gagal ? `\n${gagal} GAGAL` : '\nSEMUA LULUS'); process.exit(gagal ? 1 : 0);
});
