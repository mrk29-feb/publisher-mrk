// Uji v1.26.1 tanpa browser (node tests/uji_tabel_halaman_v1261.js): keterangan tabel tidak tertinggal sendirian di halaman,
// tabel dengan baris tinggi mulai tepat sesudah teks (baris boleh terpotong, judul kolom diulang), keterangan gambar ikut gambarnya.
global.window = globalThis; globalThis.addEventListener = () => {};
global.document = { addEventListener: () => {}, querySelector: () => null };
const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
require('../js/data.js'); require('../js/core.js'); require('../js/docx.js'); require('../js/tata.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, T = globalThis.PBTata;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
const pm = require('../js/vendor/pdfmake.min.js'); globalThis.pdfMake = pm; pm.vfs = {};
const FONT = { 'ss4-400.woff': 'source-serif-4-latin-400-normal', 'ss4-400i.woff': 'source-serif-4-latin-400-italic', 'ss4-700.woff': 'source-serif-4-latin-700-normal', 'ss4-700i.woff': 'source-serif-4-latin-700-italic', 'ssa-400.woff': 'source-sans-3-latin-400-normal', 'ssa-400i.woff': 'source-sans-3-latin-400-italic', 'ssa-700.woff': 'source-sans-3-latin-700-normal', 'ssa-700i.woff': 'source-sans-3-latin-700-italic', 'lora-400.woff': 'lora-latin-400-normal', 'lora-400i.woff': 'lora-latin-400-italic', 'lora-700.woff': 'lora-latin-700-normal', 'lora-700i.woff': 'lora-latin-700-italic', 'dmserif.woff': 'dm-serif-display-latin-400-normal' };
Object.entries(FONT).forEach(([k, v]) => { pm.vfs[k] = fs.readFileSync(path.join(__dirname, '..', 'fonts', v + '.woff')).toString('base64'); });

const LH = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture', 'lebar_huruf.json'), 'utf8'));
T.ukur = (t, font, uk, tebal) => { const m = LH[(font === 'SourceSans' ? 'SourceSans' : 'SourceSerif') + (tebal ? '-b' : '-n')]; return [...String(t)].reduce((a, ch) => a + (m[ch] != null ? m[ch] : 0.55), 0) * uk; };
const sel = (t, b) => ({ paragraf: [[b ? { x: t, b: true } : { x: t }]] });
const tabel = (kepala, baris) => ({ t: 'tabel', kepala: true, baris: [kepala.map((x) => sel(x, true))].concat(baris.map((r) => r.map((x) => sel(x)))) });
const p = (t) => ({ t: 'p', runs: [{ x: t }] }); const cap = (t) => ({ t: 'caption', runs: [{ x: t }] });
const kal = 'Keputusan keuangan usaha kelautan dipengaruhi oleh hubungan antara pemilik, manajer, nelayan mitra, pemerintah daerah, dan masyarakat pesisir yang bergantung pada kesehatan ekosistem laut.';
const panjang = (n) => Array.from({ length: n }, () => kal).join(' ');
// tabel 4 kolom dengan baris sangat tinggi (seperti Tabel 3.3 di naskah Keuangan Biru)
const T33 = tabel(['Aspek', 'Teori keagenan', 'Teori pemangku kepentingan', 'Pandangan berbasis sumber daya'], [
  ['Fokus utama', panjang(5), panjang(5), panjang(5)],
  ['Masalah pokok', panjang(4), panjang(5), panjang(4)],
  ['Implikasi keputusan', panjang(5), panjang(4), panjang(5)],
]);
const isi = 'Paragraf isi yang cukup panjang untuk menjelaskan pokok bahasan kepada pembaca, lengkap dengan contoh penerapan di lapangan dan kaitannya dengan keputusan pendanaan, investasi, serta pengelolaan risiko usaha kelautan.';
const set = { profil: Object.assign({}, D.PROFIL_BAWAAN || {}, { merek: 'LARAYA', kota: 'Samarinda' }), lini: D.LINI_BAWAAN };
let ada = true; try { cp.execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch (e) { ada = false; }
const halaman = (tmp) => cp.execFileSync('pdftotext', ['-layout', '-enc', 'UTF-8', tmp, '-']).toString().split('\f');
const render = async (blok) => {
  const pj = PB.proyekBaru({ id: 'uji', judul: 'Keuangan Biru dalam Keputusan Korporasi', jenis: 'buku_ajar', lini: 'akademik', penulis: [] });
  pj.naskah = { model: { blok, gambar: {}, catatan: {}, temuan: [], statistik: {} } };
  const hasil = await T.pdf(T.susunBuku(pj, set, {}), set, { sampul: false, belakang: false });
  const tmp = path.join(os.tmpdir(), 'uji-tabhal-' + process.pid + '.pdf'); fs.writeFileSync(tmp, Buffer.from(await hasil.blob.arrayBuffer()));
  if (process.env.DUMP) fs.copyFileSync(tmp, process.env.DUMP);
  const h = halaman(tmp); fs.unlinkSync(tmp); return h;
};
const baris = (t) => t.split('\n').filter((l) => l.trim()).length;

(async () => {
  // node tabel: baris tinggi boleh terpotong, keterangan + judul kolom + baris pertama bersama
  const G = { tabel: { font: 'SourceSans', fontSize: 8.6, lineHeight: 1.15 }, isi: { font: 'SourceSerif', fontSize: 10, lineHeight: 1.35 }, h2: {}, h3: {}, h4: {}, ak: true };
  const nTinggi = T.tabelPdf(T33, { idBab: 'x' }, 320, G);
  cek('tabel berbaris tinggi: baris boleh terpotong di pergantian halaman', nTinggi.table.dontBreakRows === false, JSON.stringify(nTinggi._tinggiBaris.map(Math.round)));
  cek('baris pertama yang sangat tinggi tidak dikunci utuh bersama judul kolom', nTinggi.table.keepWithHeaderRows === 0 && nTinggi.table.headerRows === 1, JSON.stringify(nTinggi._tinggiBaris.map(Math.round)));
  const nPendek = T.tabelPdf(tabel(['A', 'B', 'C'], [['1', '2', '3'], ['satu', 'dua', 'tiga']]), { idBab: 'x' }, 320, G);
  cek('tabel berbaris pendek: baris tidak dipotong', nPendek.table.dontBreakRows === true && nPendek.table.keepWithHeaderRows === 1);
  // keterangan tanpa label "Tabel" tepat di atas tabel dianggap keterangan tabel; keterangan di atas gambar menyatu dengan gambar
  const ctx = { idBab: 'x', ket: [], sub: [], gambar: {} };
  const out = await T.blokPdf([cap('Perbandingan tiga teori'), T33], ctx, G, 320, {});
  cek('keterangan tanpa label di atas tabel ikut aturan keterangan tabel', out[0]._j === 'cap', out[0]._j);
  // keterangan gambar di ATAS gambar menyatu dengan gambarnya; keterangan di bawah gambar tetap seperti biasa
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const asli = T.gambarSiap; T.gambarSiap = async (src) => (src ? { data: PNG, w: 1200, h: 900 } : null);
  const ctxG = { idBab: 'g', ket: [], sub: [], gambar: { r1: { data: PNG }, r2: { data: PNG } } };
  const outG = await T.blokPdf([cap('Gambar 2.1 Peta wilayah pesisir'), { t: 'gambar', rid: 'r1' }, p(isi), { t: 'gambar', rid: 'r2' }, cap('Gambar 2.2 Rantai nilai perikanan')], ctxG, G, 320, {});
  T.gambarSiap = asli;
  const figs = outG.filter((n) => n._j === 'fig');
  cek('keterangan di atas gambar disatukan dengan gambarnya (tidak terpisah halaman)', figs.length === 2 && figs[0].stack.length === 2 && figs[0].stack[0].style === 'caption' && figs[0].stack[1].image && figs[0].unbreakable, JSON.stringify(outG.map((n) => n._j)));
  cek('keterangan di bawah gambar tetap di bawah', figs[1] && figs[1].stack[1] && figs[1].stack[1].style === 'caption');
  cek('kedua keterangan gambar tetap tercatat untuk daftar gambar', ctxG.ket.filter((k) => k.jenis === 'gambar').length === 2, JSON.stringify(ctxG.ket.map((k) => k.jenis)));
  if (!ada) { console.log('lewati: pdftotext tidak ada'); console.log(gagal ? `\n${gagal} uji gagal` : '\nsemua uji lulus'); process.exit(gagal ? 1 : 0); }
  // render sungguhan: jumlah paragraf sebelum tabel divariasikan supaya keterangan jatuh di berbagai posisi halaman
  const capT = 'Tabel 3.3 Perbandingan teori keagenan, teori pemangku kepentingan, dan pandangan berbasis sumber daya pada keputusan keuangan usaha kelautan';
  // tabel kedua: banyak baris sedang (tidak tinggi), baris tidak dipotong
  const TS = tabel(['Aspek', 'Teori keagenan', 'Teori pemangku kepentingan', 'Pandangan berbasis sumber daya'], Array.from({ length: 12 }, (_, k) => ['Baris ' + (k + 1), panjang(1), 'Keputusan keuangan usaha kelautan dipengaruhi oleh hubungan antar pihak.', 'Sumber daya laut']));
  let sendiri = 0, kosong = 0, terpisah = 0; const catat = [];
  for (const [nama, TB] of [['baris tinggi', T33], ['baris sedang', TS]].filter((x) => !process.env.HANYA || x[0] === process.env.HANYA)) for (let n = +(process.env.N0 || 0); n <= +(process.env.N1 || 9); n++) {
    const blok = [{ t: 'h1', runs: [{ x: 'Teori Keuangan Biru' }] }].concat(Array.from({ length: n }, () => p(isi)), [cap(capT), TB, p('Sumber: Diolah penulis'), p(isi), p(isi)]);
    const hal = await render(blok);
    const iCap = hal.findIndex((h) => h.includes('Tabel 3.3') && !h.includes('Daftar Tabel'));
    const iKepala = hal.findIndex((h, k) => k >= iCap && /Pandangan/.test(h) && /Aspek +Teori keagenan/.test(h));
    if (iCap < 0 || iKepala !== iCap) terpisah++;
    // halaman keterangan harus juga memuat isi baris pertama tabel
    if (iCap >= 0 && (hal[iCap].match(/Keputusan keuangan|usaha kelautan|dipengaruhi oleh|Sumber daya laut/g) || []).length < 3) sendiri++;
    // halaman bab (kecuali terakhir) tidak boleh hampir kosong
    const bab = hal.map((h, k) => ({ h, k })).filter((x) => x.k >= iCap && x.k < hal.length - 1 && x.h.trim());
    const akhirBab = hal.findIndex((h) => /Sumber: Diolah penulis/.test(h));
    bab.filter((x) => x.k < akhirBab).forEach((x) => { if (baris(x.h) < 12) kosong++; });
    catat.push(`${nama} ${n}: ket hal ${iCap + 1}, kepala hal ${iKepala + 1}, baris/hal ${hal.slice(Math.max(0, iCap - 1), akhirBab + 1).map(baris).join('/')}`);
  }
  console.log('     ' + catat.join('\n     '));
  cek('keterangan tabel selalu sehalaman dengan judul kolom', terpisah === 0, terpisah + ' kasus');
  cek('keterangan tabel tidak pernah sendirian: baris isi pertama ikut di halamannya', sendiri === 0, sendiri + ' kasus');
  cek('tidak ada halaman yang hampir kosong sebelum akhir tabel', kosong === 0, kosong + ' halaman');
  console.log(gagal ? `\n${gagal} uji gagal` : '\nsemua uji lulus'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
