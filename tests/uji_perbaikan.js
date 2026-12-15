// Uji pemeriksa format referensi, tabel/gambar, dan perbaikan aman (node tests/uji_perbaikan.js)
global.window = globalThis;
require('../js/data.js'); require('../js/core.js'); require('../js/kamus.js'); require('../js/periksa.js');
const K = globalThis.PBPeriksa;
let gagal = 0; const cek = (nama, kondisi) => { if (!kondisi) { gagal++; console.log('GAGAL:', nama); } else console.log('ok  ', nama); };
const R = (x) => [{ x }];
const sel = (x) => ({ paragraf: [R(x)] });

// PNG 1x1 → ubah lebar/tinggi di header IHDR
const png = (w, h) => { const b = Buffer.alloc(33); Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0); b.writeUInt32BE(13, 8); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return 'data:image/png;base64,' + b.toString('base64'); };
const jpg = (w, h) => { const b = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, 0x03]); return 'data:image/jpeg;base64,' + b.toString('base64'); };
const u1 = K.ukuranPiksel(png(1200, 800)); cek('ukuran PNG', u1 && u1.w === 1200 && u1.h === 800);
const u2 = K.ukuranPiksel(jpg(640, 480)); cek('ukuran JPEG', u2 && u2.w === 640 && u2.h === 480);

const str = { depan: [], bab: [{ judul: 'Pendahuluan', gambar: { r1: { data: png(300, 200) }, r2: { data: png(2000, 1200) }, r3: { data: png(900, 600) } }, blok: [
  { t: 'p', runs: R('Menurut Porter (1986), strategi penting (Barney, 1991; Kotler dan Keller, 2016). Menurut Teece dkk. (1997) dan Teece et al. (1997) itu sama (Ansoff 1965).') },
  { t: 'caption', runs: R('Tabel 1.1 Data responden') },
  { t: 'tabel', baris: [[sel('No'), sel('Nama'), sel('Umur'), sel('Kota'), sel('Kerja'), sel('Gaji'), sel('Status'), sel('Catatan')], [sel('1'), sel('A'), sel('20'), sel('B'), sel('C'), sel('D'), sel('E'), sel('F')]] },
  { t: 'caption', runs: R('Tabel 1.2 Gabung') },
  { t: 'tabel', baris: [[sel('Kelompok'), sel('Nilai')], [{ paragraf: [R('')], lanjut: true }, sel('5')]] },
  { t: 'p', runs: R('Sumber: Data diolah (2024)') },
  { t: 'gambar', rid: 'r1', cx: 5 * 914400, cy: 3 * 914400 },
  { t: 'caption', runs: R('Gambar 1.1 Bagan kecil') },
  { t: 'gambar', rid: 'r2', cx: 5 * 914400, cy: 3 * 914400, apung: true },
  { t: 'caption', runs: R('Gambar 1.2 Bagan besar') },
  { t: 'p', runs: R('Sumber: Penulis (2024)') },
  { t: 'gambar', rid: 'r3', cx: 5 * 914400, cy: 3 * 914400 },
  { t: 'caption', runs: R('Tabel 1.3 Tangkapan layar') },
] }], belakang: [{ jenis: 'pustaka', judul: 'Daftar Pustaka', blok: [
  { t: 'pustaka', runs: [{ x: 'Ansoff, H. I. (1965). ' }, { x: 'Corporate strategy', i: 1 }, { x: '. McGraw-Hill.' }] },
  { t: 'pustaka', runs: [{ x: 'Barney, J. (1991). Firm resources and sustained competitive advantage. ' }, { x: 'Journal of Management, 17', i: 1 }, { x: '(1), 99–120. https://doi.org/10.1177/014920639101700108' }] },
  { t: 'pustaka', runs: [{ x: 'Kotler, P., & Keller, K. L. (2016). ' }, { x: 'Marketing management', i: 1 }, { x: '. Pearson.' }] },
  { t: 'pustaka', runs: [{ x: 'Porter, M. E. (1985). ' }, { x: 'Competitive advantage', i: 1 }, { x: '. Free Press.' }] },
  { t: 'pustaka', runs: R('Teece, David, Pisano, Gary, Shuen, Amy. Dynamic Capabilities And Strategic Management. Strategic Management Journal, 1997, 18(7).') },
] }] };

