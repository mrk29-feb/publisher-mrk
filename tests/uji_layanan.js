// Uji Layanan Penerbitan (node tests/uji_layanan.js)
global.window = globalThis;
require('../js/data.js'); require('../js/core.js'); require('../js/bisnis.js'); require('../js/layanan.js'); globalThis.PBSampul = globalThis.PBSampul || { _alat: { muat: async () => null } }; require('../js/web.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, L = globalThis.PBLayanan, W = globalThis.PBWeb;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
const set = { profil: Object.assign({}, D.PROFIL_BAWAAN || {}, { merek: 'LARAYA', website: 'larayabooks.com', wa: '081234567890' }), web: {}, harga: { items: PB.salin(D.HARGA_BAWAAN), riwayat: [] } };
set.layanan = L.siapkan(null);
cek('8 layanan bawaan (termasuk Penyesuaian Naskah, tidak tampil)', set.layanan.items.length === 8 && !set.layanan.items.find((x) => x.id === 'penyesuaian_naskah').aktif);
cek('harga bawaan', set.layanan.items.map((x) => x.harga).join() === '349000,449000,175000,199000,125000,149000,299000,250000');
cek('bawaan tanpa ISBN', !set.layanan.items.some((x) => L.adaIsbn(L.teksItem(x))) && !L.adaIsbn(JSON.stringify(set.layanan)));
cek('sinkron membuat baris harga (8 utama + bab 1 + 3 tambahan + 1 bundel)', L.sinkronHarga(set) && set.harga.items.filter((x) => x.layanan_id).length === 13, set.harga.items.filter((x) => x.layanan_id).length);
cek('sinkron kedua tidak berubah', !L.sinkronHarga(set));
set.layanan.items[2].harga = 180000; cek('harga layanan → daftar harga', L.sinkronHarga(set) && set.harga.items.find((x) => x.id === 'lw_' + set.layanan.items[2].id).harga === 180000);
set.harga = globalThis.PBBisnis.ubahHarga(set.harga, 'lw_' + set.layanan.items[2].id, 175000); cek('daftar harga → layanan', L.dariHarga(set, 'lw_' + set.layanan.items[2].id) && set.layanan.items[2].harga === 175000);
cek('harga lama di daftar harga tetap', set.harga.items.some((x) => x.id === 'paket_akademik'));
// pola ISBN
['ISBN', 'ber-ISBN', 'eISBN', 'I.S.B.N', 'Isbn gratis', 'nomor i s b n'].forEach((t) => cek('pola kena: ' + t, L.adaIsbn(t)));
['berbasis BNSP', 'Terbit Ebook Novel', 'analisis bnn'].forEach((t) => cek('pola lolos: ' + t, !L.adaIsbn(t)));
// promo
const pr = set.layanan.promo; const t = (s) => new Date(s);
const a = L.statusPromo(pr, t('2026-12-14T10:00:00+08:00')); cek('promo aktif', a.tampil && a.sisa === 10 && a.persen === 30, JSON.stringify(a));
cek('promo hari terakhir', L.statusPromo(pr, t('2027-01-31T23:00:00+08:00')).tampil);
cek('promo lewat (WITA)', !L.statusPromo(pr, t('2027-02-01T00:00:01+08:00')).tampil);
cek('promo kuota habis', !L.statusPromo(Object.assign({}, pr, { terpakai: 10 }), t('2026-12-20T10:00:00+08:00')).tampil);
cek('promo mati', !L.statusPromo(Object.assign({}, pr, { aktif: false }), t('2026-12-20T10:00:00+08:00')).tampil);
cek('harga promo dibulatkan', [349000, 449000, 175000, 199000].map((x) => L.hargaPromo(x, pr)).join() === '244000,314000,122000,139000', [349000, 449000, 175000, 199000].map((x) => L.hargaPromo(x, pr)).join());
cek('harga promo tanpa bulat', L.hargaPromo(349000, Object.assign({}, pr, { bulat: 0 })) === 244300);
// tampil / sembunyi
set.layanan.items[3].aktif = false; let tp = L.tampil(set); cek('layanan off disembunyikan', tp.items.length === 6 && !tp.items.some((x) => x.nama === 'Rilis Digital Novel'));
set.layanan.items[1].manfaat = set.layanan.items[1].manfaat.concat(['Pengurusan ISBN']); tp = L.tampil(set); cek('layanan ber-ISBN ditolak', tp.items.length === 5 && tp.ditolak.length === 1);
cek('peringatan ISBN', L.periksa(set).some((x) => /ISBN/.test(x)));
set.layanan.items[1].manfaat.pop(); set.layanan.items[3].aktif = true;
// halaman
const S = { set, proyek: [], penulis: [] }; const C = W.konteks(S); cek('konteks layanan', C.layanan === true);
const kini = t('2026-12-14T10:00:00+08:00'); const html = W.halLayanan(C, [], kini); require('fs').writeFileSync('/tmp/t/layanan.html', html);
cek('judul laman', /<h1[^>]*>Layanan Penerbitan<\/h1>/.test(html));
cek('tanpa kata ISBN', !/isbn/i.test(html), (html.match(/.{40}isbn.{40}/i) || [''])[0]);
cek('tombol Hubungi Kami di 7 kartu', (html.match(/class="tombol[^"]*lk-hubungi/g) || []).length === 7 && (html.match(/<span>Hubungi Kami<\/span>/g) || []).length >= 4);
cek('WA menyebut paket', html.includes('wa.me/') && /tertarik%20dengan%20layanan%20Terbit%20Ebook%20Novel/.test(html.replace(/\+/g, '%20')));
cek('nomor WA dari profil', html.includes('6281234567890'));
cek('tanpa keranjang/rekening/checkout', !/rekening|keranjang|checkout|bayar sekarang|<form/i.test(html));
cek('harga coret & promo', html.includes('Rp349.000') && html.includes('Rp244.000') && /<s[ >]/.test(html));
cek('label harga', html.includes('Harga paket') && html.includes('Harga per bab'));
cek('sisa kuota', /Tersisa\s*<b>?10/.test(html) || /Tersisa 10/.test(html), (html.match(/Tersisa.{0,60}/) || [''])[0]);
cek('akhir promo di data', html.includes('data-promo-sampai="2027-01-31T23:59:59+08:00"') || html.includes('2027-01-31'));
cek('Program Perintis', html.includes('Program Perintis'));
cek('tanpa "mulai dari"', !/mulai dari/i.test(html));
cek('tanpa janji didaftarkan ke Scholar', !/didaftarkan/i.test(html) && html.includes('Dapat ditemukan di Google Scholar melalui Google Books'));
cek('keterangan novel', html.includes('Minimal 49 halaman, termasuk hingga 250 halaman, +Rp50.000 per 50 halaman berikutnya.'));
cek('keterangan akademik', html.includes('Minimal 49 halaman, termasuk hingga 200 halaman, +Rp75.000 per 50 halaman berikutnya.'));
cek('keterangan rilis', html.includes('+Rp30.000 per 50 halaman berikutnya'));
cek('keterangan book chapter', html.includes('Maksimal 20 halaman per bab, 10 bab per buku.'));
cek('bab 1 posisi penulis pertama + promo', /Bab 1 \(posisi penulis pertama di data buku\): <b class="promo-saja">Rp157\.000<\/b> <s class="promo-saja">Rp225\.000<\/s>/.test(html));
cek('antologi', html.includes('Rp125.000') && html.includes('Maksimal 10 halaman per karya.') && html.includes('Rp87.000'));
cek('kelompok Pengembangan Naskah', html.includes('Pengembangan Naskah <span>Manuscript Development</span>') && html.includes('>Paket Penerbitan<'));
cek('outline 149rb + potongan', html.includes('Rp149.000') && html.includes('biaya ini dipotong dari harga paketnya'));
cek('materi kuliah + bundel', html.includes('Materi hingga 200 halaman.') && html.includes('Bersama Terbit Ebook Akademik: <b>Rp699.000</b>, hemat Rp49.000.'));
cek('pengembangan naskah tanpa promo', !html.includes('Rp104.000') && !html.includes('Rp209.000'));
cek('tanpa co-writing/ghostwriting/hasil penelitian', !/co-?writing|ghost|hasil penelitian/i.test(html));
cek('pita unggulan', html.includes('lk-pita'));
cek('nav punya Layanan', html.includes('href="../layanan/"'));
const htmlLewat = W.halLayanan(C, [], t('2027-02-02T10:00:00+08:00')); cek('lewat: tanpa promo', !htmlLewat.includes('Rp244.000') && !htmlLewat.includes('Program Perintis'));
set.layanan.tampil = false; cek('laman mati', W.halLayanan(W.konteks(S), [], kini) === null && W.konteks(S).layanan === false); set.layanan.tampil = true;
set.layanan.items.forEach((x) => { x.aktif = false; }); cek('semua off → tanpa laman', W.konteks(S).layanan === false); set.layanan.items.forEach((x) => { x.aktif = true; });
// skrip klien dan css
const js = W.js(); cek('skrip klien promo', js.includes('promo-lewat') && js.includes('data-hitung'));
try { new Function(js); cek('skrip klien valid', true); } catch (e) { cek('skrip klien valid', false, e.message); }
cek('css layanan', W.css(W.tema(set)).includes('.lk-kartu'));
// tanpa WA
const set2 = Object.assign({}, set, { profil: Object.assign({}, set.profil, { wa: '', telepon: '' }) }); const h2 = W.halLayanan(W.konteks({ set: set2, proyek: [], penulis: [] }), [], kini);
cek('tanpa WA → ke kontak', h2.includes('../kontak/') && !h2.includes('wa.me/')); cek('peringatan WA', L.periksa(set2).some((x) => /WhatsApp/.test(x)));
// baris harga: dari Daftar harga ke harga bab 1; hapus isian → baris hilang
const bc = set.layanan.items.find((x) => x.id === 'book_chapter'); const idp = 'lw_' + bc.id + '_p';
set.harga = globalThis.PBBisnis.ubahHarga(set.harga, idp, 250000); cek('daftar harga → harga bab 1', L.dariHarga(set, idp) && bc.harga_pertama === 250000);
bc.harga_pertama = 0; cek('harga pertama dikosongkan → baris dihapus', L.sinkronHarga(set) && !set.harga.items.some((x) => x.id === idp)); bc.harga_pertama = 225000; L.sinkronHarga(set);
cek('baris tambahan halaman', set.harga.items.some((x) => x.id === 'lw_terbit_novel_t' && x.harga === 50000 && x.satuan === '50 hlm'));
// migrasi dari v1.11.0
const lama = (() => { const g = {}; new Function('window', require('fs').readFileSync('/tmp/t/data_v1.js', 'utf8'))(g); return PB.salin(g.PB_DATA.LAYANAN_BAWAAN); })();
lama.items[0].harga = 359000; lama.items[3].manfaat = ['Teks saya sendiri'];
const m = L.siapkan(lama); const mi = (id) => m.items.find((x) => x.id === id);
cek('migrasi: 8 layanan', m.items.length === 8 && m.versi === 3);
cek('migrasi: harga ubahan dipertahankan', mi('terbit_novel').harga === 359000 && mi('terbit_novel').hal_termasuk === 250);
cek('migrasi: teks ubahan dipertahankan', mi('rilis_novel').manfaat[0] === 'Teks saya sendiri');
cek('migrasi: Scholar diganti', !/didaftarkan/i.test(JSON.stringify(m)));
cek('migrasi: pengantar baru', !/mulai dari/i.test(m.pengantar));
cek('migrasi: bab 1', mi('book_chapter').harga_pertama === 225000 && mi('book_chapter').manfaat.includes('Tombol Kutip bab ini di halaman buku'));
cek('migrasi stabil', JSON.stringify(L.siapkan(PB.salin(m))) === JSON.stringify(m));
// kutip bab ini
const kmus = { a: { id: 'a', nama: 'Siti Rahma' }, e: { id: 'e', nama: 'Budi Santoso' } };
const pr0 = { judul: 'Manajemen Digital', subjudul: '', metadata: { tanggal_terbit: '2027-02-01' }, penulis: [{ penulis_id: 'e', peran: 'editor' }], jenis: 'book_chapter' };
const k1 = W.apaBab({ judul: 'Strategi UMKM', penulis_ids: ['a'] }, pr0, kmus, { merek: 'LARAYA' }, { dari: 15, sampai: 32 }, 'https://larayabooks.com/buku/manajemen-digital/');
console.log(k1.teks);
cek('kutip bab: lengkap', /^Rahma, S\. \(2027\)\. Strategi UMKM\. Dalam .*Santoso \(Ed\.\), Manajemen Digital \(hlm\. 15–32\)\. LARAYA\. https:\/\/larayabooks\.com\/buku\/manajemen-digital\/$/.test(k1.teks), k1.teks);
cek('kutip bab: judul buku miring', k1.html.includes('<em>Manajemen Digital</em>'));
const k2 = W.apaBab({ judul: 'Strategi UMKM', penulis_ids: ['a'] }, pr0, kmus, { merek: 'LARAYA' }, null, '');
cek('kutip bab: tanpa rentang → tanpa halaman', !/hlm/.test(k2.teks), k2.teks);
console.log(gagal ? `\n${gagal} GAGAL` : '\nSemua lulus'); process.exit(gagal ? 1 : 0);
