// Uji Tanggal pengajuan ISBN v1.18 tanpa browser (node tests/uji_tanggal_isbn.js):
// tanggal & nomor surat ISBN, tahun buku, surat keterangan/sertifikat/pesan WA "terbit" hanya setelah tanggal terbit lewat
global.window = globalThis;
const dengar = {}; global.document = { addEventListener: (j, f) => { (dengar[j] = dengar[j] || []).push(f); } };
require('../js/data.js'); require('../js/core.js'); require('../js/bisnis.js'); require('../js/dokumen.js'); require('../js/docx.js'); require('../js/tata.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, Dk = globalThis.PBDokumen, T = globalThis.PBTata;
let gagal = 0; const cek = (n, k) => { if (!k) { gagal++; console.log('GAGAL:', n); } else console.log('ok  ', n); };
const teks = (dok) => dok.blok.map((b) => (b.teks || '') + (b.kanan || '') + (b.kiri ? JSON.stringify(b.kiri) : '') + (b.baris ? JSON.stringify(b.baris) : '') + (b.kolom ? JSON.stringify(b.kolom) : '')).join('\n');
PB.hariIni = () => '2026-12-16';

// --- stub lingkungan dashboard untuk memuat hal-proyek.js ---
const toast = []; let simpan = 0;
const S = globalThis.PBS = { set: { profil: { merek: 'LARAYA', nama_pt: 'PT Laraya', singkatan: 'LRY', direktur: 'Dir', kota: 'Samarinda' }, nomor: {}, checklist: {}, tenggat: {} }, proyek: [], keu: [], tmp: {} };
const U = globalThis.PBU = { esc: (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), kamus: () => kamus,
  nomor: async (jenis, tanggal) => { const r = PB.nomorBerikut(S.set.nomor, jenis, S.set.profil, tanggal); S.set.nomor[r.kunci] = r.n; return r.nomor; },
  simpanProyek: async () => { simpan++; }, toast: (t, j) => toast.push([t, j]), renderTetap: () => {}, f: {}, lini: () => ({ ukuran: { tinggi_mm: 250, lebar_mm: 176 } }) };
globalThis.PBHal = {}; globalThis.PBAksi = {}; globalThis.PBUnggah = {};
require('../js/hal-proyek.js'); require('../js/pesan-wa.js');
const HP = globalThis.PBHalProyek; const AKSI = globalThis.PBAksi;

const kamus = { a: PB.penulisBaru({ id: 'a', nama: 'Ani', alamat: 'Jl. Satu' }) };
const p = PB.proyekBaru({ id: 'p1', judul: 'Buku Uji', jenis: 'buku_referensi', penulis: [{ penulis_id: 'a', peran: 'penulis' }] });

(async () => {
  // 1. bawaan: kosong = hari ini
  cek('bawaan kosong', PB.tanggalPengajuanIsbn(p) === '' && PB.tanggalDokIsbn(p) === '2026-12-16' && PB.tahunBuku(p) === '2026');
  let c = await HP.ctxDok(p, 'suratIsbn');
  cek('tanpa tanggal: surat bertanggal hari ini', c.tanggal === '2026-12-16' && c.nomor === 'ISBN/001/LRY/XII/2026');
  const nomorLama = c.nomor;
  c = await HP.ctxDok(p, 'suratIsbn'); cek('nomor tidak berubah tanpa perubahan tanggal', c.nomor === nomorLama && S.set.nomor.isbn_2026 === 1);

  // 2. isi tanggal pengajuan 4 Januari 2027
  p.isbn.tanggal_pengajuan = '2027-01-04';
  cek('tanggal pengajuan terbaca', PB.tanggalPengajuanIsbn(p) === '2027-01-04' && PB.tanggalDokIsbn(p) === '2027-01-04');
  cek('tahun buku ikut 2027 bila tanggal terbit kosong', PB.tahunBuku(p) === '2027');
  c = await HP.ctxDok(p, 'suratIsbn');
  cek('surat ISBN: tanggal + nomor Januari 2027', c.tanggal === '2027-01-04' && c.nomor === 'ISBN/001/LRY/I/2027');
  const s1 = teks(Dk.suratIsbn(p, c)); cek('surat permohonan tercetak 4 Januari 2027', /Samarinda, 4 Januari 2027/.test(s1) && /ISBN\/001\/LRY\/I\/2027/.test(s1));
  c = await HP.ctxDok(p, 'suratIsbn'); cek('nomor 2027 tidak dibuat dua kali', c.nomor === 'ISBN/001/LRY/I/2027' && S.set.nomor.isbn_2027 === 1);
  const ck = await HP.ctxDok(p, 'keaslian', 'a'); cek('SPKK memakai tanggal pengajuan', ck.tanggal === '2027-01-04' && ck.nomor === '');
  cek('SPKK draf & penulis tercetak 4 Januari 2027', /Samarinda, 4 Januari 2027/.test(teks(Dk.spkk(p, ck, 'draf', kamus.a))) && /Samarinda, 4 Januari 2027/.test(teks(Dk.spkk(p, ck, 'penulis', kamus.a))));
  for (const j of ['perjanjianBersama', 'keteranganTerbit', 'sertifikat', 'telaah']) { const cx = await HP.ctxDok(p, j, 'a'); cek(`${j} tetap tanggal hari ini`, cx.tanggal === '2026-12-16' && (!cx.nomor || /\/XII\/2026$/.test(cx.nomor))); }

  // 3. tanggal terbit mengalahkan tanggal pengajuan untuk tahun buku
  p.metadata.tanggal_terbit = '2028-02-01'; cek('tahun buku dari tanggal terbit', PB.tahunBuku(p) === '2028');
  p.metadata.tanggal_terbit = '';
  // 4. tanpa ISBN: tanggal pengajuan diabaikan
  p.isbn.pakai = false; cek('tanpa ISBN: tanggal pengajuan diabaikan', PB.tanggalDokIsbn(p) === '2026-12-16' && PB.tahunBuku(p) === '2026'); p.isbn.pakai = true;

  // 5. kolofon EPUB / Kotak Kado
  const B = { p, judul: p.judul, subjudul: '', penulis: [kamus.a], editor: [], book_chapter: false, akademik: true, profil: S.set.profil };
  const kol = T.kolofonTeks(B).join('\n'); cek('kolofon: edisi & hak cipta 2027', /Edisi pertama, 2027/.test(kol) && /Hak cipta © 2027/.test(kol));

  // 6. kembali ke hari ini: nomor kembali ke bulan berjalan
  S.pk = p; await AKSI['isbn-tgl-pengajuan-hapus']();
  cek('tombol hapus mengosongkan tanggal', p.isbn.tanggal_pengajuan === '');
  c = await HP.ctxDok(p, 'suratIsbn'); cek('kembali: nomor baru bulan Desember 2026', c.tanggal === '2026-12-16' && c.nomor === 'ISBN/002/LRY/XII/2026');

  // 7. masukan tanggal: tidak boleh mundur
  const ubah = (v) => Promise.all((dengar.change || []).map((f) => f({ target: { value: v, dataset: { aksiUbah: 'isbn-tgl-pengajuan' } } })));
  await ubah('2026-12-01'); cek('tanggal mundur ditolak', p.isbn.tanggal_pengajuan === '' && toast.some(([t, j]) => j === 'peringatan' && /hari ini atau sesudahnya/.test(t)));
  await ubah('2027-01-04'); cek('tanggal ke depan disimpan', p.isbn.tanggal_pengajuan === '2027-01-04');
  await ubah('2026-12-16'); cek('tanggal hari ini boleh', p.isbn.tanggal_pengajuan === '2026-12-16');
  await ubah('2027-01-04');

  // 8. panel di tab ISBN
  const html = HP.panelTanggalIsbn(p);
  cek('panel: kolom + min hari ini + catatan', /Tanggal pengajuan ISBN/.test(html) && /min="2026-12-16"/.test(html) && /value="2027-01-04"/.test(html) && /buat ulang PDF\/layout/.test(html) && /Tahun di buku saat ini: <b>2027<\/b>/.test(html));
  p.isbn.spkk_kirim = '2026-12-10'; cek('panel: peringatan SPKK lama', /kirim ulang SPKK versi penulis/.test(HP.panelTanggalIsbn(p)));

  // 9. lembar isian: perkiraan terbit dari tanggal pengajuan + 30 hari
  const lembar = HP.lembarIsbn(p, { dummy: 'd.pdf', lampiran: 'l.pdf', sampul: 's.jpg' });
  cek('lembar isian: perkiraan terbit Februari 2027', /Perkiraan bulan dan tahun terbit:\nFebruari 2027/.test(lembar));

  // 10. "terbit" hanya setelah tanggal terbit lewat
  const cs = { profil: S.set.profil, set: { teks_pola: D.TEKS_POLA }, kamus, tanggal: '2026-12-16', nomor: 'SKT/001', pakai_ttd: false };
  p.metadata.tanggal_terbit = '2027-01-20';
  let k = Dk.keteranganTerbit(p, cs, { semua: true }); let tk = teks(k);
  cek('keterangan: tanggal terbit belum lewat → penerimaan naskah', /SURAT KETERANGAN PENERIMAAN NASKAH/.test(tk) && !/Tanggal terbit/.test(tk) && /Penerimaan Naskah/.test(k.judul_berkas));
  let sr = teks(Dk.sertifikat(p, cs, kamus.a, 'Penulis')); cek('sertifikat: belum terbit → tanpa "terbit"', !/terbit 20 Januari/.test(sr));
  const W = globalThis.PBPesanWa; const wa = (kode) => W.PESAN[kode].buat(p, kamus.a, { pr: S.set.profil, set: S.set });
  cek('WA terbit: belum lewat → dijadwalkan', /dijadwalkan terbit pada 20 Januari 2027/.test(wa('terbit')) && !/resmi terbit/.test(wa('terbit')));
  cek('WA sertifikat: belum terbit → penerimaan naskah', /surat keterangan penerimaan naskah/.test(wa('sertifikat')));
  p.metadata.tanggal_terbit = '2026-12-10';
  k = Dk.keteranganTerbit(p, cs, { semua: true }); tk = teks(k);
  cek('keterangan: tanggal terbit lewat → terbit', /SURAT KETERANGAN TERBIT/.test(tk) && /Tanggal terbit/.test(tk));
  sr = teks(Dk.sertifikat(p, cs, kamus.a, 'Penulis')); cek('sertifikat: sudah terbit → tanggal terbit', /terbit 10 Desember 2026/.test(sr));
  cek('WA terbit: sudah lewat → resmi terbit', /resmi terbit pada 10 Desember 2026/.test(wa('terbit')));
  cek('WA sertifikat: sudah terbit → keterangan terbit', /surat keterangan terbit/.test(wa('sertifikat')));

  console.log(gagal ? `\n${gagal} GAGAL` : '\nSEMUA LULUS'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.log('GALAT', e); process.exit(1); });
