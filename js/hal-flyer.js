/* ==========================================================================
   PUBLISHER STUDIO MRK: MENU FLYER
   #/flyer        : daftar flyer (gambar kecil, tampil di website, buat baru)
   #/flyer/<id>   : ubah isi, pratinjau tiga ukuran, unduh JPG/PDF/ZIP + caption
   Flyer yang dicentang "Tampilkan di website" masuk ke laman Kabar Terbaru
   saat Website → Terbitkan website.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const S = root.PBS; const U = root.PBU; const HAL = root.PBHal; const AKSI = root.PBAksi; const UNGGAH = root.PBUnggah; const F = root.PBFlyer;
  const esc = U.esc;
  const daftar = () => { if (!S.set.flyer) F.siapkan(S.set); return S.set.flyer.items; };
  const simpan = () => U.simpanSet('flyer');
  const idx = (id) => daftar().findIndex((x) => x.id === id);
  const ukPilih = () => { S.tmp = S.tmp || {}; return S.tmp.flyer_uk || 'feed'; };
  const adaToken = () => !!(root.PBHalWeb && root.PBHalWeb.adaToken && root.PBHalWeb.adaToken());
  const jenisNama = (it) => (it.jenis === 'perintis' ? `${F.JENIS.perintis.nama} · ${(F.VERSI[it.versi] || F.VERSI.akademik).nama}` : F.JENIS.bebas.nama);
  const saklarWeb = (it) => `<label class="saklar"><input type="checkbox" data-aksi="flyer-web" data-id="${esc(it.id)}"${it.web ? ' checked' : ''}><i></i><span>${it.web ? 'Tampil di website' : 'Tidak di website'}</span></label>`;

  // ---------------- daftar ----------------
  HAL.flyer = async (r) => {
    if (r.id) return editor(r.id);
    const items = daftar(); const p = F.promo(S.set);
    return `<div class="kepala-hal"><h1>Flyer</h1></div>
    <div class="panel"><p>Flyer bergaya ${esc(S.set.profil.merek || 'penerbit')}: latar krem, navy dan emas, dengan kode QR yang bisa dipindai dari story atau status WhatsApp. Setiap flyer bisa diunduh untuk feed Instagram, story/status WhatsApp, dan PDF A4.</p>
      <p class="kecil">${p.aktif ? `<span class="hijau">${esc(p.nama)} aktif: ${esc(p.baris)}.</span> Harga di flyer layanan mengikuti Website → Layanan Penerbitan.` : `<span class="kuning">Promo tidak tampil (${esc(p.alasan || '')}), jadi flyer layanan memakai harga normal.</span>`}</p>
      <div class="baris" style="gap:8px;flex-wrap:wrap"><button class="utama" data-aksi="flyer-baru" data-jenis="perintis" data-versi="akademik">+ Flyer layanan Akademik</button><button class="utama" data-aksi="flyer-baru" data-jenis="perintis" data-versi="fiksi">+ Flyer layanan Fiksi</button><button class="emas" data-aksi="flyer-baru" data-jenis="bebas">+ Flyer Bebas</button>${F.SEGERA.map((x) => `<button disabled title="Segera hadir">${esc(x)} <span class="kecil">(segera)</span></button>`).join('')}</div></div>
    ${items.length ? `<div class="fl-grid">${items.map((it) => { const w = F.periksa(it, S.set); return `<div class="panel fl-kartu">
      <a href="#/flyer/${encodeURIComponent(it.id)}" class="fl-mini" data-fl-mini="${esc(it.id)}" title="Ubah flyer"></a>
      <div><b>${esc(F.namaTampil(it))}</b><div class="kecil">${esc(jenisNama(it))} · ${esc(PB.tanggalID(it.tanggal))}</div>
      ${w.length ? `<div class="kecil kuning">${w.length} catatan</div>` : ''}
      <div style="margin:8px 0">${saklarWeb(it)}</div>
      <div class="baris" style="gap:6px;flex-wrap:wrap"><button class="kecil utama" data-aksi="nav" data-ke="#/flyer/${esc(encodeURIComponent(it.id))}">Ubah & unduh</button><button class="kecil" data-aksi="flyer-duplikat" data-id="${esc(it.id)}">Duplikat</button><button class="kecil bahaya" data-aksi="flyer-hapus" data-id="${esc(it.id)}">Hapus</button></div></div></div>`; }).join('')}</div>` : '<div class="panel"><p class="redup">Belum ada flyer.</p></div>'}
    ${panelWeb()}`;
  };
  const panelWeb = () => {
    const web = F.diWebsite(S.set); const dom = PB.domain(S.set.profil);
    return `<div class="panel sorot"><h2>Laman Kabar Terbaru</h2><p class="kecil">Flyer yang menyala "Tampil di website" muncul di <b>${esc(dom || 'website')}/kabar/</b>, masing-masing dengan halaman sendiri berisi gambar flyer, tombol unduh (gambar, versi story, PDF A4), dan tombol Bagikan ke WhatsApp. Perubahan baru tayang setelah Bapak menekan <b>Terbitkan website</b>.</p>
      <p class="kecil">${web.length ? `${web.length} flyer akan tampil: ${web.map((x) => esc(F.namaTampil(x))).join(', ')}.` : 'Belum ada flyer yang dinyalakan untuk website.'}</p>
      ${adaToken() ? '<button class="utama" data-aksi="web-terbit">Terbitkan website</button>' : '<p class="kecil kuning">Token GitHub belum disimpan. Terbitkan dari menu Website setelah token disimpan.</p>'}</div>`;
  };
  const gambarMini = async () => {
    const env = F.envPeramban();
    for (const el of document.querySelectorAll('[data-fl-mini]')) {
      const it = F.cari(S.set, el.dataset.flMini); if (!it) continue;
      try { const c = await F.gambar(it, S.set, 'feed', env); c.style.width = '100%'; c.style.height = 'auto'; el.innerHTML = ''; el.appendChild(c); } catch (e) { console.warn(e); el.textContent = 'Pratinjau gagal'; }
    }
  };

  // ---------------- editor ----------------
  const editor = (id) => {
    const i = idx(id); if (i < 0) return '<div class="panel"><p>Flyer tidak ditemukan.</p><a href="#/flyer">← Kembali ke daftar</a></div>';
    const it = daftar()[i]; const k = `set:flyer.items.${i}.`; const w = F.periksa(it, S.set); const uk = ukPilih();
    const isian = it.jenis === 'perintis' ? isianPerintis(it, k) : isianBebas(it, k);
    return `<div class="kepala-hal"><h1>${esc(F.namaTampil(it))}</h1><a href="#/flyer">← Semua flyer</a></div>
    <div class="fl-editor"><div>
      <div class="panel"><h2>Isi flyer</h2>
        ${U.f.teks('Nama flyer di dashboard', k + 'nama', it.nama, { ket: 'tidak tercetak' })}
        ${U.f.teks('Label kecil di atas judul', k + 'label', it.label, { ket: 'mis. Untuk dosen dan peneliti' })}
        ${U.f.teks('Judul', k + 'judul', it.judul)}
        ${U.f.area('Kalimat pendukung', k + 'sub', it.sub, { baris: 2, ket: 'satu atau dua kalimat di bawah judul' })}
        ${isian}
        <div class="grid2">${U.f.teks('Tautan QR', k + 'qr_url', it.qr_url, { ket: it.jenis === 'perintis' ? `kosong = ${F.urlLayanan(S.set) || 'laman Layanan Penerbitan'}` : 'mis. Google Form, laman buku, grup WA' })}${U.f.teks('Ajakan di samping QR', k + 'qr_teks', it.qr_teks, { ket: 'mis. Lihat paket lengkap' })}</div>
        <p class="kecil">Kode QR dibuat langsung di dashboard (tanpa layanan luar). Nomor WhatsApp diambil dari Pengaturan → Profil${F.waTampil(S.set.profil) ? `: <b>${esc(F.waTampil(S.set.profil))}</b>` : ' (belum diisi)'}.</p>
      </div>
      <div class="panel"><h2>Kabar Terbaru di website</h2>
        <div style="margin-bottom:10px">${saklarWeb(it)}</div>
        <div class="grid2">${U.f.teks('Judul di website', k + 'web_judul', it.web_judul, { ket: 'kosong = judul flyer' })}${U.f.tanggal('Tanggal kabar', k + 'tanggal', it.tanggal)}</div>
        ${U.f.area('Teks singkat di website', k + 'web_teks', it.web_teks, { baris: 2, ket: 'kosong = kalimat pendukung' })}
        ${it.web ? `<p class="kecil">Alamat halaman: <b>${esc((F.urlPendek(PB.urlDasar(S.set.profil)) || 'website') + '/kabar/' + F.slug(it) + '/')}</b></p>` : ''}
        ${adaToken() ? '<button class="utama" data-aksi="web-terbit">Terbitkan website</button>' : '<p class="kecil kuning">Simpan token GitHub di menu Website agar bisa menerbitkan dari sini.</p>'}
      </div>
    </div><div>
      <div class="panel fl-pratinjau-panel"><div class="baris" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">${Object.entries(F.UKURAN).map(([kk, u]) => `<button class="kecil${uk === kk ? ' utama' : ''}" data-aksi="flyer-uk" data-uk="${kk}">${esc(u.nama)}</button>`).join('')}</div>
        <div id="fl-pratinjau" class="fl-pratinjau" data-id="${esc(it.id)}"><p class="kecil redup">Menggambar pratinjau…</p></div>
        <p class="kecil kuning" id="fl-penuh" style="display:none">Isi terlalu panjang untuk ukuran ini; tulisan sudah diperkecil. Pertimbangkan memendekkan teks.</p>
        ${w.length ? `<div class="panel peringatan" style="margin-top:12px">${w.map((x) => `<p class="kecil">${esc(x)}</p>`).join('')}</div>` : ''}
        <h3>Unduh</h3>
        <div class="baris" style="gap:6px;flex-wrap:wrap"><button data-aksi="flyer-unduh" data-id="${esc(it.id)}" data-uk="feed">Feed IG (JPG)</button><button data-aksi="flyer-unduh" data-id="${esc(it.id)}" data-uk="story">Story / Status WA (JPG)</button><button data-aksi="flyer-unduh" data-id="${esc(it.id)}" data-uk="a4">A4 (PDF)</button><button class="utama" data-aksi="flyer-unduh" data-id="${esc(it.id)}" data-uk="zip">Semua + caption (ZIP)</button></div>
        <h3>Caption</h3><textarea rows="8" readonly class="kode" id="fl-caption">${esc(F.caption(it, S.set))}</textarea>
        <button class="kecil" data-aksi="flyer-caption" data-id="${esc(it.id)}">Salin caption</button>
      </div>
    </div></div>`;
  };
  const isianPerintis = (it, k) => {
    const semua = F.layananTersedia(S.set); const dipilih = F.paketDipilih(it, S.set).map((x) => x.id); const sendiri = (it.paket || []).length > 0;
    const p = F.promo(S.set);
    return `${U.f.pilih('Versi', k + 'versi', it.versi, [{ v: 'akademik', t: 'Akademik (dosen dan peneliti)' }, { v: 'fiksi', t: 'Fiksi (penulis cerita)' }], { render: true })}
      <h3 style="margin-bottom:4px">Paket di flyer <span class="kecil">(maks. 4)</span></h3>
      <p class="kecil">Nama, harga, dan keterangan diambil dari Website → Layanan Penerbitan; hanya layanan yang menyala yang bisa dipakai. ${p.aktif ? `Harga promo ${esc(p.nama)} tampil dengan harga normal dicoret.` : 'Promo sedang tidak tampil, jadi harga normal yang dipakai.'}</p>
      ${sendiri ? `<div class="fl-paket">${semua.map((x) => `<label class="cek"><input type="checkbox" data-aksi="flyer-paket" data-id="${esc(it.id)}" data-paket="${esc(x.id)}"${dipilih.includes(x.id) ? ' checked' : ''}><span>${esc(x.nama)} <span class="kecil">· ${esc(root.PBLayanan.namaLini(x.lini))} · ${PB.rupiah(x.harga)}</span></span></label>`).join('')}</div>
        <button class="kecil" data-aksi="flyer-paket-otomatis" data-id="${esc(it.id)}">Kembali ke pilihan otomatis</button>`
      : `<p class="kecil">Otomatis: <b>${esc(F.paketDipilih(it, S.set).map((x) => x.nama).join(', ') || '(belum ada layanan menyala)')}</b>.</p><button class="kecil" data-aksi="flyer-paket-sendiri" data-id="${esc(it.id)}">Pilih paket sendiri</button>`}
      ${U.f.teks('Catatan kecil di bawah paket', k + 'catatan', it.catatan)}`;
  };
  const isianBebas = (it, k) => `${U.f.area('Teks', k + 'teks', it.teks, { baris: 3, ket: 'pesan utama, singkat saja' })}
      ${U.f.area(`Poin (maks. ${F.MAKS_POIN})`, k + 'poin', (it.poin || []).join('\n'), { tipeData: 'baris', baris: 4, ket: 'satu poin per baris, mis. tanggal, tempat, biaya' })}
      <label>Gambar <span class="kecil">(opsional; JPG/PNG, diperkecil otomatis)</span><input type="file" accept="image/*" data-unggah="flyer-gambar" data-id="${esc(it.id)}"></label>
      ${it.gambar ? `<p class="kecil"><img src="${it.gambar}" alt="" style="max-height:80px;border-radius:6px;vertical-align:middle"> <button class="kecil bahaya" data-aksi="flyer-gambar-hapus" data-id="${esc(it.id)}">Hapus gambar</button></p>` : ''}`;

  let jalanGambar = 0;
  const gambarPratinjau = async () => {
    const box = document.getElementById('fl-pratinjau'); if (!box) return; const it = F.cari(S.set, box.dataset.id); if (!it) return;
    const no = ++jalanGambar;
    try {
      const c = await F.gambar(it, S.set, ukPilih(), F.envPeramban()); if (no !== jalanGambar) return;
      c.style.width = '100%'; c.style.height = 'auto'; c.style.borderRadius = '8px'; c.style.boxShadow = '0 6px 20px rgba(0,0,0,.12)'; box.innerHTML = ''; box.appendChild(c);
      const pn = document.getElementById('fl-penuh'); if (pn) pn.style.display = c.penuh ? '' : 'none';
      const cap = document.getElementById('fl-caption'); if (cap) cap.value = F.caption(it, S.set);
    } catch (e) { console.error(e); box.innerHTML = `<p class="merah kecil">Pratinjau gagal: ${esc(e.message || e)}</p>`; }
  };
  HAL.flyer_setelah = async (r) => { if (r.id) await gambarPratinjau(); else await gambarMini(); };
  // gambar ulang saat mengetik (setelah nilai disimpan oleh pengikat umum)
  let tunda = null;
  const ulang = (e) => { if (!S.rute || S.rute.hal !== 'flyer' || !S.rute.id) return; const el = e.target; if (!el || !el.dataset || !String(el.dataset.ikat || '').startsWith('set:flyer.')) return; clearTimeout(tunda); tunda = setTimeout(gambarPratinjau, 450); };
  document.addEventListener('input', ulang); document.addEventListener('change', ulang);

  // ---------------- aksi ----------------
  AKSI['flyer-baru'] = async (el) => { const it = F.bawaan(el.dataset.jenis, el.dataset.versi); daftar().unshift(it); await simpan(); U.ke('#/flyer/' + encodeURIComponent(it.id)); };
  AKSI['flyer-duplikat'] = async (el) => { const a = F.cari(S.set, el.dataset.id); if (!a) return; const b = JSON.parse(JSON.stringify(a)); b.id = PB.id('fl'); b.nama = (a.nama || a.judul || 'Flyer') + ' (salinan)'; b.web = false; b.slug = ''; b.dibuat = new Date().toISOString(); daftar().splice(idx(a.id) + 1, 0, b); await simpan(); U.renderTetap(); };
  AKSI['flyer-hapus'] = async (el) => { const i = idx(el.dataset.id); if (i < 0) return; const it = daftar()[i]; if (!U.konfirmasi(`Hapus flyer "${F.namaTampil(it)}"?${it.web ? ' Flyer ini juga hilang dari Kabar Terbaru setelah website diterbitkan lagi.' : ''}`)) return; daftar().splice(i, 1); await simpan(); U.renderTetap(); };
  AKSI['flyer-web'] = async (el) => {
    const it = F.cari(S.set, el.dataset.id); if (!it) return; it.web = !it.web;
    if (it.web) { if (!it.slug) it.slug = F.slug(it); if (F.adaIsbn(it)) U.toast('Teks flyer ini menyebut ISBN, jadi tidak akan tampil di website sampai kata itu dihapus.', 'peringatan'); else U.toast('Flyer akan tampil di Kabar Terbaru setelah Bapak menekan Terbitkan website.', 'ok'); }
    await simpan(); U.renderTetap();
  };
  AKSI['flyer-uk'] = async (el) => { S.tmp = S.tmp || {}; S.tmp.flyer_uk = el.dataset.uk; U.renderTetap(); };
  AKSI['flyer-paket-sendiri'] = async (el) => { const it = F.cari(S.set, el.dataset.id); if (!it) return; it.paket = F.paketDipilih(it, S.set).map((x) => x.id); if (!it.paket.length) { U.toast('Belum ada layanan yang menyala di Layanan Penerbitan.', 'peringatan'); return; } await simpan(); U.renderTetap(); };
  AKSI['flyer-paket-otomatis'] = async (el) => { const it = F.cari(S.set, el.dataset.id); if (!it) return; it.paket = []; await simpan(); U.renderTetap(); };
  AKSI['flyer-paket'] = async (el) => {
    const it = F.cari(S.set, el.dataset.id); if (!it) return; const id = el.dataset.paket; const a = (it.paket || []).slice(); const j = a.indexOf(id);
    if (j >= 0) { if (a.length === 1) { U.toast('Sisakan minimal satu paket.', 'peringatan'); return; } a.splice(j, 1); } else { if (a.length >= 4) { U.toast('Maksimal 4 paket agar flyer tetap lega.', 'peringatan'); return; } a.push(id); }
    const urut = F.layananTersedia(S.set).map((x) => x.id); it.paket = a.sort((x, y) => urut.indexOf(x) - urut.indexOf(y)); await simpan(); U.renderTetap();
  };
  AKSI['flyer-gambar-hapus'] = async (el) => { const it = F.cari(S.set, el.dataset.id); if (!it) return; it.gambar = ''; await simpan(); U.renderTetap(); };
  UNGGAH['flyer-gambar'] = async (f, el) => {
    const it = F.cari(S.set, el.dataset.id); if (!it) return; if (!/^image\//.test(f.type)) { U.toast('Pilih berkas gambar (JPG atau PNG).', 'peringatan'); return; }
    await U.sibuk('Memproses gambar…', async () => { it.gambar = await U.gambarKecil(await U.bacaBerkasData(f), 1600, 0.88); await simpan(); }); U.renderTetap();
  };
  AKSI['flyer-caption'] = async (el) => { const it = F.cari(S.set, el.dataset.id); if (it) await U.salinTeks(F.caption(it, S.set)); };
  AKSI['flyer-unduh'] = async (el) => {
    const it = F.cari(S.set, el.dataset.id); if (!it) return; const uk = el.dataset.uk; const nm = F.namaBerkas(it);
    if (F.adaIsbn(it)) U.toast('Catatan: teks flyer ini menyebut ISBN. Sebaiknya kata itu dihapus sebelum dibagikan.', 'peringatan');
    await U.sibuk('Menyiapkan flyer…', async () => {
      if (uk === 'zip') U.unduh(await F.zip(it, S.set), `flyer-${nm}.zip`);
      else if (uk === 'a4') U.unduh(await F.pdf(it, S.set), `${nm}-a4.pdf`);
      else U.unduh(await F.jpg(it, S.set, uk), `${nm}-${uk}.jpg`);
    });
  };
})(window);
