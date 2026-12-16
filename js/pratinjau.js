/* ==========================================================================
   PUBLISHER STUDIO MRK: PRATINJAU DOKUMEN + ATUR POSISI TANDA TANGAN & STEMPEL
   "Yang dilihat = yang dicetak": halaman surat dirender tanpa tanda tangan dan
   stempel, lalu gambar aslinya ditaruh di atasnya dan bisa digeser/diubah
   ukurannya. Letaknya disimpan relatif terhadap jangkar kolom tanda tangan
   (Profil → tata_ttd), dan PDF memasang gambar di koordinat yang sama.
   Ruang e-meterai (oranye) hanya panduan; tidak dicetak.
   Juga: penyusunan SPKK final dari pindaian penulis (blok penerbit ditempel).
   ========================================================================== */
(function (root) {
  'use strict';
  const U = root.PBU; const S = root.PBS; const AKSI = root.PBAksi; const DK = root.PBDokumen; const PB = root.PB;
  const muatSkrip = (src) => new Promise((ok, gagal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => gagal(new Error('Gagal memuat ' + src)); document.head.appendChild(s); });
  let pdfjsSiap = null;
  const V = '?v=' + ((root.PB_DATA || {}).VERSI || ''); // berkas vendor ikut versi dashboard (cache peramban)
  const muatPdfJs = () => (pdfjsSiap = pdfjsSiap || muatSkrip('js/vendor/pdf.min.js' + V).then(() => { root.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js' + V; return root.pdfjsLib; }));
  let pdfLibSiap = null;
  U.muatPdfLib = () => (pdfLibSiap = pdfLibSiap || muatSkrip('js/vendor/pdf-lib.min.js' + V).then(() => root.PDFLib));
  // gabungkan beberapa PDF (Blob/ArrayBuffer) menjadi satu
  U.muatPdfJs = () => muatPdfJs();
  // v1.24: teks dan jumlah gambar per halaman PDF (untuk pemeriksaan otomatis naskah vs layout)
  U.isiHalamanPdf = async (blob, kabar) => {
    const lib = await muatPdfJs(); const pdf = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise; const OPS = lib.OPS; const out = [];
    const opsGambar = new Set([OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageXObjectRepeat, OPS.paintJpegXObject].filter((x) => x != null));
    for (let i = 1; i <= pdf.numPages; i++) {
      const pg = await pdf.getPage(i); const tc = await pg.getTextContent(); let gambar = 0;
      try { const ol = await pg.getOperatorList(); ol.fnArray.forEach((f) => { if (opsGambar.has(f)) gambar++; }); } catch (e) { gambar = 0; }
      out.push({ teks: tc.items.map((x) => x.str || '').join(' '), gambar }); pg.cleanup(); if (kabar && i % 25 === 0) kabar(i, pdf.numPages);
    }
    await pdf.destroy(); return out;
  };
  // Mengecilkan PDF dengan merender ulang tiap halaman sebagai gambar JPEG (dipakai bila lampiran ISBN di atas 1,5 MB).
  // Ukuran halaman tetap sama. Jangan dipakai pada PDF yang sudah ber-e-meterai.
  U.kecilkanPdf = async (blob, target) => {
    const lib = await muatPdfJs(); const L = await U.muatPdfLib(); const src = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
    let hasil = null;
    for (const [skala, mutu] of [[1.6, 0.72], [1.3, 0.62], [1.1, 0.5]]) {
      const out = await L.PDFDocument.create();
      for (let n = 1; n <= src.numPages; n++) {
        const hal = await src.getPage(n); const vp1 = hal.getViewport({ scale: 1 }); const vp = hal.getViewport({ scale: skala });
        const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        await hal.render({ canvasContext: ctx, viewport: vp }).promise;
        const jpg = await out.embedJpg(c.toDataURL('image/jpeg', mutu)); const pg = out.addPage([vp1.width, vp1.height]); pg.drawImage(jpg, { x: 0, y: 0, width: vp1.width, height: vp1.height });
      }
      hasil = new Blob([await out.save()], { type: 'application/pdf' });
      if (hasil.size <= target) break;
    }
    return hasil;
  };
  U.gabungPdf = async (daftar) => { const L = await U.muatPdfLib(); const out = await L.PDFDocument.create(); for (const b of daftar) { const src = await L.PDFDocument.load(b instanceof Blob ? await b.arrayBuffer() : b); const hal = await out.copyPages(src, src.getPageIndices()); hal.forEach((h) => out.addPage(h)); } return new Blob([await out.save()], { type: 'application/pdf' }); };

  // ---------------- editor tempel (dipakai pratinjau surat dan SPKK final) ----------------
  // halaman: [{ canvas, w, h }] (w,h dalam pt); item: [{ id, hal, x, y, w, h, jenis: 'ttd'|'stempel'|'meterai'|'nama', src, teks, rasio }]
  const kena = (a, b) => a.hal === b.hal && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  U.cekTabrakMeterai = (item) => item.filter((m) => m.jenis === 'meterai').some((m) => item.some((p) => p !== m && p.jenis !== 'meterai' && (p.ada !== false) && kena(m, p)));
  const editor = (wadah, halaman, item, skala, o) => {
    wadah.innerHTML = ''; let pilih = null; const slider = document.getElementById('pv-ukuran');
    const els = {};
    const tampil = (it) => { const el = els[it.id]; el.style.left = it.x * skala + 'px'; el.style.top = it.y * skala + 'px'; el.style.width = it.w * skala + 'px'; el.style.height = it.h * skala + 'px'; if (it.jenis === 'nama') el.style.fontSize = (it.ukuran || 10.5) * skala + 'px'; };
    const info = () => { if (o.info) o.info(item); };
    halaman.forEach((hl, i) => {
      const kotak = document.createElement('div'); kotak.className = 'pv-kotak'; kotak.style.cssText = `position:relative;width:${hl.w * skala}px;height:${hl.h * skala}px;box-shadow:0 2px 10px rgba(0,0,0,.15);background:#fff;flex:0 0 auto`;
      hl.canvas.style.cssText = 'width:100%;height:100%;display:block'; kotak.appendChild(hl.canvas);
      item.filter((it) => it.hal === i + 1).forEach((it) => {
        const el = document.createElement('div'); el.className = 'pv-geser'; el.dataset.id = it.id; els[it.id] = el;
        const warna = it.jenis === 'meterai' ? '#b45309' : '#1f3a8a';
        el.style.cssText = `position:absolute;cursor:move;outline:1px dashed ${it.jenis === 'meterai' ? '#b45309' : 'rgba(31,58,138,.45)'};touch-action:none;user-select:none`;
        if (it.jenis === 'meterai') { el.style.outline = '1.5px dashed #b45309'; el.style.background = 'rgba(180,83,9,.06)'; el.innerHTML = '<span class="kecil" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#b45309;text-align:center;line-height:1.2;pointer-events:none">ruang<br>e-meterai</span>'; }
        else if (it.jenis === 'nama') { el.style.cssText += ';display:flex;align-items:center;justify-content:center;font-family:"Source Serif 4",Georgia,serif;font-weight:700;text-decoration:underline;color:#000;white-space:nowrap;line-height:1'; el.textContent = it.teks || ''; }
        else if (it.src) { const img = document.createElement('img'); img.src = it.src; img.draggable = false; img.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none'; el.appendChild(img); }
        else { el.style.background = 'rgba(31,58,138,.06)'; el.innerHTML = `<span class="kecil" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:${warna};text-align:center;line-height:1.2;pointer-events:none">${it.jenis === 'ttd' ? 'tanda tangan<br>(belum diunggah)' : 'stempel'}</span>`; }
        el.title = it.judul || (it.jenis === 'ttd' ? 'Tanda tangan' : it.jenis === 'meterai' ? 'Ruang e-meterai (tidak dicetak)' : it.jenis === 'nama' ? 'Nama penanda tangan' : 'Stempel');
        kotak.appendChild(el); tampil(it);
        el.addEventListener('pointerdown', (e) => {
          e.preventDefault(); pilih = it; Object.values(els).forEach((x) => { x.style.boxShadow = ''; }); el.style.boxShadow = '0 0 0 2px #d9480f';
          if (slider) { slider.disabled = false; slider.min = it.jenis === 'nama' ? 60 : 30; slider.max = it.jenis === 'nama' ? 320 : 240; slider.value = Math.round(it.w); }
          const x0 = e.clientX, y0 = e.clientY, ax = it.x, ay = it.y; el.setPointerCapture(e.pointerId);
          const gerak = (ev) => { it.x = ax + (ev.clientX - x0) / skala; it.y = ay + (ev.clientY - y0) / skala; tampil(it); info(); };
          const lepas = (ev) => { el.removeEventListener('pointermove', gerak); el.removeEventListener('pointerup', lepas); el.removeEventListener('pointercancel', lepas); if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 1) o.ubah(it); };
          el.addEventListener('pointermove', gerak); el.addEventListener('pointerup', lepas); el.addEventListener('pointercancel', lepas);
        });
      });
      wadah.appendChild(kotak);
    });
    if (slider) { slider.disabled = true; slider.oninput = () => { if (!pilih) return; const lama = pilih.w; const r = pilih.h / pilih.w; pilih.w = Number(slider.value); if (pilih.jenis !== 'nama') { pilih.h = pilih.w * r; pilih.y -= (pilih.h - lama * r) / 2; } pilih.x -= (pilih.w - lama) / 2; tampil(pilih); info(); }; slider.onchange = () => { if (pilih) o.ubah(pilih); }; }
    info();
  };
  const renderHalaman = async (blob, skala) => {
    const lib = await muatPdfJs(); const pdf = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise; const out = [];
    for (let n = 1; n <= pdf.numPages; n++) { const hal = await pdf.getPage(n); const vp1 = hal.getViewport({ scale: 1 }); const vp = hal.getViewport({ scale: skala * (window.devicePixelRatio > 1 ? 1.5 : 1) }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await hal.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; out.push({ canvas: c, w: vp1.width, h: vp1.height }); }
    return out;
  };
  const kepalaEditor = (teks, tombol) => `<div class="baris" style="align-items:center;gap:8px;flex-wrap:wrap"><span class="kecil" style="flex:1;min-width:240px">${teks}</span>
      <label class="kecil" style="flex:0 0 auto">Ukuran <input type="range" id="pv-ukuran" min="30" max="240" step="2" style="width:140px" disabled></label>${tombol}</div>
      <p id="pv-info" class="kecil" style="margin:6px 0 0"></p><div id="pv-halaman" style="display:flex;flex-direction:column;align-items:center;gap:14px;background:#e9e7e1;padding:14px;max-height:72vh;overflow:auto;margin-top:8px"><p class="memuat-lokal">Menyusun pratinjau…</p></div>`;
  const infoMeterai = (item) => { const el = document.getElementById('pv-info'); if (!el) return; const ada = item.some((x) => x.jenis === 'meterai'); el.innerHTML = !ada ? '' : U.cekTabrakMeterai(item) ? '<span class="merah">Ruang e-meterai tertimpa tanda tangan atau stempel. Geser salah satunya agar e-meterai tidak menutupi tanda tangan.</span>' : '<span class="hijau">Ruang e-meterai (kotak oranye) bersih. Kotak ini tidak dicetak; bubuhkan e-meterai di posisi ini.</span>'; };

  // ---------------- pratinjau surat ----------------
  let kini = null; // { judul, buat, nama, jenis, skala }
  U.pratinjauDok = async (o) => {
    kini = Object.assign({ skala: 1.25 }, o);
    U.modal('Pratinjau: ' + o.judul, kepalaEditor('Geser tanda tangan, stempel, dan ruang e-meterai dengan mouse. Klik salah satu lalu atur ukurannya. Yang terlihat di sini sama persis dengan PDF; letaknya disimpan untuk semua surat sejenis.',
      `<span class="kecil" style="flex:0 0 auto">Blok tanda tangan <button class="kecil" data-aksi="pv-geser" data-arah="-1" title="Naikkan blok tanda tangan">▲</button><button class="kecil" data-aksi="pv-geser" data-arah="1" title="Turunkan blok tanda tangan">▼</button> <span id="pv-geser-nilai"></span></span>
      <button class="kecil" data-aksi="pv-bawaan">Kembalikan ke bawaan</button><button class="utama" data-aksi="pv-unduh">⬇ Unduh PDF</button>`), { lebar: true });
    document.querySelector('#modal .modal').style.maxWidth = '980px';
    await gambar();
  };
  const simpanPosisi = async (it) => {
    const pr = S.set.profil; pr.tata_ttd = pr.tata_ttd || {}; const j = (pr.tata_ttd[kini.jenis] = pr.tata_ttd[kini.jenis] || {}); const k = (j[it.kunci] = j[it.kunci] || {});
    k[it.jenis] = { x: Math.round((it.x - it.kolX) * 10) / 10, y: Math.round((it.y - it.jy) * 10) / 10, w: Math.round(it.w * 10) / 10 }; kini.blobAkhir = null; await U.simpanSet('profil');
  };
  const gambar = async () => {
    const wadah = document.getElementById('pv-halaman'); if (!wadah) return;
    const dok = await kini.buat(); kini.dok = dok; kini.blobAkhir = null; const blob = await DK.pdf(dok, S.set.profil, { pratinjau: true }); const tata = DK.tataTerakhir || { item: [] }; kini.jenis = tata.jenis || dok.jenis_pos || 'umum';
    const hal = await renderHalaman(blob, kini.skala); kini.item = tata.item;
    editor(wadah, hal, tata.item, kini.skala, { ubah: simpanPosisi, info: infoMeterai });
    const gv = document.getElementById('pv-geser-nilai'); if (gv) { const g = Number(((S.set.profil.geser_ttd || {})[kini.jenis]) || 0); gv.textContent = g ? (g < 0 ? `naik ${-g} pt` : `turun ${g} pt`) : ''; }
  };
  AKSI['pv-bawaan'] = async () => { const pr = S.set.profil; let ubah = false; ['tata_ttd', 'geser_ttd'].forEach((k) => { if (pr[k] && pr[k][kini.jenis]) { delete pr[k][kini.jenis]; ubah = true; } }); if (ubah) await U.simpanSet('profil'); await gambar(); };
  // naikkan/turunkan seluruh blok tanda tangan (6 pt per klik); disimpan per jenis surat
  AKSI['pv-geser'] = async (el) => { if (!kini) return; const pr = S.set.profil; pr.geser_ttd = pr.geser_ttd || {}; const v = Math.max(-60, Math.min(120, Number(pr.geser_ttd[kini.jenis] || 0) + 6 * Number(el.dataset.arah))); pr.geser_ttd[kini.jenis] = v; await U.simpanSet('profil'); await gambar(); };
  AKSI['pv-unduh'] = async () => { if (!kini || !kini.dok) return; if (!kini.blobAkhir) kini.blobAkhir = await U.sibuk('Membuat PDF…', () => DK.pdf(kini.dok, S.set.profil)); if (kini.blobAkhir) U.unduh(kini.blobAkhir, kini.nama || PB.namaBerkas(kini.dok.judul_berkas || kini.dok.judul || 'dokumen') + '.pdf'); };

  // ---------------- SPKK final: pindaian penulis + blok penerbit ----------------
  // Halaman unggahan penulis "diratakan" menjadi satu gambar halaman A4 (tanda tangan berupa lapisan/anotasi ikut tampil),
  // lalu nama direktur, tanda tangan, dan stempel penerbit ditempel di kolom penerbit. Isi surat tidak diubah.
  const A4 = [595.28, 841.89];
  U.ratakanBerkas = async (blob, mime) => {
    let c;
    if (/^image\//.test(mime || blob.type)) {
      const src = await new Promise((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = gagal; r.readAsDataURL(blob); });
      const img = await new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => gagal(new Error('Gambar tidak terbaca.')); i.src = src; });
      const W = 1240, H = Math.round(W * A4[1] / A4[0]); c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      const sk = Math.min(W / img.width, H / img.height); ctx.drawImage(img, (W - img.width * sk) / 2, (H - img.height * sk) / 2, img.width * sk, img.height * sk);
      return { data: c.toDataURL('image/jpeg', 0.82), halaman: 1 };
    }
    const lib = await muatPdfJs(); const pdf = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise; const hal = await pdf.getPage(1); const vp1 = hal.getViewport({ scale: 1 });
    const sk = 1240 / vp1.width; const vp = hal.getViewport({ scale: sk }); c = document.createElement('canvas'); c.width = 1240; c.height = Math.round(1240 * A4[1] / A4[0]); const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    const t = document.createElement('canvas'); t.width = vp.width; t.height = vp.height; const tx = t.getContext('2d'); tx.fillStyle = '#fff'; tx.fillRect(0, 0, t.width, t.height);
    await hal.render({ canvasContext: tx, viewport: vp, annotationMode: lib.AnnotationMode ? lib.AnnotationMode.ENABLE_FORMS : undefined }).promise;
    const s2 = Math.min(c.width / t.width, c.height / t.height); ctx.drawImage(t, (c.width - t.width * s2) / 2, 0, t.width * s2, t.height * s2);
    return { data: c.toDataURL('image/jpeg', 0.82), halaman: pdf.numPages };
  };
  // susun PDF final satu halaman: latar = pindaian rata, di atasnya blok penerbit (pdfmake, latar transparan)
  U.spkkFinalPdf = async (latar, item, profil) => {
    const L = await U.muatPdfLib(); const pm = await root.PBTata.muatPdfMake(); const T = root.PBTata;
    const isi = [];
    for (const it of item) {
      if (it.jenis === 'nama') isi.push({ text: it.teks || '', bold: true, decoration: 'underline', fontSize: it.ukuran || 10.5, alignment: 'center', absolutePosition: { x: it.x, y: it.y + Math.max(0, (it.h - (it.ukuran || 10.5) * 1.15) / 2) }, width: it.w, margin: [0, 0, 0, 0] });
      else if (it.jenis !== 'meterai' && it.src) { const g = await T.gambarSiap(it.src, 700); if (g) isi.push({ image: g.data, width: it.w, height: it.h, absolutePosition: { x: it.x, y: it.y } }); }
    }
    // teks dengan absolutePosition dibungkus kolom selebar kotak agar rata tengah
    const konten = isi.map((n) => (n.text !== undefined ? { columns: [{ width: n.width, text: n.text, bold: n.bold, decoration: n.decoration, fontSize: n.fontSize, alignment: 'center' }], absolutePosition: n.absolutePosition } : n));
    const lapis = await T.keBlob(pm, { pageSize: 'A4', pageMargins: [0, 0, 0, 0], defaultStyle: { font: 'SourceSerif', fontSize: 10.5, lineHeight: 1.3 }, content: konten.length ? konten : [{ text: '' }] });
    const doc = await L.PDFDocument.create(); const pg = doc.addPage(A4); const jpg = await doc.embedJpg(latar); pg.drawImage(jpg, { x: 0, y: 0, width: A4[0], height: A4[1] });
    const [emb] = await doc.embedPdf(await lapis.arrayBuffer(), [0]); pg.drawPage(emb, { x: 0, y: 0, width: A4[0], height: A4[1] });
    doc.setTitle('Surat Pernyataan Keaslian Karya'); doc.setCreator(profil.merek || 'Publisher Studio MRK');
    return new Blob([await doc.save()], { type: 'application/pdf' });
  };
  // editor penempelan blok penerbit di atas pindaian penulis. o: { latar, item, simpan(item), selesai() }
  U.aturTempelSpkk = async (o) => {
    U.modal('Tempel blok penerbit pada SPKK bertanda tangan penulis', kepalaEditor('Geser nama direktur, tanda tangan, dan stempel ke kolom <b>Penanggung jawab Penerbit</b> pada surat yang ditandatangani penulis. Isi surat tidak diubah; hanya blok penerbit yang ditambahkan.',
      '<button class="kecil" data-aksi="spkk-tempel-bawaan">Kembalikan ke posisi bawaan</button><button class="utama" data-aksi="spkk-tempel-simpan">Simpan & susun SPKK final</button>'), { lebar: true });
    document.querySelector('#modal .modal').style.maxWidth = '980px';
    const img = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = o.latar; });
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
    kiniTempel = o; editor(document.getElementById('pv-halaman'), [{ canvas: c, w: A4[0], h: A4[1] }], o.item, 1.25, { ubah: () => o.simpan(o.item), info: () => { const el = document.getElementById('pv-info'); if (el) el.innerHTML = '<span class="kecil">Kotak oranye (ruang e-meterai penulis) hanya panduan dan tidak dicetak. Bila pindaian miring atau bergeser, sesuaikan letak blok penerbit dengan kolomnya.</span>'; } });
  };
  let kiniTempel = null;
  AKSI['spkk-tempel-simpan'] = async () => { if (kiniTempel) await kiniTempel.selesai(kiniTempel.item); };
  AKSI['spkk-tempel-bawaan'] = async () => { if (kiniTempel && kiniTempel.ulang) await kiniTempel.ulang(); };
})(window);
