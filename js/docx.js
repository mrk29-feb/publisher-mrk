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
    [/^(petunjuk|instruction|judul daftar)/, 'abaikan'],
    [/^(judul bagian)$/, 'h1'],
    [/^(title|judul buku|judul)$/, 'judul'], [/^(subtitle|subjudul|anak judul)$/, 'subjudul'],
    [/^(heading ?1|judul ?1|judul bab|bab)$/, 'h1'], [/^(heading ?2|judul ?2|subbab)$/, 'h2'], [/^(heading ?3|judul ?3|sub-?subbab)$/, 'h3'], [/^(heading ?[4-9]|judul ?[4-9])$/, 'h4'],
    [/^(caption|keterangan|keterangan gambar|keterangan tabel|judul tabel|judul gambar)$/, 'caption'],
    [/^(quote|intense quote|kutipan|block text|kutipan panjang)$/, 'kutipan'],
    [/^(bibliography|daftar pustaka|referensi|pustaka|references)$/, 'pustaka'],
    [/^(penulis bab|author|nama penulis)$/, 'penulis_bab'], [/^(afiliasi|affiliation)$/, 'afiliasi'],
    [/^(abstrak|abstract)$/, 'abstrak'], [/^(kata kunci|keywords?)$/, 'katakunci'],
    [/^(pemisah adegan|scene break)$/, 'pemisah'],
    [/^(kotak|kotak wawasan|callout|box|kotak info|studi kasus)$/, 'kotak'],
    [/^(toc ?\d|toc heading|daftar isi \d|table of figures)/, 'toc'],
    [/^(list paragraph|list bullet|list number|daftar|paragraf daftar|list)/, 'li']
  ];
  // paragraf kotak dikenali dari awalan "Kotak Wawasan:", "Studi Kasus:", "Catatan:" (huruf besar/kecil bebas)
  X.RE_KOTAK = /^\s*(kotak(\s+[\p{L}]+){0,2}|studi kasus|catatan)\s*(\d+(\.\d+)*)?\s*:/iu;
  X.awalanKotak = (teks) => { const m = X.RE_KOTAK.exec(String(teks || '')); return m ? m[0].trim() : ''; };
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
  // docProps/app.xml: jumlah halaman yang disimpan Word saat berkas terakhir disimpan, dan nama aplikasinya
  X.infoApp = (appXml) => {
    const o = {}; if (!appXml) return o;
    const hal = parseInt(((String(appXml).match(/<(?:\w+:)?Pages>\s*(\d+)\s*</) || [])[1]) || '', 10); if (hal > 0) o.halaman_word = hal;
    const apl = (String(appXml).match(/<(?:\w+:)?Application>([^<]*)</) || [])[1]; if (apl && apl.trim()) o.aplikasi = apl.trim().slice(0, 60);
    return o;
  };
  X.baca = async (berkas) => {
    const zip = await root.JSZip.loadAsync(berkas);
    const ambil = async (n) => { const f = zip.file(n); return f ? f.async('string') : null; };
    const docXml = await ambil('word/document.xml'); if (!docXml) throw new Error('Berkas ini bukan .docx yang sah (word/document.xml tidak ada).');
    const temuan = []; const tambahTemuan = (kode, tingkat, pesan, contoh) => { const ada = temuan.find((t) => t.kode === kode); if (ada) { ada.jumlah++; if (contoh && ada.contoh.length < 5) ada.contoh.push(contoh); } else temuan.push({ kode, tingkat, pesan, jumlah: 1, contoh: contoh ? [contoh] : [] }); };

    // Style
    const gaya = {}; const stXml = await ambil('word/styles.xml');
    if (stXml) anak(parseXml(stXml).documentElement, 'style').forEach((s) => { const id = atr(s, 'styleId'); const np = satu(satu(s, 'pPr'), 'numPr'); gaya[id] = { nama: atr(satu(s, 'name'), 'val') || id, dasar: atr(satu(s, 'basedOn'), 'val'), outline: atr(satu(satu(s, 'pPr'), 'outlineLvl'), 'val'), tipe: atr(s, 'type'), num: np ? { numId: atr(satu(np, 'numId'), 'val'), ilvl: atr(satu(np, 'ilvl'), 'val') } : null }; });
    const perenGaya = (id) => { let x = id; for (let i = 0; i < 6 && x; i++) { const g = gaya[x]; const j = X.jenisGaya(g ? g.nama : x, x); if (j) return j; if (g && g.outline != null && g.outline !== '' && +g.outline <= 3) return ['h1', 'h2', 'h3', 'h4'][+g.outline]; x = g && g.dasar; } return null; };

    // Relasi (gambar, tautan)
    const rel = {}; const relXml = await ambil('word/_rels/document.xml.rels');
    if (relXml) Array.from(parseXml(relXml).documentElement.children).forEach((r) => { rel[r.getAttribute('Id')] = { target: r.getAttribute('Target'), mode: r.getAttribute('TargetMode') }; });

    // Penomoran daftar
    const nomorFmt = {}; const numDef = {}; const numXml = await ambil('word/numbering.xml');
    if (numXml) {
      const nd = parseXml(numXml).documentElement; const abs = {}; const absLv = {};
      anak(nd, 'abstractNum').forEach((a) => { const lv = {}; const det = {}; anak(a, 'lvl').forEach((l) => { const i = atr(l, 'ilvl'); lv[i] = atr(satu(l, 'numFmt'), 'val'); det[i] = { fmt: lv[i], teks: atr(satu(l, 'lvlText'), 'val') || '', mulai: +(atr(satu(l, 'start'), 'val') || 1), gaya: atr(satu(l, 'pStyle'), 'val') }; }); abs[atr(a, 'abstractNumId')] = lv; absLv[atr(a, 'abstractNumId')] = det; });
      anak(nd, 'num').forEach((n) => { const aid = atr(satu(n, 'abstractNumId'), 'val'); nomorFmt[atr(n, 'numId')] = abs[aid] || {}; numDef[atr(n, 'numId')] = { aid, lv: absLv[aid] || {} }; });
    }
    // Penomoran otomatis judul (Heading bernomor dari Style): hitung labelnya, mis. "A." atau "1.2"
    const hitungNomor = {}; const fmtAngka = (n, f) => { if (f === 'upperLetter') return String.fromCharCode(64 + ((n - 1) % 26) + 1); if (f === 'lowerLetter') return String.fromCharCode(96 + ((n - 1) % 26) + 1); if (f === 'upperRoman') return (root.PB ? root.PB.romawi(n) : String(n)).toUpperCase(); if (f === 'lowerRoman') return (root.PB ? root.PB.romawi(n) : String(n)).toLowerCase(); if (f === 'none' || f === 'bullet') return ''; return String(n); };
    const labelNomor = (pPr, sid) => {
      let np = satu(pPr, 'numPr'); let numId = np ? atr(satu(np, 'numId'), 'val') : null; let ilvl = np ? atr(satu(np, 'ilvl'), 'val') : null;
      if (!numId) { let x = sid; for (let i = 0; i < 6 && x && gaya[x]; i++) { if (gaya[x].num) { numId = gaya[x].num.numId; ilvl = ilvl != null ? ilvl : gaya[x].num.ilvl; break; } x = gaya[x].dasar; } }
      if (!numId || numId === '0' || !numDef[numId]) return '';
      const d = numDef[numId]; if (ilvl == null) { const k = Object.keys(d.lv).find((k2) => d.lv[k2].gaya === sid); ilvl = k != null ? k : '0'; }
      const lvl = +ilvl; const c = hitungNomor[d.aid] || (hitungNomor[d.aid] = []);
      c[lvl] = (c[lvl] != null ? c[lvl] : (d.lv[lvl] ? d.lv[lvl].mulai : 1) - 1) + 1; for (let k = lvl + 1; k < 9; k++) c[k] = undefined;
      const def = d.lv[lvl]; if (!def || def.fmt === 'bullet') return '';
      return def.teks.replace(/%(\d)/g, (m, k) => { const i = +k - 1; const v = c[i] != null ? c[i] : (d.lv[i] ? d.lv[i].mulai : 1); return fmtAngka(v, d.lv[i] ? d.lv[i].fmt : 'decimal'); }).trim();
    };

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
      if (rid) {
        const ext = turunan(c, 'extent')[0]; const g = { rid, cx: ext ? +ext.getAttribute('cx') : 0, cy: ext ? +ext.getAttribute('cy') : 0 };
        // gambar mengambang (wrap text): <wp:anchor> di DrawingML, atau position:absolute di VML
        const vml = turunan(c, 'shape')[0]; if (turunan(c, 'anchor').length || (vml && /position\s*:\s*absolute/i.test(vml.getAttribute('style') || ''))) { g.apung = true; tambahTemuan('gambar_apung', 'peringatan', 'Ada gambar yang diatur mengambang (wrap text). Dashboard meletakkannya sesudah paragraf jangkarnya, jadi posisinya bisa bergeser. Di Word: klik gambar → Layout Options → In Line with Text.'); }
        ctx.gambar.push(g); await muatGambar(rid); return;
      }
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
      const label = !dalamTabel && ['h1', 'h2', 'h3', 'h4'].includes(peran) ? labelNomor(pPr, sid) : '';
      const ctx = { gambar: [], rumus: [] }; const runs = [];
      await bacaIsi(p, runs, ctx);
      // rapikan runs: gabung yang formatnya sama
      const rapi = []; runs.forEach((r) => { const akhir = rapi[rapi.length - 1]; if (akhir && !r.fn && !akhir.fn && !!akhir.b === !!r.b && !!akhir.i === !!r.i && !!akhir.sup === !!r.sup && !!akhir.sub === !!r.sub) akhir.x += r.x; else rapi.push(Object.assign({}, r)); });
      const teks = teksRuns(rapi).replace(/\s+/g, ' ').trim();
      if (ctx.komentar) tambahTemuan('komentar', 'info', 'Naskah berisi komentar Word. Komentar tidak ikut dicetak.');
      if (peran === 'abaikan' || peran === 'toc') { if (peran === 'toc') tambahTemuan('daftar_isi_manual', 'info', 'Daftar isi buatan penulis diabaikan; daftar isi dibuat otomatis saat layout.'); return; }
      if (!dalamTabel) stat.paragraf++;
      if (dalamTabel) { tujuan.push(ctx.gambar.length ? { t: 'p', runs: rapi, gambar: ctx.gambar.length } : { t: 'p', runs: rapi }); return; }
      if (numPr && peran === 'p') peran = 'li';
      if (ctx.rumus.length) { stat.rumus += ctx.rumus.length; tambahTemuan('rumus', 'peringatan', 'Ada rumus dari Equation Editor. Rumus ditampilkan sebagai teks sederhana; untuk tampilan rapi, sisipkan rumus sebagai gambar.', ctx.rumus[0].slice(0, 60)); }
      if (!teks && !ctx.gambar.length && !ctx.rumus.length) { stat.kosong = (stat.kosong || 0) + 1; return; }
      if (teks) {
        stat.kata += root.PB ? root.PB.jumlahKata(teks) : teks.split(/\s+/).length;
        const b = { t: peran, runs: rapi };
        // nomor otomatis Word: subbab mendapat labelnya ("A. ..."), judul bab menyimpan label saja (bab dinomori ulang saat layout)
        if (label && peran !== 'h1' && !teks.startsWith(label)) b.runs = [{ x: label + ' ' }].concat(rapi); else if (label && peran === 'h1') b.label_nomor = label;
        if (peran === 'li') { const ilvl = atr(satu(numPr, 'ilvl'), 'val') || '0'; const nid = atr(satu(numPr, 'numId'), 'val'); const fmt = (nomorFmt[nid] || {})[ilvl]; b.level = +ilvl; b.ordered = !!fmt && fmt !== 'bullet' && fmt !== 'none'; if (b.ordered) { b.num = nid; b.fmt = fmt; } }
        if (peran === 'p' && /^(\*\s*){3}$|^#$|^~{3}$/.test(teks)) b.t = 'pemisah';
        if (peran === 'p' && teks.length < 140 && rapi.filter((r) => r.x.trim()).every((r) => r.b) && !/[.:;,]$/.test(teks)) { b.kandidat_judul = true; tambahTemuan('judul_manual', 'peringatan', 'Ada baris tebal yang tampak seperti judul tetapi tidak memakai Style judul (Heading). Baris ini dibaca sebagai paragraf biasa.', teks.slice(0, 70)); }
        if (rapi.some((r) => r.fn)) stat.catatan_kaki += rapi.filter((r) => r.fn).length;
        const jj = atr(satu(pPr, 'jc'), 'val'); if (jj === 'center') b.tengah = true;
        // kotak (callout): Style "Kotak", paragraf berarsir (w:shd) atau berbingkai (w:pBdr)
        if (peran === 'caption') b.gaya_caption = true; // Style Caption Word: keterangan asli, walau huruf pertamanya kecil
        if (peran === 'kotak') { b.t = 'p'; b.kotak = true; }
        else if (peran === 'p' && !b.kandidat_judul) {
          const shd = satu(pPr, 'shd'); const isi = String(atr(shd, 'fill') || '').toLowerCase();
          const berarsir = shd && isi && !['auto', 'ffffff', 'none'].includes(isi);
          const bdr = satu(pPr, 'pBdr'); const berbingkai = bdr && anak(bdr).some((e) => !['nil', 'none'].includes(String(atr(e, 'val') || '').toLowerCase()));
          if (berarsir || berbingkai || X.awalanKotak(teks)) b.kotak = true;
        }
        tujuan.push(b);
      }
      ctx.rumus.forEach((r) => tujuan.push({ t: 'rumus', teks: r }));
      ctx.gambar.forEach((g) => { stat.gambar++; tujuan.push(g.apung ? { t: 'gambar', rid: g.rid, cx: g.cx, cy: g.cy, apung: true } : { t: 'gambar', rid: g.rid, cx: g.cx, cy: g.cy }); });
    };
    const bacaTabel = async (tbl, tujuan) => {
      stat.tabel++; const baris = []; let adaKepala = false; let gambarSel = 0;
      for (const tr of anak(tbl, 'tr')) {
        const trPr = satu(tr, 'trPr'); if (trPr && satu(trPr, 'tblHeader')) adaKepala = true;
        const sel = [];
        for (const tc of anak(tr, 'tc')) {
          const tcPr = satu(tc, 'tcPr'); const span = +(atr(satu(tcPr, 'gridSpan'), 'val') || 1); const vm = satu(tcPr, 'vMerge');
          const isi = []; for (const c of anak(tc)) { if (c.localName === 'p') await bacaParagraf(c, isi, true); else if (c.localName === 'tbl') { tambahTemuan('tabel_bersarang', 'peringatan', 'Ada tabel di dalam tabel. Isinya diratakan menjadi teks.'); for (const pp of turunan(c, 'p')) await bacaParagraf(pp, isi, true); } }
          gambarSel += isi.reduce((n, x) => n + (x.gambar || 0), 0);
          sel.push({ paragraf: isi.map((x) => x.runs), colspan: span, lanjut: !!vm && atr(vm, 'val') !== 'restart' });
        }
        baris.push(sel);
      }
      const tb = { t: 'tabel', baris, kepala: adaKepala || baris.length > 1 };
      if (gambarSel) { tb.gambar_sel = gambarSel; tambahTemuan('gambar_dalam_tabel', 'peringatan', 'Ada gambar di dalam sel tabel. Layout hanya membaca teks di dalam sel, jadi gambar itu tidak ikut tampil. Pindahkan gambar ke luar tabel.'); }
      tujuan.push(tb);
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

    // daftar isi, daftar gambar/tabel, halaman judul, dan baris "BAB n" ketikan penulis dibuang (dibuat ulang oleh dashboard)
    const bersih = X.bersihkanManual(blok); blok.length = 0; blok.push(...bersih.blok);
    bersih.dibuang.forEach((d) => tambahTemuan(d.kode, 'info', d.pesan, d.contoh));
    const sisaJudulManual = blok.filter((b) => b.kandidat_judul && b.t === 'p'); const jm = temuan.find((t) => t.kode === 'judul_manual');
    if (jm && !sisaJudulManual.length) temuan.splice(temuan.indexOf(jm), 1); else if (jm) { jm.jumlah = sisaJudulManual.length; jm.contoh = sisaJudulManual.slice(0, 5).map((b) => teksRuns(b.runs).trim().slice(0, 70)); }
    const hitung = (t) => blok.filter((b) => b.t === t).length;
    if (!hitung('h1') && !hitung('judul')) tambahTemuan('tanpa_judul_bab', 'galat', 'Tidak ada satu pun paragraf ber-Style Heading 1 (Judul Bab). Tanpa itu bab tidak bisa dikenali; terapkan Style Heading 1 pada setiap judul bab, atau tekan "Rapikan ke template" di tab Naskah agar dashboard mengenali judul bab dari pola teks (mis. "BAB I") lalu Anda cek.');
    // gambar & tabel tanpa keterangan
    blok.forEach((b, i) => {
      if (b.t !== 'gambar' && b.t !== 'tabel') return;
      const dekat = [blok[i - 1], blok[i + 1], blok[i - 2], blok[i + 2]].filter(Boolean);
      if (!dekat.some((x) => x.t === 'caption' || (x.t === 'p' && (X.miripKeterangan(x) || /^(figure|table)\s+[\dIVX]/i.test(teksRuns(x.runs).trim()))))) tambahTemuan(b.t === 'gambar' ? 'gambar_tanpa_ket' : 'tabel_tanpa_ket', 'peringatan', b.t === 'gambar' ? 'Ada gambar tanpa keterangan ber-Style Caption (Keterangan).' : 'Ada tabel tanpa keterangan ber-Style Caption (Keterangan).');
      else if (!dekat.some((x) => x.t === 'caption')) tambahTemuan('keterangan_tanpa_style', 'info', 'Keterangan gambar/tabel ditulis sebagai paragraf biasa. Dibaca otomatis, tetapi sebaiknya memakai Style Caption.');
    });
    // keterangan paragraf biasa "Tabel 1.1 ..." diubah menjadi caption
    blok.forEach((b, i) => { if (b.t === 'p' && X.miripKeterangan(b, [blok[i - 1], blok[i + 1]].some((x) => x && (x.t === 'gambar' || x.t === 'tabel')))) b.t = 'caption'; });
    // Jumlah halaman yang disimpan Word sendiri (docProps/app.xml), dipakai untuk tagihan
    const appXml = await ambil('docProps/app.xml');
    Object.assign(stat, X.infoApp(appXml));
    return { blok, gambar, catatan, temuan, statistik: stat, dibaca: new Date().toISOString() };
  };

  X.teks = (runs) => (runs || []).map((r) => r.x).join('');

  // ---------------- keterangan tabel/gambar tanpa Style Caption ----------------
  // "Tabel 1.1 Judul", "Gambar 1.1 — Judul | Sumber: …", "Gambar 2.3: Judul", "Tabel 3.1. Judul".
  // Kalimat biasa yang kebetulan diawali "Tabel 1.1 menunjukkan … ." tidak dianggap keterangan.
  X.RE_KET_AWAL = /^(gambar|tabel|grafik|bagan)\s+(\d+(?:\.\d+)*)\.?\s*([—–:-]|\.(?=\s))?\s*(\S.*)$/i;
  // "Gambar 6.2 memberi konteks …": kalimat isi yang kebetulan diawali nomor gambar/tabel (tanpa pemisah, huruf kecil sesudahnya)
  X.kalimatIsi = (t) => { const m = String(t || '').replace(/\s+/g, ' ').trim().match(X.RE_KET_AWAL); return !!m && !m[3] && /^\p{Ll}/u.test(m[4]); };
  // dekat: paragraf bersebelahan dengan gambar/tabel (undefined = tidak diketahui)
  X.miripKeterangan = (b, dekat) => {
    if (!b || !b.runs) return false; const t = X.teks(b.runs).replace(/\s+/g, ' ').trim(); const m = t.match(X.RE_KET_AWAL); if (!m) return false;
    if (X.kalimatIsi(t)) return false;
    const isi = b.runs.filter((r) => (r.x || '').trim()); const miring = isi.length && isi.every((r) => r.i); const tebal = isi.length && isi.every((r) => r.b);
    if (!m[3] && dekat === false && t.length > 160) return false; // tanpa pemisah dan jauh dari gambar/tabel: hanya bila pendek
    if (miring || b.tengah) return t.length <= 1200; // keterangan miring/di tengah boleh panjang (memuat "Sumber: …")
    if (m[3]) return t.length <= 400; // ada pemisah setelah nomor: "—", ":", "."
    return t.length < 160 && (tebal || !/[.!?]$/.test(t));
  };
  // label dan judul keterangan: "Gambar 1.1 — Judul | Sumber: …" → { label: 'Gambar 1.1', judul: 'Judul | Sumber: …', judul_pendek: 'Judul' }
  X.pecahKeterangan = (t) => {
    t = String(t || '').replace(/\s+/g, ' ').trim(); const m = t.match(/^((?:tabel|gambar|grafik|bagan)\s+[\dIVX]+(?:\.[\dIVX]+)*)\.?\s*(?:[—–:-]\s*|\.\s+)?(.*)$/i);
    if (!m) return { label: '', judul: t, judul_pendek: t.split(/\s+\|\s+(?:sumber|source)\s*:/i)[0] };
    const kap = (x) => x.replace(/^(["“'(]?)(\p{Ll})/u, (a, q, h) => q + h.toLocaleUpperCase('id')); // huruf pertama judul keterangan kapital
    return { label: m[1], judul: kap(m[2]), judul_pendek: kap(m[2].split(/\s+\|\s+(?:sumber|source)\s*:/i)[0].trim()) };
  };
  // judul ringkas untuk Daftar Gambar/Tabel: sampai akhir kalimat pertama, atau dipotong ±2 baris dengan "…"; "Sumber" tidak ikut
  X.judulRingkas = (judul, maks) => {
    maks = maks || 110; let t = String(judul || '').split(/\s+\|\s+(?:sumber|source)\s*:/i)[0].replace(/\s+/g, ' ').trim();
    const k = t.search(/[.!?](?=\s+[\p{Lu}"“(])/u); if (k > 15) t = t.slice(0, k);
    t = t.replace(/[.\s]+$/, '');
    if (t.length <= maks) return t;
    const koma = t.slice(0, maks).search(/,\s[^,]*$/); if (koma >= 30) { const s = t.slice(0, koma); const d = s.split(/[—–]/); return d.length % 2 === 0 && s.indexOf(d[d.length - 1]) > 30 ? s.slice(0, s.length - d[d.length - 1].length - 1).trim() : s; }
    const potong = t.slice(0, maks - 1); const sp = potong.lastIndexOf(' '); return (sp > 40 ? potong.slice(0, sp) : potong).replace(/[,;:\s]+$/, '') + '…';
  };

  // ---------------- buang bagian buatan penulis yang dibuat ulang oleh dashboard ----------------
  // 1) Daftar Isi / Daftar Gambar / Daftar Tabel ketikan penulis (termasuk baris ber-Heading di dalamnya),
  // 2) halaman judul sebelum Heading 1 pertama (judul & subjudul disimpan sebagai blok judul/subjudul),
  // 3) baris "BAB 1" / "BAB I" tepat di atas judul bab ber-Heading 1 (nomor bab dibuat dashboard).
  const RE_DAFTAR_MANUAL = /^(daftar\s+(isi|gambar|tabel|lampiran|grafik|bagan)(\s*(,|dan|&)\s*(gambar|tabel|lampiran|grafik|bagan))*|table of contents|contents|list of (figures|tables)( and (figures|tables))?)$/i;
  const RE_BAB_SAJA = /^(bab|chapter|bagian)\s+([0-9]+|[ivxlcdm]+)\.?$/i;
  const RE_ENTRI_DI = /(\t|\.{3,}|…|\s{3,})\s*[ivxlcdm\d]+\s*$/i;
  X.RE_DAFTAR_MANUAL = RE_DAFTAR_MANUAL; X.RE_BAB_SAJA = RE_BAB_SAJA;
  X.entriDaftarIsi = (b) => !!(b && b.runs) && X.teks(b.runs).length < 220 && RE_ENTRI_DI.test(X.teks(b.runs).replace(/\s+$/, ''));
  X.bersihkanManual = (blokAsal) => {
    const B = blokAsal.slice(); const dibuang = []; const buang = new Set(); const tx = (b) => (b && b.runs ? X.teks(b.runs).replace(/\s+/g, ' ').trim() : '');
    const judulBagian = (b) => b && (b.t === 'h1' || ((b.t === 'p' || b.t === 'h2') && b.runs && tx(b).length < 60));
    // 1) daftar manual
    for (let i = 0; i < B.length; i++) {
      const b = B[i]; if (!judulBagian(b) || !RE_DAFTAR_MANUAL.test(tx(b).replace(/[:.]$/, ''))) continue;
      const judul = tx(b); let j = i + 1;
      if (b.t === 'h1') {
        // sampai Heading 1 berikutnya, tetapi berhenti bila bertemu isi sungguhan (tabel, gambar, atau banyak paragraf panjang)
        let panjang = 0; let akhir = i + 1;
        for (; j < B.length && B[j].t !== 'h1' && B[j].t !== 'judul'; j++) {
          const x = B[j]; if (x.t === 'tabel' || x.t === 'gambar') break;
          const t = tx(x);
          // awal bab yang belum ber-Heading ("BAB I" + judul di baris berikutnya, atau "BAB I PENDAHULUAN" tanpa nomor halaman): berhenti
          if (x.t === 'p' && /^(bab|chapter)\s+([0-9]+|[ivxlcdm]+)\b/i.test(t) && !X.entriDaftarIsi(x) && !(RE_BAB_SAJA.test(t) && B[j + 1] && B[j + 1].t === 'h1')) break; const daftarLike = !t || X.entriDaftarIsi(x) || X.RE_KET_AWAL.test(t) || ['h2', 'h3', 'h4', 'caption', 'toc'].includes(x.t) || t.length <= 120 || RE_BAB_SAJA.test(t);
          if (!daftarLike && ++panjang > 3) break; akhir = j + 1;
        }
        // baris "BAB n" di ujung daftar milik bab berikutnya: ditangani langkah 3
        while (akhir > i + 1 && B[akhir - 1].t === 'p' && RE_BAB_SAJA.test(tx(B[akhir - 1])) && B[akhir] && B[akhir].t === 'h1') akhir--;
        j = akhir;
      } else { while (j < B.length && B[j].t !== 'h1' && X.entriDaftarIsi(B[j])) j++; if (j === i + 1) continue; }
      for (let k = i; k < j; k++) buang.add(B[k]);
      const n = j - i - 1; const gambar = /gambar|tabel|figure|table|grafik|bagan/i.test(judul) && !/isi|contents/i.test(judul);
      dibuang.push({ kode: gambar ? 'daftar_gambar_manual' : 'daftar_isi_manual', pesan: `"${judul}" ketikan penulis (${n} baris) dibuang. ${gambar ? 'Daftar gambar dan tabel' : 'Daftar isi'} dibuat otomatis saat layout.`, contoh: judul });
      i = j - 1;
    }
    // 3) "BAB n" sendirian tepat di atas judul bab ber-Heading 1
    const sisa = B.filter((b) => !buang.has(b));
    let nBab = 0; const contohBab = [];
    sisa.forEach((b, i) => { if (b.t !== 'p' || !RE_BAB_SAJA.test(tx(b))) return; const n = sisa[i + 1]; if (n && n.t === 'h1' && !RE_BAB_SAJA.test(tx(n))) { buang.add(b); nBab++; if (contohBab.length < 3) contohBab.push(tx(b)); } });
    if (nBab) dibuang.push({ kode: 'baris_bab_manual', pesan: `${nBab} baris "${contohBab[0]}" dan sejenisnya di atas judul bab dibuang. Nomor bab dibuat otomatis saat layout.`, contoh: contohBab.join(', ') });
    // 2) halaman judul buatan penulis (sebelum Heading 1 pertama), hanya untuk naskah buku (≥ 2 Heading 1)
    const akhir = B.filter((b) => !buang.has(b)); const iH1 = akhir.findIndex((b) => b.t === 'h1'); const tambahan = [];
    if (iH1 > 0 && akhir.filter((b) => b.t === 'h1').length >= 2) {
      const pra = akhir.slice(0, iH1).filter((b) => ['p', 'li', 'caption', 'kutipan'].includes(b.t) && b.runs && tx(b));
      if (pra.length) {
        const adaJudul = akhir.slice(0, iH1).some((b) => b.t === 'judul'); const adaSub = akhir.slice(0, iH1).some((b) => b.t === 'subjudul');
        const kunci = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); const hit = {}; pra.forEach((b) => { const k = kunci(tx(b)); hit[k] = (hit[k] || 0) + 1; });
        const semuaMiring = (b) => { const r = b.runs.filter((x) => (x.x || '').trim()); return r.length && r.every((x) => x.i); };
        const semuaTebal = (b) => { const r = b.runs.filter((x) => (x.x || '').trim()); return r.length && r.every((x) => x.b); };
        const pendek = pra.filter((b) => tx(b).length <= 200 && !/^\d{4}$/.test(tx(b)));
        const calonJudul = pendek.filter((b) => hit[kunci(tx(b))] > 1 && /\p{Ll}/u.test(tx(b)))[0] || pendek.find((b) => hit[kunci(tx(b))] > 1) || pendek.find(semuaTebal) || pendek[0];
        const iJ = calonJudul ? pra.indexOf(calonJudul) : -1; const calonSub = iJ >= 0 ? pra.slice(iJ + 1).find((b) => semuaMiring(b) && tx(b).length >= 8 && tx(b).length <= 200) : null;
        if (calonJudul && !adaJudul) tambahan.push({ t: 'judul', runs: [{ x: tx(calonJudul) }] });
        if (calonSub && !adaSub) tambahan.push({ t: 'subjudul', runs: [{ x: tx(calonSub) }] });
        pra.forEach((b) => buang.add(b));
        dibuang.push({ kode: 'halaman_judul_manual', pesan: `Halaman judul ketikan penulis (${pra.length} baris sebelum bagian pertama) dibuang. Halaman judul dibuat otomatis dari data proyek${calonSub && !adaSub ? '; subjudul diambil dari naskah' : ''}.`, contoh: pra.slice(0, 3).map(tx).join(' · ').slice(0, 140) });
      }
    }
    const hasil = B.filter((b) => !buang.has(b)); if (tambahan.length) hasil.splice(hasil.findIndex((b) => b.t === 'h1'), 0, ...tambahan);
    return { blok: hasil, dibuang };
  };
  X.teksBlok = (b) => (b.t === 'tabel' ? b.baris.map((r) => r.map((c) => c.paragraf.map(X.teks).join(' ')).join(' | ')).join('\n') : b.t === 'rumus' ? b.teks : X.teks(b.runs));

  // ---------------- SUSUN: depan / bab / belakang ----------------
  const RE_DEPAN = /^(kata pengantar|prakata|pengantar( editor| penulis)?|persembahan|kata sambutan|sambutan|ucapan terima kasih|foreword|preface|daftar singkatan|daftar istilah|kata pengantar editor|tentang buku( ini)?( .*)?|cara (menggunakan|membaca|memakai) buku( ini)?|petunjuk (penggunaan|pemakaian)( buku)?( ini)?|catatan lisensi|lisensi|hak cipta dan lisensi|pendahuluan buku)$/i;
  const RE_LEWATI = RE_DAFTAR_MANUAL;
  const RE_BELAKANG = [[/^(daftar pustaka|referensi|bibliografi|references|bibliography|kepustakaan)$/i, 'pustaka'], [/^(lampiran|appendix|lampiran-lampiran)/i, 'lampiran'], [/^(glosarium|glossary)$/i, 'glosarium'], [/^(indeks|index)( istilah| subjek| nama| pengarang)?$/i, 'indeks'], [/^(kunci jawaban|kunci jawab|jawaban latihan|answer key)\b/i, 'kunci'], [/^(tentang penulis|biodata penulis|profil penulis|tentang editor|biodata editor|profil editor|riwayat hidup penulis)$/i, 'tentang']];
  const RE_LABEL_BAB = /^(bab|chapter|bagian)\s+([0-9]+|[ivxlcdm]+)\b[\s.:\-–—]*/i;
  X.bersihJudul = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  // Paragraf yang hanya berisi spasi, tab, ganti baris atau karakter tak terlihat dibuang; ganti baris (Shift+Enter)
  // di awal/akhir paragraf dan spasi berlebih di tepi dirapikan agar tidak ada jarak ganda antarparagraf.
  const RE_TAKTAMPAK = /[\u200B-\u200D\u2060\uFEFF\u00AD]/g;
  X.rapikanRuns = (runs) => {
    const r = (runs || []).map((x) => (x.fn ? x : Object.assign({}, x, { x: String(x.x == null ? '' : x.x).replace(RE_TAKTAMPAK, '') })));
    const tepi = (dariAkhir) => { for (let k = 0; k < r.length; k++) { const j = dariAkhir ? r.length - 1 - k : k; const x = r[j]; if (x.fn) return; const baru = dariAkhir ? x.x.replace(/[\s\u00A0]+$/, '') : x.x.replace(/^[\s\u00A0]+/, ''); x.x = baru; if (baru) return; } };
    tepi(false); tepi(true);
    r.forEach((x) => { if (!x.fn) x.x = x.x.replace(/\n[\s\u00A0]*\n+/g, '\n'); });
    return r.filter((x) => x.fn || x.x);
  };
  // Keterangan yang sebenarnya kalimat isi ("Gambar 6.2 memberi konteks …", dulu terbaca sebagai keterangan karena miring)
  // dikembalikan jadi paragraf, kecuali ber-Style Caption di Word, atau pendek dan menempel pada gambar/tabel (naskah lama
  // yang diimpor sebelum v1.25 belum menyimpan asal Style-nya).
  X.rapikanBlok = (blok) => (blok || []).reduce((out, b, i, semua) => {
    if (!b || !Array.isArray(b.runs) || b.t === 'tabel') { out.push(b); return out; }
    const runs = X.rapikanRuns(b.runs); if (!runs.some((x) => (x.x || '').trim() || x.fn)) return out;
    // blok yang sama (bukan salinan) dipakai lagi, supaya Terapkan perbaikan, penomoran, dan kata ganti tetap mengubah naskah
    const nb = b; if (runs.length !== b.runs.length || runs.some((x, k) => x.x !== b.runs[k].x)) b.runs.splice(0, b.runs.length, ...runs);
    if (nb.t === 'caption' && !nb.gaya_caption) {
      const t = X.teks(runs).trim(); const dekat = [semua[i - 1], semua[i + 1]].some((x) => x && (x.t === 'gambar' || x.t === 'tabel'));
      if (X.kalimatIsi(t) && (t.length > 100 || !dekat)) nb.t = 'p';
    }
    out.push(nb); return out;
  }, []);
  // v1.25: naskah hasil koreksi manual (Word yang diunduh lalu diunggah lagi) dibandingkan dengan naskah asli penulis.
  // Setiap paragraf, judul, butir, dan keterangan naskah asli dicari di naskah koreksi (potongan 6 kata, 80% harus ada),
  // supaya bagian yang terhapus tidak sengaja ketahuan sebelum layout dibuat ulang. Gambar dan tabel dihitung per bab.
  X.bandingkanNaskah = (asli, baru) => {
    const norm = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const teksRuns = (runs) => (runs || []).filter((r) => !r.fn).map((r) => r.x).join('');
    const teksBlok = (b) => (b.t === 'tabel' ? (b.baris || []).map((row) => row.map((c) => (c.lanjut ? '' : (c.paragraf || []).map(teksRuns).join(' '))).join(' ')).join(' ') : teksRuns(b.runs));
    const SA = X.susun(asli), SB = X.susun(baru);
    const bagian = (S) => S.depan.concat(S.bab, S.belakang);
    const seluruh = ' ' + bagian(SB).map((g) => norm(g.judul) + ' ' + g.blok.map((b) => norm(teksBlok(b))).join(' ')).join(' ') + ' ';
    const ada = (kata) => { if (kata.length < 3) return true; const pot = []; for (let k = 0; k < kata.length; k += 6) { const c = kata.slice(k, k + 6); if (c.length < 3 && pot.length) pot[pot.length - 1] = pot[pot.length - 1].concat(c); else pot.push(c); } return pot.filter((c) => seluruh.includes(' ' + c.join(' ') + ' ')).length / pot.length >= 0.8; };
    const hitung = (g) => { let kata = 0, gambar = 0, tabel = 0; (g ? g.blok : []).forEach((b) => { if (b.t === 'gambar') gambar++; else if (b.t === 'tabel') { tabel++; kata += norm(teksBlok(b)).split(' ').filter(Boolean).length; } else if (b.runs) kata += norm(teksRuns(b.runs)).split(' ').filter(Boolean).length; }); return { kata, gambar, tabel }; };
    const jenis = (b) => (b.t === 'li' ? 'butir daftar' : /^h\d/.test(b.t) ? 'judul' : b.t === 'caption' ? 'keterangan' : b.t === 'tabel' ? 'tabel' : 'paragraf');
    const hasil = []; let cek = 0;
    SA.bab.forEach((g, i) => {
      const h = SB.bab[i]; const a = hitung(g), z = hitung(h); const hilang = [];
      if (!ada(norm(g.judul).split(' ').filter(Boolean))) hilang.push({ jenis: 'judul bab', teks: g.judul.slice(0, 90) });
      g.blok.forEach((b) => { if (b.t === 'gambar' || b.t === 'rumus' || b.t === 'pemisah' || b.t === 'karya') return; const t = teksBlok(b); if (!ada(norm(t).split(' ').filter(Boolean))) hilang.push({ jenis: jenis(b), teks: t.replace(/\s+/g, ' ').trim().slice(0, 90) }); });
      const catatan = [];
      if (!h) catatan.push('bab ini tidak ada di naskah koreksi');
      if (hilang.length) catatan.push(`${hilang.length} bagian naskah asli tidak ditemukan utuh (terhapus atau banyak berubah)`);
      if (z.gambar < a.gambar) catatan.push(`gambar asli ${a.gambar}, koreksi ${z.gambar}`);
      if (z.tabel < a.tabel) catatan.push(`tabel asli ${a.tabel}, koreksi ${z.tabel}`);
      if (a.kata && z.kata / a.kata < 0.95) catatan.push(`jumlah kata ${Math.round((z.kata / a.kata) * 100)}% dari naskah asli`);
      const status = catatan.length ? 'cek' : 'aman'; if (status === 'cek') cek++;
      hasil.push({ i, judul: g.judul, kata_asli: a.kata, kata_baru: z.kata, gambar_asli: a.gambar, gambar_baru: z.gambar, tabel_asli: a.tabel, tabel_baru: z.tabel, hilang: hilang.slice(0, 20), jumlah_hilang: hilang.length, catatan, status });
    });
    const tambahan = SB.bab.slice(SA.bab.length).map((g) => g.judul);
    return { tanggal: new Date().toISOString(), status: cek ? 'cek' : 'aman', bab_cek: cek, bab_asli: SA.bab.length, bab_baru: SB.bab.length, bab_tambahan: tambahan, bab: hasil };
  };
  X.susun = (model) => {
    const B = X.rapikanBlok(model.blok); const out = { judul_buku: '', subjudul: '', depan: [], bab: [], belakang: [], tanpa_judul: [] };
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
      if (b.t === 'h1' && b.bagian) { // penanda eksplisit dari importer (mis. ZIP Novela Studio): tidak ditebak dari judul
        const j = X.bersihJudul(X.teks(b.runs));
        if (b.bagian === 'depan') { kini = { judul: j, jenis: b.jenis || 'pengantar', blok: [] }; out.depan.push(kini); }
        else if (b.bagian === 'belakang') { kini = { judul: j, jenis: b.jenis || 'lain', blok: [] }; out.belakang.push(kini); }
        else { kini = { judul: j, label_asli: '', tanpa_nomor: !!b.tanpa_nomor, blok: [], runs: b.runs }; out.bab.push(kini); }
        continue;
      }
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
${st('Kotak', 'Kotak', { custom: 1, ppr: '<w:pBdr><w:left w:val="single" w:sz="24" w:space="8" w:color="1F3A5F"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="E9EEF4"/><w:ind w:left="170" w:right="113"/><w:jc w:val="both"/>' })}
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:left w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:right w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="auto"/></w:tblBorders></w:tblPr></w:style>
</w:styles>`;
  };
  const GAYA_ID = { judul: 'Title', subjudul: 'Subtitle', h1: 'Heading1', h2: 'Heading2', h3: 'Heading3', caption: 'Caption', kutipan: 'Quote', li: 'ListParagraph', pustaka: 'Bibliography', penulis_bab: 'PenulisBab', afiliasi: 'Afiliasi', abstrak: 'Abstrak', katakunci: 'KataKunci', pemisah: 'PemisahAdegan', petunjuk: 'Petunjuk', kotak: 'Kotak' };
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
      const gid = GAYA_ID[b.kotak ? 'kotak' : b.t]; const jc = b.rata ? `<w:jc w:val="${b.rata === 'tengah' ? 'center' : b.rata === 'kanan' ? 'right' : b.rata === 'kiri' ? 'left' : 'both'}"/>` : '';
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

  // ---------------- TEMPLATE NASKAH v2 ----------------
  // Bab, subbab, dan keterangan tabel/gambar bernomor OTOMATIS lewat Style Word;
  // daftar isi, daftar tabel, daftar gambar berupa field (klik kanan → Update Field / F9);
  // header berisi judul buku & judul bab, footer nomor halaman; ukuran halaman = ukuran buku.
  const RPR = (o) => `<w:rPr>${o || ''}</w:rPr>`;
  const fld = (instr, hasil, rpr) => `<w:r>${rpr || ''}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${rpr || ''}<w:instrText xml:space="preserve"> ${instr} </w:instrText></w:r><w:r>${rpr || ''}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${rpr || ''}<w:t xml:space="preserve">${escX(hasil)}</w:t></w:r><w:r>${rpr || ''}<w:fldChar w:fldCharType="end"/></w:r>`;
  const r = (t, rpr) => String(t).split('\n').map((seg, i) => `${i ? '<w:r><w:br/></w:r>' : ''}${seg ? `<w:r>${rpr || ''}<w:t xml:space="preserve">${escX(seg)}</w:t></w:r>` : ''}`).join('');
  const pp = (gaya, isi, ppr) => `<w:p><w:pPr>${gaya ? `<w:pStyle w:val="${gaya}"/>` : ''}${ppr || ''}</w:pPr>${isi}</w:p>`;
  const WARNA_T = '1F3A5F', EMAS_T = 'C8A24A';
  const STYLE_TPL = (font, ukuran, o) => {
    const sz = Math.round(ukuran * 2);
    const st = (id, nama, x) => `<w:style w:type="paragraph"${id === 'Normal' ? ' w:default="1"' : ''} w:styleId="${id}"${x.custom ? ' w:customStyle="1"' : ''}><w:name w:val="${nama}"/>${id !== 'Normal' ? `<w:basedOn w:val="${x.dasar || 'Normal'}"/>` : ''}<w:next w:val="${x.next || 'Normal'}"/>${x.ui != null ? `<w:uiPriority w:val="${x.ui}"/>` : ''}${x.sembunyi ? '<w:semiHidden/><w:unhideWhenUsed/>' : '<w:qFormat/>'}<w:pPr>${x.ppr || ''}</w:pPr><w:rPr>${x.rpr || ''}</w:rPr></w:style>`;
    const num = (lvl) => `<w:numPr><w:ilvl w:val="${lvl}"/><w:numId w:val="1"/></w:numPr>`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="312" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
${st('Normal', 'Normal', { ppr: '<w:jc w:val="both"/><w:widowControl/>' })}
${st('Title', 'Title', { ui: 10, ppr: '<w:jc w:val="center"/><w:spacing w:before="1800" w:after="240"/>', rpr: `<w:b/><w:color w:val="${WARNA_T}"/><w:sz w:val="48"/>` })}
${st('Subtitle', 'Subtitle', { ui: 11, ppr: '<w:jc w:val="center"/><w:spacing w:after="600"/>', rpr: '<w:i/><w:color w:val="555555"/><w:sz w:val="28"/>' })}
${st('Heading1', 'heading 1', { ui: 9, ppr: `<w:keepNext/><w:keepLines/><w:pageBreakBefore/>${o.nomorBab ? num(0) : ''}<w:jc w:val="center"/><w:spacing w:before="480" w:after="360" w:line="276" w:lineRule="auto"/><w:outlineLvl w:val="0"/>`, rpr: `<w:b/><w:caps/><w:color w:val="${WARNA_T}"/><w:sz w:val="30"/>` })}
${st('Heading2', 'heading 2', { ui: 9, ppr: `<w:keepNext/><w:keepLines/>${o.nomorSub ? num(1) : ''}<w:jc w:val="left"/><w:spacing w:before="280" w:after="120"/><w:outlineLvl w:val="1"/>`, rpr: `<w:b/><w:color w:val="${WARNA_T}"/><w:sz w:val="${sz + 2}"/>` })}
${st('Heading3', 'heading 3', { ui: 9, ppr: `<w:keepNext/><w:keepLines/>${o.nomorSub ? num(2) : ''}<w:jc w:val="left"/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="2"/>`, rpr: `<w:b/><w:i/><w:sz w:val="${sz}"/>` })}
${st('JudulBagian', 'Judul Bagian', { custom: 1, ui: 9, ppr: '<w:keepNext/><w:pageBreakBefore/><w:jc w:val="center"/><w:spacing w:before="480" w:after="360"/><w:outlineLvl w:val="0"/>', rpr: `<w:b/><w:caps/><w:color w:val="${WARNA_T}"/><w:sz w:val="30"/>` })}
${st('JudulDaftar', 'Judul Daftar', { custom: 1, ppr: '<w:keepNext/><w:pageBreakBefore/><w:jc w:val="center"/><w:spacing w:before="480" w:after="360"/>', rpr: `<w:b/><w:caps/><w:color w:val="${WARNA_T}"/><w:sz w:val="30"/>` })}
${st('Caption', 'caption', { ui: 35, ppr: '<w:keepNext/><w:jc w:val="center"/><w:spacing w:before="120" w:after="160"/>', rpr: `<w:sz w:val="${sz - 2}"/>` })}
${st('Quote', 'Quote', { ui: 29, ppr: '<w:ind w:left="567" w:right="567"/>', rpr: '<w:i/>' })}
${st('ListParagraph', 'List Paragraph', { ui: 34, ppr: '<w:ind w:left="567"/><w:contextualSpacing/>' })}
${st('Bibliography', 'Bibliography', { ui: 37, ppr: '<w:ind w:left="567" w:hanging="567"/><w:jc w:val="both"/>' })}
${st('PenulisBab', 'Penulis Bab', { custom: 1, ppr: '<w:jc w:val="center"/><w:spacing w:after="0"/>', rpr: '<w:b/>' })}
${st('Afiliasi', 'Afiliasi', { custom: 1, ppr: '<w:jc w:val="center"/>', rpr: `<w:i/><w:sz w:val="${sz - 2}"/>` })}
${st('Abstrak', 'Abstrak', { custom: 1, ppr: '<w:ind w:left="567" w:right="567"/>', rpr: `<w:sz w:val="${sz - 2}"/>` })}
${st('KataKunci', 'Kata Kunci', { custom: 1, ppr: '<w:ind w:left="567" w:right="567"/>', rpr: `<w:i/><w:sz w:val="${sz - 2}"/>` })}
${st('PemisahAdegan', 'Pemisah Adegan', { custom: 1, ppr: '<w:jc w:val="center"/><w:spacing w:before="240" w:after="240"/>' })}
${st('Petunjuk', 'Petunjuk', { custom: 1, ppr: '<w:pBdr><w:left w:val="single" w:sz="18" w:space="6" w:color="E0A800"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="FFF4D6"/><w:jc w:val="left"/><w:spacing w:after="80" w:line="260" w:lineRule="auto"/>', rpr: `<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:color w:val="7A5200"/><w:sz w:val="${Math.max(16, sz - 4)}"/>` })}
${st('Kotak', 'Kotak', { custom: 1, ppr: '<w:pBdr><w:left w:val="single" w:sz="24" w:space="8" w:color="1F3A5F"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="E9EEF4"/><w:ind w:left="170" w:right="113"/><w:jc w:val="both"/><w:spacing w:before="120" w:after="120"/>', rpr: `<w:sz w:val="${Math.max(18, sz - 2)}"/>` })}
${st('TOC1', 'toc 1', { ui: 39, sembunyi: 1, ppr: '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${TAB}"/></w:tabs><w:spacing w:before="120" w:after="40"/>', rpr: '<w:b/>' })}
${st('TOC2', 'toc 2', { ui: 39, sembunyi: 1, ppr: '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${TAB}"/></w:tabs><w:ind w:left="425"/><w:spacing w:after="40"/>' })}
${st('TOC3', 'toc 3', { ui: 39, sembunyi: 1, ppr: '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${TAB}"/></w:tabs><w:ind w:left="851"/><w:spacing w:after="40"/>' })}
${st('TableofFigures', 'table of figures', { ui: 99, sembunyi: 1, ppr: '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${TAB}"/></w:tabs><w:spacing w:after="60"/>' })}
${st('Header', 'header', { ui: 99, sembunyi: 1, ppr: '<w:tabs><w:tab w:val="right" w:pos="${TAB}"/></w:tabs><w:spacing w:after="0"/>', rpr: '<w:color w:val="7A7A7A"/><w:sz w:val="16"/>' })}
${st('Footer', 'footer', { ui: 99, sembunyi: 1, ppr: '<w:jc w:val="center"/><w:spacing w:after="0"/>', rpr: `<w:color w:val="${WARNA_T}"/><w:sz w:val="18"/>` })}
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:left w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:right w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="auto"/></w:tblBorders></w:tblPr></w:style>
</w:styles>`;
  };
  const NUMBERING_TPL = (o) => {
    const lv = (i, fmt, teks, gaya, ind, suff) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/>${gaya ? `<w:pStyle w:val="${gaya}"/>` : ''}<w:suff w:val="${suff || 'tab'}"/><w:lvlText w:val="${teks}"/><w:lvlJc w:val="left"/><w:pPr>${ind ? `<w:tabs><w:tab w:val="num" w:pos="${ind}"/></w:tabs><w:ind w:left="${ind}" w:hanging="${ind - (i === 2 ? 425 : 0)}"/>` : '<w:ind w:left="0" w:firstLine="0"/>'}</w:pPr></w:lvl>`;
    const sisa = [3, 4, 5, 6, 7, 8].map((i) => lv(i, 'decimal', `%${i + 1}.`, '', 0)).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="multilevel"/>${lv(0, o.nomorBab ? 'decimal' : 'none', o.nomorBab ? o.labelBab + ' %1' : '', 'Heading1', 0, 'nothing')}${lv(1, o.nomorSub ? 'upperLetter' : 'none', o.nomorSub ? '%2.' : '', 'Heading2', 425)}${lv(2, o.nomorSub ? 'decimal' : 'none', o.nomorSub ? '%3.' : '', 'Heading3', 851)}${sisa}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;
  };
  // keterangan bernomor: "Tabel 1.1 Judul" (bab.urutan) atau "Tabel 1 Judul" (book chapter)
  const keterangan = (label, judul, nomorBab, nBab, n) => pp('Caption', r(label + ' ', RPR('<w:b/>')) + (nomorBab ? fld('STYLEREF 1 \\s', String(nBab), RPR('<w:b/>')) + r('.', RPR('<w:b/>')) + fld(`SEQ ${label} \\* ARABIC \\s 1`, String(n), RPR('<w:b/>')) : fld(`SEQ ${label} \\* ARABIC`, String(n), RPR('<w:b/>'))) + r(' ' + judul));
  const tabelContoh = (lebarTwip) => { const w = Math.round(lebarTwip / 3); const sel = (t, kepala) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${kepala ? '<w:shd w:val="clear" w:color="auto" w:fill="E8EDF3"/>' : ''}</w:tcPr>${pp('', r(t, kepala ? RPR('<w:b/>') : ''), '<w:jc w:val="center"/><w:spacing w:after="0"/>')}</w:tc>`; return `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="${w * 3}" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${'<w:gridCol w:w="' + w + '"/>'.repeat(3)}</w:tblGrid><w:tr><w:trPr><w:tblHeader/></w:trPr>${sel('Kolom 1', 1)}${sel('Kolom 2', 1)}${sel('Kolom 3', 1)}</w:tr><w:tr>${sel('Isi')}${sel('Isi')}${sel('Isi')}</w:tr><w:tr>${sel('Isi')}${sel('Isi')}${sel('Isi')}</w:tr></w:tbl>`; };
  const PET = (t) => pp('Petunjuk', r(t));
  const daftarField = (judul, instr, ket) => pp('JudulDaftar', r(judul)) + `<w:p><w:pPr><w:pStyle w:val="Petunjuk"/></w:pPr><w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r><w:r><w:instrText xml:space="preserve"> ${instr} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t xml:space="preserve">${escX(ket)}</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>`;
  const URUT = ['Pertama', 'Kedua', 'Ketiga', 'Keempat', 'Kelima', 'Keenam', 'Ketujuh', 'Kedelapan', 'Kesembilan', 'Kesepuluh', 'Kesebelas', 'Kedua Belas', 'Ketiga Belas', 'Keempat Belas', 'Kelima Belas', 'Keenam Belas', 'Ketujuh Belas', 'Kedelapan Belas', 'Kesembilan Belas', 'Kedua Puluh'];
  X.TEMPLATE = {
    akademik: { nama: 'Template buku akademik (buku ajar, referensi, monograf)', berkas: 'Template Naskah Buku Akademik.docx', lini: 'akademik' },
    book_chapter: { nama: 'Template satu bab book chapter', berkas: 'Template Bab Book Chapter.docx', lini: 'akademik' },
    novel: { nama: 'Template naskah novel', berkas: 'Template Naskah Novel.docx', lini: 'novel' }
  };
  // opsi: { lini (objek lini dari pengaturan), jumlah_bab, font, ukuran }
  X.buatTemplate = async (jenis, opsi) => {
    const T = X.TEMPLATE[jenis]; if (!T) throw new Error('Template tidak dikenal');
    if (typeof opsi === 'string') opsi = { font: opsi }; opsi = opsi || {};
    const D = root.PB_DATA; const lini = opsi.lini || (D ? D.LINI_BAWAAN.find((l) => l.id === T.lini) : null) || { ukuran: { lebar_mm: 155, tinggi_mm: 230 }, margin_mm: [22, 22, 20, 22] };
    const novel = jenis === 'novel'; const bc = jenis === 'book_chapter';
    const font = opsi.font || (novel ? 'Georgia' : 'Times New Roman'); const ukuran = opsi.ukuran || 11;
    const mm = (x) => Math.round(x * 56.7); const halW = mm(lini.ukuran.lebar_mm), halH = mm(lini.ukuran.tinggi_mm); const mg = lini.margin_mm || [22, 22, 20, 22];
    const lebarTeks = halW - mm(mg[0]) - mm(mg[2]); const nBab = bc ? 1 : (opsi.jumlah_bab || (novel ? 20 : 15));
    const o = { nomorBab: !bc, nomorSub: !novel, labelBab: novel ? 'Bab' : 'BAB' };
    const bab = (n) => pp('Heading1', (o.nomorBab ? '<w:r><w:br/></w:r>' : '') + r(n === 1 ? (novel ? 'Judul Bab Pertama' : 'Judul Bab Pertama') : `Judul Bab ${URUT[n - 1] || n}`));
    let isi = '';
    if (jenis === 'akademik') {
      isi += PET('PETUNJUK. Paragraf kuning seperti ini diabaikan otomatis oleh penerbit, tidak perlu dihapus.');
      isi += PET(`1) Template ini sudah berisi ${nBab} bab. HAPUS bab yang tidak dipakai (blok judul bab sampai sebelum bab berikutnya, lalu tekan Delete). Nomor bab, subbab (A, B, C), sub-subbab (1, 2, 3), tabel, dan gambar menyesuaikan sendiri. JANGAN mengetik "BAB 1", "A.", atau "Tabel 1.1" secara manual.`);
      isi += PET('2) Judul bab = Style Heading 1; subbab = Heading 2; sub-subbab = Heading 3; bagian tanpa nomor (Kata Pengantar, Daftar Pustaka, Lampiran, Tentang Penulis) = Style Judul Bagian. Paragraf biasa = Normal. Daftar pustaka = Bibliography.');
      isi += PET('3) Keterangan tabel ditaruh DI ATAS tabel, keterangan gambar DI BAWAH gambar. Untuk keterangan baru: salin keterangan contoh, ubah teksnya. Nomor diperbarui otomatis.');
      isi += PET('4) Setelah menulis, tekan Ctrl+A lalu F9 (atau klik kanan → Update Field → Update entire table) untuk memperbarui nomor, daftar isi, daftar tabel, dan daftar gambar. Saat dokumen dibuka dan Word bertanya "update the fields", pilih Yes.');
      isi += PET('6) Kotak wawasan, studi kasus, atau catatan penting: pakai Style Kotak (contoh ada di Bab 1). Paragraf yang diawali "Kotak Wawasan:", "Studi Kasus:" atau "Catatan:" juga otomatis jadi kotak.');
      isi += PET('5) Gambar: sisipkan PNG/JPG (bukan grafik Excel atau text box). Rumus sebaiknya sebagai gambar. Header, footer, dan nomor halaman sudah disiapkan; tata letak akhir dibuat penerbit.');
      isi += pp('Title', r('Judul Buku')) + pp('Subtitle', r('Anak Judul Buku (bila ada)'));
      isi += pp('JudulBagian', r('Kata Pengantar')) + pp('', r('Tuliskan kata pengantar di sini.'));
      isi += daftarField('Daftar Isi', 'TOC \\o "1-3" \\h \\z \\u', 'Klik kanan di sini → Update Field (atau F9) untuk membuat daftar isi.');
      isi += daftarField('Daftar Tabel', 'TOC \\h \\z \\c "Tabel"', 'Klik kanan di sini → Update Field untuk membuat daftar tabel.');
      isi += daftarField('Daftar Gambar', 'TOC \\h \\z \\c "Gambar"', 'Klik kanan di sini → Update Field untuk membuat daftar gambar.');
      for (let n = 1; n <= nBab; n++) {
        isi += bab(n);
        if (n === 1) {
          isi += pp('Heading2', r('Subbab Pertama')) + pp('', r('Paragraf isi ditulis dengan Style Normal. Kutipan sumber memakai penulis dan tahun, misalnya (Kotler & Keller, 2016) atau Porter (1985).'));
          isi += pp('Heading3', r('Sub-subbab')) + pp('', r('Paragraf berikutnya.'));
          isi += keterangan('Tabel', 'Contoh Keterangan Tabel', true, 1, 1) + tabelContoh(lebarTeks) + pp('', '', '<w:spacing w:after="60"/>');
          isi += pp('', r('[Sisipkan gambar PNG/JPG di sini]', RPR('<w:color w:val="888888"/>')), '<w:keepNext/><w:jc w:val="center"/>') + keterangan('Gambar', 'Contoh Keterangan Gambar', true, 1, 1);
          isi += pp('Quote', r('Kutipan langsung yang panjang (lebih dari empat baris) ditulis dengan Style Quote.'));
          isi += pp('Kotak', r('Kotak Wawasan:', RPR('<w:b/>')) + r(' Kotak (ringkasan, studi kasus, catatan penting) memakai Style Kotak. Awali dengan label seperti "Kotak Wawasan:", "Studi Kasus:" atau "Catatan:". Di buku jadi tampil sebagai kotak berwarna.'));
          isi += pp('Heading2', r('Subbab Kedua')) + pp('', r('Isi subbab kedua.'));
        } else isi += pp('Heading2', r('Subbab')) + pp('', r('Tulis isi bab di sini.'));
      }
      isi += pp('JudulBagian', r('Daftar Pustaka')) + pp('Bibliography', r('Kotler, P., & Keller, K. L. (2016). Marketing management (15th ed.). Pearson.')) + pp('Bibliography', r('Porter, M. E. (1985). Competitive advantage. Free Press.'));
      isi += pp('JudulBagian', r('Lampiran')) + PET('Hapus bagian Lampiran bila tidak ada.') + pp('', r('Isi lampiran.'));
      isi += pp('JudulBagian', r('Tentang Penulis')) + pp('', r('Biodata singkat penulis (boleh dikosongkan; penerbit dapat memakai biodata dari data penulis).'));
    } else if (bc) {
      isi += PET('PETUNJUK. Paragraf kuning diabaikan otomatis. Satu berkas berisi SATU bab. Subbab (A, B, C) dan nomor tabel/gambar otomatis; jangan diketik manual. Daftar Pustaka memakai Style Judul Bagian. Setelah selesai tekan Ctrl+A lalu F9 untuk memperbarui nomor.');
      isi += pp('Heading1', r('Judul Bab')) + pp('PenulisBab', r('Nama Penulis Pertama, S.E., M.M.')) + pp('PenulisBab', r('Nama Penulis Kedua, S.E., M.Si.')) + pp('Afiliasi', r('Program Studi ..., Universitas ...; email@contoh.ac.id'));
      isi += pp('Abstrak', r('Abstrak 150 sampai 250 kata.')) + pp('KataKunci', r('Kata kunci: kata satu, kata dua, kata tiga'));
      isi += pp('Heading2', r('Pendahuluan')) + pp('', r('Isi bab dengan Style Normal. Kutipan sumber memakai penulis dan tahun, misalnya (Barney, 1991).'));
      isi += pp('Heading2', r('Pembahasan')) + pp('', r('Isi pembahasan.')) + keterangan('Tabel', 'Contoh Keterangan Tabel', false, 1, 1) + tabelContoh(lebarTeks) + pp('', '', '<w:spacing w:after="60"/>');
      isi += pp('', r('[Sisipkan gambar PNG/JPG di sini]', RPR('<w:color w:val="888888"/>')), '<w:keepNext/><w:jc w:val="center"/>') + keterangan('Gambar', 'Contoh Keterangan Gambar', false, 1, 1);
      isi += pp('Heading2', r('Penutup')) + pp('', r('Simpulan.'));
      isi += pp('JudulBagian', r('Daftar Pustaka'), '<w:pageBreakBefore w:val="0"/>') + pp('Bibliography', r('Barney, J. (1991). Firm resources and sustained competitive advantage. Journal of Management, 17(1), 99-120.'));
    } else {
      isi += PET(`PETUNJUK. Paragraf kuning diabaikan otomatis. Template berisi ${nBab} bab; HAPUS bab yang tidak dipakai, atau salin judul bab untuk menambah. Nomor bab otomatis; cukup tulis judul babnya. Pergantian adegan memakai Style Pemisah Adegan (* * *). Tekan Ctrl+A lalu F9 untuk memperbarui daftar isi.`);
      isi += pp('Title', r('Judul Novel'));
      isi += pp('JudulBagian', r('Persembahan')) + pp('', r('Untuk ...'), '<w:jc w:val="center"/>');
      isi += daftarField('Daftar Isi', 'TOC \\o "1-1" \\h \\z \\u', 'Klik kanan di sini → Update Field untuk membuat daftar isi.');
      for (let n = 1; n <= nBab; n++) { isi += bab(n); isi += n === 1 ? pp('', r('Paragraf pertama cerita.')) + pp('', r('Paragraf berikutnya.')) + pp('PemisahAdegan', r('* * *')) + pp('', r('Adegan baru.')) : pp('', r('Tulis isi bab di sini.')); }
      isi += pp('JudulBagian', r('Tentang Penulis')) + pp('', r('Biodata singkat penulis.'));
    }
    // header: judul buku (kiri) dan judul bab (kanan); footer: nomor halaman
    const rH = RPR('<w:color w:val="7A7A7A"/><w:sz w:val="16"/>');
    const header = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:pStyle w:val="Header"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="${EMAS_T}"/></w:pBdr></w:pPr>${bc ? r('Book chapter', rH) : fld('STYLEREF "Title" \\* MERGEFORMAT', 'Judul Buku', rH)}<w:r>${rH}<w:tab/></w:r>${fld('STYLEREF "heading 1" \\* MERGEFORMAT', 'Judul Bab', rH)}</w:p></w:hdr>`;
    const rF = RPR(`<w:b/><w:color w:val="${WARNA_T}"/><w:sz w:val="18"/>`);
    const footer = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr>${r('— ', rF)}${fld('PAGE', '1', rF)}${r(' —', rF)}</w:p></w:ftr>`;
    const zip = new root.JSZip(); const TAB = lebarTeks;
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
    zip.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escX(T.nama)}</dc:title><dc:creator>Publisher Studio MRK</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`);
    zip.file('word/styles.xml', STYLE_TPL(font, ukuran, o).replace(/\$\{TAB\}/g, TAB));
    zip.file('word/numbering.xml', NUMBERING_TPL(o));
    zip.file('word/settings.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:updateFields w:val="true"/><w:defaultTabStop w:val="567"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>');
    zip.file('word/header1.xml', header); zip.file('word/footer1.xml', footer);
    zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdNum" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rIdSet" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdH1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rIdF1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>');
    zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${isi}<w:sectPr><w:headerReference w:type="default" r:id="rIdH1"/><w:footerReference w:type="default" r:id="rIdF1"/><w:pgSz w:w="${halW}" w:h="${halH}"/><w:pgMar w:top="${mm(mg[1])}" w:right="${mm(mg[2])}" w:bottom="${mm(mg[3])}" w:left="${mm(mg[0])}" w:header="${mm(Math.max(8, mg[1] * 0.45))}" w:footer="${mm(Math.max(8, mg[3] * 0.45))}" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>`);
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
  };

  root.PBDocx = X;
})(window);
