// Uji rapikan penomoran tabel/gambar (node tests/uji_penomoran.js)
global.window = globalThis;
require('../js/data.js'); require('../js/core.js'); require('../js/kamus.js'); require('../js/periksa.js');
const K = globalThis.PBPeriksa;
let gagal = 0; const cek = (nama, kondisi) => { if (!kondisi) { gagal++; console.log('GAGAL:', nama); } else console.log('ok  ', nama); };
const R = (x) => [{ x }]; const teks = (runs) => runs.map((r) => r.x).join('');
const bab1 = [
  { t: 'p', runs: R('Data pada Tabel 1 menunjukkan hal ini, lihat juga Gambar 1.') },
  { t: 'caption', runs: [{ x: 'Tabel 1', b: 1 }, { x: ' Data responden' }] }, { t: 'tabel', baris: [[{ paragraf: [R('Sumber: Gambar 1')] }]] },
  { t: 'caption', runs: R('Gambar 1. Kerangka pikir') },
];
const bab2 = [
  { t: 'p', runs: [{ x: 'Seperti Tab' }, { x: 'el 1', i: 1 }, { x: ' dan Grafik 2, serta Tabel 3 pada Bab 1 dan Tabel 1 dan 2.' }] },
  { t: 'caption', runs: R('Tabel 1 Hasil uji') }, { t: 'caption', runs: R('Tabel 2 Hasil lanjutan') },
  { t: 'caption', runs: R('Gambar 1 Alur') }, { t: 'caption', runs: R('Grafik 2 Tren') },
  { t: 'p', runs: R('Tabel 9 tidak ada. Tabel 2.2 sudah memakai nomor baru.') },
];
const str = { depan: [], bab: [{ judul: 'Satu', blok: bab1 }, { judul: 'Dua', blok: bab2 }], belakang: [] };
K.periksa(str, { akademik: true }).then((h) => {
  const k = h.kelompok.find((x) => x.kode === 'nomor_tanpa_bab');
  cek('peringatan nomor tanpa bab', !!k && k.jumlah === 6);
  cek('saran Tabel 2.1', k.item.some((x) => x.kata === 'Tabel 1' && x.saran === 'Tabel 2.1' && x.lokasi === 'Bab 2'));
  cek('saran Grafik 2.2', k.item.some((x) => x.kata === 'Grafik 2' && x.saran === 'Grafik 2.2'));
  return K.periksa(str, { akademik: true, book_chapter: true });
}).then((h) => {
  cek('book chapter tidak ditandai', !h.kelompok.some((x) => x.kode === 'nomor_tanpa_bab'));
  const rc = K.rencanaPenomoran([{ lokasi: 'Bab 1', nomor: 1, blok: bab1 }, { lokasi: 'Bab 2', nomor: 2, blok: bab2 }]);
  console.log(rc.keterangan.map((x) => `${x.lokasi} ${x.label} ${x.lama}->${x.baru}`), rc.rujukan.map((x) => `${x.lokasi} ${x.kata}->${x.baru}`), rc.cek.map((x) => `${x.lokasi} ${x.kata}: ${x.alasan}`));
  cek('6 keterangan diubah', rc.keterangan.length === 6);
  cek('rujukan dalam tabel ikut', rc.rujukan.some((x) => x.sel && x.kata === 'Gambar 1'));
  cek('rujukan lintas run', rc.rujukan.some((x) => x.lokasi === 'Bab 2' && x.kata === 'Tabel 1'));
  cek('bab lain dicek manual', rc.cek.some((x) => x.kata === 'Tabel 3'));
  cek('deret dicek manual', rc.cek.some((x) => x.kata === 'Tabel 1' && /berderet/.test(x.alasan)));
  cek('tidak ditemukan dicek manual', rc.cek.some((x) => x.kata === 'Tabel 9'));
  cek('nomor baru tidak dicek', !rc.cek.some((x) => x.kata === 'Tabel 2.2'));
  const n = K.terapkanPenomoran(rc);
  cek('jumlah diterapkan', n === rc.keterangan.length + rc.rujukan.length);
  cek('keterangan bab 2', teks(bab2[1].runs) === 'Tabel 2.1 Hasil uji' && teks(bab2[4].runs) === 'Grafik 2.2 Tren');
  cek('format tebal tetap', bab1[1].runs[0].x === 'Tabel 1.1' && bab1[1].runs[0].b === 1);
  cek('rujukan bab 2', teks(bab2[0].runs) === 'Seperti Tabel 2.1 dan Grafik 2.2, serta Tabel 3 pada Bab 1 dan Tabel 1 dan 2.');
  cek('rujukan bab 1', teks(bab1[0].runs) === 'Data pada Tabel 1.1 menunjukkan hal ini, lihat juga Gambar 1.1.');
  cek('sel tabel', teks(bab1[2].baris[0][0].paragraf[0]) === 'Sumber: Gambar 1.1');
  const lagi = K.rencanaPenomoran([{ lokasi: 'Bab 1', nomor: 1, blok: bab1 }, { lokasi: 'Bab 2', nomor: 2, blok: bab2 }]);
  cek('kedua kali tidak ada perubahan', !lagi.keterangan.length && !lagi.rujukan.length);
  const bc = [{ t: 'caption', runs: R('Tabel 1.1 Satu') }, { t: 'caption', runs: R('Tabel 1.3 Dua') }, { t: 'p', runs: R('Lihat Tabel 1.3.') }];
  const r2 = K.rencanaPenomoran([{ lokasi: 'Bab 1', nomor: null, blok: bc }]); K.terapkanPenomoran(r2);
  cek('book chapter berurutan tanpa nomor bab', teks(bc[0].runs) === 'Tabel 1 Satu' && teks(bc[1].runs) === 'Tabel 2 Dua' && teks(bc[2].runs) === 'Lihat Tabel 2.');
  console.log(gagal ? `\n${gagal} GAGAL` : '\nSEMUA LULUS'); process.exit(gagal ? 1 : 0);
});
