// Uji v1.25: aturan proofreading yang dulu salah tangkap + perbaikan otomatis baru (node tests/uji_perbaikan_v125.js)
global.window = globalThis;
require('../js/data.js'); require('../js/core.js'); require('../js/kamus.js'); require('../js/docx.js'); require('../js/periksa.js');
const K = globalThis.PBPeriksa; const DX = globalThis.PBDocx;
let gagal = 0; const cek = (nama, kondisi) => { if (!kondisi) { gagal++; console.log('GAGAL:', nama); } else console.log('ok  ', nama); };
const R = (x) => [{ x }]; const teks = (b) => DX.teks(b.runs);

// 1. huruf kecil di awal kalimat: opsi pilihan ganda, singkatan, isi kurung, sambungan paragraf tidak ditandai
cek('opsi a. tidak ditandai', K.awalKecil('a. menyimpan data di satu server pusat').length === 0);
cek('opsi 1) tidak ditandai', K.awalKecil('1) sistem terpusat').length === 0);
cek('sesudah dkk. tidak ditandai', K.awalKecil('Menurut Grech dkk. sistem ini aman.').length === 0);
cek('sesudah et al. tidak ditandai', K.awalKecil('Camilleri et al. menyebut hal itu.').length === 0);
cek('sesudah No. tidak ditandai', K.awalKecil('Lihat No. lima di daftar.').length === 0);
cek('di dalam kurung tidak ditandai', K.awalKecil('Data (lihat hlm. 4. bagian akhir) dipakai.').length === 0);
cek('sambungan paragraf tidak ditandai', K.awalKecil('dan hasilnya dicatat.', 'Sistem ini menyimpan data').length === 0);
cek('sesudah tanda kutip penutup tidak ditandai', K.awalKecil('Pertanyaan “apakah memakai blockchain?” kurang penting.').length === 0);
const ak = K.awalKecil('Data disimpan. sistem lalu memeriksa.'); cek('awal kalimat sungguhan ditandai', ak.length === 1 && ak[0] === 15);
cek('awal paragraf sungguhan ditandai', K.awalKecil('blockchain mencatat transaksi.', 'Paragraf sebelumnya selesai.')[0] === 0);

// 2. kata depan: "keluar" kata kerja baku bukan kata depan
cek('"keluar" tidak ditandai', K.cocokKataDepan('Ijazah keluar setelah sidang.', {}).length === 0);
cek('"keluar negeri" ditandai', K.cocokKataDepan('Ia belajar keluar negeri.', {}).length === 1);
cek('"dikantor" ditandai', K.cocokKataDepan('Rapat dikantor.', {})[0].ganti === 'di kantor');
const kamus = K.siapkanKamus([]);
cek('"di pendidikan" bukan awalan di-', K.cocokAwalanDi('Teknologi di pendidikan tinggi.', kamus).length === 0);
cek('"di gunakan" awalan di-', (K.cocokAwalanDi('Data ini di gunakan peneliti.', kamus)[0] || {}).ganti === 'digunakan');

// 3. sitasi: judul berisi "and" bukan dua penulis
const penulis = new Set(['grech', 'garrett-jones']);
cek('"(Education and Information Technologies, 2024)" tidak dihitung "dan"', !K.pindaiSitasi('Lihat (Education and Information Technologies, 2024).', penulis).some((x) => x.jenis === 'dan'));
cek('"(Grech and Miao, 2022)" dihitung', K.pindaiSitasi('Lihat (Grech and Miao, 2022).', penulis).some((x) => x.jenis === 'dan'));

// 4. nama penulis gaya APA
cek('nama lengkap → APA', K.namaAPA('Anju de Alwis, Anup Shrestha, Tapan Sarker') === 'de Alwis, A., Shrestha, A., & Sarker, T.');
cek('nama bertanda hubung', K.namaAPA('Diana-Cezara Toader') === 'Toader, D.-C.');
cek('nama Vietnam', K.namaAPA('Mong-Thy Nguyen Thi, Thu Nguyen') === 'Nguyen Thi, M.-T., & Nguyen, T.');
cek('sudah APA dibiarkan', K.namaAPA('Grech, A., Balaji, V., & Miao, F.') === null);
cek('lembaga dibiarkan', K.namaAPA('Badan Nasional Sertifikasi Profesi') === null);
cek('nama tunggal dibiarkan', K.namaAPA('Agariadne Dwinggo Samala, Usmeldi, Taali') === null);
cek('catatan dalam kurung dibiarkan', K.namaAPA('A. J. Xu, B. M. Wang (nama depan hanya inisial)') === null);
cek('judul kelompok pustaka dikenali', K.judulPustaka('Buku dan laporan utama (open access)') && !K.judulPustaka('Grech, A. (2022). Education and Blockchain. UNESCO.'));

