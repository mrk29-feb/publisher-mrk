// Uji v1.26 tanpa browser (node tests/uji_tabel_v126.js): tabel lebar dipaskan ke halaman (PDF, pdfmake sungguhan),
// huruf lebih kecil untuk tabel 6 kolom ke atas, dan baris "Sumber: …" di bawah tabel menjadi catatan kecil.
global.window = globalThis; globalThis.addEventListener = () => {};
global.document = { addEventListener: () => {}, querySelector: () => null };
const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
require('../js/data.js'); require('../js/core.js'); require('../js/docx.js'); require('../js/tata.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, T = globalThis.PBTata;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
const pm = require('../js/vendor/pdfmake.min.js'); globalThis.pdfMake = pm; pm.vfs = {};
const FONT = { 'ss4-400.woff': 'source-serif-4-latin-400-normal', 'ss4-400i.woff': 'source-serif-4-latin-400-italic', 'ss4-700.woff': 'source-serif-4-latin-700-normal', 'ss4-700i.woff': 'source-serif-4-latin-700-italic', 'ssa-400.woff': 'source-sans-3-latin-400-normal', 'ssa-400i.woff': 'source-sans-3-latin-400-italic', 'ssa-700.woff': 'source-sans-3-latin-700-normal', 'ssa-700i.woff': 'source-sans-3-latin-700-italic', 'lora-400.woff': 'lora-latin-400-normal', 'lora-400i.woff': 'lora-latin-400-italic', 'lora-700.woff': 'lora-latin-700-normal', 'lora-700i.woff': 'lora-latin-700-italic', 'dmserif.woff': 'dm-serif-display-latin-400-normal' };
Object.entries(FONT).forEach(([k, v]) => { pm.vfs[k] = fs.readFileSync(path.join(__dirname, '..', 'fonts', v + '.woff')).toString('base64'); });

// ukuran huruf sungguhan (lebar glif dari berkas font), seperti pengukur kanvas di peramban
const LH = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture', 'lebar_huruf.json'), 'utf8'));
T.ukur = (t, font, uk, tebal) => { const m = LH[(font === 'SourceSans' ? 'SourceSans' : 'SourceSerif') + (tebal ? '-b' : '-n')]; return [...String(t)].reduce((a, ch) => a + (m[ch] != null ? m[ch] : 0.55), 0) * uk; };
const sel = (t, b) => ({ paragraf: [[b ? { x: t, b: true } : { x: t }]] });
const tabel = (kepala, baris) => ({ t: 'tabel', kepala: true, baris: [kepala.map((x) => sel(x, true))].concat(baris.map((r) => r.map((x) => sel(x)))) });
const p = (t) => ({ t: 'p', runs: [{ x: t }] }); const cap = (t) => ({ t: 'caption', runs: [{ x: t }] });
const T21 = tabel(['Ciri aset', 'Sumber ketidakpastian', 'Dampak pada arus kas', 'Implikasi bagi penilaian', 'Implikasi bagi biaya modal', 'Implikasi bagi penganggaran modal'], [
  ['Pertumbuhan biologis', 'Laju tumbuh dan kelangsungan hidup stok yang dipengaruhi suhu, pakan, penyakit, dan kualitas perairan', 'Nilai aset berubah mengikuti pertumbuhan dan waktu panen, sedangkan arus kas masuk tertunda sampai panen dan tidak merata antarperiode', 'Proyeksi arus kas perlu memuat siklus produksi, waktu panen, dan perubahan nilai aset hayati, bukan asumsi penyusutan tetap', 'Risiko kegagalan biologis dan kebutuhan modal kerja yang terikat lama perlu tercermin dalam tingkat pengembalian yang disyaratkan', 'Horizon proyek mengikuti siklus biologis; analisis sensitivitas pada mortalitas dan harga panen'],
  ['Ketergantungan ekosistem', 'Kondisi terumbu karang, mangrove, padang lamun, dan kualitas perairan yang berada di luar kendali perusahaan', 'Degradasi ekosistem menurunkan hasil tangkapan, produktivitas budi daya, dan daya tarik wisata bahari', 'Risiko ekosistem masuk ke dalam proyeksi arus kas dan nilai terminal sebagai bagian dari fungsi produksi', 'Eksposur lingkungan menambah risiko usaha yang perlu dipertimbangkan dalam estimasi tingkat diskonto', 'Skenario degradasi dan pemulihan ekosistem dimasukkan dalam evaluasi kelayakan'],
  ['Sumber daya milik bersama', 'Perilaku pihak lain yang memanfaatkan sumber daya yang sama, termasuk penangkapan berlebih', 'Nilai dan keberlanjutan arus kas dipengaruhi faktor eksternal yang sulit dikendalikan perusahaan', 'Proyeksi perlu memperhitungkan faktor eksternal yang sulit diprediksi, bukan hanya kinerja internal perusahaan', 'Ketidakpastian yang berasal dari luar manajemen dapat memengaruhi persepsi risiko pemberi dana', 'Analisis opsi riil dan batas tangkapan lestari dalam keputusan investasi']]);
const T8 = tabel(['No', 'Provinsi', 'Kabupaten/Kota', 'Komoditas', 'Produksi 2022 (ton)', 'Produksi 2023 (ton)', 'Pertumbuhan (%)', 'Keterangan'], Array.from({ length: 6 }, (_, k) => [String(k + 1), 'Kalimantan Timur', 'Kutai Kartanegara', 'Rumput laut kering', '12.345,67', '13.579,24', '9,99', 'Data sementara dari dinas kelautan dan perikanan setempat']));
const T3 = tabel(['A', 'B', 'C'], [['1', '2', '3'], ['satu', 'dua', 'tiga']]);
const isi = 'Paragraf isi yang cukup panjang untuk menjelaskan pokok bahasan kepada pembaca, lengkap dengan contoh penerapan di lapangan.';
const blok = [{ t: 'h1', runs: [{ x: 'Ekonomi Biru' }] }, p(isi), cap('Tabel 2.1 Ciri ekonomi aset kelautan dan implikasinya bagi keputusan keuangan'), T21, p('Sumber: Diolah penulis'), p(isi), cap('Tabel 2.2 Produksi rumput laut'), T8, p('Sumber: BPS (2024)'), p('Keterangan: data 2023 angka sementara'), p(isi), T3, p(isi), p('Sumber: paragraf biasa yang bukan di bawah tabel tidak diubah gaya hurufnya.')];
const pj = PB.proyekBaru({ id: 'uji', judul: 'Keuangan Biru dalam Keputusan Korporasi', jenis: 'buku_ajar', lini: 'akademik', penulis: [] });
pj.naskah = { model: { blok, gambar: {}, catatan: {}, temuan: [], statistik: {} } };
const set = { profil: Object.assign({}, D.PROFIL_BAWAAN || {}, { merek: 'LARAYA', kota: 'Samarinda' }), lini: D.LINI_BAWAAN };

(async () => {
  // fungsi lebar langsung
  const L = 320;
  const cekLebar = (b, nama) => {
    const kol = Math.max(...b.baris.map((r) => r.length)); const body = b.baris.map((r, ri) => r.map((c) => ({ text: c.paragraf[0][0].x, bold: ri === 0 })));
    const lk = T.lebarKolomTabel(body, kol, L, 'SourceSans', 8.6); const total = lk.widths.reduce((a, x) => a + x, 0) + kol * 8 + (kol + 1) * 0.3;
    cek(`${nama}: total lebar ${total.toFixed(1)} pt ≤ lebar isi ${L} pt, huruf ${lk.fontSize} pt`, total <= L + 0.01 && total >= L - 2, JSON.stringify(lk));
    return lk;
  };
  const a = cekLebar(T21, 'Tabel 6 kolom (Tabel 2.1)'); cek('tabel 6 kolom memakai huruf lebih kecil, tetapi tidak di bawah 7 pt', a.fontSize <= 7.6 && a.fontSize >= 7);
  const b = cekLebar(T8, 'Tabel 8 kolom'); cek('tabel 8 kolom: kolom "No" lebih sempit dari kolom Keterangan', b.widths[0] < b.widths[7] / 2, JSON.stringify(b.widths));
  const c = cekLebar(T3, 'Tabel 3 kolom pendek'); cek('tabel pendek tetap huruf normal', c.fontSize === 8.6);
  const sempit = tabel(Array.from({ length: 12 }, (_, k) => 'Kolom' + k), [Array.from({ length: 12 }, () => 'Pertanggungjawaban')]); const d = cekLebar(sempit, 'Tabel 12 kolom berkata panjang'); cek('tabel sangat lebar: huruf turun sampai batas 6,6 pt, lalu kata dipenggal', d.fontSize === 6.6 && !d.muat);
  const uk = (x) => x.length * 5; const pg = T.penggalKata('memperhitungkan', 44, uk);
  cek(`kata panjang dipenggal di batas suku kata: "${pg}"`, /^[a-z]+- /.test(pg) && pg.replace(/- /g, '') === 'memperhitungkan' && pg.split(' ').every((x) => uk(x) <= 44));
  cek('kata yang muat tidak dipenggal', T.penggalKata('modal', 42, uk) === 'modal');
  // catatan
  cek('Sumber di bawah tabel dikenali', T.catatanTabel(blok, 4) === 'tabel');
  cek('Keterangan sesudah Sumber juga dikenali', T.catatanTabel(blok, 9) === 'tabel');
  cek('Sumber yang bukan di bawah tabel tidak diubah', T.catatanTabel(blok, 13) === '');
  cek('paragraf isi sesudah tabel tidak diubah', T.catatanTabel(blok, 12) === '');
  // render PDF sungguhan
  const B = T.susunBuku(pj, set, {});
  const hasil = await T.pdf(B, set, { sampul: false, belakang: false });
  const tmp = path.join(os.tmpdir(), 'uji-tabel-' + process.pid + '.pdf'); fs.writeFileSync(tmp, Buffer.from(await hasil.blob.arrayBuffer()));
  if (process.env.DUMP) fs.copyFileSync(tmp, process.env.DUMP);
  let ada = true; try { cp.execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch (e) { ada = false; }
  if (ada) {
    // teks yang di luar kotak halaman tidak ikut pdftotext -cropbox; bandingkan teks penuh vs teks dalam batas halaman
    const isiHal = cp.execFileSync('pdftotext', ['-raw', '-enc', 'UTF-8', tmp, '-']).toString().replace(/\s+/g, ' ');
    const bbox = cp.execFileSync('pdftotext', ['-bbox', tmp, '-']).toString(); const lebarHal = +((bbox.match(/<page width="([\d.]+)"/) || [])[1] || 0);
    let keluar = 0; bbox.replace(/<word xMin="([\d.]+)" yMin="[\d.]+" xMax="([\d.]+)"/g, (m, x0, x1) => { if (+x1 > lebarHal - 20) keluar++; return m; });
    cek('PDF: tidak ada kata yang terpotong di tepi kanan halaman', lebarHal > 0 && keluar === 0, `${keluar} kata dekat/lewat tepi kanan (lebar ${lebarHal})`);
    cek('PDF: isi kolom terakhir Tabel 2.1 tercetak', /Horizon proyek mengikuti siklus/.test(isiHal) && /batas tangkapan lestari/.test(isiHal));
    const potong = (isiHal.match(/\S+- \S+/g) || []).filter((x) => !/^(Sumber|—)/.test(x)); console.log('     kata dipenggal di PDF:', potong.slice(0, 8).join(', ') || '(tidak ada)');
    const isiTabel = isiHal.slice(isiHal.indexOf('Ciri aset'), isiHal.indexOf('Sumber: BPS')); const sebaris = cp.execFileSync('pdftotext', ['-layout', '-enc', 'UTF-8', tmp, '-']).toString().split('\n').map((l) => (l.match(/[a-z]+- [a-z]+/g) || [])).flat(); cek('PDF: potongan kata yang dipenggal tidak pernah berada di baris yang sama', sebaris.length === 0, sebaris.slice(0, 6).join(', ')); const satuHuruf = isiTabel.split(' ').filter((x) => /^[a-z]{1,2}$/.test(x) && !['di', 'ke', 'ya'].includes(x)); cek('PDF: tidak ada potongan kata 1–2 huruf tanpa tanda hubung', satuHuruf.length === 0, satuHuruf.slice(0, 10).join(','));
  } else console.log('lewati: pdftotext tidak ada');
  // node catatan di PDF: gaya tabel, kecil, rata kiri
  const nodes = []; const jl = (v) => { if (Array.isArray(v)) v.forEach(jl); else if (v && typeof v === 'object') { nodes.push(v); jl(v.stack); } };
  const ctx = { idBab: 'x', ket: [], sub: [], gambar: {} }; const G = { tabel: { font: 'SourceSans', fontSize: 8.6 }, isi: { font: 'SourceSerif', fontSize: 10, lineHeight: 1.35 }, h2: {}, h3: {}, h4: {}, ak: true, pustaka: { font: 'SourceSerif', fontSize: 9 } };
  const out = await T.blokPdf(blok.slice(1), ctx, G, 320, {}); jl(out);
  const nSumber = out.find((n) => JSON.stringify(n.text || '').includes('Diolah penulis'));
  cek('PDF: "Sumber: Diolah penulis" bergaya catatan tabel (kecil, rata kiri, tanpa indentasi)', nSumber && nSumber.style === 'tabel' && nSumber.fontSize < 8.6 && nSumber.alignment === 'left' && !nSumber.leadingIndent, JSON.stringify(nSumber && { s: nSumber.style, f: nSumber.fontSize, a: nSumber.alignment }));
  const nBiasa = out.find((n) => JSON.stringify(n.text || '').includes('paragraf biasa yang bukan'));
  cek('PDF: "Sumber:" yang bukan di bawah tabel tetap paragraf isi', nBiasa && nBiasa.style === 'isi');
  const tab = out.filter((n) => n.table && n.table.headerRows === 1); cek('PDF: tabel 6+ kolom diberi huruf kecil pada node', tab.length === 3 && tab[0].fontSize <= 7.6 && !tab[2].fontSize);
  fs.unlinkSync(tmp);
  console.log(gagal ? `\n${gagal} uji gagal` : '\nsemua uji lulus'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
