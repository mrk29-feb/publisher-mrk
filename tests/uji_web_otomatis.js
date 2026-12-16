// Uji v1.20 tanpa browser (node tests/uji_web_otomatis.js):
// nama berkas ZIP ISBN pendek, pembaruan website otomatis (Siap diajukan, nomor ISBN, tautan Google Play) dan penggabungan panggilan
global.window = globalThis; globalThis.addEventListener = () => {};
const dengar = {}; global.document = { addEventListener: (j, f) => { (dengar[j] = dengar[j] || []).push(f); }, querySelector: () => null };
require('../js/data.js'); require('../js/core.js'); require('../js/bisnis.js'); require('../js/dokumen.js'); require('../js/docx.js'); require('../js/tata.js');
const PB = globalThis.PB;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
PB.hariIni = () => '2026-12-16';

const toast = []; let simpan = 0; let jawab = true; const tanya = [];
const S = globalThis.PBS = { set: { profil: { merek: 'LARAYA' }, nomor: {}, checklist: {}, tenggat: {}, web: {} }, proyek: [], keu: [], tmp: {} };
const U = globalThis.PBU = { esc: (x) => String(x == null ? '' : x), kamus: () => ({}), simpanProyek: async () => { simpan++; }, simpanSet: async () => {}, toast: (t, j) => toast.push([t, j]), renderTetap: () => {}, render: () => {}, tutupModal: () => {}, modal: () => {}, f: {}, lini: () => ({ ukuran: { tinggi_mm: 250, lebar_mm: 176 } }),
  konfirmasi: (t) => { tanya.push(t); return t.startsWith('Buku sudah tayang') ? jawab : true; }, dataForm: (f) => f, sibuk: async (t, fn) => { try { return await fn(); } catch (e) { toast.push([e.message, 'galat']); return null; } } };
globalThis.PBHal = {}; globalThis.PBAksi = {}; globalThis.PBUnggah = {};
require('../js/hal-proyek.js');
const HP = globalThis.PBHalProyek; const AKSI = globalThis.PBAksi;

// --- 1. nama berkas ZIP pendek ---
const N = HP.NAMA_ZIP_ISBN;
cek('nama berkas di ZIP pendek', N.lampiran === '1 Lampiran.pdf' && N.dummy === '2 Dummy.pdf' && N.sampul === '3 Cover.jpg' && Object.values(N).every((x) => x.length <= 40));
const judulPanjang = 'Teori Pengambilan Keputusan Manajerial dalam Organisasi Modern: Pendekatan Ekonomi dan Perilaku';
const z = HP.namaZipIsbn({ judul: judulPanjang });
const bagJudul = z.replace(' - berkas ISBN.zip', '');
cek('judul di nama ZIP dipotong ≤ 40 karakter pada batas kata', bagJudul.length <= 40 && judulPanjang.startsWith(bagJudul) && !/\s$/.test(bagJudul), z);
cek('judul pendek tidak dipotong', HP.namaZipIsbn({ judul: 'Buku Uji' }) === 'Buku Uji - berkas ISBN.zip');
const alamat = 'D:\\Kerja\\LARAYA\\Proyek 2026\\Buku Akademik\\Pengajuan ISBN\\' + bagJudul + ' - berkas ISBN\\' + N.lampiran_belum;
cek('alamat ekstrak lima tingkat folder tetap di bawah 260 karakter', alamat.length < 200, alamat.length);
const lb = HP.lembarIsbn(PB.proyekBaru({ id: 'x', judul: 'Buku', jenis: 'buku_referensi', penulis: [] }), N);
cek('lembar isian menyebut nama berkas pendek', lb.includes('1 Lampiran.pdf') && lb.includes('2 Dummy.pdf') && lb.includes('3 Cover.jpg'));

