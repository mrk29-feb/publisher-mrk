// Uji v1.25 tanpa browser (node tests/uji_koreksi_v125.js): gerbang koreksi manual.
// "Unduh Word untuk koreksi" memuat perbaikan otomatis (paragraf kosong dibuang, keterangan palsu jadi paragraf, huruf
// pertama keterangan kapital, kotak ber-Style Kotak); pembanding naskah koreksi vs naskah asli menandai bagian yang hilang.
global.window = globalThis; globalThis.addEventListener = () => {};
global.document = { addEventListener: () => {}, querySelector: () => null };
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
globalThis.JSZip = require('../js/vendor/jszip.min.js');
require('../js/data.js'); require('../js/core.js'); require('../js/kamus.js'); require('../js/periksa.js'); require('../js/docx.js');
globalThis.PBS = { set: {}, proyek: [], keu: [], tmp: {} };
globalThis.PBU = { esc: (x) => String(x == null ? '' : x), kamus: () => ({}), toast: () => {}, f: {} }; globalThis.PBHal = {}; globalThis.PBAksi = {}; globalThis.PBUnggah = {};
require('../js/hal-proyek.js');
const DX = globalThis.PBDocx, HP = globalThis.PBHalProyek;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
const P = (t, x) => Object.assign({ t: 'p', runs: [{ x: t }] }, x || {});
const asli = { gambar: {}, blok: [
  { t: 'h1', runs: [{ x: 'Bab 1 Pendahuluan' }] },
  P('Paragraf pertama tentang blockchain dalam pendidikan tinggi yang cukup panjang untuk dicari kembali di naskah koreksi.'),
  P('   '), P(''),
  P('Gambar 6.2 memberi konteks tentang perkembangan teknologi di kampus dan bagaimana mahasiswa memakainya.', { t: 'caption' }),
  { t: 'caption', gaya_caption: true, runs: [{ x: 'Tabel 1.1 ', b: 1 }, { x: 'perbandingan tiga platform blockchain' }] },
  P('Kotak Wawasan: Blockchain mencatat transaksi secara permanen dan transparan bagi semua peserta jaringan.', { kotak: true }),
  { t: 'h1', runs: [{ x: 'Bab 2 Metode' }] },
  P('Metode penelitian memakai pendekatan kuantitatif dengan kuesioner yang disebar kepada seratus responden di tiga kampus.'),
  P('Data dianalisis dengan statistik deskriptif dan uji beda untuk melihat perbedaan antarkelompok mahasiswa.'),
] };
(async () => {
  const p = { judul: 'Uji Koreksi', subjudul: '', naskah: { model: asli } };
  const blob = await HP.naskahTertata(p, { koreksi: true });
  const buf = Buffer.from(await (blob.arrayBuffer ? blob.arrayBuffer() : new Response(blob).arrayBuffer()));
  const zip = await globalThis.JSZip.loadAsync(buf); const doc = await zip.file('word/document.xml').async('string');
  const par = doc.split('<w:p>').slice(1); const teksP = (x) => (x.match(/<w:t[^>]*>([^<]*)<\/w:t>/g) || []).map((y) => y.replace(/<[^>]+>/g, '')).join('');
  cek('tidak ada paragraf kosong (selain jeda sesudah tabel)', par.filter((x) => !/w:drawing|w:br/.test(x) && !teksP(x).trim()).length === 0, par.filter((x) => !teksP(x).trim()).length);
  const ket62 = par.find((x) => teksP(x).startsWith('Gambar 6.2'));
  cek('kalimat "Gambar 6.2 memberi ..." menjadi paragraf biasa, bukan Caption', ket62 && !/Caption/.test(ket62));
  const t11 = par.find((x) => teksP(x).startsWith('Tabel 1.1'));
  cek('keterangan tabel ber-Style Caption dan huruf pertama judulnya kapital', t11 && /Caption/.test(t11) && teksP(t11) === 'Tabel 1.1 Perbandingan tiga platform blockchain', t11 && teksP(t11));
  const kt = par.find((x) => teksP(x).startsWith('Kotak Wawasan'));
  cek('kotak tetap ber-Style Kotak', kt && /w:pStyle w:val="Kotak"/.test(kt));
  cek('judul bab ber-Heading 1', par.filter((x) => /Heading1/.test(x)).length === 2);
  cek('naskah asli tidak berubah', asli.blok.length === 10 && asli.blok[5].runs[1].x === 'perbandingan tiga platform blockchain');
  // pembanding: koreksi yang aman (huruf diperbaiki) vs koreksi yang menghapus paragraf
  const baik = JSON.parse(JSON.stringify(asli)); baik.blok[1].runs[0].x = baik.blok[1].runs[0].x.replace('pertama', 'pertama,');
  const q1 = DX.bandingkanNaskah(asli, baik);
  cek('koreksi kecil: semua bab aman', q1.status === 'aman' && q1.bab.length === 2, JSON.stringify(q1.bab.map((b) => b.catatan)));
  const rusak = JSON.parse(JSON.stringify(asli)); rusak.blok.splice(9, 1);
  const q2 = DX.bandingkanNaskah(asli, rusak);
  cek('paragraf terhapus ditandai di bab 2', q2.status === 'cek' && q2.bab[1].status === 'cek' && q2.bab[1].hilang.some((h) => /Data dianalisis/.test(h.teks)) && q2.bab[0].status === 'aman', JSON.stringify(q2.bab.map((b) => b.catatan)));
  const kurang = JSON.parse(JSON.stringify(asli)); kurang.blok = kurang.blok.slice(0, 7);
  const q3 = DX.bandingkanNaskah(asli, kurang);
  cek('bab yang hilang ditandai', q3.bab_baru === 1 && q3.bab[1].catatan.some((c) => /tidak ada/.test(c)));
  // susunan bab sama sesudah diunduh lalu dibaca ulang (tanpa DOMParser: cek teks Word memuat semua bagian asli)
  const semua = par.map(teksP).join(' ');
  const tdk = asli.blok.filter((b) => b.runs && b.runs.map((r) => r.x).join('').trim()).filter((b) => !semua.toLowerCase().includes(b.runs.map((r) => r.x).join('').trim().slice(10, 60).toLowerCase()));
  cek('Word koreksi memuat semua teks naskah asli', !tdk.length, tdk.map((b) => DX.teks(b.runs)).join(' / '));
  console.log(gagal ? `${gagal} GAGAL` : 'Semua lulus'); process.exit(gagal ? 1 : 0);
})();
