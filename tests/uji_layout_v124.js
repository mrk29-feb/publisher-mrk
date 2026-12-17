// Uji v1.24 tanpa browser (node tests/uji_layout_v124.js [naskah.md]):
// tata letak PDF memakai pdfmake sungguhan (vendor) dan font yang sama: kotak, judul subbab tidak tertinggal,
// baris yatim/janda, tabel (judul kolom + 2 baris), gambar diperkecil/digeser, soal pilihan ganda, indentasi.
// Tanpa argumen: fixture buku ajar tiruan. Dengan argumen: teks naskah (format # ## ###, **tebal**, *miring*, tabel |…|).
global.window = globalThis; globalThis.addEventListener = () => {};
global.document = { addEventListener: () => {}, querySelector: () => null };
const fs = require('fs'); const path = require('path');
require('../js/data.js'); require('../js/core.js'); require('../js/docx.js'); require('../js/tata.js');
const PB = globalThis.PB, D = globalThis.PB_DATA, DX = globalThis.PBDocx, T = globalThis.PBTata;
let gagal = 0; const cek = (n, k, info) => { if (!k) { gagal++; console.log('GAGAL:', n, info || ''); } else console.log('ok  ', n); };
// pdfmake + font dari berkas
const pm = require('../js/vendor/pdfmake.min.js'); globalThis.pdfMake = pm; pm.vfs = {};
const FONT = { 'ss4-400.woff': 'source-serif-4-latin-400-normal', 'ss4-400i.woff': 'source-serif-4-latin-400-italic', 'ss4-700.woff': 'source-serif-4-latin-700-normal', 'ss4-700i.woff': 'source-serif-4-latin-700-italic', 'ssa-400.woff': 'source-sans-3-latin-400-normal', 'ssa-400i.woff': 'source-sans-3-latin-400-italic', 'ssa-700.woff': 'source-sans-3-latin-700-normal', 'ssa-700i.woff': 'source-sans-3-latin-700-italic', 'lora-400.woff': 'lora-latin-400-normal', 'lora-400i.woff': 'lora-latin-400-italic', 'lora-700.woff': 'lora-latin-700-normal', 'lora-700i.woff': 'lora-latin-700-italic', 'dmserif.woff': 'dm-serif-display-latin-400-normal' };
Object.entries(FONT).forEach(([k, v]) => { pm.vfs[k] = fs.readFileSync(path.join(__dirname, '..', 'fonts', v + '.woff')).toString('base64'); });
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
T.gambarSiap = async (src) => (src ? { data: PNG, w: 1200, h: 900 } : null);

