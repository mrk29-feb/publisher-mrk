// Uji v1.25.1 tanpa browser (node tests/uji_hal_gratis.js):
// kelebihan halaman bisa digratiskan per proyek; baris tetap harga normal, potongan sama nilainya;
// invoice otomatis yang belum dibayar ikut diperbarui; perjanjian dan pesan WhatsApp memakai total itu.
global.window = globalThis; globalThis.addEventListener = () => {};
const dengar = {}; global.document = { addEventListener: (j, f) => { (dengar[j] = dengar[j] || []).push(f); }, querySelector: () => null };
require('../js/data.js'); require('../js/core.js'); require('../js/bisnis.js'); require('../js/layanan.js'); globalThis.PBSampul = { _alat: { muat: async () => null } }; require('../js/web.js');
require('../js/dokumen.js'); require('../js/docx.js'); require('../js/tata.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, L = globalThis.PBLayanan, B = globalThis.PBBisnis;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
PB.hariIni = () => '2026-12-16';
const S = globalThis.PBS = { set: { profil: Object.assign({}, D.PROFIL_BAWAAN || {}, { merek: 'LARAYA', website: 'larayabooks.com', wa: '081234567890', rekening: { bank: 'BSI', nomor: '123', atas_nama: 'PT Laraya' } }), web: {}, harga: { items: PB.salin(D.HARGA_BAWAAN), riwayat: [] }, nomor: {}, checklist: {}, tenggat: {} }, proyek: [], keu: [], tmp: {} };
let toast = ''; let nomor = 0;
const U = globalThis.PBU = { esc: (x) => String(x == null ? '' : x), kamus: () => ({}), simpanProyek: async () => {}, simpanSet: async () => {}, simpan: async () => {}, nomor: async () => 'INV/2026/12/' + String(++nomor).padStart(3, '0'), toast: (t) => { toast = t; }, renderTetap: () => {}, f: {}, lini: () => ({ ukuran: { tinggi_mm: 250, lebar_mm: 176 } }), konfirmasi: () => true, salinTeks: () => {} };
globalThis.PBHal = {}; globalThis.PBAksi = {}; globalThis.PBUnggah = {};
require('../js/hal-proyek.js'); require('../js/hal-bisnis.js'); require('../js/pesan-wa.js');
const HP = globalThis.PBHalProyek, HB = globalThis.PBHalBisnis, WA = globalThis.PBPesanWa;
S.set.layanan = L.siapkan(null); L.sinkronHarga(S.set);
const it = S.set.layanan.items.find((x) => x.id === 'terbit_akademik');
cek('paket akademik: 200 halaman, Rp75.000 per 50 halaman', it.hal_termasuk === 200 && it.tambah_harga === 75000 && it.tambah_blok === 50);

const p = PB.proyekBaru({ id: 'bc', judul: 'Blockchain', jenis: 'buku_ajar', penulis: [] }); p.layanan = { id: 'terbit_akademik', promo: true, promo_persen: 30, promo_nama: 'Program Perintis' };
p.naskah = { nama_file: "naskah.docx", model: { statistik: { kata: 484 * 300, halaman_word: 484 } } }; S.pk = p; S.proyek.push(p);
const paketPromo = L.hargaPromo(449000, { persen: 30, bulat: 1000 }); const lebih = Math.ceil((484 - 200) / 50) * 75000;
let u = B.usulanLayanan(p, S.set); const bt = u.baris.find((b) => /_t$/.test(b.item_id));
cek('tanpa centang: baris tambahan halaman ditagih (6 × Rp75.000)', bt && bt.qty === 6 && B.total(u) === paketPromo + lebih && !u.diskon_label, B.total(u));
cek('panel: pilihan gratiskan kelebihan halaman tampil, belum dicentang', /data-aksi-ubah="layanan-hal-gratis"(?! checked)/.test(HP.panelLayanan(p)));

p.layanan.tambahan_hal_gratis = true; p.layanan.tambahan_hal_alasan = 'Promo klien pertama'; u = B.usulanLayanan(p, S.set);
const bt2 = u.baris.find((b) => /_t$/.test(b.item_id));
cek('dicentang: baris tetap tampil dengan harga normal', bt2 && bt2.qty === 6 && bt2.harga === 75000);
cek('potongan = paket promo + seluruh kelebihan halaman', u.diskon === (449000 - paketPromo) + lebih, u.diskon);
cek('total = harga paket promo saja', B.total(u) === paketPromo, B.total(u));
cek('label potongan merinci promo klien pertama', u.diskon_label === 'Potongan Program Perintis 30% + Promo klien pertama: gratis kelebihan halaman', u.diskon_label);
cek('catatan invoice menyebut kelebihan halaman digratiskan', /Kelebihan halaman digratiskan \(Promo klien pertama\)/.test(u.catatan));

// proyek lain tetap bayar
const q = PB.proyekBaru({ id: 'lain', judul: 'Lain', jenis: 'buku_ajar', penulis: [] }); q.layanan = { id: 'terbit_akademik' }; q.naskah = { nama_file: "naskah.docx", model: { statistik: { kata: 484 * 300, halaman_word: 484 } } };
cek('proyek lain tetap membayar kelebihan halaman', B.total(B.usulanLayanan(q, S.set)) === 449000 + lebih);
// halaman di bawah batas: tidak ada baris dan tidak ada potongan
const r = PB.proyekBaru({ id: 'tipis', judul: 'Tipis', jenis: 'buku_ajar', penulis: [] }); r.layanan = { id: 'terbit_akademik', tambahan_hal_gratis: true }; r.naskah = { nama_file: "naskah.docx", model: { statistik: { kata: 180 * 300, halaman_word: 180 } } };
const ur = B.usulanLayanan(r, S.set); cek('di bawah 200 halaman: tanpa potongan tambahan', ur.diskon === 0 && !ur.diskon_label && ur.baris.length === 1);

(async () => {
  // invoice otomatis dibuat sebelum dicentang, lalu diperbarui di tempat (nomor tetap)
  p.layanan.tambahan_hal_gratis = false; delete p.layanan.tambahan_hal_alasan;
  const r1 = await HB.invoiceOtomatis(p); const inv = r1.dibuat[0];
  cek('invoice awal memuat tagihan kelebihan halaman', inv && inv.total === paketPromo + lebih, inv && inv.total);
  const el = { dataset: { aksiUbah: 'layanan-hal-gratis' }, checked: true };
  for (const f of dengar.change) await f({ target: el });
  cek('centang menyimpan pilihan dengan keterangan bawaan', p.layanan.tambahan_hal_gratis === true && p.layanan.tambahan_hal_alasan === 'Promo klien pertama');
  cek('invoice yang belum dibayar diperbarui, nomor tetap', S.keu.length === 1 && inv.nomor === 'INV/2026/12/001' && inv.total === paketPromo && inv.diskon_label.includes('gratis kelebihan halaman'), inv.total);
  cek('toast menyebut invoice diperbarui dan kirim ulang', /diperbarui/.test(toast) && /Kirim invoice/.test(toast), toast);
  const el2 = { dataset: { aksiUbah: 'layanan-hal-alasan' }, value: 'Promo klien pertama Politeknik' };
  for (const f of dengar.change) await f({ target: el2 });
  cek('keterangan bisa diubah dan ikut ke invoice', /Promo klien pertama Politeknik: gratis/.test(inv.diskon_label));
  // dokumen invoice
  const isi = JSON.stringify(globalThis.PBDokumen.invoice ? globalThis.PBDokumen.invoice(inv, { profil: S.set.profil, kamus: {}, set: S.set }) : '');
  cek('dokumen invoice memuat baris potongan berlabel', !globalThis.PBDokumen.invoice || isi.includes('gratis kelebihan halaman'));
  // pesan WhatsApp
  const wa = WA.teks('invoice', p, {});
  cek('pesan WhatsApp: baris potongan dan total setelah gratis', wa.includes('gratis kelebihan halaman') && wa.includes(PB.rupiah(paketPromo)), wa);
  // invoice yang sudah dibayar tidak diubah
  S.keu.push({ id: 'by1', jenis: 'bayar', invoice_id: inv.id, jumlah: 1000 });
  const el3 = { dataset: { aksiUbah: 'layanan-hal-gratis' }, checked: false };
  for (const f of dengar.change) await f({ target: el3 });
  cek('invoice yang sudah ada pembayaran tidak diubah', inv.total === paketPromo && /tidak diubah/.test(toast), toast);
  console.log(gagal ? `\n${gagal} uji GAGAL` : '\nSemua uji lulus'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.log('GAGAL:', e.stack); process.exit(1); });