(async () => {
  // --- 2. pemicu pembaruan otomatis di hal-proyek ---
  const terbit = []; globalThis.PBHalWeb = { terbitOtomatis: async (a) => { terbit.push(a); return true; } };
  const p = PB.proyekBaru({ id: 'p1', judul: 'Buku Uji', jenis: 'buku_referensi', penulis: [] }); S.pk = p; S.proyek = [p];
  globalThis.PBAlur = { gerbangAjukan: () => [] };
  tanya.length = 0; await AKSI['isbn-siap']();
  cek('Siap diajukan: website diperbarui otomatis tanpa pertanyaan', terbit.length === 1 && terbit[0] === 'siap diajukan' && tanya.length === 0 && p.isbn.siap_ajukan === '2026-12-16');
  cek('Siap diajukan: buku tampil di website', p.web.tampil === true);

  terbit.length = 0; await AKSI['isbn-catat-simpan']({ nomor: '978-623-00-0000-0', tanggal_isbn: '2026-12-16', tanggal_terbit: '', url_gplay: '' });
  cek('nomor ISBN diisi: website diperbarui', terbit.length === 1 && terbit[0] === 'nomor ISBN' && p.isbn.nomor === '978-623-00-0000-0');
  terbit.length = 0; tanya.length = 0; await AKSI['isbn-catat-simpan']({ nomor: '978-623-00-0000-0', tanggal_isbn: '2026-12-16', tanggal_terbit: '', url_gplay: '' });
  cek('nomor sama, tanpa tautan: tidak memperbarui', terbit.length === 0);

  // tautan Google Play lewat modal catat ISBN, dijawab "tidak"
  p.metadata.tanggal_terbit = '2027-01-14'; jawab = false; tanya.length = 0; terbit.length = 0;
  await AKSI['isbn-catat-simpan']({ nomor: '978-623-00-0000-0', tanggal_isbn: '2026-12-16', tanggal_terbit: '2027-01-14', url_gplay: 'https://play.google.com/store/books/details?id=abc' });
  cek('tautan Google Play: ditanya sudah tayang', tanya.some((t) => t.startsWith('Buku sudah tayang hari ini?')));
  cek('jawab tidak: tanggal terbit tetap, website tetap diperbarui', p.metadata.tanggal_terbit === '2027-01-14' && terbit.length === 1 && terbit[0] === 'tautan Google Play');

  // tautan Google Play lewat kolom di tab Terbit, dijawab "ya"
  const hook = U.padaUbah.find(Boolean); cek('pendengar kolom terpasang', U.padaUbah.length === 1);
  jawab = true; tanya.length = 0; terbit.length = 0;
  p.metadata.url_gplay = 'https://play.google.com/store/books/details?id=xyz';
  await hook('pp:metadata.url_gplay', 'https://play.google.com/store/books/details?id=abc', p.metadata.url_gplay);
  cek('jawab ya: tanggal terbit hari ini, label Segera terbit hilang', p.metadata.tanggal_terbit === '2026-12-16' && PB.sudahTerbit(p));
  cek('jawab ya: website diperbarui', terbit.length === 1);
  tanya.length = 0; terbit.length = 0; await hook('pp:metadata.url_gplay', p.metadata.url_gplay, p.metadata.url_gplay);
  cek('tautan tidak berubah: tidak ditanya, tidak diperbarui', tanya.length === 0 && terbit.length === 0);
  await hook('pp:metadata.url_gplay', 'x', ''); cek('tautan dikosongkan: tidak diperbarui', terbit.length === 0);
  await hook('pp:metadata.sinopsis', '', 'abc'); cek('kolom lain: tidak diperbarui', terbit.length === 0);
  tanya.length = 0; await hook('pp:metadata.url_gplay', '', 'https://play.google.com/store/books/details?id=baru');
  cek('tanggal terbit sudah hari ini: tidak ditanya lagi', tanya.length === 0 && terbit.length === 1);

  // gagal tidak menghalangi penyimpanan
  globalThis.PBHalWeb = { terbitOtomatis: async () => { throw new Error('jaringan putus.'); } }; toast.length = 0; const s0 = simpan;
  await AKSI['isbn-catat-simpan']({ nomor: '978-623-00-0000-1', tanggal_isbn: '2026-12-16', tanggal_terbit: '', url_gplay: '' });
  cek('gagal memperbarui: data tetap tersimpan dan ada catatan', p.isbn.nomor === '978-623-00-0000-1' && simpan > s0 && toast.some(([t]) => /Website belum diperbarui.*Perbarui website/.test(t)));

  // --- 3. HW.terbitOtomatis (hal-web.js) ---
  let kirim = 0; let rencana = 0; let tahan; const kosong = { kosong: false };
  globalThis.PBWeb = { bangun: async () => ({ files: { 'index.html': 'x' }, buku: [1], peringatan: [] }) };
  globalThis.PBPromo = {}; globalThis.PBSampul = {};
  globalThis.PBGitHub = { sisaHari: () => 30, dekripsi: async (t, s) => { if (s !== 'rahasia') throw new Error('salah'); return 'tok'; },
    rencana: async () => { rencana++; return { ubah: [{ path: 'buku/a/index.html', ukuran: 1 }], baru: [], hapus: ['lama.html'], sama: 3, kosong: false }; },
    pesanKomit: (r) => `Pembaruan website 2026-12-16: ${r.ubah.length} diperbarui${r.hapus.length ? ', ' + r.hapus.length + ' dihapus' : ''}`,
    jalankan: async (r) => { kirim++; if (tahan) await tahan; cek('mode otomatis tidak menghapus berkas lama', r.hapus.length === 0); return { url: 'u', sha: 's' }; } };
  globalThis.PB_SANDI = () => 'rahasia';
  require('../js/formulir.js'); require('../js/hal-web.js'); const HW = globalThis.PBHalWeb;
  toast.length = 0; let ok = await HW.terbitOtomatis('uji'); cek('tanpa token: tidak mengirim, ada catatan', ok === false && kirim === 0 && toast.some(([t]) => /token GitHub belum disimpan/.test(t)));
  S.set.web.github = { token: 'enc', repo: 'r/r', cabang: 'main' };
  toast.length = 0; ok = await HW.terbitOtomatis('uji'); cek('dengan token: satu kiriman, waktu terakhir dicatat', ok === true && kirim === 1 && S.set.web.github.terakhir && S.set.web.github.terakhir.sha === 's');
  cek('catatan berkas lama tidak dihapus', toast.some(([t]) => /1 berkas lama tidak dihapus/.test(t)));
  let lepas; tahan = new Promise((r) => { lepas = r; }); kirim = 0; rencana = 0;
  const a = HW.terbitOtomatis('satu'); await new Promise((r) => setTimeout(r, 5)); const b = HW.terbitOtomatis('dua'); const c = HW.terbitOtomatis('tiga');
  cek('panggilan berdekatan memakai pembaruan yang sama', a === b && b === c);
  lepas(); tahan = null; await a;
  cek('panggilan berdekatan: satu kiriman + satu susulan, bukan tiga', kirim === 2 && rencana === 2, kirim + '/' + rencana);
  globalThis.PBGitHub.rencana = async () => ({ ubah: [], baru: [], hapus: ['lama.html'], sama: 3, kosong: false }); kirim = 0; toast.length = 0;
  ok = await HW.terbitOtomatis('uji'); cek('hanya ada berkas lama: tidak mengirim apa pun', ok === true && kirim === 0 && toast.some(([t]) => /sudah sesuai/.test(t)));
  globalThis.PBGitHub.rencana = async () => { throw new Error('401 Bad credentials'); }; toast.length = 0;
  ok = await HW.terbitOtomatis('uji'); cek('repo gagal dibaca: catatan, tidak melempar galat', ok === false && toast.some(([t]) => /Website belum diperbarui/.test(t)));

  console.log(gagal ? `\n${gagal} uji GAGAL` : '\nSemua uji lulus'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
