// Uji v1.23 tanpa browser (node tests/uji_naskah_manual.js [dump-naskah.txt ...]):
// impor membuang Daftar Isi, Daftar Gambar dan Tabel, halaman judul, dan baris "BAB n" ketikan penulis; mengenali keterangan
// "Gambar 1.1 — … | Sumber: …" tanpa Style Caption; Rapikan tidak ditawarkan bila bab sudah ber-Heading 1; penomoran x.0 dihormati.
// Fixture: tiruan naskah buku ajar dalam bentuk teks (# Heading 1, ## Heading 2, ### Heading 3, **tebal**, *miring*, tab dipertahankan).
// Argumen opsional: dump .txt dari naskah asli (tidak disimpan di repo) untuk diuji dengan pemeriksaan yang sama.
global.window = globalThis; globalThis.addEventListener = () => {};
const dengar = {}; global.document = { addEventListener: (j, f) => { (dengar[j] = dengar[j] || []).push(f); }, querySelector: () => null };
const fs = require('fs');
require('../js/data.js'); require('../js/core.js'); require('../js/kamus.js'); require('../js/periksa.js'); require('../js/docx.js');
const S = globalThis.PBS = { set: {}, proyek: [], keu: [], tmp: {} };
globalThis.PBU = { esc: (x) => String(x == null ? '' : x), kamus: () => ({}), toast: () => {}, f: {} }; globalThis.PBHal = {}; globalThis.PBAksi = {}; globalThis.PBUnggah = {};
require('../js/hal-proyek.js');
const DX = globalThis.PBDocx, HP = globalThis.PBHalProyek, K = globalThis.PBPeriksa;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };

