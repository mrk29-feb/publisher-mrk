// Uji modul bisnis (node tests/uji_bisnis.js)
global.window = globalThis;
require('../js/data.js'); require('../js/core.js'); require('../js/bisnis.js');
const PB = globalThis.PB, B = globalThis.PBBisnis; let gagal = 0; const cek = (n, k) => { if (!k) { gagal++; console.log('GAGAL:', n); } else console.log('ok  ', n); };
const set = { harga: { items: PB.salin(globalThis.PB_DATA.HARGA_BAWAAN), riwayat: [] } };
const pen = PB.penulisBaru({ id: 'pn1', nama: 'Ani', jenis_wp: 'op' }); const pen2 = PB.penulisBaru({ id: 'pn2', nama: 'Budi' }); const kamus = { pn1: pen, pn2: pen2 };
const p = PB.proyekBaru({ id: 'bk1', judul: 'Manajemen', jenis: 'buku_referensi', penulis: [{ penulis_id: 'pn1', peran: 'penulis' }, { penulis_id: 'pn2', peran: 'penulis' }] });
p.naskah = { nama_file: "naskah.docx", model: { statistik: { kata: 80000, halaman_word: 260 } } }; p.hki.pilih = true;
const usul = B.usulanBaris(p, set); console.log(usul.map((x) => `${x.item_id}×${x.qty}=${x.harga}`).join(', '));
cek('usulan paket + tambahan 2 + hki', usul.length === 3 && usul[1].qty === 2);
set.harga = B.ubahHarga(set.harga, 'paket_akademik', 800000); cek('riwayat harga', set.harga.riwayat.length === 1 && B.hargaItem(p, set, 'paket_akademik') === 800000);
cek('invoice lama tetap', usul[0].harga === 750000);
p.keu.harga_khusus.paket_akademik = 600000; cek('harga khusus', B.hargaItem(p, set, 'paket_akademik') === 600000);
const inv = { id: 'iv1', jenis: 'invoice', jenis_dok: 'invoice', nomor: 'INV/001', tanggal: '2027-01-05', proyek_id: 'bk1', penulis_id: 'pn1', baris: usul, diskon: 50000 }; inv.total = B.total(inv);
cek('total invoice', inv.total === 750000 + 200000 + 200000 - 50000);
const keu = [inv, { id: 'm1', jenis: 'kas_lain', tipe: 'modal', tanggal: '2027-01-01', jumlah: 2000000 },
  { id: 'b1', jenis: 'bayar', invoice_id: 'iv1', tanggal: '2027-01-10', jumlah: 600000 },
  { id: 'c1', jenis: 'biaya', kategori: 'domain', tanggal: '2027-01-03', jumlah: 300000 },
  { id: 'c2', jenis: 'biaya', kategori: 'reviewer', tanggal: '2027-02-03', jumlah: 150000, proyek_id: 'bk1' },
  { id: 'g1', jenis: 'gplay', proyek_id: 'bk1', tanggal: '2027-02-20', jumlah_idr: 1000000 }];
