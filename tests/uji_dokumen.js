// Uji isi dokumen penulis v1.17 tanpa browser (node tests/uji_dokumen.js):
// Perjanjian dan Persetujuan Penerbitan gabungan, lembar kendali tanpa tanda tangan penulis, surat keterangan untuk semua penulis
global.window = globalThis;
require('../js/data.js'); require('../js/core.js'); require('../js/bisnis.js'); require('../js/dokumen.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, Dk = globalThis.PBDokumen;
let gagal = 0; const cek = (n, k) => { if (!k) { gagal++; console.log('GAGAL:', n); } else console.log('ok  ', n); };
const teks = (dok) => dok.blok.map((b) => (b.teks || '') + (b.item ? b.item.join(' ') : '') + (b.baris ? JSON.stringify(b.baris) : '')).join('\n');
const ttd = (dok) => [].concat(...dok.blok.filter((b) => b.t === 'ttd').map((b) => b.kolom));
const profil = { merek: 'LARAYA', nama_pt: 'PT Contoh', direktur: 'Direktur Uji', kota: 'Makassar', alamat: 'Jl. A' };
const set = { royalti: D.ROYALTI_BAWAAN, masa_lisensi: 5, teks_pola: D.TEKS_POLA };
const o = (id, nama, alamat) => PB.penulisBaru({ id, nama, alamat });
const kamus = { a: o('a', 'Ani', 'Jl. Satu'), b: o('b', 'Budi', 'Jl. Dua'), c: o('c', 'Citra', ''), e: o('e', 'Eka', 'Jl. Lima') };
const c = (extra) => Object.assign({ profil, set, kamus, tanggal: '2027-01-10', nomor: 'PJ/001', pakai_ttd: false }, extra || {});

// 1 penulis
const p1 = PB.proyekBaru({ id: 'p1', judul: 'Satu', jenis: 'buku_referensi', penulis: [{ penulis_id: 'a', peran: 'penulis' }] });
const d1 = Dk.perjanjianBersama(p1, c({ harga: 449000 }), { penulis: [kamus.a] }); const t1 = teks(d1);
cek('judul gabungan', d1.blok[0].teks === 'PERJANJIAN DAN PERSETUJUAN PENERBITAN BUKU ELEKTRONIK');
cek('1 penulis: nama di pasal pihak', /2\. Ani, beralamat di Jl\. Satu/.test(t1) && !/Para penulis/.test(t1));
cek('pasal persetujuan naskah akhir', /Pasal 9\. Persetujuan Naskah Akhir/.test(t1) && /halaman hak cipta/.test(t1));
cek('biaya berbayar', /sebesar Rp449\.000 sesuai invoice/.test(t1));
cek('1 penulis: penutup + salinan PDF', /rangkap dua/.test(t1) && /salinan PDF/.test(t1));
cek('1 penulis: 2 kolom ttd, tanpa meterai', ttd(d1).length === 2 && !ttd(d1).some((k) => k.materai));
cek('urutan: pasal persetujuan sebelum penutup', t1.indexOf('Persetujuan Naskah Akhir') < t1.indexOf('rangkap dua'));

// 3 penulis + 1 editor, meterai aktif, porsi royalti
const p3 = PB.proyekBaru({ id: 'p3', judul: 'Tiga', jenis: 'buku_referensi', penulis: [{ penulis_id: 'a', peran: 'penulis', porsi: 50 }, { penulis_id: 'b', peran: 'penulis', porsi: 30 }, { penulis_id: 'c', peran: 'penulis', porsi: 20 }, { penulis_id: 'e', peran: 'editor' }] });
p3.dok_opsi.meterai = true; p3.persetujuan.tanggal = '2027-01-08'; p3.layout.halaman_total = 180; p3.layout.tanggal = '2027-01-05';
const d3 = Dk.perjanjianBersama(p3, c(), { penulis: [kamus.a, kamus.b, kamus.c, kamus.e] }); const t3 = teks(d3); const k3 = ttd(d3);
cek('banyak penulis: kalimat para penulis + tabel', /Para penulis yang namanya tercantum/.test(t3) && d3.blok.some((b) => b.t === 'tabel' && b.baris.length === 5));
cek('porsi royalti di tabel', /"50%"/.test(t3) && /"30%"/.test(t3) && /"-"/.test(t3));
cek('royalti dibagi menurut porsi', /dibagi kepada para penulis menurut porsi/.test(t3));
cek('penutup salinan terpisah (counterpart)', /menandatangani salinan naskah yang sama secara terpisah/.test(t3) && !/rangkap dua/.test(t3));
cek('PDF final dan tanggal persetujuan disebut', /PDF final 180 halaman/.test(t3) && /8 Januari 2027/.test(t3));
cek('semua penanda tangan ada (penerbit + 4)', k3.length >= 5 && k3.filter((k) => /^PENULIS \d/.test(k.atas || '')).length === 4 && k3[0].kunci === 'penerbit');
cek('kunci ttd unik', new Set(k3.filter((k) => k.kunci).map((k) => k.kunci)).size === k3.filter((k) => k.kunci).length);
cek('meterai hanya di kolom penulis bila dicentang', k3.filter((k) => k.materai).length === 4 && !k3[0].materai);
cek('alamat kosong diberi titik-titik', /Citra","\.{5,}/.test(t3));

// model gratis dan kurasi
const pg = PB.proyekBaru({ id: 'pg', judul: 'Gratis', jenis: 'buku_referensi', penulis: [{ penulis_id: 'a', peran: 'penulis' }] }); pg.keu.model = 'gratis'; pg.keu.alasan_gratis = 'kerja_sama';
const tg = teks(Dk.perjanjianBersama(pg, c({ harga: 449000 }), { penulis: [kamus.a] }));
cek('gratis: tidak dikenai biaya + nilai dibebaskan + alasan', /tidak dikenai biaya penerbitan/.test(tg) && /Rp449\.000 dibebaskan seluruhnya/.test(tg) && /kerja sama/.test(tg) && !/PENULIS membayar biaya/.test(tg));
cek('gratis: royalti tetap 35%', /sebesar 35%/.test(tg));
pg.keu.alasan_gratis = 'lainnya'; pg.keu.alasan_gratis_lain = 'hadiah lomba'; cek('label alasan lainnya', Dk.labelGratis(pg.keu) === 'hadiah lomba');
const pk = PB.proyekBaru({ id: 'pk', judul: 'Kurasi', jenis: 'buku_referensi', penulis: [{ penulis_id: 'a', peran: 'penulis' }] }); pk.keu.model = 'kurasi';
cek('kurasi: kalimat biaya rapi, royalti 50%', /tidak dikenai biaya penerbitan \(model kurasi\)/.test(teks(Dk.perjanjianBersama(pk, c(), { penulis: [kamus.a] }))) && /sebesar 50%/.test(teks(Dk.perjanjianBersama(pk, c(), { penulis: [kamus.a] }))));
const pt = PB.proyekBaru({ id: 'pt', judul: 'TR', jenis: 'buku_referensi', penulis: [{ penulis_id: 'a', peran: 'penulis' }, { penulis_id: 'b', peran: 'penulis' }] }); pt.keu.model = 'tanpa_royalti';
const dt = Dk.perjanjianBersama(pt, c(), { penulis: [kamus.a, kamus.b] });
cek('tanpa royalti: tanpa kolom porsi', /tidak menerima royalti/.test(teks(dt)) && dt.blok.find((b) => b.t === 'tabel' && b.kepala).baris[0].length === 3);

// book chapter: satu dokumen per bab
const pb = PB.proyekBaru({ id: 'pb', judul: 'Bunga Rampai', jenis: 'book_chapter', penulis: [{ penulis_id: 'e', peran: 'editor' }] });
pb.bab_penulis = [{ id: 'b1', judul: 'Bab Satu', penulis_ids: ['a', 'b'], status: 'diterima' }, { id: 'b2', judul: 'Bab Dua', penulis_ids: ['c'], status: 'diterima' }];
if (PB.bookChapter(pb)) {
  const db = Dk.perjanjianBersama(pb, c(), { penulis: [kamus.a, kamus.b], bab: pb.bab_penulis[0] }); const tb = teks(db);
  cek('book chapter: karya = bab dalam buku', /"Bab Satu" \(bab dalam buku Bunga Rampai\)/.test(tb));
  cek('book chapter: porsi royalti per bab', /porsi tiap penulis bab ini/.test(tb) && /"33,33%"/.test(tb));
  cek('book chapter: nama berkas per bab', /Bab Bab Satu/.test(db.judul_berkas));
} else cek('jenis book_chapter dikenali', false);

// lembar kendali: bagian D tanpa tabel tanda tangan penulis
const dk = Dk.kendali(p3, c()); const tk = teks(dk); const iD = dk.blok.findIndex((b) => /D\. Persetujuan akhir/.test(b.teks || ''));
cek('kendali D: catatan tanggal + rujukan perjanjian', /tercatat pada 8 Januari 2027/.test(tk) && /Perjanjian dan Persetujuan Penerbitan/.test(tk));
cek('kendali D: tidak ada tabel tanda tangan', !dk.blok.slice(iD).some((b) => b.t === 'tabel' && /Tanda tangan/.test(JSON.stringify(b.baris))));
cek('kendali: ttd hanya editor dan penerbit', ttd(dk).length === 2 && /Editor/.test(ttd(dk)[0].jabatan));

// surat keterangan: satu surat untuk semua penulis
const ks = Dk.keteranganTerbit(p3, c(), { semua: true }); const tks = teks(ks);
cek('keterangan semua penulis dalam satu surat', /Ani; Budi; Citra/.test(tks) && /Eka/.test(tks));
const kp = Dk.keteranganTerbit(p3, c(), { penulis: kamus.b });
cek('keterangan per penulis: nama berkas memuat nama', /- Budi$/.test(kp.judul_berkas) && ks.judul_berkas !== kp.judul_berkas);

// perjanjian per penulis versi lama tetap bisa dibuat
cek('perjanjian lama tetap ada', Dk.perjanjian(p1, c(), kamus.a).blok.length > 5);
// invoice gratis: label potongan dan tanpa rekening transfer
const inv = { nomor: 'INV/1', tanggal: '2027-01-05', baris: [{ nama: 'Paket', qty: 1, harga: 449000 }], diskon: 449000, diskon_label: 'Potongan layanan gratis (promosi) 100%', total: 0, gratis: { label: 'promosi' } };
const ti = teks(Dk.invoice(inv, { profil: Object.assign({ rekening: { bank: 'X', nomor: '123' } }, profil), kamus }));
cek('invoice gratis: potongan berlabel + tidak ada pembayaran', /Potongan layanan gratis \(promosi\) 100%/.test(ti) && /Tidak ada pembayaran/.test(ti) && !/transfer ke X/.test(ti));
// teks Google Form
cek('teks centang form', PB.isi(D.TEKS_POLA.centang_form, { penerbit: 'LARAYA' }) === 'Saya menyetujui ketentuan penerbitan LARAYA.');
cek('checklist perjanjian baru', D.CHECKLIST.akademik.find((x) => x.id === 'perjanjian').teks.includes('semua penulis'));
console.log(gagal ? `\n${gagal} GAGAL` : '\nSEMUA LULUS'); process.exit(gagal ? 1 : 0);