// teks → model blok (seperti hasil DX.baca)
const runsDari = (t) => { const out = []; t.split(/(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*)/).forEach((s) => { if (!s) return; if (/^\*\*\*.*\*\*\*$/.test(s)) out.push({ x: s.slice(3, -3), b: true, i: true }); else if (/^\*\*.*\*\*$/.test(s)) out.push({ x: s.slice(2, -2), b: true }); else if (/^\*.*\*$/.test(s)) out.push({ x: s.slice(1, -1), i: true }); else out.push({ x: s }); }); return out; };
const modelDari = (teks) => {
  const blok = []; const gambar = {}; let ng = 0; const baris = teks.split(/\r?\n/);
  for (let k = 0; k < baris.length; k++) {
    const b0 = baris[k]; if (!b0.trim()) continue;
    const m = b0.match(/^(#{1,3})\s+(.*)$/); if (m) { blok.push({ t: ['h1', 'h2', 'h3'][m[1].length - 1], runs: runsDari(m[2]) }); continue; }
    if (/^\|/.test(b0)) { const rows = []; while (k < baris.length && /^\|/.test(baris[k])) { if (!/^\|\s*-{3}/.test(baris[k])) rows.push(baris[k].replace(/^\||\|$/g, '').split('|').map((c) => ({ paragraf: [runsDari(c.trim())] }))); k++; } blok.push({ t: 'tabel', baris: rows, kepala: true }); continue; }
    const b = { t: 'p', runs: runsDari(b0) }; const t = DX.teks(b.runs).replace(/\s+/g, ' ').trim();
    // gambar sebelum keterangan "Gambar x.y — …" (peta konsep tinggi, gambar lain lebar)
    if (/^gambar \d+\.\d+\s*[—–-]/i.test(t) && blok.length && !/daftar gambar/i.test(JSON.stringify(blok.slice(-8).map((x) => x.runs && DX.teks(x.runs))))) { ng++; gambar['g' + ng] = { data: PNG }; const tinggi = /peta konsep/i.test(t); const uk = (tinggi ? (process.env.PK || '11x14') : (process.env.GB || '12x8')).split('x').map(Number); blok.push({ t: 'gambar', rid: 'g' + ng, cx: uk[0] * 360000, cy: uk[1] * 360000 }); }
    if (t.length < 140 && b.runs.filter((r) => r.x.trim()).every((r) => r.b) && !/[.:;,]$/.test(t)) b.kandidat_judul = true;
    blok.push(b);
  }
  return { blok, gambar, catatan: {}, temuan: [], statistik: {} };
};
const imporSeperti = (mAsli) => { const m = JSON.parse(JSON.stringify(mAsli)); const r = DX.bersihkanManual(m.blok); m.blok = r.blok; m.blok.forEach((b) => { if (b.t === 'p' && DX.miripKeterangan(b)) b.t = 'caption'; }); return m; };

const ISI = 'Paragraf isi yang cukup panjang untuk menjelaskan pokok bahasan kepada pembaca, lengkap dengan contoh penerapan di lapangan dan rujukan yang relevan bagi mahasiswa vokasi di berbagai daerah.';
const FIXTURE = () => {
  const bab = (n) => [`# Judul Bab ${n} tentang Kredensial Digital`, '## Tujuan Pembelajaran', ISI + ' tambahan'.repeat((+process.env.GES || 0) * n), '## Peta Konsep', `*Gambar ${n}.0 — Peta konsep Bab ${n} (diagram buatan penulis).*`, '## Materi',
    ...Array.from({ length: 6 }, (_, s) => [`### ${n}.${s + 1} Pengakuan: Jembatan antara Belajar, Bekerja, dan Melanjutkan Studi bagian ${s + 1}`, ...Array.from({ length: 3 + (s % 3) }, (_, q) => (ISI + ' ').repeat(2 + ((q + s + n) % 4))),
      s === 2 ? `Kotak Wawasan: ${ISI} ${ISI}` : '', s === 3 ? `***Tabel ${n}.1 — Perbandingan kredensial***\n\n| **A** | **B** | **C** |\n| --- | --- | --- |\n${Array.from({ length: 9 }, (_, r) => `| baris ${r + 1} | ${ISI.slice(0, 60)} | isi |`).join('\n')}` : '',
      s === 4 ? `*Gambar ${n}.1 — Diagram alur penerbitan kredensial.*` : ''].filter(Boolean)).flat(),
    '## Latihan', '### Pilihan Ganda', ...Array.from({ length: 10 }, (_, q) => [`${q + 1}. Pertanyaan pilihan ganda nomor ${q + 1} yang menanyakan konsep penting dari bab ini...?`, 'a. pilihan pertama', 'b. pilihan kedua yang agak panjang sehingga perlu dibungkus ke baris berikutnya bila halaman sempit sekali', 'c. pilihan ketiga', 'd. pilihan keempat']).flat()];
  return ['# Kata Pengantar', ISI, ISI, ...[1, 2, 3, 4].map(bab).flat(), '# Daftar Pustaka', 'Penulis, A. (2023). Judul buku. Penerbit.'].join('\n\n');
};
const arg = process.argv[2]; const teksNaskah = arg ? fs.readFileSync(arg, 'utf8') : FIXTURE();
const model = imporSeperti(modelDari(teksNaskah));
const p = PB.proyekBaru({ id: 'uji', judul: 'Penerapan Blockchain di Pendidikan Vokasi', subjudul: 'Sertifikat kompetensi, portofolio keahlian, gamifikasi, dan kemitraan dunia industri', jenis: 'buku_ajar', lini: 'akademik', penulis: [] });
p.naskah = { model };
const set = { profil: Object.assign({}, D.PROFIL_BAWAAN || {}, { merek: 'LARAYA', kota: 'Samarinda' }), lini: D.LINI_BAWAAN };

// catat posisi akhir tiap node berkunci pada lintasan terakhir
const asli = T.pemutus; let log = [];
T.pemutus = (o) => { const f = asli(o); const run = []; log.push({ o, run }); const g = (ni, a, b, c, d, i) => { const r = f(ni, a, b, c, d, i); if (ni._node && ni._node._k) run.push({ node: ni._node, pos: ni.positions.map((x) => ({ pg: x.pageNumber, top: x.top, vr: x.verticalRatio, ih: x.pageInnerHeight })), i, d }); return r; }; g.ringkas = true; g.catat = f.catat; return g; };

(async () => {
  const B = T.susunBuku(p, set, {});
  const t0 = Date.now();
  const hasil = await T.pdf(B, set, { sampul: false, belakang: false });
  const dt = Date.now() - t0;
  console.log(`buku: ${B.bab.length} bab, ${hasil.statistik.halaman_total} halaman, ${dt} ms, ${hasil.statistik.penyesuaian.length} penyesuaian, ${(hasil.blob.size / 1024).toFixed(0)} KB`);
  const akhir = log[log.length - 1].run; // lintasan 2 (buku utuh)
  if (process.env.KUNCI) process.env.KUNCI.split(',').forEach((k) => { const xs = akhir.filter((x) => x.node._k === k); console.log(k, JSON.stringify(xs.map((x) => x.pos.map((q) => q.pg + '@' + Math.round(q.top)))));  const i = xs.length ? xs[0].i : -1; const d = xs.length ? xs[0].d : []; for (let g = i - 12; g < i; g++) if (d[g] && d[g]._k) console.log('  sebelum', d[g]._k, d[g]._j, JSON.stringify(d[g].margin), d[g].positions.map((q) => q.pageNumber).join(',')); });
  if (process.env.BANDING) { const ks = process.env.BANDING.split(','); log.forEach((L, li) => ks.forEach((k) => { const xs = L.run.filter((x) => x.node._k === k); if (xs.length) console.log('lintasan', li, k, xs.map((x) => x.pos.map((q) => q.pg + '@' + Math.round(q.top)).join(' ')).join(' | ')); })); }
  if (process.env.PUTUSAN) Object.entries(log[log.length - 1].o.putusan).forEach(([k, v]) => console.log('putusan', k, JSON.stringify(v)));
  if (process.env.CARI) { const tx = (n) => { const o = []; const jl = (v, d) => { if (d > 6 || v == null) return; if (typeof v === 'string') o.push(v); else if (Array.isArray(v)) v.forEach((w) => jl(w, d + 1)); else if (typeof v === 'object') jl(v.text, d + 1); }; jl(n.text, 0); return o.join(''); }; akhir.forEach((x) => { if (tx(x.node).includes(process.env.CARI)) console.log('cari', x.node._k, x.node._j, x.pos.map((q) => q.pg + '@' + Math.round(q.top)).join(' '), JSON.stringify(log[log.length-1].o.putusan[x.node._k] || null)); }); }
  // node terakhir per kunci (evaluasi terakhir)
  const per = new Map(); akhir.forEach((x) => per.set(x.node._k, x));
  const urut = [...per.values()].sort((a, b) => a.i - b.i);
  const halAwal = (x) => { const ps = x.pos; const akhir = ps[ps.length - 1].pg; if (x.node._j === 'fig') return akhir; if (x.node._j !== 'tab' && x.node._j !== 'kotak') return ps[0].pg; const per = new Map(); ps.forEach((q) => { if (!per.has(q.pg)) per.set(q.pg, new Set()); per.get(q.pg).add(Math.round(q.top)); }); for (const [pg, t] of per) if (t.size >= 2 || pg === akhir) return pg; return akhir; }; const halAkhir = (x) => x.pos[x.pos.length - 1].pg;
  let judulSendiri = [], yatim = [], janda = [], tabelPutus = [], kosongGambar = [];
  urut.forEach((x, k) => {
    const nx = urut[k + 1]; const j = x.node._j;
    if ((j === 'h' || j === 'cap') && x.pos[0].vr > 0.02 && nx && String(nx.node._k).split(':')[0] === String(x.node._k).split(':')[0]) {
      const u = halAkhir(x); const ok = nx.node._j === 'p' ? nx.pos.filter((q) => q.pg === u).length >= Math.min(2, nx.pos.length) : halAwal(nx) === u;
      if (!ok) (j === 'cap' ? tabelPutus : judulSendiri).push(`${x.node._k} hal ${u}: ${JSON.stringify(x.node.text).slice(0, 80)}`);
    }
    if (j === 'p' && halAkhir(x) !== halAwal(x)) { const a = x.pos.filter((q) => q.pg === halAwal(x)).length; const z = x.pos.filter((q) => q.pg === halAkhir(x)).length; if (a === 1 && x.pos[0].vr > 0.02) yatim.push(`${x.node._k} hal ${halAwal(x)}`); if (z === 1 && x.pos.length >= 3) janda.push(`${x.node._k} hal ${halAkhir(x)} (${x.pos.length} baris, ${a} di atas)`); }
    if (j === 'fig' && k > 0 && !((log[log.length - 1].o.putusan[String(x.node._k).replace(/:(\d+)$/, (m, n) => ':' + (n - 1))] || {}).putus)) { const pv = urut[k - 1]; if (halAkhir(pv) === halAwal(x) - 1 && ['p', 'h', 'cap'].includes(pv.node._j)) { const l = pv.pos[pv.pos.length - 1]; const sisa = l.top - l.vr * l.ih + l.ih - l.top; if (sisa > 70 && !(nx && nx.node._j === 'h')) kosongGambar.push(`${x.node._k} hal ${halAwal(x)} sisa ${Math.round(sisa)} pt`); } }
  });
  cek('tidak ada judul subbab yang tertinggal tanpa 2 baris teks/gambar sesudahnya', !judulSendiri.length, judulSendiri.slice(0, 5).join(' | '));
  cek('keterangan tabel selalu bersama awal tabelnya', !tabelPutus.length, tabelPutus.join(' | '));
  cek('tidak ada baris yatim (1 baris paragraf di dasar halaman)', !yatim.length, yatim.slice(0, 8).join(' | '));
  cek(`baris janda sangat sedikit (${janda.length})`, janda.length <= Math.max(1, Math.round(urut.length / 400)), janda.slice(0, 8).join(' | '));
  cek(`gambar tidak meninggalkan ruang kosong besar (${kosongGambar.length})`, kosongGambar.length <= 1, kosongGambar.join(' | '));
  // kotak, soal, indentasi
  const nodes = urut.map((x) => x.node);
  const kotak = nodes.filter((n) => n._j === 'kotak'); cek(`kotak wawasan dirender sebagai kotak (${kotak.length})`, kotak.length >= (arg ? 15 : 4) && kotak[0].table && kotak[0].table.body[0][0].fillColor);
  const kotakPutus = urut.filter((x) => x.node._j === 'kotak' && halAwal(x) !== halAkhir(x) && new Set(x.pos.filter((q) => q.pg === halAwal(x)).map((q) => Math.round(q.top))).size < 2).map((x) => x.node._k + ' hal ' + halAwal(x));
  cek('kotak tidak terpotong dengan 1 baris di halaman pertama; kotak pendek tidak dipotong', !kotakPutus.length && kotak.some((n) => n.table.dontBreakRows), kotakPutus.join(' | '));
  const lbl = kotak.length && kotak[0].table.body[0][0].stack[0].text[0]; cek('label kotak tebal', lbl && lbl.bold && /^Kotak Wawasan:/.test(lbl.text), JSON.stringify(lbl));
  const soal = nodes.filter((n) => n._j === 'p' && n.leadingIndent < 0 && n.alignment === 'left'); cek(`soal & opsi berindentasi gantung (${soal.length})`, soal.length >= (arg ? 200 : 40));
  const judul35 = nodes.find((n) => n._j === 'h' && JSON.stringify(n.text).includes('Pengakuan: Jembatan'));
  cek('judul subbab panjang rata kiri dengan indentasi gantung', !arg ? judul35 && judul35.alignment === 'left' && judul35.leadingIndent < 0 && judul35.margin[0] > 0 : true);
  const paraAwal = nodes.find((n, k) => n._j === 'p' && k > 0 && nodes[k - 1]._j === 'h' && n.style === 'isi' && !(n.leadingIndent < 0));
  cek('paragraf pertama sesudah judul juga menjorok (akademik)', paraAwal && paraAwal.leadingIndent === 14);
  const tab = nodes.filter((n) => n._j === 'tab'); cek('tabel: judul kolom diulang dan selalu bersama baris isi pertama (v1.26.1)', tab.length && tab.every((n) => n.table.headerRows === 1 && n.table.keepWithHeaderRows === (n._tinggiBaris[0] + n._tinggiBaris[1] <= T.TINGGI_BARIS_PECAH * 1.6 ? 1 : 0)));
  if (process.env.DUMP) { console.log('penyesuaian:', JSON.stringify(hasil.statistik.penyesuaian.slice(0, 40), null, 0)); fs.writeFileSync(process.env.DUMP, Buffer.from(await hasil.blob.arrayBuffer())); }
  // QC naskah vs PDF (teks per halaman lewat pdftotext, gambar per halaman lewat pdfimages) dan draf ber-watermark (pdf-lib)
  const cp = require('child_process'); const os = require('os'); const tmp = path.join(os.tmpdir(), 'uji-qc-' + process.pid + '.pdf');
  fs.writeFileSync(tmp, Buffer.from(await hasil.blob.arrayBuffer()));
  let adaAlat = true; try { cp.execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch (e) { adaAlat = false; }
  if (adaAlat) {
    const teks = cp.execFileSync('pdftotext', ['-raw', '-enc', 'UTF-8', tmp, '-'], { maxBuffer: 1 << 28 }).toString().split('\f');
    const gb = {}; cp.execFileSync('pdfimages', ['-list', tmp], { maxBuffer: 1 << 26 }).toString().split('\n').slice(2).forEach((l) => { const m = l.trim().split(/\s+/); if (m[0] && /^\d+$/.test(m[0]) && m[2] === 'image') gb[+m[0]] = (gb[+m[0]] || 0) + 1; });
    const halaman = teks.slice(0, hasil.statistik.halaman_total).map((t, k) => ({ teks: t, gambar: gb[k + 1] || 0 }));
    // teks PDF: halaman yang berakhir dengan judul subbab atau keterangan tabel (tanpa isi sesudahnya)
    const layout = cp.execFileSync('pdftotext', ['-layout', '-enc', 'UTF-8', tmp, '-'], { maxBuffer: 1 << 28 }).toString().split('\f');
    const judulSet = new Set(); B.bab.forEach((b) => b.blok.forEach((x) => { if (/^h[234]$/.test(x.t)) judulSet.add(DX.teks(x.runs).replace(/\s+/g, ' ').trim()); }));
    const terdampar = []; layout.slice(hasil.statistik.halaman_romawi, hasil.statistik.halaman_total).forEach((t, k) => { let L = t.split('\n').map((x) => x.trim()).filter(Boolean); if (L.length && /^\d+$/.test(L[L.length - 1])) L = L.slice(0, -1); if (!L.length) return; const akhir = L[L.length - 1]; const dua = L.slice(-2).join(' ').replace(/\s+/g, ' '); if (judulSet.has(akhir) || /^Tabel \d+\.\d+/.test(L[L.length - 1]) || /^Tabel \d+\.\d+/.test(L[L.length - 2] || '') && !/\s\d+$/.test(dua)) terdampar.push(`hal ${k + 1}: ${dua.slice(0, 70)}`); });
    cek('PDF: tidak ada halaman yang berakhir dengan judul subbab atau keterangan tabel', !terdampar.length, terdampar.slice(0, 8).join(' | '));
    const daftarIsi = halaman.slice(0, hasil.statistik.halaman_romawi).map((h) => h.teks).filter((t) => /^\s*Daftar Isi\s*$/m.test(t.split('\n').slice(0, 4).join('\n'))).join('\n');
    cek('daftar isi: semua nomor halaman terisi (tidak ada 000)', !/\s000\s*$/m.test(daftarIsi), (daftarIsi.match(/.*\s000\s*$/gm) || []).slice(0, 5).join(' | '));
    // nomor halaman di daftar isi cocok dengan halaman judul subbab sebenarnya (contoh 8 judul)
    const salahHal = []; daftarIsi.split('\n').forEach((l) => { const m = l.match(/^(.{6,80}?)\s+(\d{1,3})$/); if (!m || salahHal.length > 5) return; const hal = +m[2] + hasil.statistik.halaman_romawi; const t = (halaman[hal - 1] || {}).teks || ''; if (!t.replace(/\s+/g, ' ').includes(m[1].replace(/\s+/g, ' ').trim().slice(-25))) salahHal.push(l); });
    cek('daftar isi: nomor halaman menunjuk ke halaman judulnya', salahHal.length === 0, salahHal.join(' | '));
    const qc = T.periksaQc(B, halaman, hasil.statistik);
    cek('QC: semua bab aman untuk naskah yang utuh', qc.status === 'aman', JSON.stringify(qc.bab.filter((b) => b.status !== 'aman').map((b) => [b.judul, b.catatan, b.hilang.slice(0, 3)])));
    // naskah dengan paragraf dihapus dari model → QC harus menandai bab itu
    const bab0 = B.bab[0]; const iP = bab0.blok.findIndex((b, k) => k > 5 && b.t === 'p' && DX.teks(b.runs).split(' ').length > 30);
    const salin = Object.assign({}, B, { bab: B.bab.map((b, k) => (k === 0 ? Object.assign({}, b, { blok: b.blok.slice(0, iP).concat([{ t: 'p', runs: [{ x: 'Paragraf sisipan yang tidak pernah ada di PDF karena hanya ditambahkan pada uji ini untuk memastikan pemeriksaan bekerja.' }] }], b.blok.slice(iP)) }) : b)) });
    const qc2 = T.periksaQc(salin, halaman, hasil.statistik);
    cek('QC: paragraf yang tidak ada di PDF ditandai "cek"', qc2.bab[0].status === 'cek' && qc2.bab[0].jumlah_hilang === 1, JSON.stringify(qc2.bab[0]));
    console.log('QC kata (naskah→PDF):', qc.bab.map((b) => `${b.kata_naskah}→${b.kata_layout}`).join(' '), '| gambar', qc.bab.map((b) => `${b.gambar_naskah}/${b.gambar_layout}`).join(' '));
  } else console.log('lewati QC: pdftotext tidak ada');
  const L = require('../js/vendor/pdf-lib.min.js'); const t0d = Date.now(); const draf = await T.capDraf(hasil.blob, L, 'Dr. Andi Pratama, S.T., M.Kom.');
  fs.writeFileSync(tmp, Buffer.from(await draf.arrayBuffer()));
  if (adaAlat) { const tx = cp.execFileSync('pdftotext', ['-f', '5', '-l', '5', tmp, '-']).toString(); cek('draf: tanda DRAF dan nama penulis tergambar di halaman', /DRAF - Dr\. Andi Pratama/.test(tx) && draf.size > hasil.blob.size, tx.slice(0, 200)); }
  console.log('draf ber-watermark:', Date.now() - t0d, 'ms,', (draf.size / 1024).toFixed(0), 'KB'); if (process.env.DUMP) fs.writeFileSync(process.env.DUMP.replace(/\.pdf$/, '-draf.pdf'), Buffer.from(await draf.arrayBuffer()));
  fs.unlinkSync(tmp);
  console.log(gagal ? `\n${gagal} GAGAL` : '\nSemua lulus'); process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
