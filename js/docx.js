/* ==========================================================================
   PUBLISHER STUDIO MRK: BACA & TULIS .DOCX (tanpa pustaka luar selain JSZip)
   - baca(): .docx → model blok (Style Word menentukan peran paragraf)
   - susun(): model → bagian depan, bab, bagian belakang
   - buat(): model dokumen sederhana → .docx (template naskah, surat, perjanjian)
   ========================================================================== */
(function (root) {
  'use strict';
  const X = {};

  // ---------------- peta Style Word → peran ----------------
  const PETA_GAYA = [
    [/^(petunjuk|instruction)/, 'abaikan'],
    [/^(title|judul buku|judul)$/, 'judul'], [/^(subtitle|subjudul|anak judul)$/, 'subjudul'],
    [/^(heading ?1|judul ?1|judul bab|bab)$/, 'h1'], [/^(heading ?2|judul ?2|subbab)$/, 'h2'], [/^(heading ?3|judul ?3|sub-?subbab)$/, 'h3'], [/^(heading ?[4-9]|judul ?[4-9])$/, 'h4'],
    [/^(caption|keterangan|keterangan gambar|keterangan tabel|judul tabel|judul gambar)$/, 'caption'],
    [/^(quote|intense quote|kutipan|block text|kutipan panjang)$/, 'kutipan'],
    [/^(bibliography|daftar pustaka|referensi|pustaka|references)$/, 'pustaka'],
    [/^(penulis bab|author|nama penulis)$/, 'penulis_bab'], [/^(afiliasi|affiliation)$/, 'afiliasi'],
    [/^(abstrak|abstract)$/, 'abstrak'], [/^(kata kunci|keywords?)$/, 'katakunci'],
    [/^(pemisah adegan|scene break)$/, 'pemisah'],
    [/^(toc ?\d|toc heading|daftar isi \d|table of figures)/, 'toc'],
    [/^(list paragraph|list bullet|list number|daftar|paragraf daftar|list)/, 'li']
  ];
  X.jenisGaya = (nama, id) => {
    const cari = (s) => { s = String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); for (const [re, j] of PETA_GAYA) if (re.test(s)) return j; return null; };
    return cari(nama) || cari(String(id || '').replace(/([a-z])([A-Z0-9])/g, '$1 $2')) || null;
  };

  const anak = (el, nama) => { const out = []; if (!el) return out; for (let c = el.firstElementChild; c; c = c.nextElementSibling) if (!nama || c.localName === nama) out.push(c); return out; };
  const satu = (el, nama) => anak(el, nama)[0] || null;
  const turunan = (el, nama) => (el ? Array.from(el.getElementsByTagName('*')).filter((x) => x.localName === nama) : []);
  const atr = (el, nama) => (el ? (el.getAttribute('w:' + nama) || el.getAttribute(nama) || el.getAttributeNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main', nama)) : null);
  const benar = (el) => !!el && !['0', 'false', 'off', 'none'].includes(String(atr(el, 'val') || '').toLowerCase());
  const parseXml = (s) => new DOMParser().parseFromString(s, 'application/xml');
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml', webp: 'image/webp' };

  // ---------------- BACA ----------------
  X.baca = async (berkas) => {
    const zip = await root.JSZip.loadAsync(berkas);
    const ambil = async (n) => { const f = zip.file(n); return f ? f.async('string') : null; };
    const docXml = await ambil('word/document.xml'); if (!docXml) throw new Error('Berkas ini bukan .docx yang sah (word/document.xml tidak ada).');
    const temuan = []; const tambahTemuan = (kode, tingkat, pesan, contoh) => { const ada = temuan.find((t) => t.kode === kode); if (ada) { ada.jumlah++; if (contoh && ada.contoh.length < 5) ada.contoh.push(contoh); } else temuan.push({ kode, tingkat, pesan, jumlah: 1, contoh: contoh ? [contoh] : [] }); };

    // Style
    const gaya = {}; const stXml = await ambil('word/styles.xml');
    if (stXml) anak(parseXml(stXml).documentElement, 'style').forEach((s) => { const id = atr(s, 'styleId'); gaya[id] = { nama: atr(satu(s, 'name'), 'val') || id, dasar: atr(satu(s, 'basedOn'), 'val'), outline: atr(satu(satu(s, 'pPr'), 'outlineLvl'), 'val'), tipe: atr(s, 'type') }; });
    const perenGaya = (id) => { let x = id; for (let i = 0; i < 6 && x; i++) { const g = gaya[x]; const j = X.jenisGaya(g ? g.nama : x, x); if (j) return j; if (g && g.outline != null && g.outline !== '' && +g.outline <= 3) return ['h1', 'h2', 'h3', 'h4'][+g.outline]; x = g && g.dasar; } return null; };

    // Relasi (gambar, tautan)
    const rel = {}; const relXml = await ambil('word/_rels/document.xml.rels');
    if (relXml) Array.from(parseXml(relXml).documentElement.children).forEach((r) => { rel[r.getAttribute('Id')] = { target: r.getAttribute('Target'), mode: r.getAttribute('TargetMode') }; });

    // Penomoran daftar
    const nomorFmt = {}; const numXml = await ambil('word/numbering.xml');
    if (numXml) {
      const nd = parseXml(numXml).documentElement; const abs = {};
      anak(nd, 'abstractNum').forEach((a) => { const lv = {}; anak(a, 'lvl').forEach((l) => { lv[atr(l, 'ilvl')] = atr(satu(l, 'numFmt'), 'val'); }); abs[atr(a, 'abstractNumId')] = lv; });
      anak(nd, 'num').forEach((n) => { nomorFmt[atr(n, 'numId')] = abs[atr(satu(n, 'abstractNumId'), 'val')] || {}; });
    }

    // Catatan kaki
    const catatan = {}; const fnXml = await ambil('word/footnotes.xml');
    const gambar = {};
    const muatGambar = async (rid) => {
      if (gambar[rid] !== undefined) return gambar[rid];
      const r = rel[rid]; if (!r || r.mode === 'External') { gambar[rid] = null; return null; }
      const path = r.target.startsWith('/') ? r.target.slice(1) : 'word/' + r.target.replace(/^\.\//, '');
      const f = zip.file(path); const ext = (path.split('.').pop() || '').toLowerCase();
      if (!f || !MIME[ext]) { gambar[rid] = null; tambahTemuan('gambar_format', 'peringatan', 'Ada gambar dengan format yang tidak bisa ditampilkan (misalnya EMF/WMF dari grafik Excel). Ganti dengan PNG/JPG.', path.split('/').pop()); return null; }
      gambar[rid] = { data: `data:${MIME[ext]};base64,` + await f.async('base64'), mime: MIME[ext], nama: path.split('/').pop() };
      return gambar[rid];
    };

    const tanganiGambar = async (c, ctx) => {
      if (turunan(c, 'txbxContent').length) { tambahTemuan('kotak_teks', 'peringatan', 'Ada kotak teks (text box). Isinya tidak ikut dibaca; pindahkan teksnya ke paragraf biasa.'); return; }
      const blip = turunan(c, 'blip')[0]; const imd = turunan(c, 'imagedata')[0];
      const rid = blip ? (blip.getAttribute('r:embed') || blip.getAttribute('embed')) : imd ? (imd.getAttribute('r:id') || imd.getAttribute('id')) : null;
      if (rid) { const ext = turunan(c, 'extent')[0]; ctx.gambar.push({ rid, cx: ext ? +ext.getAttribute('cx') : 0, cy: ext ? +ext.getAttribute('cy') : 0 }); await muatGambar(rid); return; }
      if (turunan(c, 'chart').length) tambahTemuan('grafik', 'peringatan', 'Ada grafik bawaan Word/Excel. Simpan grafik sebagai gambar lalu sisipkan ulang.');
      else tambahTemuan('objek', 'peringatan', 'Ada objek tertanam (misalnya grafik, SmartArt, atau rumus lama). Ganti dengan gambar PNG/JPG.');
    };
    // Run → potongan teks berformat
    const bacaRun = async (r, runs, ctx) => {
      const rPr = satu(r, 'rPr'); const fmt = {};
      if (rPr) { if (satu(rPr, 'b') && benar(satu(rPr, 'b'))) fmt.b = 1; if (satu(rPr, 'i') && benar(satu(rPr, 'i'))) fmt.i = 1; const va = atr(satu(rPr, 'vertAlign'), 'val'); if (va === 'superscript') fmt.sup = 1; if (va === 'subscript') fmt.sub = 1; if (satu(rPr, 'u') && atr(satu(rPr, 'u'), 'val') !== 'none') fmt.u = 1; }
      for (const c of anak(r)) {
        const n = c.localName;
        if (n === 't') runs.push(Object.assign({ x: c.textContent }, fmt));
        else if (n === 'tab') runs.push(Object.assign({ x: '\t' }, fmt));
        else if (n === 'br') { if (atr(c, 'type') === 'page') { ctx.pisahHalaman = true; tambahTemuan('pisah_halaman', 'info', 'Pemisah halaman manual diabaikan; layout mengatur halaman sendiri.'); } else runs.push({ x: '\n' }); }
        else if (n === 'noBreakHyphen' || n === 'softHyphen') runs.push(Object.assign({ x: n === 'noBreakHyphen' ? '-' : '' }, fmt));
        else if (n === 'footnoteReference' || n === 'endnoteReference') { const id = atr(c, 'id'); runs.push({ x: '', fn: id }); ctx.fn = true; }
        else if (n === 'drawing' || n === 'pict' || n === 'object') await tanganiGambar(c, ctx);
        else if (n === 'AlternateContent') { const pilih = satu(c, 'Choice') || satu(c, 'Fallback'); if (pilih) for (const cc of anak(pilih)) if (['drawing', 'pict', 'object'].includes(cc.localName)) { await tanganiGambar(cc, ctx); break; } }
      }
    };
    // Isi paragraf (rekursif untuk hyperlink, ins, smartTag, sdt)
    const bacaIsi = async (el, runs, ctx) => {
      for (const c of anak(el)) {
        const n = c.localName;
        if (n === 'r') await bacaRun(c, runs, ctx);
        else if (n === 'hyperlink' || n === 'ins' || n === 'moveTo' || n === 'smartTag' || n === 'customXml' || n === 'fldSimple' || n === 'bdo' || n === 'dir') { if (n === 'ins' || n === 'moveTo') tambahTemuan('lacak_perubahan', 'peringatan', 'Naskah masih berisi lacak perubahan (track changes). Teks sisipan diterima dan teks hapusan dibuang otomatis; sebaiknya terima semua perubahan di Word.'); await bacaIsi(c, runs, ctx); }
        else if (n === 'del' || n === 'moveFrom') tambahTemuan('lacak_perubahan', 'peringatan', 'Naskah masih berisi lacak perubahan (track changes). Teks sisipan diterima dan teks hapusan dibuang otomatis; sebaiknya terima semua perubahan di Word.');
        else if (n === 'sdt') await bacaIsi(satu(c, 'sdtContent'), runs, ctx);
        else if (n === 'oMath' || n === 'oMathPara') { ctx.rumus.push(turunan(c, 't').map((t) => t.textContent).join('')); }
        else if (n === 'commentRangeStart') ctx.komentar = true;
      }
    };

    const blok = []; const stat = { paragraf: 0, kata: 0, gambar: 0, tabel: 0, rumus: 0, catatan_kaki: 0 };
    const teksRuns = (runs) => runs.map((r) => r.x).join('');
    const bacaParagraf = async (p, tujuan, dalamTabel) => {
      const pPr = satu(p, 'pPr'); const sid = atr(satu(pPr, 'pStyle'), 'val') || 'Normal';
      let peran = perenGaya(sid) || 'p'; const numPr = satu(pPr, 'numPr');
      const ctx = { gambar: [], rumus: [] }; const runs = [];
      await bacaIsi(p, runs, ctx);
      // rapikan runs: gabung yang formatnya sama
      const rapi = []; runs.forEach((r) => { const akhir = rapi[rapi.length - 1]; if (akhir && !r.fn && !akhir.fn && !!akhir.b === !!r.b && !!akhir.i === !!r.i && !!akhir.sup === !!r.sup && !!akhir.sub === !!r.sub) akhir.x += r.x; else rapi.push(Object.assign({}, r)); });
      const teks = teksRuns(rapi).replace(/\s+/g, ' ').trim();
      if (ctx.komentar) tambahTemuan('komentar', 'info', 'Naskah berisi komentar Word. Komentar tidak ikut dicetak.');
      if (peran === 'abaikan' || peran === 'toc') { if (peran === 'toc') tambahTemuan('daftar_isi_manual', 'info', 'Daftar isi buatan penulis diabaikan; daftar isi dibuat otomatis saat layout.'); return; }
      if (!dalamTabel) stat.paragraf++;
      if (dalamTabel) { tujuan.push({ t: 'p', runs: rapi }); return; }
      if (numPr && peran === 'p') peran = 'li';
      if (ctx.rumus.length) { stat.rumus += ctx.rumus.length; tambahTemuan('rumus', 'peringatan', 'Ada rumus dari Equation Editor. Rumus ditampilkan sebagai teks sederhana; untuk tampilan rapi, sisipkan rumus sebagai gambar.', ctx.rumus[0].slice(0, 60)); }
      if (!teks && !ctx.gambar.length && !ctx.rumus.length) { stat.kosong = (stat.kosong || 0) + 1; return; }
      if (teks) {
        stat.kata += root.PB ? root.PB.jumlahKata(teks) : teks.split(/\s+/).length;
        const b = { t: peran, runs: rapi };
        if (peran === 'li') { const ilvl = atr(satu(numPr, 'ilvl'), 'val') || '0'; const nid = atr(satu(numPr, 'numId'), 'val'); const fmt = (nomorFmt[nid] || {})[ilvl]; b.level = +ilvl; b.ordered = !!fmt && fmt !== 'bullet' && fmt !== 'none'; }
        if (peran === 'p' && /^(\*\s*){3}$|^#$|^~{3}$/.test(teks)) b.t = 'pemisah';
        if (peran === 'p' && teks.length < 140 && rapi.filter((r) => r.x.trim()).every((r) => r.b) && !/[.:;,]$/.test(teks)) { b.kandidat_judul = true; tambahTemuan('judul_manual', 'peringatan', 'Ada baris tebal yang tampak seperti judul tetapi tidak memakai Style judul (Heading). Baris ini dibaca sebagai paragraf biasa.', teks.slice(0, 70)); }
        if (rapi.some((r) => r.fn)) stat.catatan_kaki += rapi.filter((r) => r.fn).length;
        const jj = atr(satu(pPr, 'jc'), 'val'); if (jj === 'center') b.tengah = true;
        tujuan.push(b);
      }
      ctx.rumus.forEach((r) => tujuan.push({ t: 'rumus', teks: r }));
      ctx.gambar.forEach((g) => { stat.gambar++; tujuan.push({ t: 'gambar', rid: g.rid, cx: g.cx, cy: g.cy }); });
    };
    const bacaTabel = async (tbl, tujuan) => {
      stat.tabel++; const baris = []; let adaKepala = false;
      for (const tr of anak(tbl, 'tr')) {
        const trPr = satu(tr, 'trPr'); if (trPr && satu(trPr, 'tblHeader')) adaKepala = true;
        const sel = [];
        for (const tc of anak(tr, 'tc')) {
          const tcPr = satu(tc, 'tcPr'); const span = +(atr(satu(tcPr, 'gridSpan'), 'val') || 1); const vm = satu(tcPr, 'vMerge');
          const isi = []; for (const c of anak(tc)) { if (c.localName === 'p') await bacaParagraf(c, isi, true); else if (c.localName === 'tbl') { tambahTemuan('tabel_bersarang', 'peringatan', 'Ada tabel di dalam tabel. Isinya diratakan menjadi teks.'); for (const pp of turunan(c, 'p')) await bacaParagraf(pp, isi, true); } }
          sel.push({ paragraf: isi.map((x) => x.runs), colspan: span, lanjut: !!vm && atr(vm, 'val') !== 'restart' });
        }
        baris.push(sel);
      }
      tujuan.push({ t: 'tabel', baris, kepala: adaKepala || baris.length > 1 });
    };

    const dok = parseXml(docXml); const body = turunan(dok.documentElement, 'body')[0];
    const jelajah = async (el) => { for (const c of anak(el)) { if (c.localName === 'p') await bacaParagraf(c, blok, false); else if (c.localName === 'tbl') await bacaTabel(c, blok); else if (c.localName === 'sdt') await jelajah(satu(c, 'sdtContent')); else if (c.localName === 'customXml') await jelajah(c); } };
    await jelajah(body);

    if (fnXml) {
      for (const f of anak(parseXml(fnXml).documentElement, 'footnote')) {
        const tipe = atr(f, 'type'); if (tipe === 'separator' || tipe === 'continuationSeparator') continue;
        const runs = []; for (const p of anak(f, 'p')) { const r = []; await bacaIsi(p, r, { gambar: [], rumus: [] }); runs.push(...r.filter((x) => !x.fn)); runs.push({ x: ' ' }); }
        catatan[atr(f, 'id')] = runs;
      }
      if (stat.catatan_kaki) tambahTemuan('catatan_kaki', 'info', 'Catatan kaki dipindahkan ke akhir bab sebagai "Catatan".');
    }
    if (zip.file('word/comments.xml')) tambahTemuan('komentar', 'info', 'Naskah berisi komentar Word. Komentar tidak ikut dicetak.');
    if (stat.kosong > 5) tambahTemuan('paragraf_kosong', 'info', `Ada ${stat.kosong} paragraf kosong (biasanya untuk memberi jarak). Semuanya diabaikan.`);

    const hitung = (t) => blok.filter((b) => b.t === t).length;
    if (!hitung('h1') && !hitung('judul')) tambahTemuan('tanpa_judul_bab', 'galat', 'Tidak ada satu pun paragraf ber-Style Heading 1 (Judul Bab). Tanpa itu bab tidak bisa dikenali; terapkan Style Heading 1 pada setiap judul bab.');
    // gambar & tabel tanpa keterangan
    blok.forEach((b, i) => {
      if (b.t !== 'gambar' && b.t !== 'tabel') return;
      const dekat = [blok[i - 1], blok[i + 1], blok[i - 2], blok[i + 2]].filter(Boolean);
      if (!dekat.some((x) => x.t === 'caption' || (x.t === 'p' && /^(gambar|tabel|grafik|bagan|figure|table)\s+[\dIVX]/i.test(teksRuns(x.runs).trim())))) tambahTemuan(b.t === 'gambar' ? 'gambar_tanpa_ket' : 'tabel_tanpa_ket', 'peringatan', b.t === 'gambar' ? 'Ada gambar tanpa keterangan ber-Style Caption (Keterangan).' : 'Ada tabel tanpa keterangan ber-Style Caption (Keterangan).');
      else if (!dekat.some((x) => x.t === 'caption')) tambahTemuan('keterangan_tanpa_style', 'info', 'Keterangan gambar/tabel ditulis sebagai paragraf biasa. Dibaca otomatis, tetapi sebaiknya memakai Style Caption.');
    });
    // keterangan paragraf biasa "Tabel 1.1 ..." diubah menjadi caption
    blok.forEach((b) => { if (b.t === 'p' && /^(gambar|tabel|grafik|bagan)\s+\d+(\.\d+)*[.:]?\s+\S/i.test(teksRuns(b.runs).trim()) && teksRuns(b.runs).length < 220) b.t = 'caption'; });
    return { blok, gambar, catatan, temuan, statistik: stat, dibaca: new Date().toISOString() };
  };

  X.teks = (runs) => (runs || []).map((r) => r.x).join('');
  X.teksBlok = (b) => (b.t === 'tabel' ? b.baris.map((r) => r.map((c) => c.paragraf.map(X.teks).join(' ')).join(' | ')).join('\n') : b.t === 'rumus' ? b.teks : X.teks(b.runs));

  // ---------------- SUSUN: depan / bab / belakang ----------------
  const RE_DEPAN = /^(kata pengantar|prakata|pengantar( editor| penulis)?|persembahan|kata sambutan|sambutan|ucapan terima kasih|foreword|preface|daftar singkatan|daftar istilah|kata pengantar editor)$/i;
  const RE_LEWATI = /^daftar (isi|tabel|gambar|lampiran)$/i;
  const RE_BELAKANG = [[/^(daftar pustaka|referensi|bibliografi|references|bibliography|kepustakaan)$/i, 'pustaka'], [/^(lampiran|appendix|lampiran-lampiran)/i, 'lampiran'], [/^(glosarium|glossary)$/i, 'glosarium'], [/^(indeks|index)$/i, 'indeks'], [/^(tentang penulis|biodata penulis|profil penulis|tentang editor|biodata editor|profil editor|riwayat hidup penulis)$/i, 'tentang']];
  const RE_LABEL_BAB = /^(bab|chapter|bagian)\s+([0-9]+|[ivxlcdm]+)\b[\s.:\-–—]*/i;
  X.bersihJudul = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  X.susun = (model) => {
    const B = model.blok; const out = { judul_buku: '', subjudul: '', depan: [], bab: [], belakang: [], tanpa_judul: [] };
    let kini = null;
    const mulai = (judul, blokJudul) => {
      const j = X.bersihJudul(judul);
      if (RE_LEWATI.test(j)) { kini = { lewati: true, blok: [] }; return; }
      if (RE_DEPAN.test(j)) { kini = { judul: j, jenis: /^persembahan$/i.test(j) ? 'persembahan' : 'pengantar', blok: [] }; out.depan.push(kini); return; }
      for (const [re, jenis] of RE_BELAKANG) if (re.test(j)) { kini = { judul: j, jenis, blok: [] }; out.belakang.push(kini); return; }
      const label = (j.match(RE_LABEL_BAB) || [])[0];
      kini = { judul: label ? j.slice(label.length).trim() : j, label_asli: label ? label.trim() : '', blok: [], runs: blokJudul ? blokJudul.runs : null };
      out.bab.push(kini);
    };
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (b.t === 'judul') { if (!out.judul_buku) out.judul_buku = X.bersihJudul(X.teks(b.runs)); continue; }
      if (b.t === 'subjudul') { if (!out.subjudul) out.subjudul = X.bersihJudul(X.teks(b.runs)); continue; }
      if (b.t === 'h1') {
        const t = X.bersihJudul(X.teks(b.runs));
        // "BAB I" lalu judul di baris berikutnya
        if (/^(bab|chapter|bagian)\s+([0-9]+|[ivxlcdm]+)\.?$/i.test(t)) {
          const n = B[i + 1];
          if (n && (n.t === 'h1' || (n.t === 'p' && X.teks(n.runs).length < 120 && !/[.]$/.test(X.teks(n.runs).trim())))) { mulai(t + ' ' + X.teks(n.runs), n); i++; continue; }
        }
        mulai(t, b); continue;
      }
      if (!kini) { out.tanpa_judul.push(b); continue; }
      kini.blok.push(b);
    }
    if (out.tanpa_judul.length && out.bab.length && !out.depan.length) { /* paragraf sebelum bab pertama: biarkan sebagai catatan */ }
    // tentang penulis: bagian belakang
    return out;
  };
  // Satu berkas bab (book chapter): judul, penulis, afiliasi, abstrak, kata kunci, isi
  X.susunBab = (model) => {
    const out = { judul: '', penulis: [], afiliasi: [], abstrak: [], kata_kunci: '', blok: [] };
    let sudahJudul = false;
    model.blok.forEach((b) => {
      const t = X.bersihJudul(X.teks(b.runs || []));
      if (!sudahJudul && (b.t === 'h1' || b.t === 'judul')) { out.judul = t.replace(RE_LABEL_BAB, '').trim(); sudahJudul = true; return; }
      if (b.t === 'penulis_bab') { out.penulis.push(t); return; }
      if (b.t === 'afiliasi') { out.afiliasi.push(t); return; }
      if (b.t === 'abstrak') { out.abstrak.push(b); return; }
      if (b.t === 'katakunci') { out.kata_kunci = t.replace(/^(kata kunci|keywords?)\s*[:.]\s*/i, ''); return; }
      if (b.t === 'h1' || b.t === 'judul') { out.blok.push(Object.assign({}, b, { t: 'h2' })); return; }
      out.blok.push(b);
    });
    return out;
  };

  // ---------------- TULIS .DOCX ----------------
  const escX = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const STYLE_XML = (font, ukuran) => {
    const sz = Math.round((ukuran || 11) * 2);
    const st = (id, nama, o) => `<w:style w:type="paragraph"${id === 'Normal' ? ' w:default="1"' : ''} w:styleId="${id}"${o.custom ? ' w:customStyle="1"' : ''}><w:name w:val="${nama}"/>${id !== 'Normal' ? '<w:basedOn w:val="Normal"/>' : ''}<w:next w:val="${o.next || 'Normal'}"/>${o.ui != null ? `<w:uiPriority w:val="${o.ui}"/>` : ''}<w:qFormat/><w:pPr>${o.ppr || ''}</w:pPr><w:rPr>${o.rpr || ''}</w:rPr></w:style>`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
${st('Normal', 'Normal', { ppr: '<w:jc w:val="both"/>' })}
${st('Title', 'Title', { ui: 10, ppr: '<w:jc w:val="center"/><w:spacing w:after="240"/>', rpr: '<w:b/><w:sz w:val="44"/>' })}
${st('Subtitle', 'Subtitle', { ui: 11, ppr: '<w:jc w:val="center"/>', rpr: '<w:i/><w:sz w:val="28"/>' })}
${st('Heading1', 'heading 1', { ui: 9, ppr: '<w:keepNext/><w:pageBreakBefore/><w:jc w:val="center"/><w:spacing w:before="240" w:after="240"/><w:outlineLvl w:val="0"/>', rpr: '<w:b/><w:sz w:val="32"/>' })}
${st('Heading2', 'heading 2', { ui: 9, ppr: '<w:keepNext/><w:jc w:val="left"/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="1"/>', rpr: '<w:b/><w:sz w:val="26"/>' })}
${st('Heading3', 'heading 3', { ui: 9, ppr: '<w:keepNext/><w:jc w:val="left"/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="2"/>', rpr: '<w:b/><w:i/><w:sz w:val="24"/>' })}
${st('Caption', 'caption', { ui: 35, ppr: '<w:jc w:val="center"/><w:spacing w:before="60" w:after="160"/>', rpr: '<w:sz w:val="20"/>' })}
${st('Quote', 'Quote', { ui: 29, ppr: '<w:ind w:left="720" w:right="720"/>', rpr: '<w:i/>' })}
${st('ListParagraph', 'List Paragraph', { ui: 34, ppr: '<w:ind w:left="720"/><w:contextualSpacing/>' })}
${st('Bibliography', 'Bibliography', { ui: 37, ppr: '<w:ind w:left="567" w:hanging="567"/><w:jc w:val="left"/>' })}
${st('PenulisBab', 'Penulis Bab', { custom: 1, ppr: '<w:jc w:val="center"/><w:spacing w:after="0"/>', rpr: '<w:b/>' })}
${st('Afiliasi', 'Afiliasi', { custom: 1, ppr: '<w:jc w:val="center"/>', rpr: '<w:i/><w:sz w:val="20"/>' })}
${st('Abstrak', 'Abstrak', { custom: 1, ppr: '<w:ind w:left="567" w:right="567"/>', rpr: '<w:sz w:val="20"/>' })}
${st('KataKunci', 'Kata Kunci', { custom: 1, ppr: '<w:ind w:left="567" w:right="567"/>', rpr: '<w:i/><w:sz w:val="20"/>' })}
${st('PemisahAdegan', 'Pemisah Adegan', { custom: 1, ppr: '<w:jc w:val="center"/><w:spacing w:before="240" w:after="240"/>' })}
${st('Petunjuk', 'Petunjuk', { custom: 1, ppr: '<w:shd w:val="clear" w:color="auto" w:fill="FFF4D6"/><w:jc w:val="left"/>', rpr: '<w:color w:val="7A5200"/><w:sz w:val="20"/>' })}
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:left w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:right w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="auto"/></w:tblBorders></w:tblPr></w:style>
</w:styles>`;
  };
  const GAYA_ID = { judul: 'Title', subjudul: 'Subtitle', h1: 'Heading1', h2: 'Heading2', h3: 'Heading3', caption: 'Caption', kutipan: 'Quote', li: 'ListParagraph', pustaka: 'Bibliography', penulis_bab: 'PenulisBab', afiliasi: 'Afiliasi', abstrak: 'Abstrak', katakunci: 'KataKunci', pemisah: 'PemisahAdegan', petunjuk: 'Petunjuk' };
  // Teks dengan **tebal** dan _miring_ sederhana → runs
  X.markupKeRuns = (t) => { const out = []; String(t == null ? '' : t).split(/(\*\*[^*]+\*\*|__[^_]+__)/).forEach((s) => { if (!s) return; if (/^\*\*.*\*\*$/.test(s)) out.push({ x: s.slice(2, -2), b: 1 }); else if (/^__.*__$/.test(s)) out.push({ x: s.slice(2, -2), i: 1 }); else out.push({ x: s }); }); return out; };
  const runXml = (r) => { const rpr = (r.b ? '<w:b/>' : '') + (r.i ? '<w:i/>' : '') + (r.u ? '<w:u w:val="single"/>' : '') + (r.sup ? '<w:vertAlign w:val="superscript"/>' : '') + (r.sz ? `<w:sz w:val="${r.sz * 2}"/>` : '') + (r.warna ? `<w:color w:val="${r.warna.replace('#', '')}"/>` : ''); return String(r.x).split('\n').map((seg, i) => `${i ? '<w:r><w:br/></w:r>' : ''}<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}<w:t xml:space="preserve">${escX(seg)}</w:t></w:r>`).join(''); };
  // Model dokumen: { font, ukuran, margin_cm, blok: [{ t, teks|runs, rata, tebal, ukuran, spasi_sebelum, ... }] }
  X.buat = async (dok) => {
    const zip = new root.JSZip(); const media = []; const relasi = [];
    const gambarXml = (dataUrl, lebarCm, tinggiCm) => {
      const m = /^data:image\/(png|jpe?g);base64,(.*)$/.exec(dataUrl || ''); if (!m) return '';
      const ext = m[1] === 'png' ? 'png' : 'jpeg'; const n = media.length + 1; const nama = `image${n}.${ext}`; media.push({ nama, data: m[2] });
      const rid = 'rIdImg' + n; relasi.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${nama}"/>`);
      const cx = Math.round(lebarCm * 360000), cy = Math.round(tinggiCm * 360000);
      return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Gambar ${n}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="${nama}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    };
    const para = (b) => {
      const gid = GAYA_ID[b.t]; const jc = b.rata ? `<w:jc w:val="${b.rata === 'tengah' ? 'center' : b.rata === 'kanan' ? 'right' : b.rata === 'kiri' ? 'left' : 'both'}"/>` : '';
      const sp = (b.sebelum != null || b.sesudah != null) ? `<w:spacing${b.sebelum != null ? ` w:before="${b.sebelum * 20}"` : ''}${b.sesudah != null ? ` w:after="${b.sesudah * 20}"` : ''}/>` : '';
      const ind = b.indent ? `<w:ind w:left="${Math.round(b.indent * 567)}"/>` : '';
      const halBaru = b.halaman_baru ? '<w:pageBreakBefore/>' : '';
      const ppr = `<w:pPr>${gid ? `<w:pStyle w:val="${gid}"/>` : ''}${halBaru}${sp}${ind}${jc}</w:pPr>`;
      const runs = b.runs || X.markupKeRuns(b.teks);
      const baku = { b: b.tebal ? 1 : 0, i: b.miring ? 1 : 0, sz: b.ukuran || 0, warna: b.warna || '' };
      return `<w:p>${ppr}${runs.map((r) => runXml(Object.assign({}, baku, r))).join('')}</w:p>`;
    };
    const isiBlok = (b) => {
      if (b.t === 'gambar') return `<w:p><w:pPr><w:jc w:val="${b.rata === 'kanan' ? 'right' : b.rata === 'kiri' ? 'left' : 'center'}"/></w:pPr>${gambarXml(b.data, b.lebar_cm || 4, b.tinggi_cm || 2)}</w:p>`;
      if (b.t === 'halaman_baru') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      if (b.t === 'garis') return '<w:p><w:pPr><w:pBdr><w:bottom w:val="double" w:sz="6" w:space="1" w:color="333333"/></w:pBdr><w:spacing w:after="200"/></w:pPr></w:p>';
      if (b.t === 'tabel') {
        const lebar = b.lebar || []; const total = 9000;
        const tbl = `<w:tbl><w:tblPr>${b.tanpa_garis ? '' : '<w:tblStyle w:val="TableGrid"/>'}<w:tblW w:w="${total}" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${(b.baris[0] || []).map((_, i) => `<w:gridCol w:w="${Math.round(total * (lebar[i] || 1 / (b.baris[0].length)))}"/>`).join('')}</w:tblGrid>` +
          b.baris.map((r, ri) => `<w:tr>${r.map((c, ci) => { const sel = typeof c === 'object' && c !== null && !Array.isArray(c) ? c : { teks: c }; const w = Math.round(total * (lebar[ci] || 1 / r.length)); const isi = sel.gambar ? `<w:p><w:pPr><w:jc w:val="center"/></w:pPr>${gambarXml(sel.gambar, sel.lebar_cm || 3, sel.tinggi_cm || 1.5)}</w:p>` : String(sel.teks == null ? '' : sel.teks).split('\n').map((ln) => para({ t: 'p', teks: ln, rata: sel.rata || (ri === 0 && b.kepala ? 'tengah' : 'kiri'), tebal: sel.tebal || (ri === 0 && b.kepala), ukuran: b.ukuran, sesudah: 0 })).join(''); return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${sel.colspan ? `<w:gridSpan w:val="${sel.colspan}"/>` : ''}${ri === 0 && b.kepala && !b.tanpa_garis ? '<w:shd w:val="clear" w:color="auto" w:fill="EDEDED"/>' : ''}</w:tcPr>${isi || '<w:p/>'}</w:tc>`; }).join('')}</w:tr>`).join('') + '</w:tbl>';
        return tbl + '<w:p><w:pPr><w:spacing w:after="60"/></w:pPr></w:p>';
      }
      return para(b);
    };
    const m = dok.margin_cm || [2.5, 2.5, 2.5, 2.5];
    const halW = Math.round((dok.lebar_cm || 21) * 567), halH = Math.round((dok.tinggi_cm || 29.7) * 567);
    const body = (dok.blok || []).map(isiBlok).join('');
    zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
    zip.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escX(dok.judul || '')}</dc:title><dc:creator>${escX(dok.pembuat || 'Publisher Studio MRK')}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`);
    zip.file('word/styles.xml', STYLE_XML(dok.font || 'Times New Roman', dok.ukuran || 12));
    zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="${halW}" w:h="${halH}"/><w:pgMar w:top="${Math.round(m[0] * 567)}" w:right="${Math.round(m[1] * 567)}" w:bottom="${Math.round(m[2] * 567)}" w:left="${Math.round(m[3] * 567)}" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`);
    zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${relasi.join('')}</Relationships>`);
    media.forEach((x) => zip.file('word/media/' + x.nama, x.data, { base64: true }));
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
  };

  // ---------------- TEMPLATE NASKAH ----------------
  const P = (teks) => ({ t: 'petunjuk', teks });
  X.TEMPLATE = {
    akademik: { nama: 'Template buku akademik (buku ajar, referensi, monograf)', berkas: 'Template Naskah Buku Akademik.docx', blok: [
      P('PETUNJUK (paragraf kuning seperti ini otomatis diabaikan, tidak perlu dihapus): Isi template ini dengan naskah Anda. Yang paling penting adalah STYLE paragraf, bukan tampilan. Klik paragraf, lalu pilih Style di tab Home. Jangan menebalkan atau membesarkan huruf secara manual untuk membuat judul.'),
      P('Style yang dipakai: Title = judul buku; Subtitle = anak judul; Heading 1 = judul bab dan bagian seperti Kata Pengantar dan Daftar Pustaka; Heading 2 = subbab; Heading 3 = sub-subbab; Caption = keterangan tabel dan gambar; Quote = kutipan panjang; Bibliography = setiap entri daftar pustaka.'),
      P('Tidak perlu membuat daftar isi, nomor halaman, header, footer, atau halaman sampul. Semua dibuat otomatis oleh penerbit. Tulis judul bab tanpa kata "BAB I"; penomoran bab dibuat otomatis.'),
      P('Gambar: sisipkan sebagai PNG atau JPG (bukan grafik Excel atau text box). Rumus: sebaiknya sisipkan sebagai gambar. Keterangan tabel ditaruh DI ATAS tabel, keterangan gambar DI BAWAH gambar, dengan nomor bab dan urutan: Tabel 1.1, Gambar 1.1.'),
      { t: 'judul', teks: 'Judul Buku' }, { t: 'subjudul', teks: 'Anak Judul Buku (bila ada)' },
      { t: 'h1', teks: 'Kata Pengantar' }, { t: 'p', teks: 'Tuliskan kata pengantar di sini.' },
      { t: 'h1', teks: 'Pendahuluan' }, { t: 'h2', teks: 'Latar Belakang' },
      { t: 'p', teks: 'Paragraf isi ditulis dengan Style Normal. Kutipan sumber ditulis dengan format penulis dan tahun, misalnya (Kotler & Keller, 2016) atau Porter (1985).' },
      { t: 'h3', teks: 'Contoh Sub-subbab' }, { t: 'p', teks: 'Paragraf berikutnya.' },
      { t: 'caption', teks: 'Tabel 1.1 Contoh Keterangan Tabel' },
      { t: 'tabel', kepala: true, baris: [['Kolom 1', 'Kolom 2', 'Kolom 3'], ['Isi', 'Isi', 'Isi'], ['Isi', 'Isi', 'Isi']] },
      { t: 'p', teks: '[Sisipkan gambar PNG/JPG di sini]', rata: 'tengah' }, { t: 'caption', teks: 'Gambar 1.1 Contoh Keterangan Gambar' },
      { t: 'kutipan', teks: 'Kutipan langsung yang panjang (lebih dari empat baris) ditulis dengan Style Quote.' },
      { t: 'h1', teks: 'Judul Bab Kedua' }, { t: 'h2', teks: 'Subbab' }, { t: 'p', teks: 'Isi bab kedua.' },
      { t: 'h1', teks: 'Daftar Pustaka' },
      { t: 'pustaka', teks: 'Kotler, P., & Keller, K. L. (2016). Marketing management (15th ed.). Pearson.' },
      { t: 'pustaka', teks: 'Porter, M. E. (1985). Competitive advantage. Free Press.' },
      { t: 'h1', teks: 'Tentang Penulis' }, { t: 'p', teks: 'Biodata singkat penulis (boleh dikosongkan; penerbit dapat memakai biodata dari data penulis).' }
    ] },
    book_chapter: { nama: 'Template satu bab book chapter', berkas: 'Template Bab Book Chapter.docx', blok: [
      P('PETUNJUK (paragraf kuning otomatis diabaikan): satu berkas berisi SATU bab. Pakai Style: Heading 1 = judul bab; Penulis Bab = nama penulis (satu paragraf per penulis); Afiliasi = institusi dan email; Abstrak; Kata Kunci; Heading 2 = subbab; Caption = keterangan tabel/gambar; Bibliography = daftar pustaka bab ini.'),
      P('Tulis judul bab tanpa kata "BAB". Nomor bab ditentukan editor saat buku disusun.'),
      { t: 'h1', teks: 'Judul Bab' },
      { t: 'penulis_bab', teks: 'Nama Penulis Pertama, S.E., M.M.' }, { t: 'penulis_bab', teks: 'Nama Penulis Kedua, S.E., M.Si.' },
      { t: 'afiliasi', teks: 'Program Studi ..., Universitas ...; email@contoh.ac.id' },
      { t: 'abstrak', teks: 'Abstrak 150 sampai 250 kata.' }, { t: 'katakunci', teks: 'Kata kunci: kata satu, kata dua, kata tiga' },
      { t: 'h2', teks: 'Pendahuluan' }, { t: 'p', teks: 'Isi bab dengan Style Normal. Kutipan sumber memakai penulis dan tahun, misalnya (Barney, 1991).' },
      { t: 'h2', teks: 'Pembahasan' }, { t: 'p', teks: 'Isi pembahasan.' },
      { t: 'caption', teks: 'Tabel 1 Contoh Keterangan Tabel' }, { t: 'tabel', kepala: true, baris: [['Kolom 1', 'Kolom 2'], ['Isi', 'Isi']] },
      { t: 'h2', teks: 'Penutup' }, { t: 'p', teks: 'Simpulan.' },
      { t: 'h2', teks: 'Daftar Pustaka' }, { t: 'pustaka', teks: 'Barney, J. (1991). Firm resources and sustained competitive advantage. Journal of Management, 17(1), 99-120.' }
    ] },
    novel: { nama: 'Template naskah novel', berkas: 'Template Naskah Novel.docx', blok: [
      P('PETUNJUK (paragraf kuning otomatis diabaikan): Title = judul novel; Heading 1 = judul setiap bab (tanpa kata "Bab 1", nomor dibuat otomatis); paragraf cerita memakai Style Normal; pergantian adegan memakai Style Pemisah Adegan berisi * * *.'),
      P('Bagian seperti Persembahan atau Prakata memakai Heading 1 dengan nama bagian itu. Jangan membuat daftar isi, nomor halaman, atau sampul.'),
      { t: 'judul', teks: 'Judul Novel' },
      { t: 'h1', teks: 'Persembahan' }, { t: 'p', teks: 'Untuk ...', rata: 'tengah' },
      { t: 'h1', teks: 'Judul Bab Pertama' }, { t: 'p', teks: 'Paragraf pertama cerita.' }, { t: 'p', teks: 'Paragraf berikutnya.' },
      { t: 'pemisah', teks: '* * *' }, { t: 'p', teks: 'Adegan baru.' },
      { t: 'h1', teks: 'Judul Bab Kedua' }, { t: 'p', teks: 'Isi bab kedua.' }
    ] }
  };
  X.buatTemplate = async (jenis, font) => {
    const T = X.TEMPLATE[jenis]; if (!T) throw new Error('Template tidak dikenal');
    const blok = T.blok.map((b) => (b.t === 'tabel' ? Object.assign({ lebar: b.baris[0].map(() => 1 / b.baris[0].length) }, b) : b));
    return X.buat({ judul: T.nama, font: font || (jenis === 'novel' ? 'Georgia' : 'Times New Roman'), ukuran: 12, blok });
  };

  root.PBDocx = X;
})(window);