K.periksa(str, { akademik: true, lebar_isi_pt: 320 }).then((h) => {
  const kel = (k) => h.kelompok.find((x) => x.kode === k); const kode = h.kelompok.map((k) => k.kode); console.log(kode.join(', '));
  const tb = kel('tahun_beda'); cek('tahun_beda Porter 1986 vs 1985', !!(tb && tb.item.some((x) => /Porter/.test(x.kata))));
  cek('Porter tidak masuk sitasi_hilang', !(kel('sitasi_hilang') && kel('sitasi_hilang').item.some((x) => /Porter/.test(x.kata))));
  const gy = kel('pustaka_gaya'); cek('pustaka_gaya menandai entri Teece', !!(gy && gy.item.some((x) => /Teece/.test(x.kata + ' ' + (x.konteks || '')))));
  cek('sitasi_format (dkk/et al., koma, dan/&)', !!kel('sitasi_format'));
  cek('tabel_lebar', !!(kel('tabel_lebar') && kel('tabel_lebar').item.some((x) => /1\.1/.test(x.kata))));
  cek('sel_gabung', !!(kel('sel_gabung') && kel('sel_gabung').item.some((x) => /1\.2/.test(x.kata))));
  const ts = kel('tanpa_sumber'); cek('tanpa_sumber Tabel 1.1', !!(ts && ts.item.some((x) => /Tabel 1\.1/.test(x.kata))));
  cek('Tabel 1.2 punya sumber', !(ts && ts.item.some((x) => /Tabel 1\.2/.test(x.kata))));
  cek('Gambar 1.2 punya sumber', !(ts && ts.item.some((x) => /Gambar 1\.2/.test(x.kata))));
  cek('gambar_buram Gambar 1.1', !!(kel('gambar_buram') && kel('gambar_buram').item.some((x) => /1\.1/.test(x.kata))));
  cek('Gambar 1.2 tidak buram', !(kel('gambar_buram') && kel('gambar_buram').item.some((x) => /1\.2/.test(x.kata))));
  cek('gambar_apung', !!kel('gambar_apung'));
  cek('tabel_gambar', !!(kel('tabel_gambar') && kel('tabel_gambar').item.some((x) => /Tabel 1\.3/.test(x.kata))));
  return K.periksa(str, { akademik: false });
}).then((h) => {
  cek('novel: tanpa_sumber tidak dicek', !h.kelompok.some((k) => k.kode === 'tanpa_sumber'));

  // ---- Perbaikan aman ----
  const s2 = { depan: [], bab: [{ judul: 'Bab', blok: [
    { t: 'h1', runs: R('Judul  bab') },
    { t: 'p', runs: [{ x: 'Analisa  ini dilakukan ,lalu hasilnya ( baik ) sebesar 20 % atau Rp. 5.000 di ' }, { x: 'website', i: 1 }, { x: ' https://contoh.id/a,b. Praktek kerja,lalu Analisa.' }] },
    { t: 'p', runs: R('“Kamu analisa dulu,” kata Rina. Lalu ia merubah rencana.') },
    { t: 'tabel', baris: [[{ paragraf: [R('Resiko  tinggi')] }]] },
  ] }], belakang: [{ jenis: 'pustaka', judul: 'Daftar Pustaka', blok: [{ t: 'pustaka', runs: R('Analisa  data. (2020).') }] }] };
  const P = K.rencanaPerbaikan(s2, { novel: true }); const ada = (kode, lama) => P.item.some((x) => x.kode === kode && (lama == null || x.lama === lama));
  console.log(P.item.map((x) => `${x.kode}:[${x.lama}]→[${x.ganti}]${x.dialog ? '(dialog)' : ''}`).join(' | '));
  cek('spasi ganda', ada('spasi_ganda'));
  cek('spasi sebelum koma', ada('spasi_tanda'));
  cek('spasi sesudah koma', ada('spasi_sesudah'));
  cek('spasi dalam kurung', ada('spasi_kurung'));
  cek('persen', ada('persen'));
  cek('rupiah', ada('rupiah'));
  cek('Analisa → Analisis', P.item.some((x) => x.lama === 'Analisa' && x.ganti === 'Analisis'));
  cek('praktek di awal kalimat dikoreksi', P.item.some((x) => x.lama === 'Praktek' && x.ganti === 'Praktik'));
  cek('analisa dalam dialog ditandai', P.item.some((x) => x.lama === 'analisa' && x.dialog));
  cek('merubah di luar dialog tidak ditandai dialog', P.item.some((x) => x.lama === 'merubah' && !x.dialog));
  cek('judul h1 tidak disentuh', !P.item.some((x) => x.runs === s2.bab[0].blok[0].runs));
  cek('daftar pustaka tidak disentuh', !P.item.some((x) => x.runs === s2.belakang[0].blok[0].runs));
  cek('URL tidak disentuh', !P.item.some((x) => /contoh\.id\/a$/.test(x.kiri)));
  cek('isi tabel ikut', P.item.some((x) => x.sel && x.lama === 'Resiko'));
  const pilih = new Set(P.item.map((x, i) => i).filter((i) => !P.item[i].dialog));
  const n = K.terapkanPerbaikan(P, pilih); const t = (r) => r.map((x) => x.x).join('');
  const p1 = t(s2.bab[0].blok[1].runs); console.log(p1);
  cek('jumlah diterapkan', n === pilih.size);
  cek('hasil paragraf', p1.startsWith('Analisis ini dilakukan, lalu hasilnya (baik) sebesar 20% atau Rp5.000 di website'));
  cek('kata miring tetap', s2.bab[0].blok[1].runs[1].x === 'website' && s2.bab[0].blok[1].runs[1].i === 1);
  cek('URL utuh; kata berhuruf kapital di tengah kalimat dibiarkan', p1.endsWith('https://contoh.id/a,b. Praktik kerja, lalu Analisa.'));
  const p2 = t(s2.bab[0].blok[2].runs); cek('dialog tetap, luar dialog diubah', p2.includes('analisa dulu') && p2.includes('mengubah rencana'));
  cek('tabel: Risiko tinggi', t(s2.bab[0].blok[3].baris[0][0].paragraf[0]) === 'Risiko tinggi');
  cek('judul tetap', t(s2.bab[0].blok[0].runs) === 'Judul  bab');
  const P2 = K.rencanaPerbaikan(s2, { novel: true }); cek('setelah diterapkan hanya dialog tersisa', P2.item.every((x) => x.dialog));
  const P3 = K.rencanaPerbaikan(s2, { novel: true, abaikan: ['kel:tidak_baku'] }); cek('abaikan tidak_baku', !P3.item.some((x) => x.kode === 'tidak_baku'));

// ---- perbaikan mekanis daftar pustaka (v1.16) ----
{
  const strP = { belakang: [{ jenis: 'pustaka', judul: 'Daftar Pustaka', blok: [
    { t: 'p', runs: R('Porter, M. E. (1990). The competitive advantage of nations. Free Press') },
    { t: 'p', runs: R('Barney, J. (1991). Firm resources and sustained competitive advantage. Journal of Management, 17(1), 99–120. doi:10.1177/014920639101700108') },
    { t: 'p', runs: R('Kesuma, M. R. (2024). Pengembangan SDM. Dalam A. Editor (Ed.), Bunga rampai SDM (hlm. 1–20). Kita Menulis.') },
    { t: 'p', runs: [{ x: 'Teece, D. J. (2007). Explicating dynamic capabilities. ' }, { x: 'Strategic Management Journal', i: 1 }, { x: ', 28(13), 1319–1350.' }] }] }] };
  const RP = K.rencanaPustaka(strP, {}); K.terapkanPerbaikan(RP, null);
  const html = strP.belakang[0].blok.map((b) => b.runs.map((x) => (x.i ? `<i>${x.x}</i>` : x.x)).join(''));
  cek('pustaka: judul buku dimiringkan + titik akhir', html[0] === 'Porter, M. E. (1990). <i>The competitive advantage of nations</i>. Free Press.');
  cek('pustaka: nama jurnal + volume miring, DOI https://doi.org/', html[1] === 'Barney, J. (1991). Firm resources and sustained competitive advantage. <i>Journal of Management, 17</i>(1), 99–120. https://doi.org/10.1177/014920639101700108');
  cek('pustaka: bab dalam buku (Dalam ...) dilewati', html[2].indexOf('<i>') < 0);
  cek('pustaka: entri yang sudah miring tidak diubah', html[3] === 'Teece, D. J. (2007). Explicating dynamic capabilities. <i>Strategic Management Journal</i>, 28(13), 1319–1350.');
}
  console.log(gagal ? `\n${gagal} GAGAL` : '\nSEMUA LULUS'); process.exit(gagal ? 1 : 0);
}).catch((e) => { console.error(e); process.exit(1); });
