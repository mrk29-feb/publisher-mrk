/* ==========================================================================
   PUBLISHER STUDIO MRK: PRATINJAU DOKUMEN + ATUR POSISI TANDA TANGAN & STEMPEL
   PDF dirender dengan pdf.js; tanda tangan dan stempel bisa digeser dan diubah
   ukurannya. Posisi disimpan per jenis surat (Profil → posisi_ttd) dan menjadi
   bawaan baru untuk surat sejenis; ada tombol kembali ke posisi bawaan.
   ========================================================================== */
(function (root) {
  'use strict';
  const U = root.PBU; const S = root.PBS; const AKSI = root.PBAksi; const DK = root.PBDokumen; const PB = root.PB;
  const muatSkrip = (src) => new Promise((ok, gagal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => gagal(new Error('Gagal memuat ' + src)); document.head.appendChild(s); });
  let pdfjsSiap = null;
  const muatPdfJs = () => (pdfjsSiap = pdfjsSiap || muatSkrip('js/vendor/pdf.min.js').then(() => { root.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js'; return root.pdfjsLib; }));
  let pdfLibSiap = null;
  U.muatPdfLib = () => (pdfLibSiap = pdfLibSiap || muatSkrip('js/vendor/pdf-lib.min.js').then(() => root.PDFLib));
  // gabungkan beberapa PDF (Blob/ArrayBuffer) menjadi satu
  U.muatPdfJs = () => muatPdfJs();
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

  let kini = null; // { judul, buat, nama, jenis, skala }
  U.pratinjauDok = async (o) => {
    kini = Object.assign({ skala: 1.25 }, o);
    U.modal('Pratinjau: ' + o.judul, `<div class="baris" style="align-items:center;gap:8px;flex-wrap:wrap"><span class="kecil" style="flex:1">Geser tanda tangan dan stempel dengan mouse. Klik salah satu lalu atur ukurannya. Posisi disimpan untuk semua surat sejenis.</span>
      <label class="kecil" style="flex:0 0 auto">Ukuran <input type="range" id="pv-ukuran" min="30" max="220" step="2" style="width:140px" disabled></label>
      <span class="kecil" style="flex:0 0 auto">Blok tanda tangan <button class="kecil" data-aksi="pv-geser" data-arah="-1" title="Naikkan blok tanda tangan">▲</button><button class="kecil" data-aksi="pv-geser" data-arah="1" title="Turunkan blok tanda tangan">▼</button> <span id="pv-geser-nilai"></span></span>
      <button class="kecil" data-aksi="pv-bawaan">Kembalikan ke bawaan</button><button class="utama" data-aksi="pv-unduh">⬇ Unduh PDF</button></div>
      <p id="pv-info" class="kecil" style="margin:6px 0 0"></p><div id="pv-halaman" style="display:flex;flex-direction:column;align-items:center;gap:14px;background:#e9e7e1;padding:14px;max-height:72vh;overflow:auto;margin-top:8px"><p class="memuat-lokal">Menyusun pratinjau…</p></div>`, { lebar: true });
    document.querySelector('#modal .modal').style.maxWidth = '980px';
    await gambar();
  };
  const simpanPosisi = async (kunci, jenisGbr, nilai) => {
    const pr = S.set.profil; pr.posisi_ttd = pr.posisi_ttd || {}; const j = (pr.posisi_ttd[kini.jenis] = pr.posisi_ttd[kini.jenis] || {}); const k = (j[kunci] = j[kunci] || {});
    k[jenisGbr] = Object.assign({}, k[jenisGbr] || {}, nilai); await U.simpanSet('profil');
  };
  const gambar = async () => {
    const wadah = document.getElementById('pv-halaman'); if (!wadah) return;
    const dok = await kini.buat(); const blob = await DK.pdf(dok, S.set.profil, { pratinjau: true }); const pos = DK.posTerakhir || {}; kini.jenis = dok.jenis_pos || 'umum'; kini.blobAkhir = null;
    const lib = await muatPdfJs(); const pdf = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
    const frag = document.createDocumentFragment();
    for (let n = 1; n <= pdf.numPages; n++) {
      const hal = await pdf.getPage(n); const vp = hal.getViewport({ scale: kini.skala }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await hal.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      const kotak = document.createElement('div'); kotak.style.cssText = `position:relative;width:${vp.width}px;height:${vp.height}px;box-shadow:0 2px 10px rgba(0,0,0,.15);background:#fff;flex:0 0 auto`; kotak.appendChild(c);
      Object.entries(pos).filter(([, p]) => p.hal === n).forEach(([id, p]) => {
        const el = document.createElement('div'); el.className = 'pv-geser'; el.dataset.id = id;
        el.style.cssText = `position:absolute;left:${p.x * kini.skala}px;top:${p.y * kini.skala}px;width:${p.w * kini.skala}px;height:${p.h * kini.skala}px;cursor:move;outline:1px dashed rgba(31,58,138,.55);${p.ada ? '' : 'background:rgba(31,58,138,.06)'}`;
        if (!p.ada) el.innerHTML = `<span class="kecil" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:${p.jenis === 'meterai' ? '#b45309' : '#1f3a8a'};text-align:center">${p.jenis === 'ttd' ? 'tanda tangan<br>(belum diunggah)' : p.jenis === 'meterai' ? 'ruang<br>e-meterai' : 'stempel'}</span>`;
        if (p.jenis === 'meterai') el.style.outline = '1.5px dashed #b45309';
        el.title = p.jenis === 'ttd' ? 'Tanda tangan' : p.jenis === 'meterai' ? 'Ruang e-meterai (tidak dicetak; bubuhkan e-meterai di sini)' : 'Stempel'; kotak.appendChild(el); pasangGeser(el, p);
      });
      frag.appendChild(kotak);
    }
    // ruang e-meterai tidak boleh tertimpa tanda tangan atau stempel
    const kena = (a, b) => a.hal === b.hal && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const ruang = Object.values(pos).filter((p) => p.jenis === 'meterai'); const tabrak = ruang.some((m) => Object.values(pos).some((p) => p.kunci === m.kunci && p.jenis !== 'meterai' && kena(m, p)));
    const info = document.getElementById('pv-info'); if (info) info.innerHTML = ruang.length ? (tabrak ? '<span class="merah">Ruang e-meterai tertimpa tanda tangan atau stempel. Geser salah satunya agar e-meterai tidak menutupi tanda tangan.</span>' : '<span class="hijau">Ruang e-meterai (kotak oranye) bersih. Kotak ini tidak dicetak; bubuhkan e-meterai di posisi ini.</span>') : '';
    const gv = document.getElementById('pv-geser-nilai'); if (gv) { const g = Number(((S.set.profil.geser_ttd || {})[kini.jenis]) || 0); gv.textContent = g ? (g < 0 ? `naik ${-g} pt` : `turun ${g} pt`) : ''; }
    wadah.innerHTML = ''; wadah.appendChild(frag); kini.blobAkhir = await DK.pdf(dok, S.set.profil); kini.dok = dok;
  };
  const pasangGeser = (el, p) => {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); document.querySelectorAll('.pv-geser').forEach((x) => { x.style.outlineColor = 'rgba(31,58,138,.55)'; }); el.style.outlineColor = '#d9480f';
      const r = document.getElementById('pv-ukuran'); r.disabled = false; r.value = Math.round(p.w); r.oninput = () => { el.style.width = r.value * kini.skala + 'px'; el.style.height = r.value * (p.h / p.w) * kini.skala + 'px'; };
      r.onchange = async () => { const d = Number(r.value) - p.w; await simpanPosisi(p.kunci, p.jenis, { w: Number(r.value), x: posisiTersimpan(p).x - d / 2, y: posisiTersimpan(p).y - d * (p.h / p.w) / 2 }); await gambar(); };
      const x0 = e.clientX, y0 = e.clientY; const l0 = parseFloat(el.style.left), t0 = parseFloat(el.style.top); el.setPointerCapture(e.pointerId);
      const gerak = (ev) => { el.style.left = l0 + ev.clientX - x0 + 'px'; el.style.top = t0 + ev.clientY - y0 + 'px'; };
      const lepas = async (ev) => { el.removeEventListener('pointermove', gerak); el.removeEventListener('pointerup', lepas); const dx = (ev.clientX - x0) / kini.skala, dy = (ev.clientY - y0) / kini.skala; if (Math.abs(dx) + Math.abs(dy) < 0.5) return; const t = posisiTersimpan(p); await simpanPosisi(p.kunci, p.jenis, { x: t.x + dx, y: t.y + dy, w: t.w }); await gambar(); };
      el.addEventListener('pointermove', gerak); el.addEventListener('pointerup', lepas);
    });
  };
  // posisi relatif (terhadap kolom tanda tangan) yang sedang berlaku untuk gambar ini
  const posisiTersimpan = (p) => { const kol = (kini.dok && kini.dok.blok.find((b) => b.t === 'ttd')) || { kolom: [] }; const k = kol.kolom.find((x) => x.kunci === p.kunci) || {}; return DK.posisi(S.set.profil, kini.jenis, p.kunci, 483 / Math.max(1, kol.kolom.length), !!k.materai)[p.jenis] || { x: 0, y: 0, w: p.w }; };
  AKSI['pv-bawaan'] = async () => { const pr = S.set.profil; let ubah = false; if (pr.posisi_ttd && pr.posisi_ttd[kini.jenis]) { delete pr.posisi_ttd[kini.jenis]; ubah = true; } if (pr.geser_ttd && pr.geser_ttd[kini.jenis]) { delete pr.geser_ttd[kini.jenis]; ubah = true; } if (ubah) await U.simpanSet('profil'); await gambar(); };
  // naikkan/turunkan seluruh blok tanda tangan (6 pt per klik); disimpan per jenis surat
  AKSI['pv-geser'] = async (el) => { if (!kini) return; const pr = S.set.profil; pr.geser_ttd = pr.geser_ttd || {}; const v = Math.max(-60, Math.min(120, Number(pr.geser_ttd[kini.jenis] || 0) + 6 * Number(el.dataset.arah))); pr.geser_ttd[kini.jenis] = v; await U.simpanSet('profil'); await gambar(); };
  AKSI['pv-unduh'] = () => { if (kini && kini.blobAkhir) U.unduh(kini.blobAkhir, kini.nama || PB.namaBerkas((kini.dok && (kini.dok.judul_berkas || kini.dok.judul)) || 'dokumen') + '.pdf'); };
})(window);