// teks dump → model blok seperti hasil DX.baca (sebelum pembersihan)
const runsDari = (t) => { const out = []; t.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).forEach((s) => { if (!s) return; if (/^\*\*.*\*\*$/.test(s)) out.push({ x: s.slice(2, -2), b: true }); else if (/^\*.*\*$/.test(s)) out.push({ x: s.slice(1, -1), i: true }); else out.push({ x: s }); }); return out; };
const modelDari = (teks) => {
  const blok = [];
  teks.split(/\r?\n/).forEach((baris) => {
    if (!baris.trim()) return; const m = baris.match(/^(#{1,3})\s+(.*)$/);
    if (m) { blok.push({ t: ['h1', 'h2', 'h3'][m[1].length - 1], runs: runsDari(m[2]) }); return; }
    const b = { t: 'p', runs: runsDari(baris) }; const t = DX.teks(b.runs).replace(/\s+/g, ' ').trim();
    if (t.length < 140 && b.runs.filter((r) => r.x.trim()).every((r) => r.b) && !/[.:;,]$/.test(t)) b.kandidat_judul = true; // seperti DX.baca
    blok.push(b);
  });
  return { blok, gambar: {}, catatan: {}, temuan: [], statistik: {} };
};
// langkah pasca-baca yang sama dengan DX.baca
const imporSeperti = (mAsli) => { const m = JSON.parse(JSON.stringify(mAsli)); const r = DX.bersihkanManual(m.blok); m.blok = r.blok; m.blok.forEach((b) => { if (b.t === 'p' && DX.miripKeterangan(b)) b.t = 'caption'; }); m.dibuang = r.dibuang; return m; };

const ISI = 'Paragraf isi yang cukup panjang untuk menjelaskan pokok bahasan kepada pembaca, lengkap dengan contoh penerapan di lapangan dan rujukan yang relevan bagi mahasiswa vokasi.';
const babFixture = (n, judul) => `**BAB ${n}**\n\n# ${judul}\n\n## Tujuan Pembelajaran\n\n•  Menjelaskan konsep dasar bab ${n}.\n\n## Peta Konsep\n\n*Gambar ${n}.0 — Peta konsep Bab ${n} (diagram buatan penulis).*\n\n## Materi\n\n### ${n}.1 Subbab Pertama\n\n${ISI} Gambar ${n}.1 memperlihatkan alurnya.\n\n*Gambar ${n}.1 — Diagram alur penerbitan kredensial dari lembaga ke pemeriksa, ${'dengan uraian panjang tentang setiap tahap dan pihak yang terlibat, '.repeat(4)}| Sumber: Laporan Terbuka (2023), hlm. 12, CC BY 4.0.*\n\n${ISI} Tabel ${n}.1 merangkumnya.\n\n*Tabel ${n}.1 — Ringkasan konsep bab ${n}*\n\nTabel ${n}.1 menunjukkan bahwa setiap konsep punya makna bagi pendidikan vokasi.\n\n### ${n}.2 Subbab Kedua\n\n${ISI}\n\n## Rangkuman\n\n${ISI}\n\n## Latihan\n\n### Pilihan Ganda\n\n1. Soal pertama?\n\n### Essay\n\n1. Jelaskan.\n\n## Sumber Bab\n\nPenulis, A. (2023). Judul sumber. Penerbit.\n`;
const JUDUL = ['Dasar Teknologi Rantai Blok', 'Ekosistem Sekolah Kejuruan', 'Sertifikat dan Kredensial Mikro'];
const FIXTURE = [
  'CONTOH BUKU AJAR TEKNOLOGI', '**SERI BUKU TERBUKA**', '**Contoh Buku Ajar Teknologi**', '*Subjudul panjang tentang kredensial, portofolio, dan kemitraan industri*', 'Nama Penulis', 'Jurusan Contoh, Politeknik Contoh', '**2026**',
  '**Contoh Buku Ajar Teknologi**', '*Subjudul panjang tentang kredensial, portofolio, dan kemitraan industri*', 'Nama Penulis', '2026',
  '# Tentang Buku Ini dan Catatan Lisensi', ISI, '# Kata Pengantar', ISI, '# Cara Menggunakan Buku Ini', ISI,
  '# Daftar Isi', 'Kata Pengantar\t4', 'Cara Menggunakan Buku Ini\t5', ...JUDUL.map((j, i) => `**Bab ${i + 1}. ${j}**\t${11 + i * 15}`), '**Glosarium**\t60', '**Kunci Jawaban Pilihan Ganda**\t62', '**Daftar Pustaka**\t64', '**Indeks Istilah**\t66',
  '# Daftar Gambar dan Tabel', 'Gambar referensi direproduksi apa adanya dengan atribusi pada keterangannya masing-masing. Peta konsep adalah diagram buatan penulis, dan tabel disusun dalam bahasa Indonesia dari literatur yang dirujuk.',
  ...[].concat(...JUDUL.map((j, i) => [`### Bab ${i + 1}. ${j}`, `*Gambar ${i + 1}.0 — Peta konsep Bab ${i + 1} (diagram buatan penulis).*`, `*Gambar ${i + 1}.1 — Diagram alur penerbitan kredensial ${'dengan uraian panjang tentang setiap tahap, '.repeat(5)}| Sumber: Laporan Terbuka (2023).*`, `*Tabel ${i + 1}.1 — Ringkasan konsep bab ${i + 1}*`])),
  ...JUDUL.map((j, i) => babFixture(i + 1, j)),
  '# Glosarium', '**Blok** — kumpulan transaksi.', '# Kunci Jawaban Pilihan Ganda', ...JUDUL.map((j, i) => `### Bab ${i + 1}. ${j}\n\n1. A`), '# Daftar Pustaka', '## Buku dan laporan utama', 'Penulis, A. (2023). Judul buku. Penerbit.', '# Indeks Istilah', 'blok — Bab 1, Bab 3',
].join('\n\n');

const ujiNaskah = (nama, teks, harap) => {
  console.log(`\n--- ${nama} ---`);
  const asli = modelDari(teks); const m = imporSeperti(asli); const s = DX.susun(m); const nb = harap.bab;
  const dib = (k) => m.dibuang.find((d) => d.kode === k);
  cek(`${nama}: Daftar Isi ketikan penulis dibuang`, dib('daftar_isi_manual') && !m.blok.some((b) => DX.entriDaftarIsi(b) || /^daftar isi$/i.test(DX.teks(b.runs || []))), JSON.stringify(m.dibuang.map((d) => d.pesan)));
  cek(`${nama}: Daftar Gambar dan Tabel dibuang, termasuk baris ber-Heading 3 di dalamnya`, dib('daftar_gambar_manual') && !m.blok.some((b) => /^daftar gambar/i.test(DX.teks(b.runs || []))));
  cek(`${nama}: halaman judul dibuang, judul dan subjudul tersimpan`, dib('halaman_judul_manual') && s.judul_buku === harap.judul && s.subjudul === harap.subjudul && !s.tanpa_judul.length, `${s.judul_buku} | ${s.subjudul} | ${s.tanpa_judul.length}`);
  cek(`${nama}: ${nb} baris "BAB n" di atas judul bab dibuang`, dib('baris_bab_manual') && new RegExp(`^${nb} baris`).test(dib('baris_bab_manual').pesan) && !m.blok.some((b) => b.t === 'p' && DX.RE_BAB_SAJA.test(DX.teks(b.runs).trim())), dib('baris_bab_manual') && dib('baris_bab_manual').pesan);
  cek(`${nama}: bagian depan dikenali (Tentang Buku Ini…, Kata Pengantar, Cara Menggunakan Buku Ini)`, JSON.stringify(s.depan.map((d) => d.judul)) === JSON.stringify(['Tentang Buku Ini dan Catatan Lisensi', 'Kata Pengantar', 'Cara Menggunakan Buku Ini']), s.depan.map((d) => d.judul).join(' | '));
  cek(`${nama}: tepat ${nb} bab, judulnya bab sungguhan`, s.bab.length === nb && s.bab.every((b, i) => b.judul === harap.judulBab[i]), s.bab.map((b) => b.judul).join(' | '));
  cek(`${nama}: bagian belakang dikenali (Glosarium, Kunci Jawaban, Daftar Pustaka, Indeks Istilah)`, JSON.stringify(s.belakang.map((d) => d.jenis)) === JSON.stringify(['glosarium', 'kunci', 'pustaka', 'indeks']), s.belakang.map((d) => d.judul + ':' + d.jenis).join(' | '));
  cek(`${nama}: Kunci Jawaban tetap memuat subjudul per bab`, s.belakang[1].blok.filter((b) => b.t === 'h3').length === nb);
  const cap = [].concat(...s.bab.map((b) => b.blok)).filter((b) => b.t === 'caption'); const capTeks = cap.map((b) => DX.teks(b.runs));
  cek(`${nama}: ${harap.caption} keterangan "Gambar/Tabel x.y — …" dikenali sebagai Caption`, cap.length === harap.caption, `${cap.length}`);
  const sisaKet = [].concat(...s.bab.map((b) => b.blok)).filter((b) => b.t === 'p' && /^\s*(gambar|tabel)\s+\d+\.\d+\s*[—–]/i.test(DX.teks(b.runs)));
  cek(`${nama}: tidak ada keterangan berpemisah yang tertinggal sebagai paragraf`, !sisaKet.length, sisaKet.slice(0, 2).map((b) => DX.teks(b.runs).slice(0, 60)).join(' | '));
  cek(`${nama}: kalimat "Tabel x.y menunjukkan … ." tidak dijadikan keterangan`, !cap.some((b) => !b.runs.every((r) => r.i || !r.x.trim()) && /^(Gambar|Tabel) \d+\.\d+ \p{Ll}.*\.$/u.test(DX.teks(b.runs).trim())));
  cek(`${nama}: label dan judul pendek keterangan (tanpa pemisah dan "Sumber")`, capTeks.every((t) => { const k = DX.pecahKeterangan(t); return /^(Gambar|Tabel) \d+\.\d+$/.test(k.label) && !/^[—–:-]/.test(k.judul) && !/Sumber\s*:/.test(k.judul_pendek); }));
  cek(`${nama}: Rapikan tidak ditawarkan saat unggah (bab sudah ber-Heading 1)`, !HP.perluRapikan(m, 'akademik') && !HP.bisaRapikan(m) && !HP.perluRapikan(asli, 'akademik'));
  const R = HP.rencanaRapikan(asli, 'akademik');
  cek(`${nama}: Rapikan (bila dibuka paksa) tidak mengubah baris daftar isi atau "BAB n" menjadi Heading 1`, !R.some((x) => x.ke === 'h1'), R.filter((x) => x.ke === 'h1').map((x) => x.teks).join(' | '));
  return { m, s };
};

(async () => {
  ujiNaskah('tiruan buku ajar', FIXTURE, { bab: 3, judul: 'Contoh Buku Ajar Teknologi', subjudul: 'Subjudul panjang tentang kredensial, portofolio, dan kemitraan industri', judulBab: JUDUL, caption: 9 });

  // penomoran mulai dari x.0 (peta konsep): tidak dianggap loncat dan tidak dinomori ulang
  const { s } = ujiNaskah('ulang untuk penomoran', FIXTURE, { bab: 3, judul: 'Contoh Buku Ajar Teknologi', subjudul: 'Subjudul panjang tentang kredensial, portofolio, dan kemitraan industri', judulBab: JUDUL, caption: 9 });
  const h = await K.periksa({ depan: [], bab: s.bab, belakang: [] }, { akademik: true });
  const loncat = h.kelompok.find((x) => x.kode === 'nomor_loncat');
  cek('Gambar x.0, x.1, …: tidak ada temuan "penomoran tidak berurutan"', !loncat, loncat && JSON.stringify(loncat.item.slice(0, 3)));
  const rn = K.rencanaPenomoran(s.bab.map((b, i) => ({ nomor: i + 1, lokasi: `Bab ${i + 1}`, blok: b.blok })));
  cek('Rapikan penomoran tidak menggeser Gambar x.0 → x.1', !rn.keterangan.length, JSON.stringify(rn.keterangan.slice(0, 3).map((k) => k.lama + '→' + k.baru)));

  // naskah tanpa Heading 1 sama sekali: Rapikan tetap ditawarkan, baris daftar isi tidak diusulkan sebagai judul
  const polos = modelDari(['Daftar Isi', 'BAB I Pendahuluan ........ 1', 'BAB II Kajian Pustaka ........ 9', '**BAB I**', '**PENDAHULUAN**', ISI, '**1.1 Latar Belakang**', ISI, '**BAB II KAJIAN PUSTAKA**', ISI].join('\n\n'));
  const Rp = HP.rencanaRapikan(polos, 'akademik');
  cek('naskah tanpa Heading 1: Rapikan ditawarkan', HP.perluRapikan(polos, 'akademik'));
  cek('naskah tanpa Heading 1: daftar isi diusulkan untuk dibuang, barisnya tidak menjadi judul', Rp.some((x) => x.jenis === 'daftar_isi') && !Rp.some((x) => /\.{3}/.test(x.teks) && x.ke === 'h1'));
  cek('naskah tanpa Heading 1: "BAB I" + "PENDAHULUAN" menjadi satu Heading 1 pada baris judul, "BAB II KAJIAN PUSTAKA" Heading 1', Rp.filter((x) => x.ke === 'h1').map((x) => x.teks).join(' | ') === 'BAB I · PENDAHULUAN | BAB II KAJIAN PUSTAKA', Rp.filter((x) => x.ke === 'h1').map((x) => x.teks).join(' | '));
  const pi = imporSeperti(polos); cek('naskah tanpa Heading 1: impor hanya membuang judul dan baris daftar isi', pi.blok.length === polos.blok.length - 3 && pi.dibuang.length === 1 && pi.dibuang[0].kode === 'daftar_isi_manual' && pi.blok.some((b) => DX.teks(b.runs) === 'BAB I'), JSON.stringify(pi.dibuang));

  // Daftar Isi ber-Heading 1 diikuti isi bab tanpa Heading: hanya baris daftar yang dibuang
  const camp = modelDari(['# Kata Pengantar', ISI, '# Daftar Isi', 'Bab 1 Pendahuluan\t1', 'BAB I PENDAHULUAN', ISI, ISI, ISI, ISI, ISI, '# Bab 2 Metode', ISI].join('\n\n'));
  const ci = imporSeperti(camp); cek('Daftar Isi ber-Heading 1 lalu bab tanpa Heading: isi bab tidak ikut terbuang', ci.blok.filter((b) => DX.teks(b.runs) === ISI).length === 7 && ci.blok.some((b) => DX.teks(b.runs) === 'BAB I PENDAHULUAN'));

  // keterangan: pola yang dikenali dan yang tidak
  const k = (x, o) => DX.miripKeterangan(Object.assign({ runs: [{ x, i: !!(o && o.i), b: !!(o && o.b) }] }, o && o.tengah ? { tengah: true } : {}));
  cek('keterangan: "Tabel 1.1 Data penjualan", "Gambar 2.3: Kerangka", "Tabel 3.1. Hasil", "Gambar 1.1 — x | Sumber" dikenali', k('Tabel 1.1 Data penjualan') && k('Gambar 2.3: Kerangka pikir') && k('Tabel 3.1. Hasil uji') && k('Gambar 1.1 — ' + 'uraian '.repeat(80) + '| Sumber: X', { i: true }));
  cek('keterangan: kalimat "Tabel 1.1 menunjukkan … ." tidak dikenali', !k('Tabel 1.1 menunjukkan bahwa penjualan naik.') && !k('Gambar 2 memperlihatkan alur yang panjang sekali dan menjadi bagian dari paragraf isi buku ini.'));
  cek('pecah keterangan: "Gambar 1.1 — Judul | Sumber: …"', JSON.stringify(DX.pecahKeterangan('Gambar 1.1 — Judul | Sumber: Buku (2020)')) === JSON.stringify({ label: 'Gambar 1.1', judul: 'Judul | Sumber: Buku (2020)', judul_pendek: 'Judul' }));
  cek('pecah keterangan: "Tabel 2.1. Judul" dan "Tabel 3 Judul"', DX.pecahKeterangan('Tabel 2.1. Judul').label === 'Tabel 2.1' && DX.pecahKeterangan('Tabel 2.1. Judul').judul === 'Judul' && DX.pecahKeterangan('Tabel 3 Judul').judul === 'Judul');

  // dump naskah asli (opsional, tidak disimpan di repo)
  process.argv.slice(2).forEach((f) => {
    const teks = fs.readFileSync(f, 'utf8'); const judulBab = (teks.match(/^# .+$/gm) || []).map((x) => x.slice(2).trim()).filter((j) => !/^(tentang buku|kata pengantar|cara menggunakan|daftar|glosarium|kunci jawaban|indeks)/i.test(j));
    const r = ujiNaskah('naskah asli ' + f.split('/').pop(), teks, { bab: 12, judul: 'Penerapan Blockchain di Pendidikan Vokasi', subjudul: 'Sertifikat kompetensi, portofolio keahlian, gamifikasi, dan kemitraan dunia industri', judulBab, caption: (teks.match(/^\*(Gambar|Tabel) \d+\.\d+/gm) || []).length - 48 });
    console.log('   dibuang:', r.m.dibuang.map((d) => d.pesan).join(' / '));
  });

  console.log(gagal ? `\n${gagal} uji GAGAL` : '\nSemua uji lulus'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