// 5. rencana perbaikan pada naskah kecil (blok model yang sama dipakai, supaya bisa dikembalikan)
const blok = [
  { t: 'h2', runs: R('Pendahuluan') },
  { t: 'p', runs: R('Sertifikat disimpan dikantor pusat. data lalu di gunakan bersama (Grech, 2022; Garrett-Jones 2022; Ehlers, 2024).') },
  { t: 'p', runs: R('a. menyimpan data di satu server pusat') },
];
const pustaka = [
  { t: 'h2', runs: R('Buku dan laporan utama') },
  { t: 'p', runs: R('Zawacki-Richter, O., & Jung, I. (2023). Handbook of open education. Springer.') },
  { t: 'p', runs: R('Grech, A., & Miao, F. (2022). Education and blockchain. UNESCO.') },
  { t: 'h2', runs: R('Artikel jurnal') },
  { t: 'p', runs: R('Tapan Sarker, Anup Shrestha (2025). Exploring governance. Journal of Education, 3(1), 1–9.') },
  { t: 'p', runs: R('Ehlers, U. 2024. Creating the university. Springer.') },
  { t: 'p', runs: R('Anju de Alwis (2025). Blockchain in schools. Computers, 5(2), 10–20.') },
];
const str = { depan: [], bab: [{ judul: 'Pendahuluan', blok }], belakang: [{ jenis: 'pustaka', judul: 'Daftar Pustaka', blok: pustaka }] };
const RP = K.rencanaPerbaikan(str, { kamus: [] }); const per = RP.per;
cek('rencana kata depan', per.kata_depan === 1);
cek('rencana awalan di-', per.awalan_di === 1);
cek('rencana kapital hanya awal kalimat sungguhan', per.kapital === 1 && RP.item.find((x) => x.kode === 'kapital').ganti === 'D');
cek('rencana sitasi: koma sebelum tahun diseragamkan', per.sitasi_format === 1 && RP.item.find((x) => x.kode === 'sitasi_format').ganti === ', ');
const RPu = K.rencanaPustaka(str, {});
cek('rencana nama penulis APA', RPu.per.pustaka_nama === 2);
cek('rencana tahun dalam kurung', RPu.per.pustaka_tahun === 1);
cek('judul kelompok tidak diberi titik', !RPu.item.some((x) => /Buku dan laporan|Artikel jurnal/.test(teks({ runs: x.runs }))));
const R2 = { item: RP.item.concat(RPu.item) }; K.terapkanPerbaikan(R2);
cek('teks sesudah perbaikan', teks(blok[1]) === 'Sertifikat disimpan di kantor pusat. Data lalu digunakan bersama (Grech, 2022; Garrett-Jones, 2022; Ehlers, 2024).');
cek('opsi pilihan ganda tidak diubah', teks(blok[2]) === 'a. menyimpan data di satu server pusat');
cek('nama APA diterapkan', teks(pustaka[4]) === 'Sarker, T., & Shrestha, A. (2025). Exploring governance. Journal of Education, 3(1), 1–9.');
cek('tahun APA diterapkan', /^Ehlers, U\. \(2024\)\. Creating/.test(teks(pustaka[5])));
const U = K.rencanaUrutPustaka(str, {});
cek('urut per kelompok (judul kelompok memisahkan)', U.length === 2 && U.every((u) => u.blok.length === u.urut.length));
const urut1 = U.find((u) => u.blok.includes(pustaka[1])); cek('kelompok buku: Grech sebelum Zawacki-Richter', urut1 && urut1.urut[0] === pustaka[2]);
const urut2 = U.find((u) => u.blok.includes(pustaka[4])); cek('kelompok artikel: de Alwis, Ehlers, Sarker', urut2 && urut2.urut.map((b) => teks(b).slice(0, 4)).join('|') === 'de A|Ehle|Sark');

// 6. kemungkinan salah ketik: kata berimbuhan yang dikenal bukan salah ketik, huruf ganda yang hilang tetap ditandai
(async () => {
  const kal = (w) => `Penelitian tentang ${w} dilakukan berulang kali.`;
  const b2 = []; for (let i = 0; i < 4; i++) b2.push({ t: 'p', runs: R(kal('bahaya sistem perusahaan')) }); b2.push({ t: 'p', runs: R('Mahasiswa berbahasa daerah dan perusahan kecil.') });
  const h = await K.periksa({ depan: [], bab: [{ judul: 'Uji', blok: b2 }], belakang: [] }, { akademik: false });
  const mi = h.kelompok.find((k) => k.kode === 'mirip'); const kata = mi ? mi.item.map((x) => x.kata) : [];
  cek('"perusahan" tetap ditandai', kata.includes('perusahan'));
  cek('"berbahasa" tidak ditandai', !kata.includes('berbahasa'));
  console.log(gagal ? `\n${gagal} GAGAL` : '\nSEMUA LULUS'); process.exit(gagal ? 1 : 0);
})();
