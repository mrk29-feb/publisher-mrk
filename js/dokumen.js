/* ==========================================================================
   PUBLISHER STUDIO MRK: DOKUMEN ADMINISTRASI (PDF dan .docx dari satu model)
   Surat permohonan ISBN, pernyataan keaslian, perjanjian penerbitan, surat
   keterangan terbit, lembar penilaian & telaah, laporan proofreading,
   persetujuan akhir, surat persetujuan & pernyataan HKI, invoice, penawaran,
   kuitansi, laporan royalti.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const T = root.PBTata;
  const Dk = {};

  // ---------------- render PDF ----------------
  const kop = async (profil) => {
    const lengkap = profil.logo ? await T.gambarSiap(profil.logo, 900) : null; const logo = lengkap || (profil.ikon ? await T.gambarSiap(profil.ikon, 400) : null);
    const teks = [lengkap ? { text: '' } : { text: profil.merek || '', fontSize: 15, bold: true, font: 'SourceSans' }, { text: profil.nama_pt || '', fontSize: 9.5, font: 'SourceSans' }, { text: [profil.alamat, profil.kota, profil.provinsi, profil.kode_pos].filter(Boolean).join(', '), fontSize: 8.5, font: 'SourceSans', color: '#333' }, { text: [profil.telepon ? 'Telp. ' + profil.telepon : '', profil.email, profil.website].filter(Boolean).join(' · '), fontSize: 8.5, font: 'SourceSans', color: '#333' }];
    // logo lengkap (memuat nama): logo di kiri, identitas badan usaha rata kanan; ikon/tanpa logo: susunan lama
    return [{ columns: lengkap ? [{ image: lengkap.data, fit: [190, 42], width: 200 }, { stack: teks, alignment: 'right', margin: [0, 2, 0, 0] }] : logo ? [{ image: logo.data, fit: [70, 52], width: 78 }, { stack: teks, margin: [8, 2, 0, 0] }] : [{ stack: teks, alignment: 'center' }] }, { canvas: [{ type: 'line', x1: 0, y1: 6, x2: 483, y2: 6, lineWidth: 1.6 }, { type: 'line', x1: 0, y1: 9, x2: 483, y2: 9, lineWidth: 0.5 }], margin: [0, 0, 0, 14] }];
  };
  // ---------------- stempel otomatis dari ikon ----------------
  // Stempel bulat satu warna (biru tua): nama PT melingkar di atas, kota kecil di bawah, ikon di tengah.
  Dk.WARNA_STEMPEL = '#1f3a8a';
  const muatGbr = (src) => new Promise((res) => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const busur = (ctx, teks, cx, cy, r, tengah, ukuran, atas) => {
    ctx.font = `700 ${ukuran}px "Source Sans 3", Arial, sans-serif`; const huruf = [...teks]; const jarak = ukuran * 0.12;
    const lebar = huruf.map((h) => ctx.measureText(h).width + jarak); const total = lebar.reduce((a, x) => a + x, 0) - jarak; let sudut = tengah - (atas ? 1 : -1) * total / r / 2;
    huruf.forEach((h, i) => { const w = lebar[i] - (i === huruf.length - 1 ? jarak : 0); const a = sudut + (atas ? 1 : -1) * (w / 2) / r; ctx.save(); ctx.translate(cx + r * Math.cos(a), cy + r * Math.sin(a)); ctx.rotate(a + (atas ? Math.PI / 2 : -Math.PI / 2)); ctx.fillText(h, -ctx.measureText(h).width / 2, 0); ctx.restore(); sudut += (atas ? 1 : -1) * lebar[i] / r; });
  };
  Dk.stempelOtomatis = async (profil, warna) => {
    const W = 720; const c = document.createElement('canvas'); c.width = W; c.height = W; const ctx = c.getContext('2d'); const cx = W / 2, cy = W / 2; const tinta = warna || Dk.WARNA_STEMPEL;
    try { if (document.fonts && document.fonts.load) await document.fonts.load('700 40px "Source Sans 3"'); } catch (e) { /* abaikan */ }
    ctx.strokeStyle = tinta; ctx.fillStyle = tinta; ctx.textBaseline = 'middle';
    ctx.lineWidth = W * 0.016; ctx.beginPath(); ctx.arc(cx, cy, W * 0.47, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = W * 0.006; ctx.beginPath(); ctx.arc(cx, cy, W * 0.435, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, W * 0.285, 0, Math.PI * 2); ctx.stroke();
    const nama = String(profil.nama_pt || profil.merek || 'PENERBIT').toUpperCase(); const rTeks = W * 0.36;
    let uk = W * 0.085; ctx.font = `700 ${uk}px "Source Sans 3", Arial, sans-serif`; while (uk > W * 0.045 && ([...nama].reduce((a, h) => a + ctx.measureText(h).width + uk * 0.12, 0)) / rTeks > Math.PI * 0.86) { uk -= 1; ctx.font = `700 ${uk}px "Source Sans 3", Arial, sans-serif`; }
    busur(ctx, nama, cx, cy, rTeks, -Math.PI / 2, uk, true);
    const kota = String(profil.kota || '').toUpperCase(); if (kota) busur(ctx, kota, cx, cy, W * 0.37, Math.PI / 2, W * 0.052, false);
    // bintang pemisah kiri-kanan
    [Math.PI, 0].forEach((a) => { const x = cx + W * 0.36 * Math.cos(a), y = cy + W * 0.36 * Math.sin(a); ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? W * 0.009 : W * 0.022; const t = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(x + r * Math.cos(t), y + r * Math.sin(t)); } ctx.closePath(); ctx.fill(); });
    // ikon diwarnai satu tinta
    const ikon = await muatGbr(profil.ikon || profil.logo); const kotakIkon = W * 0.38;
    if (ikon) { const t = document.createElement('canvas'); t.width = t.height = Math.round(kotakIkon); const tx = t.getContext('2d'); const s = Math.min(kotakIkon / ikon.width, kotakIkon / ikon.height); const iw = ikon.width * s, ih = ikon.height * s; tx.drawImage(ikon, (kotakIkon - iw) / 2, (kotakIkon - ih) / 2, iw, ih);
      const d = tx.getImageData(0, 0, t.width, t.height); for (let i = 0; i < d.data.length; i += 4) { const r = d.data[i], g = d.data[i + 1], b = d.data[i + 2]; const terang = (r + g + b) / 3; const alfa = d.data[i + 3] * Math.max(0, Math.min(1, (245 - terang) / 120)); d.data[i + 3] = alfa; } tx.putImageData(d, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = tinta; tx.fillRect(0, 0, t.width, t.height);
      ctx.drawImage(t, cx - kotakIkon / 2, cy - kotakIkon / 2); }
    else { ctx.font = `700 ${W * 0.12}px "Source Sans 3", Arial, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(String(profil.singkatan || profil.merek || '').slice(0, 4).toUpperCase(), cx, cy); }
    // tekstur tinta halus agar tidak terlihat seperti cetakan digital polos
    const d = ctx.getImageData(0, 0, W, W); let benih = 7; const acak = () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; }; for (let i = 3; i < d.data.length; i += 4) if (d.data[i]) d.data[i] = Math.round(d.data[i] * (0.82 + acak() * 0.18)); ctx.putImageData(d, 0, 0);
    return c.toDataURL('image/png');
  };
  let cacheStempel = { kunci: '', data: '' };
  Dk.stempelAktif = async (profil) => { if (profil.stempel) return profil.stempel; const k = [profil.nama_pt, profil.kota, (profil.ikon || profil.logo || '').length].join('|'); if (cacheStempel.kunci !== k) cacheStempel = { kunci: k, data: await Dk.stempelOtomatis(profil) }; return cacheStempel.data; };

  // ---------------- tanda tangan, stempel, meterai: "yang dilihat = yang dicetak" ----------------
  // Setiap kolom tanda tangan punya titik jangkar: pojok kiri-atas area tanda tangan (di bawah baris jabatan).
  // Posisi gambar disimpan relatif terhadap jangkar itu (Profil → tata_ttd[jenis surat][kunci kolom][ttd|stempel|meterai]),
  // jadi bila isi surat memanjang dan blok tanda tangan turun, gambarnya ikut turun.
  // Surat dirender sekali tanpa gambar (jangkar diukur saat tata letak), lalu tanda tangan dan stempel dibubuhkan
  // dengan pdf-lib tepat di koordinat halaman yang sama dengan yang tampil di pratinjau.
  const TINGGI_AREA = 68;
  Dk.LEBAR_ISI = 483;
  Dk.posisiBawaan = (lebarKolom, materai) => (materai
    ? { meterai: { x: lebarKolom / 2 - 122, y: 0, w: 70 }, ttd: { x: lebarKolom / 2 - 30, y: 10, w: 80 }, stempel: { x: lebarKolom / 2 - 40, y: 0, w: 62 } }
    : { ttd: { x: lebarKolom / 2 - 40, y: 10, w: 80 }, stempel: { x: lebarKolom / 2 - 78, y: 0, w: 62 } });
  Dk.posisi = (profil, jenis, kunci, lebarKolom, materai) => { const b = Dk.posisiBawaan(lebarKolom, materai); const s = ((profil.tata_ttd || {})[jenis] || {})[kunci] || {}; return { meterai: b.meterai ? Object.assign({}, b.meterai, s.meterai || {}) : null, ttd: Object.assign({}, b.ttd, s.ttd || {}), stempel: Object.assign({}, b.stempel, s.stempel || {}) }; };
  const ttdPdf = async (kolom, kx) => {
    const sel = []; const lebar = Dk.LEBAR_ISI / kolom.length;
    for (let i = 0; i < kolom.length; i++) {
      const k = kolom[i]; if (!k.nama && !k.jabatan && !k.materai && !k.kosong) { sel.push({ text: '' }); continue; }
      const kunci = k.kunci || ('k' + i); const pos = Dk.posisi(kx.profil || {}, kx.jenis || 'umum', kunci, lebar, k.materai);
      const st = [{ text: k.atas || ' ', margin: [0, 0, 0, 2] }, { text: k.jabatan || ' ', margin: [0, 0, 0, 2] }, { id: `jg__${kunci}`, canvas: [{ type: 'line', x1: 0, y1: TINGGI_AREA, x2: 1, y2: TINGGI_AREA, lineWidth: 0.1, lineColor: '#ffffff' }] }];
      const kolX = kx.kiri + i * lebar;
      const rencana = (jenis, src, w, h, ada) => { const pp = pos[jenis]; kx.rencana.push({ id: `${kunci}__${jenis}`, kunci, jenis, src: src || '', ada, kolX, dx: pp.x, dy: pp.y, w, h, lebar_kolom: lebar, materai: !!k.materai }); };
      if (k.materai) rencana('meterai', '', pos.meterai.w, pos.meterai.w, false);
      const pasang = async (jenis, src) => { const g = src ? await T.gambarSiap(src, 700) : null; const pp = pos[jenis]; const rasio = g ? g.h / g.w : (jenis === 'stempel' ? 1 : 0.42); rencana(jenis, g ? g.data : '', pp.w, pp.w * rasio, !!g); };
      if (k.ttd !== undefined) await pasang('ttd', k.ttd);
      if (k.stempel !== undefined) await pasang('stempel', k.stempel === true ? await Dk.stempelAktif(kx.profil || {}) : k.stempel);
      st.push(k.nama_kosong ? { text: ' ' } : { text: k.nama || '(...........................)', bold: true, decoration: k.garis_nama === false ? undefined : 'underline' }); if (k.ket) st.push({ text: k.ket, fontSize: 8.5 });
      sel.push({ stack: st, alignment: k.rata || 'center' });
    }
    return { columns: sel, margin: [0, 14, 0, 0] };
  };
  // bubuhkan gambar (tanda tangan, stempel) pada PDF di koordinat halaman (pt, dari kiri-atas)
  Dk.bubuhkan = async (blob, item) => {
    const daftar = item.filter((x) => x.src && x.ada && x.hal); if (!daftar.length) return blob;
    const L = await root.PBU.muatPdfLib(); const doc = await L.PDFDocument.load(await blob.arrayBuffer()); const cache = {};
    for (const x of daftar) {
      if (!cache[x.src]) cache[x.src] = /^data:image\/png/.test(x.src) ? await doc.embedPng(x.src) : await doc.embedJpg(x.src);
      const pg = doc.getPage(x.hal - 1); const H = pg.getHeight(); pg.drawImage(cache[x.src], { x: x.x, y: H - x.y - x.h, width: x.w, height: x.h });
    }
    return new Blob([await doc.save()], { type: 'application/pdf' });
  };
  const adaGambarTtd = (dok) => dok.blok.some((b) => b.t === 'ttd' && b.kolom.some((k) => k.ttd || k.stempel));
  // opsi.pratinjau: hanya lintasan 1 (tanpa gambar); Dk.tataTerakhir berisi jangkar dan rencana letak setiap gambar
  Dk.pdf = async (dok, profil, opsi) => {
    opsi = opsi || {}; const pm = await T.muatPdfMake();
    const lintas = async () => {
      const isi = dok.kop !== false ? await kop(profil) : []; const ukur = {}; const rencana = []; let nBlok = 0;
      const kiri = dok.orientasi === 'landscape' ? 179 : 56;
      for (const b of dok.blok) {
        if (b.t === 'judul') isi.push({ text: b.teks, bold: true, fontSize: 12.5, alignment: 'center', font: 'SourceSans', margin: [0, b.sebelum || 0, 0, 2], decoration: b.garis ? 'underline' : undefined });
        else if (b.t === 'nomor') isi.push({ text: b.teks, alignment: 'center', fontSize: 9.5, margin: [0, 0, 0, 12] });
        else if (b.t === 'p') isi.push({ text: (b.runs || PB.markup(b.teks)).map((r) => ({ text: r.x, bold: !!r.b || !!b.tebal, italics: !!r.i || !!b.miring })), alignment: b.rata === 'tengah' ? 'center' : b.rata === 'kanan' ? 'right' : b.rata === 'kiri' ? 'left' : 'justify', fontSize: b.ukuran || 10.5, margin: [b.indent ? b.indent * 28 : 0, b.sebelum || 0, 0, b.sesudah != null ? b.sesudah : 6], pageBreak: b.halaman_baru ? 'before' : undefined });
        else if (b.t === 'spasi') isi.push({ text: ' ', fontSize: 6 * (b.n || 1) });
        else if (b.t === 'garis') isi.push({ canvas: [{ type: 'line', x1: 0, y1: 2, x2: 483, y2: 2, lineWidth: 0.5, lineColor: '#999' }], margin: [0, 4, 0, 8] });
        else if (b.t === 'daftar') isi.push({ [b.bernomor ? 'ol' : 'ul']: b.item.map((x) => ({ text: x, margin: [0, 0, 0, 3] })), margin: [12, 0, 0, 8], fontSize: b.ukuran || 10.5 });
        else if (b.t === 'tabel') {
          const kol = b.baris[0].length; const widths = b.lebar ? b.lebar.map((x) => (x === 'auto' ? 'auto' : `${Math.round(x * 100)}%`)) : Array(kol).fill('*');
          isi.push({ table: { headerRows: b.kepala ? 1 : 0, widths, body: b.baris.map((r, ri) => r.map((c) => { const s = typeof c === 'object' && c !== null ? c : { teks: c }; return { text: String(s.teks == null ? '' : s.teks), bold: s.tebal || (ri === 0 && b.kepala), alignment: s.rata === 'kanan' ? 'right' : s.rata === 'tengah' || (ri === 0 && b.kepala) ? 'center' : 'left', fillColor: ri === 0 && b.kepala && !b.tanpa_garis ? '#eef1f5' : undefined, colSpan: s.colspan }; })) }, layout: b.tanpa_garis ? 'noBorders' : { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => '#777', vLineColor: () => '#aaa', paddingTop: () => 3, paddingBottom: () => 3 }, fontSize: b.ukuran || 9.5, margin: [0, 2, 0, 10] });
        } else if (b.t === 'ttd') {
          // blok tanda tangan tidak boleh terpotong ke halaman berikutnya; baris tempat/tanggal (atau "Hormat kami,")
          // tepat di atasnya ikut dipindahkan bersama. geser_ttd: naik/turun per jenis surat (pt, negatif = naik).
          const t = await ttdPdf(b.kolom, { profil, jenis: dok.jenis_pos || 'umum', kiri, rencana });
          const geser = Number(((profil.geser_ttd || {})[dok.jenis_pos || 'umum']) || 0); t.margin = [0, Math.max(0, 14 + geser), 0, 0];
          const sebelum = dok.blok[dok.blok.indexOf(b) - 1]; const ikut = [];
          if (sebelum && sebelum.t === 'p' && String(sebelum.teks || '').length <= 120 && isi.length) ikut.push(isi.pop());
          // tidak memakai "unbreakable" (posisi node di dalamnya tidak terukur benar); blok dijaga tetap satu halaman lewat pageBreakBefore
          const nb = ++nBlok; const tumpuk = { id: `tb__${nb}`, stack: ikut.concat([t, { id: `te__${nb}`, text: ' ', fontSize: 1, lineHeight: 1 }]) }; if (geser < -14) tumpuk.margin = [0, geser + 14, 0, 0]; isi.push(tumpuk);
        }
        else if (b.t === 'baris_kv') isi.push({ table: { widths: b.lebar || [110, 8, '*'], body: b.baris.map(([k, v]) => [{ text: k }, { text: ':' }, { text: v == null ? '' : String(v), bold: !!b.tebal_nilai }]) }, layout: 'noBorders', margin: [b.indent || 0, b.sebelum || 0, 0, b.sesudah != null ? b.sesudah : 6], fontSize: b.ukuran || 10.5 });
        else if (b.t === 'kepala_surat') isi.push({ columns: [{ width: '*', table: { widths: [42, 8, '*'], body: b.kiri.map(([k, v]) => [k, ':', { text: v || '', bold: false }]) }, layout: 'noBorders' }, { width: 'auto', text: b.kanan || '', alignment: 'right' }], margin: [0, 0, 0, 10] });
        else if (b.t === 'kotak') isi.push({ table: { widths: ['*'], body: [[{ text: b.teks, fontSize: b.ukuran || 9, margin: [6, 4, 6, 4] }]] }, layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6 }, margin: [0, 4, 0, 10] });
        else if (b.t === 'logo') { const lg = profil.logo && /^data:image\/(png|jpe?g)/.test(profil.logo) ? { image: profil.logo, fit: [170, 46], alignment: 'center', margin: [0, 0, 0, 6] } : profil.ikon && /^data:image\/(png|jpe?g)/.test(profil.ikon) ? { image: profil.ikon, fit: [46, 46], alignment: 'center', margin: [0, 0, 0, 4] } : null; if (lg) isi.push(lg); if (!lg || !profil.logo) isi.push({ text: profil.merek || '', alignment: 'center', bold: true, font: 'SourceSans', fontSize: 13, margin: [0, 0, 0, 2] }); isi.push({ text: profil.nama_pt || '', alignment: 'center', fontSize: 9, color: '#555', margin: [0, 0, 0, 4] }); }
      }
      const dd = { pageSize: 'A4', pageMargins: [56, 46, 56, dok.catatan_kaki ? 78 : 56], defaultStyle: { font: dok.font || 'SourceSerif', fontSize: 10.5, lineHeight: 1.3 }, info: { title: dok.judul_berkas || dok.judul || 'Dokumen', creator: profil.merek || 'Publisher Studio MRK' }, content: isi, footer: (c, n) => (dok.catatan_kaki ? { text: dok.catatan_kaki, fontSize: 8, lineHeight: 1.2, color: '#333', margin: [56, 14, 56, 0] } : n > 1 ? { text: `${c}/${n}`, alignment: 'right', fontSize: 8, color: '#888', margin: [0, 20, 56, 0] } : null),
        pageBreakBefore: (n, sesudah) => {
          if (n.id && /^jg__/.test(n.id) && n.startPosition) ukur[n.id.slice(4)] = { hal: n.startPosition.pageNumber, y: n.startPosition.top };
          if (n.id && /^tb__/.test(n.id)) { const akhir = 'te__' + n.id.slice(4); return !(sesudah || []).some((x) => x.id === akhir); }
          return false;
        } };
      if (dok.watermark) dd.watermark = { text: dok.watermark, opacity: 0.12, bold: true };
      if (dok.orientasi === 'landscape') {
        // lebar isi tetap 483 pt seperti A4 tegak, supaya blok tanda tangan dan posisinya sama
        dd.pageOrientation = 'landscape'; dd.pageMargins = [179, 48, 179, 36]; dd.footer = null;
        const w = (profil.warna && profil.warna.utama) || '#1f3a8a';
        dd.background = (c, ukuran) => ({ canvas: [{ type: 'rect', x: 22, y: 22, w: ukuran.width - 44, h: ukuran.height - 44, lineWidth: 2.2, lineColor: w }, { type: 'rect', x: 30, y: 30, w: ukuran.width - 60, h: ukuran.height - 60, lineWidth: 0.7, lineColor: w }] });
      }
      const blob = await T.keBlob(pm, dd);
      const item = rencana.map((x) => { const J = ukur[x.kunci]; return J ? Object.assign(x, { hal: J.hal, jy: J.y, x: x.kolX + x.dx, y: J.y + x.dy }) : null; }).filter(Boolean);
      return { blob, ukur, item, ukuran: dok.orientasi === 'landscape' ? [841.89, 595.28] : [595.28, 841.89] };
    };
    const r = await lintas(); Dk.tataTerakhir = { jangkar: r.ukur, item: r.item, ukuran: r.ukuran, jenis: dok.jenis_pos || 'umum' };
    if (opsi.pratinjau || !adaGambarTtd(dok)) return r.blob;
    return Dk.bubuhkan(r.blob, r.item);
  };

  // ---------------- render DOCX ----------------
  Dk.docx = async (dok, profil) => {
    const blok = [];
    if (dok.kop !== false) {
      const ukuranGbr = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res([i.width || 1, i.height || 1]); i.onerror = () => res([1, 1]); i.src = src; });
      const lengkap = profil.logo && /^data:image\/(png|jpe?g)/.test(profil.logo) ? profil.logo : '';
      const ikon = !lengkap && profil.ikon && /^data:image\/(png|jpe?g)/.test(profil.ikon) ? profil.ikon : '';
      const teks = [lengkap ? null : { x: (profil.merek || '') + '\n', b: 1, sz: 14 }, { x: (profil.nama_pt || '') + '\n', sz: 10, b: lengkap ? 1 : 0 }, { x: [profil.alamat, profil.kota, profil.provinsi].filter(Boolean).join(', ') + '\n', sz: 9 }, { x: [profil.telepon ? 'Telp. ' + profil.telepon : '', profil.email, profil.website].filter(Boolean).join(' · '), sz: 9 }].filter(Boolean);
      if (lengkap) { const [w, h] = await ukuranGbr(lengkap); const lb = Math.min(6.5, 1.5 * w / h); blok.push({ t: 'gambar', data: lengkap, lebar_cm: lb, tinggi_cm: lb * h / w, rata: 'kiri' }); }
      else if (ikon) { const [w, h] = await ukuranGbr(ikon); const tg = 1.6; blok.push({ t: 'tabel', tanpa_garis: true, lebar: [0.18, 0.82], baris: [[{ gambar: ikon, lebar_cm: tg * w / h, tinggi_cm: tg }, { teks: '' }]] }); }
      blok.push({ t: 'p', runs: teks, rata: (lengkap || ikon) ? 'kiri' : 'tengah', sesudah: 0 }); blok.push({ t: 'garis' });
    }
    for (const b of dok.blok) {
      if (b.t === 'judul') blok.push({ t: 'p', teks: b.teks, rata: 'tengah', tebal: true, ukuran: 13, sebelum: b.sebelum || 0, sesudah: 2 });
      else if (b.t === 'nomor') blok.push({ t: 'p', teks: b.teks, rata: 'tengah', ukuran: 10, sesudah: 12 });
      else if (b.t === 'p') blok.push({ t: 'p', runs: b.runs || PB.markup(b.teks), rata: b.rata || 'rata', tebal: b.tebal, miring: b.miring, ukuran: b.ukuran, indent: b.indent ? b.indent * 0.5 : 0, sebelum: b.sebelum, sesudah: b.sesudah, halaman_baru: b.halaman_baru });
      else if (b.t === 'spasi') blok.push({ t: 'p', teks: '' });
      else if (b.t === 'garis') blok.push({ t: 'garis' });
      else if (b.t === 'daftar') b.item.forEach((x, i) => blok.push({ t: 'p', teks: (b.bernomor ? `${i + 1}. ` : '• ') + x, indent: 0.6, rata: 'kiri', ukuran: b.ukuran }));
      else if (b.t === 'tabel') blok.push({ t: 'tabel', baris: b.baris.map((r) => r.map((c) => (typeof c === 'object' && c !== null ? c : { teks: String(c == null ? '' : c) }))), lebar: b.lebar && b.lebar.every((x) => typeof x === 'number') ? b.lebar : null, kepala: b.kepala, tanpa_garis: b.tanpa_garis, ukuran: b.ukuran || 10 });
      else if (b.t === 'kotak') blok.push({ t: 'tabel', baris: [[{ teks: b.teks }]], lebar: [1], ukuran: b.ukuran || 9 });
      else if (b.t === 'baris_kv') blok.push({ t: 'tabel', tanpa_garis: true, lebar: [0.3, 0.03, 0.67], baris: b.baris.map(([k, v]) => [{ teks: k.replace(/\n/g, ' ') }, { teks: ':' }, { teks: v == null ? '' : String(v) }]), ukuran: 10.5 });
      else if (b.t === 'kepala_surat') blok.push({ t: 'tabel', tanpa_garis: true, lebar: [0.62, 0.38], baris: [[{ teks: b.kiri.map(([k, v]) => `${k}\t: ${v || ''}`).join('\n') }, { teks: b.kanan || '', rata: 'kanan' }]], ukuran: 10.5 });
      else if (b.t === 'ttd') blok.push({ t: 'tabel', tanpa_garis: true, lebar: b.kolom.map(() => 1 / b.kolom.length), baris: [b.kolom.map((k) => (!k.nama && !k.jabatan && !k.materai ? { teks: '' } : { teks: `${k.atas || ''}\n${k.jabatan || ''}\n${k.materai ? '[Meterai 10.000]' : ''}\n\n\n${k.nama || '(...........................)'}${k.ket ? '\n' + k.ket : ''}`, rata: 'tengah' }))] });
    }
    if (dok.catatan_kaki) blok.push({ t: 'p', teks: dok.catatan_kaki, ukuran: 8.5, rata: 'kiri', sebelum: 12 });
    return root.PBDocx.buat({ judul: dok.judul_berkas || dok.judul, font: 'Times New Roman', ukuran: 11.5, margin_cm: [2, 2.2, 2, 2.2], blok });
  };
  PB.markup = (t) => root.PBDocx.markupKeRuns(t);

  // ---------------- data bantu ----------------
  const ttdPenerbit = (profil, tanggal, pakaiGambar) => ({ kunci: 'penerbit', atas: `${profil.kota || ''}, ${PB.tanggalID(tanggal || PB.hariIni())}`, jabatan: `${profil.jabatan || 'Direktur'} ${profil.merek || ''}`.trim(), nama: profil.direktur, ttd: pakaiGambar ? (profil.ttd || '') : undefined, stempel: pakaiGambar ? true : undefined });
  const judulLengkap = (p) => p.judul + (p.subjudul ? ': ' + p.subjudul : '');
  const identitas = (o) => [['Nama', PB.namaLengkap(o)], ['Institusi/afiliasi', o.afiliasi || '-'], ['Alamat', o.alamat || '-'], ['Email/WA', [o.email, o.wa].filter(Boolean).join(' / ') || '-']];
  const tabelId = (baris) => ({ t: 'tabel', tanpa_garis: true, lebar: [0.3, 0.7], baris: baris.map(([k, v]) => [k, ': ' + v]) });

  // ---------------- Surat-surat ISBN: mengikuti format resmi Perpusnas (unduhan menu SURAT di isbn.perpusnas.go.id) ----------------
  const alamatLengkap = (pr) => [pr.alamat, pr.kota, pr.provinsi, pr.kode_pos].filter(Boolean).join(', ');
  const tglKota = (pr, t) => `${pr.kota || '..........'}, ${PB.tanggalID(t || PB.hariIni())}`;
  // kepengarangan sesuai urutan di buku: penulis dulu; book chapter dan antologi: editor
  Dk.kepengarangan = (p, kamus) => { const r = PB.penulisProyek(p, kamus); return PB.karyaEditor(p) ? r.editor.map((o) => `${PB.namaLengkap(o)} (editor)`).join('; ') : r.penulis.map(PB.namaLengkap).join('; ') + (r.editor.length ? '; ' + r.editor.map((o) => `${PB.namaLengkap(o)} (editor)`).join('; ') : ''); };
  // penanda tangan SPKK (FAQ Perpusnas): karya perorangan = penulis; karya bersama = penulis pertama; bunga rampai dan antologi = editor
  Dk.penandaSpkk = (p, kamus) => { const r = PB.penulisProyek(p, kamus); return PB.karyaEditor(p) ? (r.editor[0] || null) : (r.penulis[0] || r.editor[0] || null); };
  // nama untuk surat: nama sesuai KTP, dengan nama pena dalam kurung bila berbeda
  Dk.namaKtp = (o) => (o ? (o.nama_ktp && o.nama_ktp.trim() && o.nama_ktp.trim() !== o.nama ? `${o.nama_ktp.trim()} (${PB.namaLengkap(o)})` : PB.namaLengkap(o)) : '');
  // 1. Surat permohonan ISBN
  Dk.suratIsbn = (p, c) => {
    const { profil, kamus, nomor } = c; const url = PB.urlBuku(p, profil) || '';
    return { judul: 'Surat Permohonan ISBN', judul_berkas: `Surat Permohonan ISBN - ${p.judul}`, jenis_pos: 'suratIsbn', blok: [
      { t: 'kepala_surat', kiri: [['No.', nomor || '..........'], ['Lamp.', '1 (satu) berkas'], ['Perihal', 'Permohonan ISBN/Barcode untuk ebook']], kanan: tglKota(profil, c.tanggal) },
      { t: 'p', teks: 'Kepada :\nYth. Kepala Pusat Bibliografi dan Pengolahan Bahan Perpustakaan\nPerpustakaan Nasional RI', rata: 'kiri', sebelum: 2, sesudah: 10 },
      { t: 'p', teks: 'Kami atas nama,', sesudah: 2 },
      { t: 'baris_kv', indent: 24, baris: [['Penerbit', profil.nama_pt || profil.merek || ''], ['Penanggung jawab', profil.direktur || ''], ['Admin', profil.admin_isbn || '']], sesudah: 10 },
      { t: 'p', teks: 'Mengajukan permohonan ISBN untuk,', sesudah: 2 },
      { t: 'baris_kv', indent: 24, baris: [['Judul', p.judul], p.subjudul ? ['Subjudul', p.subjudul] : null, ['Kepengarangan', Dk.kepengarangan(p, kamus)], ['Link/akses\nketersediaan buku', url]].filter(Boolean), sesudah: 10 },
      { t: 'p', teks: 'Bersama ini kami lampirkan dummy buku dan surat pernyataan keaslian karya dari penulis.' },
      { t: 'p', teks: 'Demikian permohonan ini kami ajukan, atas perhatian dan kerja samanya diucapkan terima kasih.' },
      { t: 'ttd', kolom: [{ atas: ' ' }, { kunci: 'penerbit', atas: 'Hormat kami,', jabatan: ' ', nama: profil.direktur || '', ket: `${profil.jabatan || 'Direktur'} ${profil.nama_pt || ''}`.trim(), ttd: c.pakai_ttd ? (profil.ttd || '') : undefined, stempel: c.pakai_ttd ? true : undefined }] }
    ] };
  };
  // Surat pernyataan menjadi anggota ISBN (pendaftaran akun pemohon). Format resmi: tanpa kop, ditandatangani pimpinan, meterai + stempel.
  Dk.keanggotaanIsbn = (c) => {
    const pr = c.profil;
    return { judul: 'Surat Pernyataan', judul_berkas: `Surat Pernyataan Keanggotaan ISBN - ${pr.nama_pt || pr.merek}`, kop: false, jenis_pos: 'keanggotaanIsbn', blok: [
      { t: 'judul', teks: 'S U R A T   P E R N Y A T A A N', garis: true, sebelum: 30 }, { t: 'spasi', n: 2 },
      { t: 'p', teks: 'Dengan ini menyatakan dengan sesungguhnya, bahwa:', sesudah: 4 },
      { t: 'baris_kv', lebar: [110, 8, '*'], baris: [['Penerbit', pr.nama_pt || ''], ['Penanggung jawab', pr.direktur || ''], ['Alamat', alamatLengkap(pr)], ['Tel./Fax', pr.telepon || pr.wa || ''], ['E-mail', pr.email || ''], ['Website', pr.website ? 'https://' + PB.domain(pr) : '']] },
      { t: 'p', teks: 'bersedia bergabung dalam keanggotaan International Standard Book Number (ISBN) melalui Perpustakaan Nasional RI yang telah ditunjuk secara resmi sebagai Badan ISBN Nasional untuk wilayah Negara Kesatuan Republik Indonesia serta menyanggupi dan bersedia mengikuti segala prosedur/ketentuan yang berlaku dengan segala pertanggungjawabannya.' },
      { t: 'ttd', kolom: [{ atas: ' ' }, { kunci: 'penerbit', atas: tglKota(pr, c.tanggal), jabatan: 'Pimpinan penerbit,', nama: pr.direktur || '', materai: true, ttd: c.pakai_ttd ? (pr.ttd || '') : undefined, stempel: c.pakai_ttd ? true : undefined }] }
    ] };
  };
  // 2. Surat pernyataan keaslian karya (SPKK): tanpa kop (Juknis ISBN 2023: "tidak perlu menggunakan kop surat", sama dengan templat Perpusnas),
  //    satu penanda tangan sesuai jenis karya, bermeterai
  Dk.keaslian = (p, c, o) => {
    const pr = c.profil; const kamus = c.kamus || {}; o = o || Dk.penandaSpkk(p, kamus) || {}; const r = PB.penulisProyek(p, kamus); const bc = PB.bookChapter(p); const ed = PB.karyaEditor(p);
    const semua = bc ? r.penulis.map(PB.namaLengkap).join(', ') || r.editor.map(PB.namaLengkap).join(', ') : r.penulis.map(PB.namaLengkap).join(', ');
    return { judul: 'Surat Pernyataan Keaslian Karya', judul_berkas: `Surat Pernyataan Keaslian Karya - ${p.judul}`, kop: false, jenis_pos: 'keaslian',
      catatan_kaki: 'Catatan :\n*   Cantumkan nama penulis pertama' + (ed ? ' (untuk bunga rampai dan antologi: editor)' : '') + '\n** Cantumkan nama semua penulis', blok: [
      { t: 'judul', teks: 'SURAT PERNYATAAN KEASLIAN KARYA', garis: true, sebelum: 24 }, { t: 'spasi' },
      { t: 'p', teks: 'Yang bertandatangan di bawah ini :', sesudah: 2 },
      { t: 'baris_kv', indent: 24, baris: [['Nama (*)', Dk.namaKtp(o)], ['Alamat', o.alamat || ''], ['NIK', o.nik || ''], ['Telp./HP', o.wa || o.telepon || '']], sesudah: 8 },
      { t: 'p', teks: 'menyatakan dengan sesungguhnya, bahwa :', sesudah: 2 },
      { t: 'baris_kv', indent: 24, baris: [['Judul', judulLengkap(p)], ['Penulis (**)', semua]], sesudah: 8 },
      { t: 'p', teks: 'adalah benar merupakan karya asli yang dibuat untuk diterbitkan dan disebarluaskan secara umum, melalui :', sesudah: 2 },
      { t: 'baris_kv', indent: 24, baris: [['Penerbit', pr.nama_pt || pr.merek || ''], ['Alamat', alamatLengkap(pr)]], sesudah: 8 },
      { t: 'p', teks: 'Demikian surat ini dibuat dengan sebenar-benarnya serta akan menjadi pertanggungjawaban kami jika terdapat penyalahgunaan dan akibat yang ditimbulkannya.' },
      { t: 'p', teks: tglKota(pr, c.tanggal), rata: 'kanan', sebelum: 8, sesudah: 0 },
      { t: 'ttd', kolom: [
        c.mode_spkk === 'penulis' ? { kunci: 'penerbit', atas: ' ', jabatan: 'Penanggung jawab Penerbit,', kosong: true, nama_kosong: true }
          : { kunci: 'penerbit', atas: ' ', jabatan: 'Penanggung jawab Penerbit,', nama: pr.direktur || '', ttd: c.pakai_ttd ? (pr.ttd || '') : undefined, stempel: c.pakai_ttd ? true : undefined },
        { kunci: 'penulis', atas: ' ', jabatan: ed ? 'Editor,' : 'Penulis,', nama: Dk.namaKtp(o), materai: true }] }
    ], watermark: c.mode_spkk === 'draf' ? 'DRAF - PERIKSA DATA' : undefined };
  };
  // SPKK (tanda tangan penulis TIDAK pernah ditempel otomatis):
  //  - draf   : tanpa tanda tangan siapa pun, bertanda DRAF, untuk dicek datanya oleh penulis
  //  - penulis: tanpa kop dan berisi lengkap, kolom penerbit KOSONG (tanpa nama direktur, tanda tangan, stempel).
  //             Penulis menandatangani, mengunggah hasilnya; dashboard menempel blok penerbit di kolomnya
  //             tanpa mengubah isi surat, lalu menggabungkannya ke PDF lampiran. E-meterai dibubuhkan paling akhir.
  //  - (lama) final: penerbit sudah bertanda tangan; tidak dipakai di alur baru.
  Dk.spkk = (p, c, mode, o) => { const kx = Object.assign({}, c, { mode_spkk: mode }); if (mode === 'draf') kx.pakai_ttd = false; return Dk.keaslian(p, kx, o); };
  // Surat pemberitahuan Tim Penilaian Mandiri (menanggapi surat Perpusnas B.536/3.2/BPP.01.00/III.2025)
  Dk.timPenilaian = (c) => {
    const pr = c.profil; const tim = String(pr.tim_penilaian || '').split('\n').map((x) => x.split(/\s+[—–-]\s+/).map((y) => y.trim())).filter((x) => x[0]);
    const anggota = tim.length ? tim : [[pr.direktur || '', 'Ketua (penanggung jawab penerbit)'], [pr.admin_isbn || '', 'Anggota (admin ISBN)']].filter((x) => x[0]);
    return { judul: 'Pemberitahuan Tim Penilaian Mandiri', judul_berkas: `Pemberitahuan Tim Penilaian Mandiri ISBN - ${pr.nama_pt || pr.merek}`, jenis_pos: 'timPenilaian', blok: [
      { t: 'kepala_surat', kiri: [['No.', c.nomor || '..........'], ['Lamp.', '1 (satu) lembar'], ['Perihal', 'Pemberitahuan Tim Penilaian Mandiri ISBN']], kanan: tglKota(pr, c.tanggal) },
      { t: 'p', teks: 'Kepada :\nYth. Kepala Pusat Bibliografi dan Pengolahan Bahan Perpustakaan\nPerpustakaan Nasional RI\nmelalui isbn@mail.perpusnas.go.id', rata: 'kiri', sesudah: 10 },
      { t: 'p', teks: `Menindaklanjuti surat Kepala Pusat Bibliografi dan Pengolahan Bahan Perpustakaan Nomor B.536/3.2/BPP.01.00/III.2025 tanggal 17 Maret 2025 perihal Pembentukan Tim Penilaian Mandiri Penerbit dalam rangka International Standard Book Number (ISBN), dengan ini ${pr.nama_pt || pr.merek} memberitahukan bahwa kami telah membentuk tim penilaian mandiri yang bertugas melakukan seleksi awal terhadap berkas sebelum diajukan ISBN-nya, dengan susunan sebagai berikut:`, rata: 'kiri' },
      { t: 'tabel', kepala: true, lebar: [0.08, 0.46, 0.46], baris: [['No.', 'Nama', 'Peran dalam tim']].concat(anggota.map((x, i) => [String(i + 1), x[0], x[1] || 'Anggota'])) },
      { t: 'p', teks: 'Tim memeriksa setiap berkas sebelum diajukan, meliputi: kesesuaian surat permohonan, surat pernyataan keaslian karya (identitas penulis, meterai, tanda tangan), halaman judul, balik halaman judul, kata pengantar, dan daftar isi; keseragaman judul serta urutan nama penulis di seluruh berkas; naskah akhir bermarkah tirta; dan tautan katalog buku pada website resmi penerbit.' },
      { t: 'p', teks: `Tim ini menjadi narahubung untuk pemantauan dan pembinaan pengajuan ISBN ${pr.nama_pt || pr.merek}, melalui surel ${pr.email || '-'}${pr.wa || pr.telepon ? ' dan telepon/WhatsApp ' + (pr.wa || pr.telepon) : ''}.` },
      { t: 'p', teks: 'Demikian pemberitahuan ini kami sampaikan. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.' },
      { t: 'ttd', kolom: [{ atas: ' ' }, { kunci: 'penerbit', atas: 'Hormat kami,', jabatan: ' ', nama: pr.direktur || '', ket: `${pr.jabatan || 'Direktur'} ${pr.nama_pt || ''}`.trim(), ttd: c.pakai_ttd ? (pr.ttd || '') : undefined, stempel: c.pakai_ttd ? true : undefined }] }
    ] };
  };
  // 3. Perjanjian penerbitan
  Dk.perjanjian = (p, c, o) => {
    const { profil, set, nomor } = c; const royalti = p.keu.royalti_persen != null ? p.keu.royalti_persen : (p.keu.model === 'kurasi' ? (set.royalti || D.ROYALTI_BAWAAN).kurasi_persen : (set.royalti || D.ROYALTI_BAWAAN).berbayar_persen);
    const tgl = PB.keTanggal(c.tanggal); const data = { nomor, penerbit: profil.merek, pt: profil.nama_pt, direktur: profil.direktur, alamat_penerbit: [profil.alamat, profil.kota].filter(Boolean).join(', '), penulis: PB.namaLengkap(o), alamat_penulis: o.alamat || '....................', judul: judulLengkap(p), jenis: PB.jenis(p).nama, masa: set.masa_lisensi || 5, royalti, tanggal: `${PB.HARI[tgl.getDay()]}, ${PB.tanggalID(tgl)}`, kota: profil.kota, harga: c.harga ? PB.rupiah(c.harga) + ' sesuai invoice' : (p.keu.model === 'kurasi' ? 'Rp0 (tanpa biaya, model kurasi)' : 'sebagaimana tercantum dalam invoice yang diterbitkan PENERBIT') };
    let isiP = PB.isi(set.perjanjian || D.PERJANJIAN, data);
    // model tanpa royalti: penulis membayar jasa; seluruh pendapatan penjualan menjadi pendapatan penerbit
    { const biaya = kalimatBiaya(p, c.harga); if (biaya) isiP = isiP.replace(/PENULIS membayar biaya penerbitan[^\n]*/, biaya); }
    if (p.keu.model === 'tanpa_royalti') isiP = isiP.replace(/PENERBIT membayar royalti kepada PENULIS[^\n]*/, 'PENULIS tidak menerima royalti. Seluruh pendapatan dari penjualan edisi elektronik menjadi pendapatan PENERBIT, sesuai paket layanan yang dipilih PENULIS.').replace(/\s*Bila PENERBIT tidak membayar royalti[^\n]*?\./, '');
    const teks = isiP.split('\n');
    const blok = []; teks.forEach((ln, i) => { const s = ln.trim(); if (i === 0) blok.push({ t: 'judul', teks: s, sebelum: 4 }); else if (/^Nomor:/.test(s)) blok.push({ t: 'nomor', teks: s }); else if (/^Pasal \d+/.test(s)) blok.push({ t: 'p', teks: s, tebal: true, rata: 'tengah', sebelum: 6, sesudah: 2 }); else if (s) blok.push({ t: 'p', teks: s }); });
    blok.push({ t: 'ttd', kolom: [{ atas: 'PENERBIT', jabatan: `${profil.jabatan || 'Direktur'} ${profil.nama_pt || ''}`, kunci: 'penerbit', nama: profil.direktur, ttd: c.pakai_ttd ? (profil.ttd || '') : undefined, stempel: c.pakai_ttd ? true : undefined }, { kunci: 'penulis', atas: 'PENULIS', jabatan: ' ', nama: PB.namaLengkap(o), materai: true }] });
    return { judul: 'Perjanjian Penerbitan', judul_berkas: `Perjanjian Penerbitan - ${o.nama} - ${p.judul}`, blok };
  };
  // Label alasan layanan gratis (dipakai di perjanjian, invoice, laporan)
  Dk.ALASAN_GRATIS = { promosi: 'promosi', karya_sendiri: 'karya sendiri penerbit', kerja_sama: 'kerja sama', lainnya: 'lainnya' };
  Dk.labelGratis = (keu) => { keu = keu || {}; const a = keu.alasan_gratis || 'promosi'; return a === 'lainnya' ? ((keu.alasan_gratis_lain || '').trim() || 'lainnya') : (Dk.ALASAN_GRATIS[a] || a); };
  // Kalimat Pasal 3 (biaya) sesuai model: berbayar, kurasi, atau gratis
  const kalimatBiaya = (p, harga) => {
    const m = p.keu.model;
    if (m === 'gratis') return `PENULIS tidak dikenai biaya penerbitan. ${harga ? `Nilai layanan sebesar ${PB.rupiah(harga)} dibebaskan seluruhnya oleh PENERBIT` : 'Seluruh layanan penerbitan dibebaskan oleh PENERBIT'} (layanan gratis: ${Dk.labelGratis(p.keu)}).`;
    if (m === 'kurasi') return 'PENULIS tidak dikenai biaya penerbitan (model kurasi).';
    return null;
  };
  // Perjanjian dan Persetujuan Penerbitan: SATU dokumen per buku (book chapter: per bab) yang ditandatangani
  // penerbit dan semua penulis. Menggabungkan perjanjian penerbitan dan persetujuan naskah akhir.
  // o = { penulis: [orang penanda tangan], bab (book chapter) }
  Dk.perjanjianBersama = (p, c, o) => {
    const { profil, set, nomor } = c; const kamus = c.kamus || {}; const bab = o.bab || null; const opsi = p.dok_opsi || {};
    const orang = (o.penulis || []).filter(Boolean); const banyak = orang.length > 1; const tanpaRoyalti = p.keu.model === 'tanpa_royalti';
    const royalti = p.keu.royalti_persen != null && p.keu.royalti_persen !== '' ? p.keu.royalti_persen : (p.keu.model === 'kurasi' ? (set.royalti || D.ROYALTI_BAWAAN).kurasi_persen : (set.royalti || D.ROYALTI_BAWAAN).berbayar_persen);
    const BS = root.PBBisnis; const porsi = {}; if (BS && BS.penerimaRoyalti && !tanpaRoyalti) BS.penerimaRoyalti(p).forEach((r) => { porsi[r.penulis_id] = r.porsi; });
    const fmtPorsi = (x) => (x == null ? '-' : (Math.round(x * 100) / 100).toLocaleString('id-ID') + '%');
    const tgl = PB.keTanggal(c.tanggal);
    const data = { nomor, penerbit: profil.merek, pt: profil.nama_pt, direktur: profil.direktur, alamat_penerbit: [profil.alamat, profil.kota].filter(Boolean).join(', '), penulis: orang.map(PB.namaLengkap).join(', ') || '....................', alamat_penulis: (orang[0] && orang[0].alamat) || '....................', judul: bab ? bab.judul : judulLengkap(p), jenis: bab ? `bab dalam buku ${judulLengkap(p)}` : PB.jenis(p).nama, masa: set.masa_lisensi || 5, royalti, tanggal: `${PB.HARI[tgl.getDay()]}, ${PB.tanggalID(tgl)}`, kota: profil.kota, harga: c.harga ? PB.rupiah(c.harga) + ' sesuai invoice' : 'sebagaimana tercantum dalam invoice yang diterbitkan PENERBIT' };
    let pola = set.perjanjian || D.PERJANJIAN;
    // pihak kedua: banyak penulis ditulis sebagai tabel
    if (banyak) pola = pola.split('\n').map((ln) => (/\{penulis\}/.test(ln) && /\{alamat_penulis\}/.test(ln) ? (ln.match(/^\s*\d+\.\s*/) || [''])[0] + 'Para penulis yang namanya tercantum dalam tabel berikut, masing-masing bertindak untuk dirinya sendiri (selanjutnya bersama-sama disebut PENULIS).\n[[TABEL_PENULIS]]' : ln)).join('\n');
    let isiP = PB.isi(pola, data);
    if (banyak) isiP = isiP.replace(/\bKedua pihak\b/g, 'Para pihak').replace(/\bkedua pihak\b/g, 'para pihak');
    isiP = isiP.replace(/^(\s*)PERJANJIAN PENERBITAN/, '$1PERJANJIAN DAN PERSETUJUAN PENERBITAN');
    const biaya = kalimatBiaya(p, c.harga); if (biaya) isiP = isiP.replace(/PENULIS membayar biaya penerbitan[^\n]*/, biaya);
    if (tanpaRoyalti) isiP = isiP.replace(/PENERBIT membayar royalti kepada PENULIS[^\n]*/, 'PENULIS tidak menerima royalti. Seluruh pendapatan dari penjualan edisi elektronik menjadi pendapatan PENERBIT, sesuai paket layanan yang dipilih PENULIS.').replace(/\s*Bila PENERBIT tidak membayar royalti[^\n]*?\./, '');
    else if (banyak || bab) isiP = isiP.replace(/(PENERBIT membayar royalti kepada PENULIS[^\n]*)/, (m) => m + (bab ? ' Royalti buku dibagi kepada seluruh penulis bab; porsi tiap penulis bab ini tercantum pada tabel pihak di atas.' : ' Royalti dibagi kepada para penulis menurut porsi pada tabel pihak di atas.'));
    // pasal persetujuan naskah akhir disisipkan sebelum kalimat penutup
    const nomorPasal = (isiP.match(/^\s*Pasal (\d+)/gm) || []).map((x) => +x.replace(/\D/g, '')); const nPasal = (nomorPasal.length ? Math.max(...nomorPasal) : 0) + 1;
    const L = p.layout || {}; const setuju = p.persetujuan && p.persetujuan.tanggal;
    const pasalSetuju = [`Pasal ${nPasal}. Persetujuan Naskah Akhir`, `PENULIS telah memeriksa berkas akhir ${bab ? 'bab dan buku' : 'buku'}${L.halaman_total ? ` (PDF final ${L.halaman_total} halaman${L.tanggal ? ', dibuat ' + PB.tanggalID(L.tanggal) : ''})` : ''} dan menyetujuinya untuk ${p.isbn && p.isbn.pakai ? 'diajukan ISBN dan ' : ''}diterbitkan oleh PENERBIT, meliputi:`, '[[DAFTAR_SETUJU]]', (setuju ? `Persetujuan ini juga telah disampaikan PENULIS pada ${PB.tanggalID(setuju)}. ` : '') + 'Perubahan setelah persetujuan ini hanya dilakukan atas permintaan atau persetujuan tertulis PENULIS; pesan WhatsApp atau email sudah dianggap tertulis.'];
    const penutup = banyak
      ? 'Perjanjian ini dibuat dalam satu naskah yang ditandatangani PENERBIT dan seluruh PENULIS. Para pihak boleh menandatangani salinan naskah yang sama secara terpisah, termasuk salinan PDF yang ditandatangani lalu dipindai atau ditandatangani secara elektronik. Seluruh salinan bertanda tangan tersebut bersama-sama merupakan satu perjanjian yang berkekuatan hukum sama, dan setiap pihak memperoleh salinan lengkapnya.'
      : 'Perjanjian ini dibuat rangkap dua dan masing-masing pihak memperoleh satu salinan yang berkekuatan hukum sama. Para pihak sepakat bahwa salinan PDF yang ditandatangani, termasuk hasil pindai atau tanda tangan elektronik, berlaku sama dengan naskah aslinya.';
    let baris = isiP.split('\n'); const iTutup = baris.map((x) => x.trim()).findIndex((x) => /^Perjanjian ini dibuat/.test(x));
    if (iTutup >= 0) baris.splice(iTutup, 1, ...pasalSetuju, '', penutup); else baris = baris.concat(['', ...pasalSetuju, '', penutup]);
    const blok = [];
    baris.forEach((ln, i) => {
      const s = ln.trim();
      if (i === 0) blok.push({ t: 'judul', teks: s, sebelum: 4 });
      else if (s === '[[TABEL_PENULIS]]') blok.push({ t: 'tabel', kepala: true, ukuran: 9, lebar: tanpaRoyalti ? [0.07, 0.4, 0.53] : [0.07, 0.33, 0.43, 0.17], baris: [['No.', 'Nama', 'Alamat'].concat(tanpaRoyalti ? [] : ['Porsi royalti']), ...orang.map((x, j) => [String(j + 1), PB.namaLengkap(x), x.alamat || '....................'].concat(tanpaRoyalti ? [] : [{ teks: fmtPorsi(porsi[x.id]), rata: 'tengah' }]))] });
      else if (s === '[[DAFTAR_SETUJU]]') blok.push({ t: 'daftar', item: ['isi naskah sesuai versi akhir yang diserahkan PENULIS;', 'tata letak dan sampul;', 'penulisan nama, gelar, dan afiliasi PENULIS;', 'data di halaman hak cipta.'] });
      else if (/^Nomor:/.test(s)) blok.push({ t: 'nomor', teks: s });
      else if (/^Pasal \d+/.test(s)) blok.push({ t: 'p', teks: s, tebal: true, rata: 'tengah', sebelum: 6, sesudah: 2 });
      else if (s) blok.push({ t: 'p', teks: s });
    });
    // tanda tangan: baris pertama penerbit + penulis pertama, lalu dua penulis per baris
    const penerbit = { atas: 'PENERBIT', jabatan: `${profil.jabatan || 'Direktur'} ${profil.nama_pt || ''}`, kunci: 'penerbit', nama: profil.direktur, ttd: c.pakai_ttd ? (profil.ttd || '') : undefined, stempel: c.pakai_ttd ? true : undefined };
    const kolPenulis = (x, j) => ({ kunci: j ? 'penulis_' + (j + 1) : 'penulis', atas: banyak ? `PENULIS ${j + 1}` : 'PENULIS', jabatan: ' ', nama: x ? PB.namaLengkap(x) : '', materai: !!opsi.meterai, ket: banyak ? 'Tanggal: ..................' : undefined });
    const sisa = orang.length ? orang.map(kolPenulis) : [kolPenulis(null, 0)];
    blok.push({ t: 'ttd', kolom: [penerbit, sisa[0]] });
    for (let j = 1; j < sisa.length; j += 2) blok.push({ t: 'ttd', kolom: [sisa[j], sisa[j + 1] || { atas: ' ' }] });
    return { judul: 'Perjanjian dan Persetujuan Penerbitan', jenis_pos: 'perjanjianBersama', judul_berkas: `Perjanjian dan Persetujuan Penerbitan - ${bab ? 'Bab ' + bab.judul + ' - ' : ''}${p.judul}`, blok };
  };
  // 4. Surat keterangan terbit / diterima (LoA)
  Dk.keteranganTerbit = (p, c, o) => {
    const { profil, nomor, kamus } = c; const terbit = PB.sudahTerbit(p); const bab = o.bab; // "terbit" hanya setelah tanggal terbit lewat
    const baris = [['Judul buku', judulLengkap(p)], ['Jenis', PB.jenis(p).nama]];
    if (bab) { baris.push(['Judul bab', bab.judul]); baris.push(['Penulis bab', (bab.penulis_ids || []).map((id) => PB.namaLengkap(kamus[id])).join(', ')]); if (o.rentang) baris.push(['Halaman', `${o.rentang.dari}–${o.rentang.sampai}`]); }
    else if (o.semua) { const r = PB.penulisProyek(p, kamus); baris.push(['Penulis', r.penulis.map(PB.namaLengkap).join('; ') || '-']); }
    else baris.push(['Penulis', PB.namaLengkap(o.penulis)]);
    const ed = PB.penulisProyek(p, kamus).editor; if (ed.length) baris.push(['Editor', ed.map(PB.namaLengkap).join(', ')]);
    if (p.isbn && p.isbn.nomor) baris.push(['ISBN', p.isbn.nomor + ' (PDF)']); else if (p.isbn && p.isbn.pakai && (p.isbn.diajukan || p.isbn.siap_ajukan)) baris.push(['ISBN', 'dalam proses pengajuan ke Perpustakaan Nasional RI']);
    if (p.layout && p.layout.halaman_total) baris.push(['Jumlah halaman', `${PB.romawi(p.layout.halaman_romawi)} + ${p.layout.halaman_arab || p.layout.halaman_inti} halaman`]);
    baris.push(['Penerbit', `${profil.merek} (${profil.nama_pt})`]); baris.push(['Format', 'Buku elektronik, ' + (p.metadata.url_gplay ? 'tersedia di Google Play Books' : 'didistribusikan melalui Google Play Books')]);
    if (terbit) baris.push(['Tanggal terbit', PB.tanggalID(p.metadata.tanggal_terbit)]);
    return { judul: 'Surat Keterangan', judul_berkas: `Surat Keterangan ${terbit ? 'Terbit' : 'Penerimaan Naskah'} - ${bab ? bab.judul : p.judul}${!bab && !o.semua && o.penulis ? ' - ' + o.penulis.nama : ''}`, blok: [
      { t: 'judul', teks: terbit ? 'SURAT KETERANGAN TERBIT' : 'SURAT KETERANGAN PENERIMAAN NASKAH', garis: true }, { t: 'nomor', teks: 'Nomor: ' + nomor },
      { t: 'p', teks: PB.isi(c.set.teks_pola && c.set.teks_pola.keterangan_terbit || D.TEKS_POLA.keterangan_terbit, { penerbit: `${profil.merek} (${profil.nama_pt})`, status_terbit: terbit ? 'telah diterbitkan' : 'sedang dalam proses penerbitan setelah melalui penilaian dan penyuntingan' }) },
      { t: 'tabel', tanpa_garis: true, lebar: [0.3, 0.7], baris: baris.map(([k, v]) => [k, ': ' + v]) },
      { t: 'p', teks: 'Naskah telah melalui proses editorial penerbit (penilaian kelayakan, penyuntingan, dan pemeriksaan akhir). Surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.' },
      { t: 'ttd', kolom: [{ atas: ' ' }, ttdPenerbit(profil, c.tanggal, c.pakai_ttd)] }
    ] };
  };
  // Sertifikat penulis/editor untuk buku yang sudah ber-ISBN
  Dk.sertifikat = (p, c, o, peran) => {
    const { profil, nomor } = c; const terbit = PB.sudahTerbit(p) ? p.metadata.tanggal_terbit : ''; peran = peran || 'Penulis';
    const kalimat = { Penulis: 'sebagai penulis buku', Editor: 'sebagai editor buku', 'Penulis bab': 'sebagai penulis bab dalam buku' }[peran] || 'sebagai penulis buku';
    return { judul: 'Sertifikat ' + peran, judul_berkas: `Sertifikat ${peran} - ${PB.namaLengkap(o)} - ${p.judul}`, kop: false, orientasi: 'landscape', jenis_pos: 'sertifikat', blok: [
      { t: 'logo' },
      { t: 'p', teks: 'SERTIFIKAT', rata: 'tengah', tebal: true, ukuran: 26, sebelum: 4, sesudah: 0 },
      { t: 'p', teks: 'Nomor: ' + (nomor || '-'), rata: 'tengah', ukuran: 9.5, sesudah: 10 },
      { t: 'p', teks: 'diberikan kepada', rata: 'tengah', miring: true, sesudah: 2 },
      { t: 'p', teks: PB.namaLengkap(o), rata: 'tengah', tebal: true, ukuran: 18, sesudah: 2 },
      { t: 'p', teks: kalimat, rata: 'tengah', sesudah: 2 },
      { t: 'p', teks: judulLengkap(p), rata: 'tengah', tebal: true, miring: true, ukuran: 13, sesudah: 4 },
      { t: 'p', teks: [p.isbn && p.isbn.pakai && PB.isbnSah(p.isbn.nomor || '') ? `ISBN ${p.isbn.nomor}` : '', terbit ? 'terbit ' + PB.tanggalID(terbit) : ''].filter(Boolean).join(' · ') || ' ', rata: 'tengah', ukuran: 10, sesudah: 2 },
      { t: 'p', teks: `diterbitkan oleh ${profil.merek || ''}${profil.nama_pt ? ' (' + profil.nama_pt + ')' : ''}, atas kontribusinya dalam penerbitan buku tersebut.`, rata: 'tengah', ukuran: 10, sesudah: 0 },
      { t: 'ttd', kolom: [ttdPenerbit(profil, c.tanggal, c.pakai_ttd)] }
    ] };
  };
  // 5. Lembar penilaian naskah
  Dk.KRITERIA_PENILAIAN = { akademik: ['Kesesuaian isi dengan bidang ilmu penulis', 'Kebaruan dan kontribusi keilmuan', 'Kedalaman pembahasan dan ketepatan konsep', 'Kekuatan rujukan (mutakhir, relevan, kredibel)', 'Sistematika dan keterpaduan antarbab', 'Kebahasaan (ejaan, istilah, keterbacaan)', 'Kelengkapan unsur buku (pengantar, pustaka, tabel/gambar)'], novel: ['Daya tarik premis dan pembuka', 'Alur dan konflik', 'Penokohan', 'Gaya bahasa dan dialog', 'Kesesuaian dengan batas konten penerbit', 'Potensi pasar'] };
  Dk.penilaian = (p, c) => {
    const pn = p.penilaian || {}; const krit = pn.kriteria && pn.kriteria.length ? pn.kriteria : (Dk.KRITERIA_PENILAIAN[p.lini === 'novel' ? 'novel' : 'akademik']).map((n) => ({ nama: n, skor: '' }));
    const total = krit.reduce((s, k) => s + (Number(k.skor) || 0), 0); const ada = krit.some((k) => k.skor !== '' && k.skor != null);
    return { judul: 'Lembar Penilaian Naskah', judul_berkas: `Lembar Penilaian - ${p.judul}`, blok: [
      { t: 'judul', teks: 'LEMBAR PENILAIAN KELAYAKAN NASKAH' }, { t: 'spasi' },
      tabelId([['Judul naskah', judulLengkap(p)], ['Jenis', PB.jenis(p).nama], ['Penilai', pn.penilai || '...'], ['Tanggal', pn.tanggal ? PB.tanggalID(pn.tanggal) : '...']]),
      { t: 'tabel', kepala: true, lebar: [0.08, 0.72, 0.2], baris: [['No.', 'Aspek penilaian', 'Skor (1-5)'], ...krit.map((k, i) => [String(i + 1), k.nama, k.skor === '' || k.skor == null ? '' : String(k.skor)]), ['', { teks: 'Jumlah', tebal: true, rata: 'kanan' }, ada ? String(total) + ' / ' + krit.length * 5 : '']] },
      { t: 'p', teks: '**Keputusan:** ' + ({ terima: 'Diterima', revisi_kecil: 'Diterima dengan revisi kecil', revisi_besar: 'Revisi besar, dinilai ulang', tolak: 'Ditolak' }[pn.keputusan] || '[  ] Diterima   [  ] Revisi kecil   [  ] Revisi besar   [  ] Ditolak') },
      { t: 'p', teks: '**Catatan penilai:**' }, { t: 'kotak', teks: pn.catatan || '\n\n\n', ukuran: 10 },
      { t: 'ttd', kolom: [{ atas: ' ' }, { atas: `${c.profil.kota}, ${PB.tanggalID(pn.tanggal || c.tanggal)}`, jabatan: 'Penilai,', nama: pn.penilai || '' }] }
    ] };
  };
  // 6. Lembar telaah reviewer
  Dk.telaah = (p, c, t) => {
    t = t || {}; return { judul: 'Lembar Telaah', judul_berkas: `Lembar Telaah - ${t.reviewer || 'reviewer'} - ${p.judul}`, blok: [
      { t: 'judul', teks: 'LEMBAR TELAAH NASKAH' }, { t: 'spasi' },
      tabelId([['Judul naskah', judulLengkap(p)], ['Penelaah', t.reviewer || '...'], ['Tanggal', t.tanggal ? PB.tanggalID(t.tanggal) : '...']]),
      { t: 'p', teks: '**Catatan telaah dan saran perbaikan:**' }, { t: 'kotak', teks: t.catatan || '\n\n\n\n\n\n', ukuran: 10 },
      { t: 'p', teks: '**Rekomendasi:** ' + ({ terima: 'Layak terbit', revisi: 'Layak terbit setelah revisi', tolak: 'Tidak layak terbit' }[t.rekomendasi] || '[  ] Layak terbit   [  ] Layak setelah revisi   [  ] Tidak layak terbit') },
      { t: 'ttd', kolom: [{ atas: ' ' }, { atas: `${c.profil.kota}, ${PB.tanggalID(t.tanggal || c.tanggal)}`, jabatan: 'Penelaah,', nama: t.reviewer || '' }] }
    ] };
  };
  // 7. Laporan proofreading
  Dk.proofreading = (p, c) => {
    const h = p.periksa && p.periksa.hasil; const blok = [{ t: 'judul', teks: 'LAPORAN PEMERIKSAAN NASKAH' }, { t: 'nomor', teks: judulLengkap(p) }];
    if (!h) { blok.push({ t: 'p', teks: 'Pemeriksaan otomatis belum dijalankan.' }); return { judul: 'Laporan Pemeriksaan', blok }; }
    blok.push({ t: 'p', teks: `Tanggal pemeriksaan: ${PB.tanggalID(h.tanggal)}. Jumlah kata: ${h.kata.toLocaleString('id-ID')}. Temuan: ${h.ringkas.galat} galat, ${h.ringkas.peringatan} peringatan, ${h.ringkas.info} catatan. Pemeriksaan berbasis aturan; keputusan akhir tetap pada editor.` });
    const rp = (p.perbaikan && p.perbaikan.riwayat) || [];
    if (rp.length) { const J = (root.PBPeriksa && root.PBPeriksa.JENIS_PERBAIKAN) || {}; blok.push({ t: 'p', teks: `**Perbaikan otomatis yang sudah diterapkan**`, sebelum: 6, sesudah: 2 }); blok.push({ t: 'tabel', kepala: true, lebar: [0.24, 0.16, 0.6], ukuran: 8.5, baris: [['Tanggal', 'Jumlah', 'Rincian'], ...rp.map((r) => [PB.tanggalID(r.tanggal), String(r.jumlah), Object.entries(r.per || {}).map(([k, n]) => `${J[k] || k} ${n}`).join('; ')])] }); blok.push({ t: 'p', teks: '__Hanya spasi, tanda baca, penulisan Rp/% dan kata tidak baku → baku yang diubah otomatis, setelah dicentang editor. Ejaan lain dan isi kalimat tidak diubah.__', ukuran: 9 }); }
    h.kelompok.forEach((k) => { blok.push({ t: 'p', teks: `**${k.judul}** (${k.jumlah})`, sebelum: 6, sesudah: 2 }); if (k.keterangan) blok.push({ t: 'p', teks: '__' + k.keterangan + '__', ukuran: 9 }); blok.push({ t: 'tabel', kepala: true, lebar: [0.18, 0.28, 0.54], ukuran: 8.5, baris: [['Lokasi', 'Temuan / saran', 'Konteks'], ...k.item.slice(0, 60).map((x) => [x.lokasi || '', [x.kata, x.saran ? '→ ' + x.saran : '', x.jumlah > 1 ? `(${x.jumlah}×)` : ''].filter(Boolean).join(' '), x.konteks || ''])] }); if (k.item.length > 60) blok.push({ t: 'p', teks: `… dan ${k.jumlah - 60} temuan lain.`, ukuran: 9 }); });
    return { judul: 'Laporan Pemeriksaan', judul_berkas: `Laporan Pemeriksaan - ${p.judul}`, blok };
  };
  // Lembar Kendali Editorial: penilaian + telaah + ringkasan pemeriksaan + persetujuan akhir dalam satu dokumen
  Dk.kendali = (p, c) => {
    const pn = p.penilaian || {}; const krit = pn.kriteria && pn.kriteria.length ? pn.kriteria : (Dk.KRITERIA_PENILAIAN[p.lini === 'novel' ? 'novel' : 'akademik']).map((n) => ({ nama: n, skor: '' }));
    const total = krit.reduce((s, k) => s + (Number(k.skor) || 0), 0); const ada = krit.some((k) => k.skor !== '' && k.skor != null);
    const r = PB.penulisProyek(p, c.kamus); const orang = (PB.bookChapter(p) ? r.editor.concat(r.penulis) : r.penulis).slice(0, 6);
    const h = p.periksa && p.periksa.hasil; const telaah = (p.telaah || []).filter((t) => t.reviewer || t.catatan || t.rekomendasi);
    const REK = { terima: 'Layak terbit', revisi: 'Layak setelah revisi', tolak: 'Tidak layak terbit' };
    const ceklis = ((c.set && c.set.checklist && c.set.checklist[p.lini === 'novel' ? 'novel' : 'akademik']) || (D.CHECKLIST && D.CHECKLIST[p.lini === 'novel' ? 'novel' : 'akademik']) || []); const cek = ceklis.filter((x) => p.checklist && p.checklist[x.id]).length;
    const blok = [
      { t: 'judul', teks: 'LEMBAR KENDALI EDITORIAL' }, { t: 'spasi' },
      tabelId([['Judul naskah', judulLengkap(p)], ['Jenis', PB.jenis(p).nama], [PB.bookChapter(p) ? 'Editor & penulis' : 'Penulis', orang.map(PB.namaLengkap).join('; ') || '-']]),
      { t: 'p', teks: '**A. Penilaian kelayakan**', sebelum: 6, sesudah: 2 },
      tabelId([['Penilai', pn.penilai || '...'], ['Tanggal', pn.tanggal ? PB.tanggalID(pn.tanggal) : '...']]),
      { t: 'tabel', kepala: true, lebar: [0.08, 0.72, 0.2], ukuran: 9.5, baris: [['No.', 'Aspek penilaian', 'Skor (1-5)'], ...krit.map((k, i) => [String(i + 1), k.nama, k.skor === '' || k.skor == null ? '' : String(k.skor)]), ['', { teks: 'Jumlah', tebal: true, rata: 'kanan' }, ada ? String(total) + ' / ' + krit.length * 5 : '']] },
      { t: 'p', teks: '**Keputusan:** ' + ({ terima: 'Diterima', revisi_kecil: 'Diterima dengan revisi kecil', revisi_besar: 'Revisi besar, dinilai ulang', tolak: 'Ditolak' }[pn.keputusan] || '[  ] Diterima   [  ] Revisi kecil   [  ] Revisi besar   [  ] Ditolak') + (pn.catatan ? '. Catatan: ' + pn.catatan : '') },
      { t: 'p', teks: '**B. Telaah isi**', sebelum: 6, sesudah: 2 },
      telaah.length ? { t: 'tabel', kepala: true, lebar: [0.26, 0.16, 0.2, 0.38], ukuran: 9, baris: [['Penelaah', 'Tanggal', 'Rekomendasi', 'Catatan utama'], ...telaah.map((t) => [t.reviewer || '-', t.tanggal ? PB.tanggalID(t.tanggal) : '-', REK[t.rekomendasi] || '-', String(t.catatan || '').slice(0, 260)])] } : { t: 'p', teks: 'Belum ada telaah tercatat.', ukuran: 9.5 },
      { t: 'p', teks: '**C. Pemeriksaan naskah**', sebelum: 6, sesudah: 2 },
      { t: 'p', ukuran: 9.5, teks: h ? `Diperiksa ${PB.tanggalID(h.tanggal)} (${h.kata.toLocaleString('id-ID')} kata): ${h.ringkas.galat} galat, ${h.ringkas.peringatan} peringatan, ${h.ringkas.info} catatan. Rincian per kelompok: ${h.kelompok.map((k) => `${k.judul} ${k.jumlah}`).join('; ')}. Laporan lengkap tersedia di tab Pemeriksaan.` : 'Pemeriksaan otomatis belum dijalankan.' },
      ceklis.length ? { t: 'p', ukuran: 9.5, teks: `Checklist kebijakan: ${cek} dari ${ceklis.length} butir terpenuhi.` } : { t: 'spasi' },
      { t: 'p', teks: '**D. Persetujuan akhir**', sebelum: 6, sesudah: 2 },
      { t: 'p', ukuran: 9.5, teks: (p.persetujuan && p.persetujuan.tanggal ? `Persetujuan penulis atas versi akhir naskah, tata letak, sampul, penulisan nama/gelar/afiliasi, dan data di halaman hak cipta tercatat pada ${PB.tanggalID(p.persetujuan.tanggal)}.` : 'Tanggal persetujuan penulis atas versi akhir naskah belum dicatat.') + ` Tanda tangan penulis ada pada dokumen Perjanjian dan Persetujuan Penerbitan${PB.bookChapter(p) ? ' (satu dokumen per bab)' : ''}. Lembar ini adalah catatan internal ${c.profil.merek} dan ditandatangani editor serta penerbit.` },
      { t: 'ttd', kolom: [{ atas: ' ', jabatan: 'Editor,', nama: (p.metadata && p.metadata.penyunting) || '' }, ttdPenerbit(c.profil, c.tanggal, c.pakai_ttd)] }
    ];
    return { judul: 'Lembar Kendali Editorial', judul_berkas: `Lembar Kendali Editorial - ${p.judul}`, blok };
  };
  // 8. Persetujuan akhir penulis
  Dk.persetujuan = (p, c, o) => ({ judul: 'Lembar Persetujuan', judul_berkas: `Persetujuan Akhir - ${o.nama} - ${p.judul}`, blok: [
    { t: 'judul', teks: 'LEMBAR PERSETUJUAN AKHIR PENULIS' }, { t: 'spasi' }, tabelId(identitas(o)),
    { t: 'p', teks: PB.isi(c.set.teks_pola && c.set.teks_pola.persetujuan || D.TEKS_POLA.persetujuan, { judul: judulLengkap(p), penerbit: c.profil.merek }) },
    { t: 'daftar', item: ['Isi naskah sesuai versi akhir yang saya serahkan', 'Tata letak dan sampul', 'Nama, gelar, dan afiliasi penulis', 'Data di halaman hak cipta'], ukuran: 10 },
    { t: 'ttd', kolom: [{ atas: ' ' }, { atas: `${c.profil.kota}, ${PB.tanggalID(c.tanggal)}`, jabatan: 'Penulis,', nama: PB.namaLengkap(o) }] }
  ] });
  // 9. HKI: surat persetujuan pengurusan dan surat pernyataan pencipta
  // Surat persetujuan pengurusan pencatatan hak cipta: penulis/pencipta menyetujui penerbit mengurus permohonan
  // melalui akun penerbit. Hak cipta tidak beralih; penulis tetap pencipta dan pemegang hak cipta.
  Dk.persetujuanHki = (ciptaan, c, o) => ({ judul: 'Surat Persetujuan', judul_berkas: `Surat Persetujuan Pengurusan HKI - ${o.nama} - ${ciptaan.judul}`, kop: false, jenis_pos: 'persetujuanHki', blok: [
    { t: 'judul', teks: 'SURAT PERSETUJUAN PENGURUSAN PENCATATAN HAK CIPTA', garis: true, sebelum: 10 }, { t: 'nomor', teks: 'Nomor: ' + (c.nomor || '-') },
    { t: 'p', teks: 'Yang bertanda tangan di bawah ini, sebagai pencipta dan pemegang hak cipta:' }, tabelId([['Nama (sesuai KTP)', Dk.namaKtp(o)], ['NIK', o.nik || '-'], ['Alamat', o.alamat || '-'], ['Email/WA', [o.email, o.wa].filter(Boolean).join(' / ') || '-']]),
    { t: 'p', teks: 'atas ciptaan:' }, tabelId([['Jenis ciptaan', ciptaan.jenis || 'Buku'], ['Judul ciptaan', ciptaan.judul]]),
    { t: 'p', teks: PB.isi(c.set.teks_pola && c.set.teks_pola.persetujuan_hki || D.TEKS_POLA.persetujuan_hki, { judul: ciptaan.judul, penerbit: `${c.profil.nama_pt || c.profil.merek}${c.profil.nama_pt && c.profil.merek && c.profil.nama_pt !== c.profil.merek ? ' (' + c.profil.merek + ')' : ''}` }) },
    { t: 'p', teks: 'Demikian surat persetujuan ini dibuat dengan sebenarnya tanpa paksaan dari pihak mana pun.' },
    { t: 'ttd', kolom: [{ kunci: 'penerbit', atas: `${c.profil.kota || ''}, ${PB.tanggalID(c.tanggal)}`, jabatan: `Penerbit,\n${c.profil.jabatan || 'Direktur'}`, nama: c.profil.direktur, ttd: c.pakai_ttd ? (c.profil.ttd || '') : undefined, stempel: c.pakai_ttd ? true : undefined }, { kunci: 'pencipta', atas: ' ', jabatan: 'Pencipta dan pemegang hak cipta,', nama: Dk.namaKtp(o), materai: true }] }
  ] });
  Dk.kuasaHki = (p, c, o) => Dk.persetujuanHki({ judul: judulLengkap(p), jenis: 'Buku' }, c, o);
  Dk.pernyataanHki = (p, c, para) => ({ judul: 'Surat Pernyataan', judul_berkas: `Pernyataan Pencipta HKI - ${p.judul}`, kop: false, blok: [
    { t: 'judul', teks: 'SURAT PERNYATAAN', garis: true, sebelum: 10 }, { t: 'spasi' },
    { t: 'p', teks: 'Yang bertanda tangan di bawah ini, pencipta/pemegang hak cipta:' },
    { t: 'tabel', kepala: true, lebar: [0.06, 0.34, 0.3, 0.3], baris: [['No.', 'Nama', 'Kewarganegaraan', 'Alamat'], ...para.map((o, i) => [String(i + 1), PB.namaLengkap(o), 'Indonesia', o.alamat || '-'])] },
    tabelId([['Jenis ciptaan', 'Buku'], ['Judul ciptaan', judulLengkap(p)], ['Tanggal & tempat diumumkan pertama kali', p.metadata.tanggal_terbit ? `${PB.tanggalID(p.metadata.tanggal_terbit)}, ${c.profil.kota}` : '...']]),
    { t: 'p', teks: PB.isi(c.set.teks_pola && c.set.teks_pola.pernyataan_hki || D.TEKS_POLA.pernyataan_hki, { judul: judulLengkap(p) }) },
    { t: 'ttd', kolom: para.slice(0, 3).map((o, i) => ({ atas: i === para.length - 1 || i === 2 ? `${c.profil.kota}, ${PB.tanggalID(c.tanggal)}` : ' ', jabatan: 'Pencipta,', nama: PB.namaLengkap(o), materai: i === 0 })) }
  ] });

  // ---------------- dokumen keuangan ----------------
  Dk.invoice = (inv, c) => {
    const { profil, kamus } = c; const tujuan = inv.ditujukan || {}; const pen = kamus[inv.penulis_id];
    const nama = tujuan.nama || PB.namaLengkap(pen) || '-'; const alamat = tujuan.alamat || (pen && [pen.afiliasi, pen.alamat].filter(Boolean).join('\n')) || '';
    const penawaran = inv.jenis_dok === 'penawaran';
    const baris = [['No.', 'Uraian', 'Jumlah', 'Harga', 'Subtotal'], ...inv.baris.map((b, i) => [String(i + 1), b.nama + (b.catatan ? `\n${b.catatan}` : ''), `${b.qty} ${b.satuan || ''}`.trim(), { teks: PB.rupiah(b.harga), rata: 'kanan' }, { teks: PB.rupiah(b.qty * b.harga), rata: 'kanan' }])];
    if (inv.diskon) baris.push(['', inv.diskon_label || 'Potongan', '', '', { teks: '-' + PB.rupiah(inv.diskon), rata: 'kanan' }]);
    baris.push(['', { teks: 'TOTAL', tebal: true }, '', '', { teks: PB.rupiah(inv.total), tebal: true, rata: 'kanan' }]);
    const terbayar = c.terbayar || 0; if (!penawaran && terbayar) { baris.push(['', 'Sudah dibayar', '', '', { teks: PB.rupiah(terbayar), rata: 'kanan' }]); baris.push(['', { teks: 'Sisa tagihan', tebal: true }, '', '', { teks: PB.rupiah(inv.total - terbayar), tebal: true, rata: 'kanan' }]); }
    const rek = profil.rekening || {};
    return { judul: penawaran ? 'Penawaran Harga' : 'Invoice', jenis_pos: penawaran ? 'penawaran' : 'invoice', judul_berkas: `${penawaran ? 'Penawaran' : 'Invoice'} ${inv.nomor} - ${nama}`, blok: [
      { t: 'judul', teks: penawaran ? 'PENAWARAN HARGA' : 'INVOICE' }, { t: 'nomor', teks: 'Nomor: ' + inv.nomor },
      { t: 'tabel', tanpa_garis: true, lebar: [0.5, 0.5], baris: [[{ teks: `Kepada:\n${nama}\n${alamat}` }, { teks: `Tanggal: ${PB.tanggalID(inv.tanggal)}\n${penawaran ? 'Berlaku sampai' : 'Jatuh tempo'}: ${PB.tanggalID(inv.jatuh_tempo || PB.tambahHari(inv.tanggal, 14))}\n${inv.proyek_judul ? 'Untuk: ' + inv.proyek_judul : ''}`, rata: 'kanan' }]] },
      { t: 'tabel', kepala: true, lebar: [0.06, 0.46, 0.14, 0.17, 0.17], baris },
      { t: 'p', teks: `__Terbilang: ${PB.terbilang(penawaran ? inv.total : inv.total - terbayar)}__`, ukuran: 9.5 },
      inv.catatan ? { t: 'p', teks: inv.catatan, ukuran: 9.5 } : { t: 'spasi' },
      inv.gratis && !penawaran ? { t: 'kotak', teks: 'Tidak ada pembayaran yang perlu dilakukan. Invoice ini mencatat nilai layanan yang dibebaskan dan sudah dianggap lunas.', ukuran: 9.5 } : rek.nomor ? { t: 'kotak', teks: `Pembayaran melalui transfer ke ${rek.bank} nomor ${rek.nomor} a.n. ${rek.atas_nama || profil.nama_pt}. Mohon cantumkan nomor ${penawaran ? 'penawaran' : 'invoice'} pada keterangan transfer.`, ukuran: 9.5 } : { t: 'spasi' },
      { t: 'ttd', kolom: [{ atas: ' ' }, ttdPenerbit(profil, inv.tanggal, c.pakai_ttd)] }
    ] };
  };
  Dk.kuitansi = (bayar, inv, c) => {
    const { profil, kamus } = c; const pen = kamus[inv.penulis_id]; const dari = (inv.ditujukan && inv.ditujukan.nama) || PB.namaLengkap(pen) || '-';
    return { judul: 'Kuitansi', jenis_pos: 'kuitansi', judul_berkas: `Kuitansi ${bayar.nomor} - ${dari}`, blok: [
      { t: 'judul', teks: 'KUITANSI' }, { t: 'nomor', teks: 'Nomor: ' + bayar.nomor },
      { t: 'tabel', tanpa_garis: true, lebar: [0.28, 0.72], ukuran: 11, baris: [['Telah terima dari', ': ' + dari], ['Uang sejumlah', ': ' + PB.terbilang(bayar.jumlah)], ['Untuk pembayaran', `: ${inv.baris.map((b) => b.nama).join('; ')} (invoice ${inv.nomor})${inv.proyek_judul ? ', buku "' + inv.proyek_judul + '"' : ''}`], ['Cara bayar', ': ' + (bayar.metode || 'transfer')]] },
      { t: 'p', teks: `**${PB.rupiah(bayar.jumlah)}**`, ukuran: 16, sebelum: 8 },
      { t: 'ttd', kolom: [{ atas: ' ' }, Object.assign(ttdPenerbit(profil, bayar.tanggal, c.pakai_ttd), { jabatan: 'Penerima,' })] }
    ] };
  };
  Dk.laporanRoyalti = (r, baris, c) => {
    const { profil, kamus } = c; const o = kamus[baris.penulis_id] || {};
    return { judul: 'Laporan Royalti', jenis_pos: 'royalti', judul_berkas: `Laporan Royalti ${r.periode} - ${o.nama || ''}`, blok: [
      { t: 'judul', teks: 'LAPORAN ROYALTI PENULIS' }, { t: 'nomor', teks: `Periode ${r.periode_label || r.periode}` },
      tabelId([['Penulis', PB.namaLengkap(o)], ['Judul buku', r.proyek_judul || '-'], ['Dasar perhitungan', 'Pendapatan bersih yang diterima penerbit dari penjualan edisi elektronik']]),
      { t: 'tabel', kepala: true, lebar: [0.6, 0.4], baris: [['Uraian', 'Jumlah'], ['Pendapatan bersih buku pada periode ini', { teks: PB.rupiah(r.dasar), rata: 'kanan' }], [`Persentase royalti (${r.persen}%) × porsi penulis (${baris.porsi}%)`, { teks: PB.rupiah(baris.bruto), rata: 'kanan' }], [`Pajak dipotong (${baris.tarif_pph}%)`, { teks: '-' + PB.rupiah(baris.pph), rata: 'kanan' }], [{ teks: 'Royalti diterima', tebal: true }, { teks: PB.rupiah(baris.neto), rata: 'kanan', tebal: true }]] },
      { t: 'p', teks: baris.dibayar ? `Dibayarkan pada ${PB.tanggalID(baris.dibayar)} ke rekening ${o.rekening && o.rekening.bank ? o.rekening.bank + ' ' + o.rekening.nomor : 'penulis'}.` : 'Status: belum dibayarkan.' },
      { t: 'ttd', kolom: [{ atas: ' ' }, ttdPenerbit(profil, r.tanggal || PB.hariIni(), c.pakai_ttd)] }
    ] };
  };

  // Rincian layanan: dikirim pribadi kepada calon penulis (tidak dipajang di website)
  Dk.LINGKUP_RINCIAN = { akademik: 'Buku akademik (ajar, referensi, monograf)', book_chapter: 'Book chapter (per bab)', novel: 'Novel', semua: 'Semua layanan' };
  Dk.rincianLayanan = (c, o) => {
    o = o || {}; const { profil, set } = c; const lingkup = o.lingkup || 'semua'; const roy = set.royalti || D.ROYALTI_BAWAAN;
    const items = (set.harga && set.harga.items || D.HARGA_BAWAAN).filter((h) => lingkup === 'semua' || (lingkup === 'book_chapter' ? h.id === 'book_chapter_bab' || h.id === 'hki' || h.id === 'ekspres' : lingkup === 'akademik' ? (h.lini === 'akademik' && h.id !== 'book_chapter_bab') || !h.lini : h.lini === 'novel' || !h.lini));
    const novel = lingkup === 'novel';
    const layanan = [
      'Penilaian kelayakan naskah dan telaah isi' + (novel ? '' : ' oleh penelaah bidang'), 'Penyuntingan dan pemeriksaan bahasa', 'Tata letak sesuai standar lini penerbit', 'Desain sampul khusus',
      novel ? 'Pengurusan ISBN ke Perpustakaan Nasional bila dipilih (untuk naskah yang memenuhi ketentuan)' : 'Pengurusan ISBN dan KDT ke Perpustakaan Nasional untuk naskah yang memenuhi ketentuan',
      'Distribusi e-book di Google Play Books', 'Halaman buku di website penerbit (katalog, cuplikan, dan data bibliografis)', novel ? 'Materi promosi buku' : 'Surat keterangan terbit dan materi promosi buku', 'Laporan royalti berkala'
    ];
    const rek = profil.rekening || {};
    return { judul: 'Rincian Layanan Penerbitan', judul_berkas: `Rincian Layanan ${profil.merek || ''}${o.kepada ? ' - ' + o.kepada : ''}`, blok: [
      { t: 'judul', teks: 'RINCIAN LAYANAN PENERBITAN' }, { t: 'nomor', teks: Dk.LINGKUP_RINCIAN[lingkup] || '' },
      { t: 'tabel', tanpa_garis: true, lebar: [0.5, 0.5], baris: [[{ teks: o.kepada ? `Kepada:\n${o.kepada}` : '' }, { teks: `Tanggal: ${PB.tanggalID(c.tanggal)}\nBerlaku sampai: ${PB.tanggalID(o.berlaku || PB.tambahHari(c.tanggal, 30))}`, rata: 'kanan' }]] },
      { t: 'p', teks: `Terima kasih atas minat Anda menerbitkan karya bersama ${profil.merek}. Berikut skema dan layanan kami. Naskah tetap melalui penilaian redaksi sebelum diterima.` },
      { t: 'p', teks: '**Skema penerbitan**', sebelum: 4, sesudah: 2 },
      { t: 'tabel', kepala: true, lebar: [0.24, 0.56, 0.2], baris: [['Skema', 'Keterangan', 'Royalti penulis'], ['Kurasi', 'Naskah terpilih diterbitkan tanpa biaya produksi.', { teks: roy.kurasi_persen + '%', rata: 'tengah' }], ['Kemitraan', 'Penulis berbagi biaya produksi sesuai daftar di bawah.', { teks: roy.berbayar_persen + '%', rata: 'tengah' }]] },
      { t: 'p', teks: '__Royalti dihitung dari pendapatan bersih yang diterima penerbit dari penjualan edisi elektronik dan dibayarkan setelah dipotong pajak sesuai ketentuan.__', ukuran: 9 },
      { t: 'p', teks: '**Layanan yang termasuk**', sebelum: 4, sesudah: 2 }, { t: 'daftar', item: layanan, ukuran: 10 },
      { t: 'p', teks: '**Biaya skema kemitraan**', sebelum: 4, sesudah: 2 },
      { t: 'tabel', kepala: true, lebar: [0.62, 0.16, 0.22], baris: [['Layanan', 'Satuan', 'Harga'], ...items.map((h) => [h.nama, h.satuan, { teks: PB.rupiah(h.harga), rata: 'kanan' }])] },
      { t: 'p', teks: `Harga dapat berubah sewaktu-waktu. Biaya final tercantum di invoice setelah naskah diterima. ${rek.nomor ? `Pembayaran melalui ${rek.bank} ${rek.nomor} a.n. ${rek.atas_nama || profil.nama_pt}.` : ''}`, ukuran: 9.5 },
      o.catatan ? { t: 'p', teks: o.catatan, ukuran: 9.5 } : { t: 'spasi' },
      { t: 'ttd', kolom: [{ atas: ' ' }, ttdPenerbit(profil, c.tanggal, c.pakai_ttd)] }
    ] };
  };
  // Bukti pembelian langsung (WhatsApp)
  Dk.notaJual = (j, c) => {
    const { profil } = c; const rek = profil.rekening || {};
    return { judul: 'Bukti Pembelian', judul_berkas: `Bukti Pembelian ${j.nomor} - ${j.pembeli || ''}`, blok: [
      { t: 'judul', teks: 'BUKTI PEMBELIAN' }, { t: 'nomor', teks: 'Nomor pesanan: ' + j.nomor },
      { t: 'tabel', tanpa_garis: true, lebar: [0.28, 0.72], baris: [['Tanggal', ': ' + PB.tanggalID(j.tanggal)], ['Pembeli', ': ' + (j.pembeli || '-')], ['Kontak', ': ' + (j.kontak || '-')], ['Cara bayar', ': ' + (j.metode || 'transfer')]] },
      { t: 'tabel', kepala: true, lebar: [0.52, 0.12, 0.18, 0.18], baris: [['Judul buku (e-book PDF)', 'Jumlah', 'Harga', 'Subtotal'], [j.proyek_judul || '-', String(j.qty || 1), { teks: PB.rupiah(j.harga), rata: 'kanan' }, { teks: PB.rupiah(j.jumlah), rata: 'kanan' }], ['', { teks: 'TOTAL', tebal: true }, '', { teks: PB.rupiah(j.jumlah), tebal: true, rata: 'kanan' }]] },
      { t: 'p', teks: `__Terbilang: ${PB.terbilang(j.jumlah)}__`, ukuran: 9.5 },
      { t: 'kotak', teks: `Berkas e-book diberikan sebagai lisensi pribadi untuk ${(j.qty || 1) > 1 ? (j.qty + ' pengguna') : 'pembeli'} dan memuat tanda nama pembeli di setiap halaman. Berkas tidak boleh disebarluaskan, diunggah ulang, atau diperjualbelikan. ${rek.nomor ? `Pembayaran ke ${rek.bank} ${rek.nomor} a.n. ${rek.atas_nama || profil.nama_pt}.` : ''}`, ukuran: 9 },
      { t: 'ttd', kolom: [{ atas: ' ' }, Object.assign(ttdPenerbit(profil, j.tanggal, c.pakai_ttd), { jabatan: 'Penjual,' })] }
    ] };
  };

  root.PBDokumen = Dk;
})(window);
