// Uji v1.25 tanpa browser (node tests/uji_otomatis_v125.js): perbaikan otomatis sebelum layout lewat dasbor (HP.perbaikanOtomatis),
// sekali per versi naskah, termasuk urut abjad daftar pustaka, lalu "Kembalikan perbaikan terakhir" memulihkan teks dan urutan.
global.window = globalThis; globalThis.addEventListener = () => {};
global.document = { addEventListener: () => {}, querySelector: () => null };
require('../js/data.js'); require('../js/core.js'); require('../js/kamus.js'); require('../js/periksa.js'); require('../js/docx.js'); require('../js/tata.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, T = globalThis.PBTata, DX = globalThis.PBDocx;
const set = { profil: Object.assign({}, D.PROFIL_BAWAAN || {}), lini: D.LINI_BAWAAN, kamus: [] };
globalThis.PBS = { set, penulis: [], proyek: [], keu: [], tmp: {} };
const AKSI = {};
globalThis.PBU = { esc: (x) => String(x == null ? '' : x), kamus: () => ({}), toast: () => {}, f: {}, simpanProyek: async () => {}, renderTetap: () => {}, konfirmasi: () => true, sibuk: async (t, fn) => fn() };
globalThis.PBHal = {}; globalThis.PBAksi = AKSI; globalThis.PBUnggah = {};
require('../js/hal-proyek.js');
const HP = globalThis.PBHalProyek; const U = globalThis.PBU;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
const P = (t, x) => Object.assign({ t: 'p', runs: [{ x: t }] }, x || {});
const model = { gambar: {}, catatan: {}, blok: [
  { t: 'h1', runs: [{ x: 'Bab 1 Pendahuluan' }] },
  P('Sertifikat disimpan dikantor pusat. data lalu di gunakan bersama (Grech, 2022).'),
  P('Pilih jawaban yang benar.'), P('a. menyimpan data di satu server pusat'),
  { t: 'h1', runs: [{ x: 'Daftar Pustaka' }] },
  P('Zawacki-Richter, O., & Jung, I. (2023). Handbook of open education. Springer.'),
  P('Tapan Sarker, Anup Shrestha (2025). Exploring governance. Journal of Education, 3(1), 1–9.'),
  P('Grech, A., & Miao, F. (2022). Education and blockchain. UNESCO.'),
] };
(async () => {
  const p = PB.proyekBaru({ id: 'uji', judul: 'Uji Otomatis', jenis: 'buku_ajar', lini: 'akademik' }); p.naskah = { model, diunggah: '2026-12-16T01:00:00Z' };
  globalThis.PBS.pk = p; U.buku = (x) => T.susunBuku(x, set, {});
  const salin = JSON.stringify(model.blok);
  const n = await HP.perbaikanOtomatis(p);
  const tk = (b) => DX.teks(b.runs);
  cek('perbaikan otomatis diterapkan', n > 0, n);
  cek('kata depan, awalan di-, kapital', tk(model.blok[1]) === 'Sertifikat disimpan di kantor pusat. Data lalu digunakan bersama (Grech, 2022).', tk(model.blok[1]));
  cek('opsi pilihan ganda tetap', tk(model.blok[3]) === 'a. menyimpan data di satu server pusat');
  const daftar = model.blok.slice(5).map(tk);
  cek('pustaka urut abjad dan nama APA', /^Grech/.test(daftar[0]) && /^Sarker, T\., & Shrestha, A\. \(2025\)/.test(daftar[1]) && /^Zawacki/.test(daftar[2]), daftar.join(' | '));
  const r = p.perbaikan.riwayat[0];
  cek('riwayat mencatat log dan urutan', r.otomatis && r.log.length >= 4 && r.urut.length === 1 && r.per.pustaka_urut === 1, JSON.stringify(r.per));
  cek('tidak diterapkan dua kali untuk naskah yang sama', (await HP.perbaikanOtomatis(p)) === 0);
  await AKSI['perbaikan-batal']();
  cek('kembalikan memulihkan teks dan urutan', JSON.stringify(model.blok) === salin);
  cek('sesudah dikembalikan tidak diterapkan lagi otomatis', (await HP.perbaikanOtomatis(p)) === 0 && JSON.stringify(model.blok) === salin);
  p.naskah.diunggah = '2026-12-16T02:00:00Z';
  cek('naskah diunggah ulang: diterapkan lagi', (await HP.perbaikanOtomatis(p)) > 0);
  // satu klik "Ganti" untuk kemungkinan salah ketik
  model.blok.push(P('Perusahan itu bekerja sama dengan perusahan lain.'));
  await AKSI['mirip-ganti']({ dataset: { kata: 'perusahan', saran: 'perusahaan' } });
  cek('Ganti mengganti kata utuh, huruf besar mengikuti', tk(model.blok[model.blok.length - 1]) === 'Perusahaan itu bekerja sama dengan perusahaan lain.');
  await AKSI['perbaikan-batal']();
  cek('Ganti bisa dikembalikan', tk(model.blok[model.blok.length - 1]) === 'Perusahan itu bekerja sama dengan perusahan lain.');
  console.log(gagal ? `\n${gagal} GAGAL` : '\nSEMUA LULUS'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
