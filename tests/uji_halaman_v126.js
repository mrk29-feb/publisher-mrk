// Uji v1.26 tanpa browser (node tests/uji_halaman_v126.js):
// jumlah halaman untuk tagihan diambil dari halaman yang disimpan Word di berkas naskah (docProps/app.xml),
// atau perkiraan dari jumlah kata; jumlah halaman hasil layout tidak lagi mengubah harga.
global.window = globalThis; globalThis.addEventListener = () => {};
global.document = { addEventListener: () => {}, querySelector: () => null };
const { execSync } = require('child_process'); const path = require('path');
require('../js/data.js'); require('../js/core.js'); require('../js/bisnis.js'); require('../js/layanan.js'); require('../js/docx.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, L = globalThis.PBLayanan, B = globalThis.PBBisnis, DX = globalThis.PBDocx;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };

// app.xml dari Word, LibreOffice, dan berkas tanpa Pages
cek('Word: <Pages> dibaca', DX.infoApp('<Properties><Template>Normal.dotm</Template><TotalTime>3</TotalTime><Pages>238</Pages><Words>61234</Words><Application>Microsoft Office Word</Application></Properties>').halaman_word === 238);
cek('LibreOffice (prefiks) dibaca', DX.infoApp('<ep:Properties><ep:Pages>17</ep:Pages><ep:Application>LibreOffice/7.6</ep:Application></ep:Properties>').halaman_word === 17);
cek('tanpa <Pages>: kosong', !DX.infoApp('<Properties><Application>Google Docs</Application></Properties>').halaman_word && !DX.infoApp(null).halaman_word);
const app = execSync(`unzip -p ${path.join(__dirname, 'fixture', 'buku-akademik.docx')} docProps/app.xml`).toString();
cek('fixture docx: angka Pages terbaca', DX.infoApp(app).halaman_word === 1);

const set = { layanan: L.siapkan(null), harga: { items: PB.salin(D.HARGA_BAWAAN), riwayat: [] } }; L.sinkronHarga(set);
const it = set.layanan.items.find((x) => x.id === 'terbit_akademik');
const proyek = (statistik, lain) => { const p = PB.proyekBaru({ id: 'x' + Math.random(), judul: 'Uji', jenis: 'buku_ajar', penulis: [] }); p.layanan = { id: 'terbit_akademik' }; p.naskah = { nama_file: 'naskah.docx', model: { statistik } }; return Object.assign(p, lain || {}); };
const tambah = (u) => u.baris.find((b) => /_t$/.test(b.item_id));

// 1. dari file Word
let p = proyek({ kata: 60000, halaman_word: 238 }); let h = B.halamanNaskah(p);
cek('sumber Word', h.hal === 238 && h.sumber === 'word' && /file Word/.test(h.label), h);
let u = B.usulanLayanan(p, set); cek('238 halaman: 1 × tambahan 50 halaman', tambah(u) && tambah(u).qty === 1 && /Naskah 238 halaman, dari file Word naskah/.test(tambah(u).catatan), tambah(u));
// 2. layout tidak mengubah harga
p.layout = { halaman_total: 412 }; const u2 = B.usulanLayanan(p, set);
cek('jumlah halaman layout tidak mengubah tagihan', B.total(u2) === B.total(u) && tambah(u2).qty === 1);
// 3. perkiraan dari jumlah kata (tanpa Pages, mis. Google Docs)
p = proyek({ kata: 84000 }); h = B.halamanNaskah(p);
cek('tanpa Pages: perkiraan dari kata (84.000 / 350 = 240)', h.hal === 240 && h.sumber === 'kata' && /perkiraan dari jumlah kata/.test(h.label), h);
cek('perkiraan 240 halaman: 1 tambahan', tambah(B.usulanLayanan(p, set)).qty === 1);
// 4. angka Pages basi (berkas buatan program menulis 1) diabaikan
p = proyek({ kata: 30000, halaman_word: 1 }); h = B.halamanNaskah(p); cek('Pages basi diabaikan', h.sumber === 'kata' && h.hal === Math.ceil(30000 / 350), h);
// 5. naskah koreksi tidak mengubah tagihan: tetap dari naskah asli penulis
p = proyek({ kata: 70000, halaman_word: 260 }); p.naskah_asli = p.naskah; p.naskah = { nama_file: 'koreksi.docx', koreksi: true, model: { statistik: { kata: 70100, halaman_word: 180 } } };
cek('koreksi: halaman dari naskah asli', B.halamanNaskah(p).hal === 260);
// 6. di bawah batas paket: tidak ada tambahan
p = proyek({ kata: 40000, halaman_word: 150 }); cek('150 halaman: tanpa tambahan', !tambah(B.usulanLayanan(p, set)));
// 7. belum ada naskah
p = PB.proyekBaru({ id: 'kosong', judul: 'K', jenis: 'buku_ajar', penulis: [] }); p.layanan = { id: 'terbit_akademik' };
cek('tanpa naskah: 0 halaman, hanya paket', B.halamanNaskah(p).hal === 0 && B.usulanLayanan(p, set).baris.length === 1);
// 8. usulan invoice lama (paket akademik) memakai angka yang sama
p = proyek({ kata: 60000, halaman_word: 260 }); const ub = B.usulanBaris(p, set);
cek('usulanBaris: tambahan dari halaman naskah', ub.some((b) => b.item_id === 'tambahan_50_hal' && b.qty === 2 && /Naskah 260 halaman/.test(b.catatan)), ub);
cek('batas paket akademik tetap 200', it.hal_termasuk === 200);

console.log(gagal ? `\n${gagal} UJI GAGAL` : '\nSemua uji lulus'); process.exit(gagal ? 1 : 0);