cek('status sebagian', B.status(inv, keu) === 'sebagian');
const r = B.hitungRoyalti(p, '2027-02', keu, kamus, set); console.log(JSON.stringify(r.baris));
cek('royalti 35% dibagi 2', r.dasar === 1000000 && r.baris.length === 2 && r.baris[0].bruto === 175000 && r.baris[0].pph === 26250);
r.baris[0].dibayar = '2027-03-01'; r.baris[1].dibayar = '2027-03-01'; keu.push(r);
keu.push({ id: 's1', jenis: 'kas_lain', tipe: 'setor_pph', tanggal: '2027-03-10', jumlah: 30000 });
const L = B.laporan(keu, '2027-01-01', '2027-12-31', set, [p]);
console.log(JSON.stringify(L.laba_rugi)); console.log(JSON.stringify(L.neraca));
cek('pendapatan jasa', L.laba_rugi.jasa === 600000); cek('pendapatan ebook', L.laba_rugi.ebook === 1000000);
cek('beban royalti bruto', L.laba_rugi.royalti === 350000); cek('laba', L.laba_rugi.laba === 1600000 - 450000 - 350000);
cek('neraca seimbang', L.neraca.seimbang); cek('utang pph', L.neraca.utang_pph === 52500 - 30000);
cek('kas', L.neraca.kas === 2000000 + 600000 + 1000000 - 450000 - 297500 - 30000);
cek('piutang', L.piutang.length === 1 && L.piutang[0].sisa === 500000);
cek('pph estimasi fasilitas', L.laba_rugi.pph_estimasi === Math.round(800000 * 0.22 * 0.5));
cek('per buku', L.per_buku.find((x) => x.proyek_id === 'bk1').laba === 600000 + 1000000 - 150000 - 350000);
// penjualan langsung (WhatsApp): masuk laporan, omzet, dan dasar royalti
const keu2 = keu.concat([{ id: 'j1', jenis: 'jual', proyek_id: 'bk1', tanggal: '2027-04-02', jumlah: 150000, pembeli: 'X' }, { id: 'j2', jenis: 'jual', proyek_id: 'bk1', tanggal: '2027-04-05', jumlah: 99000, batal: true }]);
const L2 = B.laporan(keu2, '2027-01-01', '2027-12-31', set, [p]);
cek('penjualan langsung di laba rugi', L2.laba_rugi.langsung === 150000 && L2.laba_rugi.pendapatan === L.laba_rugi.pendapatan + 150000);
cek('neraca tetap seimbang', L2.neraca.seimbang && L2.neraca.kas === L.neraca.kas + 150000);
cek('omzet termasuk langsung', L2.omzet_tahun === L.omzet_tahun + 150000);
const r2 = B.hitungRoyalti(p, '2027-04', keu2, kamus, set); cek('royalti dari penjualan langsung', r2.dasar === 150000 && r2.dasar_langsung === 150000 && r2.baris[0].bruto === 26250);
// v1.17: model gratis: invoice harga normal dipotong 100%, total Rp0, otomatis lunas, bukan pendapatan
const pg = PB.proyekBaru({ id: 'bk2', judul: 'Promo', jenis: 'buku_referensi', penulis: [{ penulis_id: 'pn1', peran: 'penulis' }] }); pg.keu.model = 'gratis';
cek('royalti gratis ikut setelan berbayar (bukan kurasi)', B.persenRoyalti(pg, set) === 35);
const ivg = { id: 'ivg', jenis: 'invoice', jenis_dok: 'invoice', nomor: 'INV/009', tanggal: '2027-05-02', proyek_id: 'bk2', proyek_judul: 'Promo', penulis_id: 'pn1', baris: [{ nama: 'Paket', qty: 1, harga: 449000 }], diskon: 449000, gratis: { alasan: 'promosi', label: 'promosi' } }; ivg.total = B.total(ivg);
cek('invoice gratis total Rp0', ivg.total === 0);
cek('invoice gratis lunas tanpa bayar', B.status(ivg, []) === 'lunas' && B.gratis(ivg));
cek('invoice kosong tidak dianggap gratis', !B.gratis({ baris: [], diskon: 0, total: 0 }) && B.status({ baris: [], diskon: 0, total: 0 }, []) === 'belum');
const ivg2 = Object.assign({}, ivg, { id: 'ivg2', nomor: 'INV/010', proyek_judul: 'Karya', baris: [{ nama: 'Paket', qty: 2, harga: 100000 }], diskon: 200000, gratis: { alasan: 'karya_sendiri', label: 'karya sendiri penerbit' } }); ivg2.total = B.total(ivg2);
const keu3 = keu2.concat([ivg, ivg2, { id: 'c9', jenis: 'biaya', kategori: 'reviewer', tanggal: '2027-05-03', jumlah: 50000, proyek_id: 'bk2' }]);
const L3 = B.laporan(keu3, '2027-01-01', '2027-12-31', set, [p, pg]);
cek('gratis tidak menambah pendapatan', L3.laba_rugi.pendapatan === L2.laba_rugi.pendapatan && L3.laba_rugi.jasa === L2.laba_rugi.jasa);
cek('gratis tidak menambah omzet PKP', L3.omzet_tahun === L2.omzet_tahun);
cek('biaya buku gratis tetap beban', L3.laba_rugi.total_beban === L2.laba_rugi.total_beban + 50000);
cek('gratis bukan piutang', L3.piutang.length === L2.piutang.length);
cek('tabel nilai layanan gratis per alasan', L3.gratis.length === 2 && L3.gratis[0].nilai === 449000 && L3.gratis[0].alasan === 'promosi' && L3.gratis[1].nilai === 200000);
cek('laporan tanpa gratis: tabel kosong', L2.gratis.length === 0);
cek('waLink', PB.waLink('0812 3456 789', 'a b') === 'https://wa.me/628123456789?text=a%20b');
cek('csv', B.csv([['a;b', 'c"d'], [1, 2]]).includes('"a;b";"c""d"'));
cek('terbilang', PB.terbilang(1250500) === 'Satu juta dua ratus lima puluh ribu lima ratus rupiah');
cek('isbn sah', PB.isbnSah('978-602-8519-93-9') && !PB.isbnSah('978-602-8519-93-8'));
cek('hari kerja', PB.tambahHariKerja('2026-12-04', 10) === '2026-12-18');
console.log(gagal ? `\n${gagal} GAGAL` : '\nSEMUA LULUS'); process.exit(gagal ? 1 : 0);
