// Uji v1.19 penyesuaian prosedur ISBN Perpusnas tanpa browser (node tests/uji_isbn_perpusnas.js):
// SPKK tanpa kop, jenis Antologi (editor), KDT per lini, Distributor, kunci alamat halaman, ISBN (PDF) di EPUB, sitasi hanya akademik
global.window = globalThis;
global.document = { addEventListener: () => {} };
require('../js/data.js'); require('../js/core.js'); require('../js/bisnis.js'); require('../js/dokumen.js'); require('../js/docx.js'); require('../js/tata.js');
globalThis.PBSampul = globalThis.PBSampul || { _alat: { muat: async () => null } }; require('../js/web.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, Dk = globalThis.PBDokumen, T = globalThis.PBTata, W = globalThis.PBWeb;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
const teks = (dok) => dok.blok.map((b) => (b.teks || '') + (b.kanan || '') + (b.kiri ? JSON.stringify(b.kiri) : '') + (b.baris ? JSON.stringify(b.baris) : '') + (b.kolom ? JSON.stringify(b.kolom) : '')).join('\n');
PB.hariIni = () => '2026-12-16';

const profil = { merek: 'LARAYA', nama_pt: 'PT Laraya', singkatan: 'LRY', direktur: 'Dir', kota: 'Samarinda', provinsi: 'Kalimantan Timur', website: 'larayabooks.com' };
const S = globalThis.PBS = { set: { profil, nomor: {}, checklist: {}, tenggat: {} }, proyek: [], keu: [], tmp: {} };
const kamus = {
  a: PB.penulisBaru({ id: 'a', nama: 'Ani', alamat: 'Jl. Satu', nik: '1', wa: '08' }),
  b: PB.penulisBaru({ id: 'b', nama: 'Budi' }),
  e: PB.penulisBaru({ id: 'e', nama: 'Eka', alamat: 'Jl. Dua', nik: '2', wa: '09' })
};
const disimpan = [];
globalThis.PBU = { esc: (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), kamus: () => kamus,
  nomor: async () => 'X/001', simpanProyek: async (p) => { if (PB.slugTerkunci(p)) PB.kunciSlug(p); disimpan.push(p.web.slug); }, toast: () => {}, renderTetap: () => {}, f: { pilih: (l, i, v) => `[${l}|${i}|${v}]`, teks: (l, i, v, o) => `[${l}|${i}|${v}|${o && o.atr && o.atr.readonly ? 'readonly' : ''}]` },
  lini: (id) => ({ id, ukuran: { tinggi_mm: 230, lebar_mm: 155 }, epub: id === 'novel' }) };
globalThis.PBHal = {}; globalThis.PBAksi = {}; globalThis.PBUnggah = {};
require('../js/hal-proyek.js');
const HP = globalThis.PBHalProyek;
const nama = { dummy: 'd.pdf', lampiran: 'l.pdf', sampul: 's.jpg' };
const ruas = (lembar, label) => { const i = lembar.indexOf(label + ':\n'); return i < 0 ? null : lembar.slice(i + label.length + 2).split('\n')[0]; };

(async () => {
  // ---------- 1. SPKK tanpa kop ----------
  const akad = PB.proyekBaru({ id: 'p1', judul: 'Buku Akademik', jenis: 'buku_referensi', penulis: [{ penulis_id: 'a', peran: 'penulis' }, { penulis_id: 'b', peran: 'penulis' }] });
  const c = { profil, kamus, tanggal: '2026-12-16', pakai_ttd: false };
  for (const mode of ['draf', 'penulis', 'final']) { const d = Dk.spkk(akad, c, mode, kamus.a); cek(`SPKK ${mode}: tanpa kop`, d.kop === false); }
  const sp = Dk.spkk(akad, c, 'penulis', kamus.a); const st = teks(sp);
  cek('SPKK: judul di atas', sp.blok[0].t === 'judul' && /KEASLIAN KARYA/.test(sp.blok[0].teks));
  cek('SPKK: meterai di kolom penulis, kolom penerbit kosong', /"kunci":"penulis"[^}]*"materai":true/.test(st) && /"kunci":"penerbit"[^}]*"kosong":true/.test(st));
  cek('SPKK: catatan kaki (*) dan (**)', /\* +Cantumkan nama penulis pertama/.test(sp.catatan_kaki) && /\*\* Cantumkan nama semua penulis/.test(sp.catatan_kaki));
  cek('SPKK akademik: penanda tangan penulis pertama', Dk.penandaSpkk(akad, kamus) === kamus.a && /"jabatan":"Penulis,"/.test(st));
  cek('Surat permohonan ISBN tetap berkop', Dk.suratIsbn(akad, Object.assign({ nomor: 'ISBN/1' }, c)).kop !== false);

  // ---------- 2. Antologi ----------
  cek('jenis Antologi ada, lini fiksi', D.JENIS_BUKU.antologi && D.JENIS_BUKU.antologi.lini === 'novel' && D.LINI_BAWAAN.find((l) => l.id === 'novel').jenis.includes('antologi'));
  const ant = PB.proyekBaru({ id: 'p2', judul: 'Kumpulan Cerita Hujan', jenis: 'antologi', penulis: [{ penulis_id: 'a', peran: 'penulis' }, { penulis_id: 'b', peran: 'penulis' }, { penulis_id: 'e', peran: 'editor' }] });
  cek('antologi: lini novel, bukan book chapter', ant.lini === 'novel' && !PB.bookChapter(ant) && PB.antologi(ant) && PB.karyaEditor(ant));
  cek('antologi: penanda tangan SPKK = editor', Dk.penandaSpkk(ant, kamus) === kamus.e);
  cek('antologi: kepengarangan = editor', Dk.kepengarangan(ant, kamus) === 'Eka (editor)');
  const sa = teks(Dk.spkk(ant, c, 'penulis')); cek('antologi SPKK: Editor menandatangani, nama Eka', /"jabatan":"Editor,"/.test(sa) && /Eka/.test(sa));
  cek('antologi SPKK: Penulis (**) berisi semua penulis karya', /Ani, Budi/.test(sa));
  cek('antologi SPKK: catatan kaki menyebut antologi', /antologi: editor/.test(Dk.spkk(ant, c, 'penulis').catatan_kaki));
  const lsAnt = HP.lembarIsbn(ant, nama); cek('antologi lembar isian: kepengarangan editor', /editor — Eka/.test(lsAnt) && !/penulis — Ani/.test(lsAnt));
  cek('antologi tanpa editor: SPKK belum ada penanda tangan', Dk.penandaSpkk(PB.proyekBaru({ jenis: 'antologi', penulis: [{ penulis_id: 'a', peran: 'penulis' }] }), kamus) === null);
  // book chapter tetap
  const bc = PB.proyekBaru({ id: 'p3', judul: 'Bunga Rampai', jenis: 'book_chapter', penulis: [{ penulis_id: 'e', peran: 'editor' }] }); bc.bab_penulis = [{ id: 'b1', judul: 'Bab A', penulis_ids: ['a'], status: 'diterima' }];
  cek('book chapter: tetap editor, tetap per bab', PB.bookChapter(bc) && Dk.penandaSpkk(bc, kamus) === kamus.e && Dk.kepengarangan(bc, kamus) === 'Eka (editor)' && PB.penulisProyek(bc, kamus).penulis[0] === kamus.a);

  // ---------- 3 & 4. Lembar isian: KDT per lini, Distributor ----------
  const ls = HP.lembarIsbn(akad, nama);
  cek('akademik: KDT Ya', ruas(ls, 'Memerlukan KDT?') === 'Ya', ruas(ls, 'Memerlukan KDT?'));
  const nov = PB.proyekBaru({ id: 'p4', judul: 'Novel Hujan', jenis: 'novel', penulis: [{ penulis_id: 'a', peran: 'penulis' }] }); nov.isbn.pakai = true;
  cek('novel: KDT Tidak', ruas(HP.lembarIsbn(nov, nama), 'Memerlukan KDT?') === 'Tidak');
  nov.isbn.kdt_minta = 'ya'; cek('novel diubah per proyek: KDT Ya', ruas(HP.lembarIsbn(nov, nama), 'Memerlukan KDT?') === 'Ya');
  akad.isbn.kdt_minta = 'tidak'; cek('akademik diubah per proyek: KDT Tidak', ruas(HP.lembarIsbn(akad, nama), 'Memerlukan KDT?') === 'Tidak'); akad.isbn.kdt_minta = '';
  nov.isbn.kdt_minta = '';
  const dist = ruas(ls, 'Distributor (opsional, berupa tautan)'); cek('Distributor kosong tanpa tautan', dist !== null && !/Google Play Books \(tautan/.test(ls) && !/https?:/.test(dist), dist);
  akad.metadata.url_gplay = 'https://play.google.com/store/books/details?id=abc'; cek('Distributor = tautan Google Play bila ada', ruas(HP.lembarIsbn(akad, nama), 'Distributor (opsional, berupa tautan)') === akad.metadata.url_gplay); akad.metadata.url_gplay = '';
  // langkah KDT di alur & tenggat
  nov.isbn.nomor = '978-634-7521-37-8'; nov.isbn.tanggal_isbn = '2026-12-01';
  const kdtNov = HP.alurIsbn(nov).find((x) => x.id === 'kdt'); cek('novel tanpa KDT: langkah KDT dilewati', kdtNov.selesai && /tidak diminta/.test(kdtNov.nama) && !kdtNov.peringatan);
  cek('novel tanpa KDT: tidak ada pengingat KDT', !PB.tenggat(nov, S.set).some((x) => x.jenis === 'kdt'));
  akad.isbn.nomor = '978-634-7521-37-8'; akad.isbn.tanggal_isbn = '2026-12-01';
  cek('akademik: langkah KDT tetap wajib & pengingat ada', !HP.alurIsbn(akad).find((x) => x.id === 'kdt').selesai && PB.tenggat(akad, S.set).some((x) => x.jenis === 'kdt'));
  akad.isbn.nomor = ''; akad.isbn.tanggal_isbn = ''; nov.isbn.nomor = ''; nov.isbn.tanggal_isbn = '';
  cek('panel ISBN: pilihan KDT & alamat halaman', /pp:isbn\.kdt_minta/.test(HP.panelDataIsbn(akad)) && /larayabooks\.com\/buku\/buku-akademik\//.test(HP.panelDataIsbn(akad)));

  // ---------- 5. Kunci alamat halaman buku ----------
  cek('belum diajukan: tidak terkunci, slug kosong', !PB.slugTerkunci(akad) && akad.web.slug === '');
  akad.judul = 'Judul Diubah Sebelum Ajukan'; cek('sebelum dikunci: alamat ikut judul', PB.slugBuku(akad) === 'judul-diubah-sebelum-ajukan');
  akad.isbn.siap_ajukan = '2026-12-16'; await PBU.simpanProyek(akad);
  cek('siap diajukan: terkunci & slug disimpan', PB.slugTerkunci(akad) && akad.web.slug === 'judul-diubah-sebelum-ajukan');
  akad.judul = 'Judul Baru Setelah Ajukan'; cek('judul diubah: alamat tetap', PB.slugBuku(akad) === 'judul-diubah-sebelum-ajukan' && /buku\/judul-diubah-sebelum-ajukan\//.test(PB.urlBuku(akad, profil)));
  cek('panel ISBN menyebut terkunci', /Terkunci/.test(HP.panelDataIsbn(akad)));
  const lama = PB.proyekBaru({ id: 'p5', judul: 'Proyek Lama', jenis: 'monograf' }); lama.isbn.diajukan = '2026-12-10'; delete lama.web.slug;
  PB.migrasi(lama); cek('proyek lama yang sudah diajukan: slug disimpan saat dimuat', lama.web.slug === 'proyek-lama');
  const novTanpa = PB.proyekBaru({ id: 'p6', judul: 'Tanpa ISBN', jenis: 'novel' }); novTanpa.isbn.siap_ajukan = '2026-12-16';
  cek('tanpa ISBN: tidak dikunci', !PB.slugTerkunci(novTanpa));

  // ---------- 6. EPUB / Kotak Kado: ISBN … (PDF) ----------
  nov.isbn.nomor = '978-634-7521-37-8';
  const B = { p: nov, judul: nov.judul, subjudul: '', penulis: [kamus.a], editor: [], book_chapter: false, akademik: false, profil };
  const kol = T.kolofonTeks(B); cek('kolofon EPUB: ISBN … (PDF)', kol.includes('ISBN: 978-634-7521-37-8 (PDF)'), kol.find((x) => /ISBN/.test(x)));
  nov.isbn.nomor = ''; cek('kolofon tanpa nomor: dalam proses', T.kolofonTeks(B).includes('ISBN: (dalam proses pengajuan)'));

  // ---------- 7. Sitasi hanya untuk buku akademik ----------
  const C = { profil, web: Object.assign({}, D.WEB_BAWAAN), tema: W.tema({ profil, web: {} }), dasar: 'https://larayabooks.com/', set: { profil, web: {} } };
  const halaman = (p) => { p.metadata.tanggal_terbit = '2026-12-01'; p.metadata.sinopsis = 'Sinopsis.'; const r = PB.penulisProyek(p, kamus); const b = { p, slug: PB.slugBuku(p), judul: p.judul, subjudul: '', lini: p.lini === 'novel' ? 'novel' : 'akademik', segera: !PB.sudahTerbit(p), byline: PB.bylineSampul(p, kamus), kata_kunci: [], adaSampul: false, r, warna: '#123' }; return W.halBuku(C, b, kamus); };
  const hA = halaman(akad); cek('akademik: Cara mengutip (APA) + citation_*', hA.includes('Cara mengutip (APA)') && hA.includes('citation_title'));
  const hN = halaman(nov); cek('novel: tanpa Cara mengutip & citation_*', !hN.includes('Cara mengutip') && !hN.includes('citation_'));
  const hT = halaman(ant); cek('antologi: tanpa Cara mengutip & citation_*', !hT.includes('Cara mengutip') && !hT.includes('citation_'));
  bc.bab_penulis[0].naskah = { model: {} }; const hB = halaman(bc); cek('book chapter: APA, citation_*, Kutip bab ini tetap', hB.includes('Cara mengutip (APA)') && hB.includes('citation_title') && hB.includes('Kutip bab ini'));

  console.log(gagal ? `\n${gagal} GAGAL` : '\nSEMUA LULUS'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
