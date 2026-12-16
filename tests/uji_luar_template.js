// Uji v1.21 tanpa browser (node tests/uji_luar_template.js):
// Rapikan ke template (BAB I + judul di baris berikutnya, novel, huruf kapital), layanan Penyesuaian Naskah
// (migrasi, website, invoice per proyek, tidak ikut promo, bisa digratiskan), balasan cepat WhatsApp baru
global.window = globalThis; globalThis.addEventListener = () => {};
const dengar = {}; global.document = { addEventListener: (j, f) => { (dengar[j] = dengar[j] || []).push(f); }, querySelector: () => null };
require('../js/data.js'); require('../js/core.js'); require('../js/bisnis.js'); require('../js/layanan.js'); globalThis.PBSampul = { _alat: { muat: async () => null } }; require('../js/web.js');
require('../js/dokumen.js'); require('../js/docx.js'); require('../js/tata.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, L = globalThis.PBLayanan, W = globalThis.PBWeb, B = globalThis.PBBisnis;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
PB.hariIni = () => '2026-12-16';

const S = globalThis.PBS = { set: { profil: Object.assign({}, D.PROFIL_BAWAAN || {}, { merek: 'LARAYA', website: 'larayabooks.com', wa: '081234567890', rekening: { bank: 'BSI', nomor: '123', atas_nama: 'PT Laraya' } }), web: {}, harga: { items: PB.salin(D.HARGA_BAWAAN), riwayat: [] }, nomor: {}, checklist: {}, tenggat: {} }, proyek: [], keu: [], tmp: {} };
const U = globalThis.PBU = { esc: (x) => String(x == null ? '' : x), kamus: () => ({}), simpanProyek: async () => {}, simpanSet: async () => {}, toast: () => {}, renderTetap: () => {}, f: {}, lini: () => ({ ukuran: { tinggi_mm: 250, lebar_mm: 176 } }), konfirmasi: () => true, salinTeks: () => {} };
globalThis.PBHal = {}; globalThis.PBAksi = {}; globalThis.PBUnggah = {};
require('../js/hal-proyek.js'); require('../js/pesan-wa.js');
const HP = globalThis.PBHalProyek; const WA = globalThis.PBPesanWa;

// --- 1. Rapikan ke template ---
const p_ = (x, o) => Object.assign({ t: 'p', runs: [{ x, b: !!(o && o.b) }] }, o && o.tengah ? { tengah: true } : {}, o && o.k ? { kandidat_judul: true } : {});
const m1 = { blok: [p_('BAB I', { b: true, k: true }), p_('Pendahuluan', { b: true, k: true }), p_('Isi paragraf pertama yang panjang.'), p_('1.1 Latar Belakang', { b: true, k: true }), p_('1.1.1 Rumusan', { b: true, k: true }), p_('Tabel 1.1 Data penjualan'), p_('BAB II Kajian Pustaka'), p_('TINJAUAN TEORI', { b: true, k: true })] };
const R1 = HP.rencanaRapikan(m1, 'akademik'); const jenis = (i) => (R1.find((x) => x.i === i) || {}).ke;
cek('"BAB I" + judul di baris berikutnya: baris judul menjadi Heading 1, baris "BAB I" dibuang (tidak pernah menjadi judul sendiri)', jenis(1) === 'h1' && !R1.some((x) => x.i === 0) && R1.find((x) => x.i === 1).teks === 'BAB I · Pendahuluan' && R1.find((x) => x.i === 1).hapus === 0);
cek('1.1 → Heading 2, 1.1.1 → Heading 3', jenis(3) === 'h2' && jenis(4) === 'h3');
cek('keterangan tabel → Caption', jenis(5) === 'caption');
cek('"BAB II Kajian Pustaka" → Heading 1', jenis(6) === 'h1');
cek('baris tebal huruf kapital → Heading 1, tidak yakin', jenis(7) === 'h1' && R1.find((x) => x.i === 7).tidak_yakin);
cek('naskah tanpa Heading 1 → tawarkan Rapikan saat unggah', HP.perluRapikan(m1, 'akademik'));
const m2 = { blok: [p_('Hujan Pertama', { b: true, k: true, tengah: true }), p_('Dia berjalan pelan di bawah hujan.'), p_('Sebuah Surat', { b: true, k: true }), p_('Kalimat tebal biasa yang diakhiri titik.', { b: true })] };
const R2 = HP.rencanaRapikan(m2, 'novel');
cek('novel: baris tebal pendek di tengah → judul bab tercentang', R2.some((x) => x.i === 0 && x.ke === 'h1' && !x.tidak_yakin));
cek('novel: baris tebal pendek tidak di tengah → judul bab, tidak yakin', R2.some((x) => x.i === 2 && x.ke === 'h1' && x.tidak_yakin));
cek('novel: kalimat tebal berakhir titik tidak diusulkan', !R2.some((x) => x.i === 3));
const m3 = { blok: [{ t: 'h1', runs: [{ x: 'Bab Satu' }] }, p_('Isi.')] };
cek('naskah sudah memakai template → tidak ditawarkan', !HP.perluRapikan(m3, 'novel'));
// terapkan: "BAB I" menjadi Heading 1 dan susunan bab membaca judul dari baris berikutnya
const pr = PB.proyekBaru({ id: 'r1', judul: 'Uji', jenis: 'buku_referensi', penulis: [] }); pr.naskah = { model: Object.assign(PB.salin(m1), { temuan: [{ kode: 'tanpa_judul_bab', tingkat: 'galat' }] }) }; S.pk = pr;
const semua = HP.rencanaRapikan(pr.naskah.model, 'akademik').map((x, k) => String(k));
(async () => {
  U.dataForm = () => ({ k: semua }); U.tutupModal = () => {};
  await globalThis.PBAksi['rapikan-terapkan']({});
  const s = globalThis.PBDocx.susun(pr.naskah.model);
  cek('setelah diterapkan: bab terbaca "BAB I Pendahuluan" dan "BAB II Kajian Pustaka"', s.bab.length >= 2 && /Pendahuluan/.test(s.bab[0].judul) && /Kajian Pustaka/.test(s.bab[1].judul), s.bab.map((x) => x.judul).join(' | '));
  cek('galat "tanpa judul bab" hilang', !pr.naskah.model.temuan.some((t) => t.kode === 'tanpa_judul_bab'));

  // --- 2. layanan Penyesuaian Naskah ---
  S.set.layanan = L.siapkan(null); const pn = L.tambahanTemplate(S.set);
  cek('bawaan: Rp250.000, tidak tampil, tidak ikut promo', pn && pn.harga === 250000 && pn.aktif === false && pn.promo === false && pn.kelompok === 'tambahan');
  const v2 = PB.salin(D.LAYANAN_BAWAAN); v2.versi = 2; v2.items = v2.items.filter((x) => x.id !== 'penyesuaian_naskah'); v2.items[0].harga = 359000;
  const mg = L.siapkan(v2); cek('migrasi v2 → v3: layanan ditambahkan, harga lama tetap', mg.versi === 3 && mg.items.some((x) => x.id === 'penyesuaian_naskah' && !x.aktif) && mg.items[0].harga === 359000);
  cek('migrasi ulang tidak menggandakan', L.siapkan(mg).items.filter((x) => x.id === 'penyesuaian_naskah').length === 1);
  L.sinkronHarga(S.set); cek('masuk Daftar harga (bisa dipilih di invoice manual)', S.set.harga.items.some((x) => x.id === 'lw_penyesuaian_naskah' && x.harga === 250000));
  const C0 = W.konteks({ set: S.set, proyek: [], penulis: [] }); const kini = new Date('2026-12-16T10:00:00+08:00');
  cek('website: tidak tampil saat mati', !/Penyesuaian Naskah/.test(W.halLayanan(C0, [], kini)));
  pn.aktif = true; const C1 = W.konteks({ set: S.set, proyek: [], penulis: [] }); const html = W.halLayanan(C1, [], kini);
  cek('website: catatan template + kartu saat dinyalakan', /Harga paket berlaku untuk naskah yang disiapkan dengan/.test(html) && /untuk-penulis\//.test(html) && /Rp\s?250\.000/.test(html) && /Layanan Tambahan/.test(html));
  cek('website: tidak menyebut ISBN', !L.adaIsbn(L.teksItem(pn)));
  const crd = html.slice(html.indexOf('<h3>Penyesuaian Naskah</h3>') - 400, html.indexOf('<h3>Penyesuaian Naskah</h3>') + 1500);
  cek('website: tidak ikut potongan promo', !/promo-saja/.test(crd.slice(crd.indexOf('lk-harga'), crd.indexOf('lk-harga') + 400)));
  // invoice per proyek
  const p = PB.proyekBaru({ id: 'p1', judul: 'Buku', jenis: 'buku_referensi', penulis: [] }); p.layanan = { id: 'terbit_akademik', promo: true, promo_persen: 30, promo_nama: 'Program Perintis' };
  let u = B.usulanLayanan(p, S.set); cek('tanpa centang: tidak ada baris', !u.baris.some((b) => b.item_id === 'lw_penyesuaian_naskah'));
  p.layanan.penyesuaian = true; u = B.usulanLayanan(p, S.set); const bp = u.baris.find((b) => b.item_id === 'lw_penyesuaian_naskah');
  const diskonPaket = 449000 - L.hargaPromo(449000, { persen: 30, bulat: 1000 });
  cek('dicentang: baris Rp250.000 di invoice, promo hanya untuk paket', bp && bp.harga === 250000 && u.diskon === diskonPaket, u.diskon);
  p.layanan.penyesuaian_gratis = true; p.layanan.penyesuaian_alasan = 'Program Perintis'; u = B.usulanLayanan(p, S.set);
  cek('digratiskan: baris tetap harga normal, dipotong 100%', u.diskon === diskonPaket + 250000 && /Penyesuaian Naskah digratiskan \(Program Perintis\)/.test(u.catatan) && /Potongan Program Perintis 30%/.test(u.catatan));
  cek('total invoice = paket promo saja', B.total(u) === L.hargaPromo(449000, { persen: 30, bulat: 1000 }));

  // --- 3. balasan cepat WhatsApp ---
  S.set.web.template_drive = { akademik: 'https://docs.google.com/document/d/abc/edit?rtpof=true', novel: '' };
  const k = WA.paketBisnis(); const bc = Object.fromEntries(k.balasan.map((x) => [x[0], x[1]]));
  cek('balasan baru: /template /alur /bayar /dataspkk', ['/template', '/alur', '/bayar', '/dataspkk'].every((x) => bc[x]));
  cek('balasan lama tetap ada', ['/layanan', '/form', '/rekening', '/status', '/naskah', '/isbn', '/terimakasih'].every((x) => bc[x]));
  cek('/template memakai tautan dari Pengaturan dan menyebut Penyesuaian Naskah bila tampil', bc['/template'].includes('https://docs.google.com/document/d/abc') && /Rp\s?250\.000/.test(bc['/template']));
  pn.aktif = false; cek('/template tanpa Penyesuaian Naskah saat layanan mati', !/Penyesuaian/.test(WA.paketBisnis().balasan.find((x) => x[0] === '/template')[1]));
  cek('/bayar memakai rekening dari Profil', /BSI 123 a\.n\. PT Laraya/.test(bc['/bayar']));
  cek('/status meminta judul dan nama penulis', /judul naskah dan nama penulis/.test(bc['/status']));
  cek('/dataspkk meminta NIK, alamat KTP, nomor HP untuk SPKK', /NIK/.test(bc['/dataspkk']) && /sesuai KTP/.test(bc['/dataspkk']) && /Nomor HP/.test(bc['/dataspkk']) && /SPKK/.test(bc['/dataspkk']) && /Perpustakaan Nasional/.test(bc['/dataspkk']));
  cek('/dataspkk diberi keterangan penanda tangan SPKK', /penanda tangan SPKK/.test(k.balasan.find((x) => x[0] === '/dataspkk')[2]));

  // --- 4. pesan yang dibaca calon penulis tidak menyuruh mengetik pintasan ---
  S.set.web.form_naskah = 'https://forms.gle/xyz'; S.set.profil.form_naskah = 'https://forms.gle/xyz';
  const k2 = WA.paketBisnis(); const keCalon = [k2.salam, k2.luar, ...k2.balasan.map((x) => x[1])];
  cek('salam, luar jam kerja, dan balasan tidak menyuruh mengetik /pintasan', keCalon.every((t) => !/(^|\s)\/[a-z]+/.test(t.replace(/https?:\/\/\S+/g, ''))), keCalon.find((t) => /(^|\s)\/[a-z]+/.test(t.replace(/https?:\/\/\S+/g, ''))));
  cek('salam dan luar jam kerja memuat tautan layanan dan formulir', [k2.salam, k2.luar].every((t) => /layanan\//.test(t) && t.includes('https://forms.gle/xyz')));
  globalThis.PBU.esc = (x) => String(x == null ? '' : x);
  const hb = WA.halamanBisnis();
  cek('bantuan Pengaturan: pintasan hanya untuk admin', /hanya bekerja bila <b>Anda \(admin\)<\/b>/.test(hb));

  console.log(gagal ? `\n${gagal} uji GAGAL` : '\nSemua uji lulus'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
