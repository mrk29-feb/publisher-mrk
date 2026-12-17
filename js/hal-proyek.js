/* ==========================================================================
   PUBLISHER STUDIO MRK: HALAMAN PROYEK (alur satu buku)
   Tab: Ringkasan · Naskah · Editorial · Pemeriksaan · Layout & Ekspor ·
        Sampul · Promosi · ISBN & Terbit · Dokumen · Keuangan
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const S = root.PBS; const U = root.PBU; const HAL = root.PBHal; const AKSI = root.PBAksi; const UNGGAH = root.PBUnggah;
  const DX = root.PBDocx; const T = root.PBTata; const SP = root.PBSampul; const DK = root.PBDokumen; const BS = root.PBBisnis;
  const HP = {}; root.PBHalProyek = HP;
  const esc = U.esc;
  const TABS = [['ringkasan', 'Ringkasan'], ['naskah', 'Naskah'], ['editorial', 'Editorial'], ['periksa', 'Pemeriksaan'], ['layout', 'Layout & Ekspor'], ['sampul', 'Sampul'], ['promosi', 'Promosi'], ['isbn', 'ISBN & Terbit'], ['dokumen', 'Dokumen'], ['berkas', 'Berkas'], ['keuangan', 'Keuangan']];
  const TAB_TAHAP = { masuk: 'naskah', template: 'naskah', penilaian: 'editorial', penyuntingan: 'editorial', proofreading: 'periksa', layout: 'layout', sampul: 'sampul', persetujuan: 'editorial', isbn: 'isbn', terbit: 'isbn', pascaterbit: 'isbn' };
  const opsiJenis = () => Object.entries(D.JENIS_BUKU).map(([k, v]) => ({ v: k, t: `${v.nama} (lini ${U.lini(v.lini).nama})` }));
  const teks = DX.teks;

  // ---------------- daftar proyek ----------------
  HAL.proyek = async (r) => {
    if (r.id) return detail(r);
    S.pk = null; const f = S.tmp && S.tmp.filter_proyek || 'aktif';
    const daftar = S.proyek.filter((p) => f === 'semua' || p.status === f).sort((a, b) => (b.diubah || '').localeCompare(a.diubah || ''));
    const kamus = U.kamus(); const antre = S.proyek.filter(PB.antreMasuk).sort((a, b) => (a.masuk.tanggal || '').localeCompare(b.masuk.tanggal || ''));
    const panelAntre = antre.length ? `<div class="panel sorot"><h2>Antrean naskah masuk (${antre.length})</h2><table class="tabel kecil"><tr><th>Judul</th><th>Penulis</th><th>Masuk</th><th>Status</th></tr>${antre.map((p) => `<tr class="klik" data-aksi="nav" data-ke="#/proyek/${p.id}/ringkasan"><td><b>${esc(p.judul || '(tanpa judul)')}</b></td><td>${esc(PB.bylineSampul(p, kamus) || '-')}</td><td>${PB.tanggalID(p.masuk.tanggal)}${p.masuk.tanggal ? ` <span class="kecil">(${PB.selisihHari(p.masuk.tanggal, PB.hariIni())} hari)</span>` : ''}</td><td>${esc(PB.namaStatusMasuk(p.masuk.status))}</td></tr>`).join('')}</table></div>` : '';
    return `${panelAntre}<div class="baris" style="align-items:center"><h1 style="flex:1">Proyek buku</h1><select data-ikat="tmp:filter_proyek" data-render="1" style="max-width:200px">${[['aktif', 'Aktif'], ['terbit', 'Terbit'], ['ditunda', 'Ditunda'], ['ditolak', 'Ditolak'], ['arsip', 'Arsip'], ['semua', 'Semua']].map(([v, t]) => `<option value="${v}"${f === v ? ' selected' : ''}>${t}</option>`).join('')}</select><button data-aksi="ide-br" title="Cari ide buku bunga rampai (book chapter) dengan Gemini">💡 Ide bunga rampai</button><button class="utama" data-aksi="proyek-baru">+ Proyek baru</button><button data-aksi="naskah-wa">📱 Naskah dari WhatsApp</button></div>
      ${daftar.length ? daftar.map((p) => { const t = PB.tahapAktif(p); const sampul = p.sampul && (p.sampul.mini || p.sampul.jadi); return `<div class="kartu klik" data-aksi="nav" data-ke="#/proyek/${p.id}/ringkasan"><div class="ringkas-kartu">${sampul ? `<img class="mini-sampul sangat" src="${sampul}" alt="">` : ''}<div style="flex:1"><div class="kartu-judul">${esc(p.judul || '(tanpa judul)')}</div><div class="kecil">${esc(PB.jenis(p).nama)} · ${esc(PB.bylineSampul(p, kamus) || 'penulis belum diisi')} · ${D.STATUS_PROYEK[p.status] || p.status}</div><div class="kecil">Tahap kini: <b>${t ? t.nama : 'semua tahap selesai'}</b> · ${PB.kemajuan(p)}%</div>${U.batang(PB.kemajuan(p), 100)}</div></div></div>`; }).join('') : '<p class="kosong">Belum ada proyek di kategori ini.</p>'}`;
  };
  // naskah yang dikirim penulis lewat WhatsApp: satu formulir → proyek di antrean naskah masuk + naskah terbaca
  AKSI['naskah-wa'] = () => {
    const ly = (S.set.layanan || { items: [] }).items;
    U.modal('Naskah dari WhatsApp', `<form data-kirim="naskah-wa-simpan"><p class="kecil">Untuk naskah yang dikirim penulis lewat WhatsApp. Proyek masuk antrean naskah masuk, sama seperti kiriman formulir.</p>
      <label>Berkas naskah (.docx)<input type="file" accept=".docx" name="berkas" required></label>
      <label>Judul naskah <span class="kecil">kosong = diambil dari naskah</span><input name="judul"></label>
      <div class="grid2"><label>Nama penulis lengkap dengan gelar<input name="nama" required placeholder="Dr. Nama Penulis, S.E., M.M."></label><label>Nomor WhatsApp<input name="wa" required placeholder="0812..."></label>
      <label>Email (opsional)<input name="email" type="email"></label><label>Institusi/afiliasi (opsional)<input name="afiliasi"></label></div>
      <div class="grid2"><label>Jenis buku<select name="jenis">${opsiJenis().map((o) => `<option value="${o.v}">${esc(o.t)}</option>`).join('')}</select></label><label>Layanan yang dipilih (opsional)<select name="layanan"><option value="">— belum —</option>${ly.map((x) => `<option value="${x.id}">${esc(x.nama)}</option>`).join('')}</select></label></div>
      <div class="aksi"><button class="utama" type="submit">Buat proyek & baca naskah</button></div></form>`, { lebar: true });
  };
  AKSI['naskah-wa-simpan'] = async (f) => {
    const d = U.dataForm(f); const berkas = f.querySelector('input[name=berkas]').files[0]; if (!berkas) return U.toast('Pilih berkas .docx.', 'peringatan');
    const u = U.uraiNama(d.nama); const wa = PB.nomorWa(d.wa); let o = S.penulis.find((x) => (wa && PB.nomorWa(x.wa) === wa) || (d.email && (x.email || '').toLowerCase() === d.email.toLowerCase()) || x.nama.trim().toLowerCase() === u.nama.trim().toLowerCase());
    if (!o) { o = PB.penulisBaru(Object.assign(u, { wa: d.wa, email: d.email || '', afiliasi: d.afiliasi || '' })); S.penulis.push(o); } else ['wa', 'email', 'afiliasi'].forEach((k) => { if (!o[k] && d[k]) o[k] = d[k]; });
    await U.simpan('penulis', o, true);
    const p = PB.proyekBaru({ judul: (d.judul || '').trim(), jenis: d.jenis }); p.penulis = [{ penulis_id: o.id, peran: PB.bookChapter(p) ? 'editor' : 'penulis', porsi: '' }];
    if (d.layanan) p.layanan = Object.assign({}, p.layanan, { id: d.layanan });
    p.masuk = { status: 'masuk', tanggal: PB.hariIni(), catatan: '', riwayat: [{ status: 'masuk', tanggal: PB.hariIni() }], sumber: 'whatsapp' };
    p.catatan.push({ tanggal: PB.hariIni(), teks: `Masuk lewat WhatsApp (${d.wa}): ${berkas.name}.` }); PB.setTahap(p, 'masuk', 'proses');
    S.proyek.push(p); await U.simpanProyek(p, true); U.tutupModal(); S.pk = p; await UNGGAH.naskah(berkas); U.ke(`#/proyek/${p.id}/naskah`);
  };
  AKSI['proyek-baru'] = () => {
    U.modal('Proyek buku baru', `<form data-kirim="simpan-proyek-baru">
      <label>Judul buku<input name="judul" required></label><label>Anak judul (opsional)<input name="subjudul"></label>
      <div class="grid2"><label>Jenis buku<select name="jenis">${opsiJenis().map((o) => `<option value="${o.v}">${esc(o.t)}</option>`).join('')}</select></label>
      <label>Bidang (akademik) / genre (novel)<select name="bidang">${D.BIDANG.map((b) => `<option value="b:${b.id}">${esc(b.nama)}</option>`).join('')}${D.GENRE_NOVEL.map((g) => `<option value="g:${g.id}">Novel: ${esc(g.nama)}</option>`).join('')}</select></label></div>
      <label>Penulis (buku tunggal) atau editor (book chapter)<select name="penulis" multiple size="5">${U.opsiPenulis([])}</select><span class="kecil">Tahan Ctrl/⌘ untuk memilih lebih dari satu.</span></label>
      <label>Atau ketik penulis baru, satu nama per baris<textarea name="penulis_baru" rows="2" placeholder="Dr. Nama Penulis, S.E., M.M."></textarea></label>
      <label class="cek"><input type="checkbox" name="antre" checked><span>Masukkan ke antrean naskah masuk<br><span class="kecil">Naskah dinilai dulu. Kontrak dan invoice dibuat setelah naskah diterima.</span></span></label>
      <label>Model biaya<select name="model"><option value="berbayar">Berbayar (penulis membayar paket)</option><option value="tanpa_royalti">Berbayar tanpa royalti (penjualan untuk penerbit)</option><option value="kurasi">Kurasi (tanpa biaya, bagi hasil royalti)</option><option value="gratis">Gratis (layanan dibebaskan, mis. promosi)</option></select></label>
      <div class="aksi"><button class="utama" type="submit">Buat proyek</button></div></form>`);
  };
  // "Dr. Nama, S.E., M.M." → gelar depan, nama, gelar belakang
  U.uraiNama = (t) => { t = String(t || '').trim(); let depan = ''; const m = t.match(/^((?:(?:Prof|Dr|Drs|Dra|Ir|H|Hj|apt)\.?\s+)+)/i); if (m) { depan = m[1].trim(); t = t.slice(m[1].length); } const k = t.indexOf(','); return { gelar_depan: depan, nama: (k > 0 ? t.slice(0, k) : t).trim(), gelar_belakang: k > 0 ? t.slice(k + 1).trim() : '' }; };
  AKSI['simpan-proyek-baru'] = async (f) => {
    const d = U.dataForm(f); const [jb, nilai] = String(d.bidang).split(':');
    const p = PB.proyekBaru({ judul: d.judul.trim(), subjudul: (d.subjudul || '').trim(), jenis: d.jenis });
    if (jb === 'b') p.bidang = nilai; else p.genre = nilai; p.keu.model = d.model;
    const ids = [].concat(d.penulis || []).filter(Boolean);
    for (const baris of String(d.penulis_baru || '').split('\n').map((x) => x.trim()).filter(Boolean)) { const o = PB.penulisBaru(U.uraiNama(baris)); S.penulis.push(o); await U.simpan('penulis', o, true); ids.push(o.id); }
    p.penulis = ids.map((id) => ({ penulis_id: id, peran: PB.bookChapter(p) ? 'editor' : 'penulis', porsi: '' }));
    if (d.antre) p.masuk = { status: 'masuk', tanggal: PB.hariIni(), catatan: '', riwayat: [{ status: 'masuk', tanggal: PB.hariIni() }] };
    PB.setTahap(p, 'masuk', 'proses'); S.proyek.push(p); await U.simpanProyek(p, true); U.tutupModal(); U.toast('Proyek dibuat.', 'ok'); U.ke(`#/proyek/${p.id}/naskah`);
  };

  // ---------------- kerangka detail ----------------
  const detail = async (r) => {
    const p = U.proyek(r.id); if (!p) return '<p class="kosong">Proyek tidak ditemukan.</p>';
    S.pk = p; const tab = r.tab || 'ringkasan'; const t = PB.tahapAktif(p); const A = root.PBAlur;
    if (A && !p.kunci_biblio && (p.tahapan.persetujuan || {}).status === 'selesai') { A.kunciBiblio(p); await U.simpanProyek(p); }
    const tenggat = PB.tenggat(p, S.set);
    const kepala = `<div class="baris" style="align-items:flex-start"><div style="flex:3"><div class="kecil"><a href="#/proyek">← Semua proyek</a></div><h1 style="margin-bottom:0">${esc(p.judul || '(tanpa judul)')}</h1><div class="kecil">${esc(PB.jenis(p).nama)} · lini ${esc(U.lini(p.lini).nama)} · ${esc(PB.bylineSampul(p, U.kamus()) || 'penulis belum diisi')}</div></div>
      <div style="flex:1;max-width:220px">${U.f.pilih('Status proyek', 'pp:status', p.status, Object.entries(D.STATUS_PROYEK).map(([v, t2]) => ({ v, t: t2 })))}</div></div>
      <div class="stepper">${D.TAHAPAN.map((x) => { const st = (p.tahapan[x.id] || {}).status || 'belum'; return `<span class="langkah ${st}${t && t.id === x.id ? ' kini' : ''}" data-aksi="tahap" data-tahap="${x.id}" title="${esc(x.ringkas)}">${esc(x.nama)}</span>`; }).join('')}</div>
      ${tenggat.map((x) => `<div class="info ${x.sisa < 0 || (x.keras && x.sisa <= 3) ? 'merah' : x.sisa <= 3 ? 'kuning' : ''}">⏰ ${esc(x.teks)} ${x.sisa < 0 ? `<b>(lewat ${-x.sisa} ${x.satuan || 'hari'})</b>` : `<b>(${x.sisa} ${x.satuan || 'hari'} lagi)</b>`}</div>`).join('')}
      ${A ? A.bannerBiblio(p) : ''}${A && t ? (() => { const b = A.butuh(p, t.id); const k = b.filter((x) => !x.ok && x.wajib).length; return `<details class="tahap-ringkas"${S.tmp && S.tmp.tahap_buka ? ' open' : ''}><summary data-aksi="tahap-ringkas-buka">Tahap sekarang: <b>${esc(t.nama)}</b> · ${k ? `<span class="merah">${k} persyaratan belum lengkap</span>` : '<span class="hijau">persyaratan lengkap</span>'} <span class="kecil redup">(klik untuk rincian)</span></summary>${A.panelTahap(p, t.id)}<div class="aksi">${tombolTahap(p, t.id)}</div></details>`; })() : ''}
      <div class="tabs">${TABS.map(([k, n]) => `<button class="tab${tab === k ? ' aktif' : ''}" data-aksi="nav" data-ke="#/proyek/${p.id}/${k}">${n}</button>`).join('')}</div>`;
    const fn = TAB_FN[tab] || TAB_FN.ringkasan;
    return kepala + await fn(p);
  };
  HAL.proyek_setelah = async (r) => { if (!r.id || !S.pk) return; if (r.tab === 'sampul') await pratinjauSampul(S.pk); };
  AKSI.tahap = (el) => {
    const p = S.pk; const id = el.dataset.tahap; const x = D.TAHAPAN.find((t) => t.id === id); const st = p.tahapan[id] || {};
    U.modal(x.nama, `<p class="kecil">${esc(x.ringkas)}</p>${root.PBAlur ? root.PBAlur.panelTahap(p, id, { judul: 'Persyaratan tahap' }) : ''}<form data-kirim="simpan-tahap" data-tahap="${id}">
      <label>Status<select name="status">${Object.entries(D.STATUS_TAHAP).map(([v, t]) => `<option value="${v}"${st.status === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Catatan<textarea name="catatan" rows="3">${esc(st.catatan || '')}</textarea></label>
      <div class="aksi"><button class="utama" type="submit">Simpan</button><button type="button" data-aksi="nav" data-ke="#/proyek/${p.id}/${TAB_TAHAP[id]}">Buka tab terkait</button></div></form>`);
  };
  // gerbang wajib sebelum tahap ditandai selesai; efek otomatis sesudahnya (invoice setelah Layout, kunci data bibliografis setelah Persetujuan)
  const bolehTahap = (p, id, status) => { if (status !== 'selesai' || !root.PBAlur) return true; const g = root.PBAlur.gerbangTahap(p, id).filter((x) => !x.ok); if (!g.length) return true; U.modal('Belum bisa ditandai selesai', `<p>Tahap ini dijaga gerbang wajib. Yang masih kurang:</p><ul>${g.map((x) => `<li class="merah">✗ ${esc(x.teks)}</li>`).join('')}</ul><div class="aksi"><button class="utama" data-aksi="tutup-modal">Mengerti</button></div>`); return false; };
  HP.setelahTahap = async (p, id, status) => {
    if (status !== 'selesai') return;
    if (id === 'layout' && root.PBHalBisnis) { const r = await root.PBHalBisnis.invoiceOtomatis(p); if (r.dibuat.length) U.toast(`Invoice ${r.dibuat.map((x) => x.nomor).join(', ')} dibuat otomatis dari layanan proyek. Kirim lewat pesan WhatsApp "Kirim invoice".`, 'ok'); else if (r.alasan && !/sudah ada|kurasi/.test(r.alasan)) U.toast('Invoice belum dibuat otomatis: ' + r.alasan + '.', 'peringatan'); }
    if (id === 'persetujuan' && root.PBAlur) { root.PBAlur.kunciBiblio(p); await U.simpanProyek(p, true); }
  };
  AKSI['tahap-ringkas-buka'] = (el) => { S.tmp = S.tmp || {}; const d = el.closest('details'); if (!d) return; d.open = !d.open; S.tmp.tahap_buka = d.open; };
  AKSI['simpan-tahap'] = async (f) => { const d = U.dataForm(f); if (!bolehTahap(S.pk, f.dataset.tahap, d.status)) return; PB.setTahap(S.pk, f.dataset.tahap, d.status, d.catatan); await U.simpanProyek(S.pk, true); await HP.setelahTahap(S.pk, f.dataset.tahap, d.status); U.tutupModal(); U.renderTetap(); };
  AKSI['set-tahap'] = async (el) => { if (!bolehTahap(S.pk, el.dataset.tahap, el.dataset.status)) return; PB.setTahap(S.pk, el.dataset.tahap, el.dataset.status); await U.simpanProyek(S.pk, true); await HP.setelahTahap(S.pk, el.dataset.tahap, el.dataset.status); U.toast(`Tahap "${D.TAHAPAN.find((t) => t.id === el.dataset.tahap).nama}": ${D.STATUS_TAHAP[el.dataset.status]}.`, 'ok'); U.renderTetap(); };
  const tombolTahap = (p, id) => { const st = (p.tahapan[id] || {}).status; const nama = D.TAHAPAN.find((t) => t.id === id).nama; return st === 'selesai' ? `<span class="badge b-selesai">✓ ${esc(nama)} selesai</span> <button class="kecil" data-aksi="set-tahap" data-tahap="${id}" data-status="proses">Buka lagi</button>` : `<button class="kecil emas" data-aksi="set-tahap" data-tahap="${id}" data-status="selesai">Tandai "${esc(nama)}" selesai</button>${st !== 'lewati' ? ` <button class="kecil" data-aksi="set-tahap" data-tahap="${id}" data-status="lewati">Lewati</button>` : ''}`; };

  // ---------------- TAB: Ringkasan ----------------
  const TAB_FN = {}; let HP_kataGanti = null;
  const panelMasuk = (p) => {
    if (!p.masuk) return '';
    const m = p.masuk; const selesai = ['diterima', 'ditolak'].includes(m.status);
    if (selesai) return `<div class="info ${m.status === 'diterima' ? 'hijau' : ''}">Naskah masuk ${PB.tanggalID(m.tanggal)} · ${esc(PB.namaStatusMasuk(m.status))}${m.diputuskan ? ' pada ' + PB.tanggalID(m.diputuskan) : ''}.${m.status === 'diterima' ? ' Lanjutkan ke perjanjian (tab Dokumen) dan invoice (tab Keuangan).' : ''} <button class="kecil" data-aksi="masuk-status" data-status="penilaian">Buka lagi</button></div>`;
    return `<div class="panel sorot"><h2>Naskah masuk</h2><p class="kecil">Masuk ${PB.tanggalID(m.tanggal)}. Nilai dulu di tab <a href="#/proyek/${p.id}/editorial">Editorial</a>; kontrak dan invoice dibuat setelah naskah diterima.</p>
      <div class="baris" style="flex-wrap:wrap;gap:6px">${PB.STATUS_MASUK.map((x) => `<button class="kecil${x.id === m.status ? ' utama' : ''}${x.id === 'ditolak' ? ' bahaya' : ''}" data-aksi="masuk-status" data-status="${x.id}">${esc(x.nama)}</button>`).join('')}</div>
      ${U.f.area('Catatan untuk penulis / internal', 'pp:masuk.catatan', m.catatan, { baris: 2 })}
      ${(m.riwayat || []).length > 1 ? `<p class="kecil">Riwayat: ${m.riwayat.map((r) => `${esc(PB.namaStatusMasuk(r.status))} (${PB.tanggalID(r.tanggal)})`).join(' → ')}</p>` : ''}</div>`;
  };
  // v1.22: isian Google Form kirim naskah (kolom yang tidak dipetakan ke data proyek: asal karya, sumber pendanaan, status penulisan, dll.)
  const panelFormulir = HP.panelFormulir = (p) => {
    const f = p.formulir; if (!f || !(f.isian && f.isian.length || f.nama_pena || f.halaman || f.bidang_teks || f.genre_teks || (f.pendamping || []).length)) return '';
    const baris = [];
    if ((f.pendamping || []).length) baris.push(['Penulis pendamping', f.pendamping.join('; ')]);
    if (f.nama_pena) baris.push(['Nama pena', f.nama_pena]);
    if (f.bidang_teks) baris.push(['Bidang ilmu (isian)', f.bidang_teks]);
    if (f.genre_teks) baris.push(['Genre (isian)', f.genre_teks]);
    if (f.halaman) baris.push(['Perkiraan jumlah halaman', String(f.halaman)]);
    (f.isian || []).forEach(([k, v]) => baris.push([k, v]));
    return `<details class="panel"><summary><b>Isian formulir kirim naskah</b> <span class="kecil">(${baris.length} kolom${f.waktu ? ', dikirim ' + esc(f.waktu) : ''})</span></summary>
      <table class="tabel">${baris.map(([k, v]) => `<tr><td style="width:34%">${esc(k)}</td><td>${/^https?:\/\//.test(v) ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v)}</td></tr>`).join('')}</table>
      <p class="kecil">Disimpan apa adanya dari formulir. Data buku dan penulis di bawah bisa diubah tanpa memengaruhi isian ini.</p></details>`;
  };
  AKSI['masuk-status'] = async (el) => {
    const p = S.pk; const st = el.dataset.status; p.masuk = p.masuk || { tanggal: PB.hariIni(), catatan: '', riwayat: [] };
    if (st === 'ditolak' && !U.konfirmasi('Tandai naskah ditolak? Status proyek juga diubah menjadi Ditolak.')) return;
    p.masuk.status = st; p.masuk.riwayat = (p.masuk.riwayat || []).concat([{ status: st, tanggal: PB.hariIni() }]);
    if (['diterima', 'ditolak'].includes(st)) p.masuk.diputuskan = PB.hariIni(); else delete p.masuk.diputuskan;
    if (st === 'ditolak') p.status = 'ditolak'; if (st === 'diterima' && p.status === 'ditolak') p.status = 'aktif';
    if (st === 'penilaian' && (p.tahapan.penilaian || {}).status === 'belum') PB.setTahap(p, 'penilaian', 'proses');
    if (st === 'diterima') { PB.setTahap(p, 'penilaian', 'selesai'); if (!p.penilaian.keputusan) p.penilaian.keputusan = 'terima'; }
    await U.simpanProyek(p, true); U.toast('Status naskah masuk: ' + PB.namaStatusMasuk(st) + '.', 'ok'); U.renderTetap();
  };
  HP.peringatanMasuk = (p) => (PB.antreMasuk(p) ? `<div class="info kuning">Naskah ini masih di antrean naskah masuk (${esc(PB.namaStatusMasuk(p.masuk.status))}). Biasanya perjanjian dan invoice dibuat setelah naskah diterima.</div>` : '');
  // model gratis: alasan dicatat di invoice (potongan 100%) dan di laporan "Nilai layanan gratis"
  const panelGratis = (p) => {
    const invBayar = S.keu.filter((x) => x.jenis === 'invoice' && x.proyek_id === p.id && !x.batal && x.jenis_dok !== 'penawaran' && !BS.gratis(x) && BS.terbayar(x, S.keu) <= 0);
    return `<div class="grid2">${U.f.pilih('Alasan gratis', 'pp:keu.alasan_gratis', p.keu.alasan_gratis || 'promosi', [{ v: 'promosi', t: 'Promosi' }, { v: 'karya_sendiri', t: 'Karya sendiri penerbit' }, { v: 'kerja_sama', t: 'Kerja sama' }, { v: 'lainnya', t: 'Lainnya' }], { render: true })}${(p.keu.alasan_gratis || 'promosi') === 'lainnya' ? U.f.teks('Tulis alasannya', 'pp:keu.alasan_gratis_lain', p.keu.alasan_gratis_lain || '') : '<span></span>'}</div>
      <p class="kecil">Invoice tetap memuat harga normal dengan potongan 100%, total Rp0, otomatis lunas, dan tidak menghambat alur kerja. Laporan keuangan tidak mencatatnya sebagai pendapatan; nilainya muncul di tabel "Nilai layanan gratis". Biaya buku tetap dicatat seperti biasa. Royalti mengikuti angka di sebelah.</p>
      ${invBayar.length ? `<div class="info kuning">${invBayar.length} invoice proyek ini masih bertagihan (dibuat sebelum model diubah ke Gratis). <button class="kecil" data-aksi="inv-gratiskan" data-proyek="${p.id}">Jadikan invoice gratis</button></div>` : ''}`;
  };
  // ---------------- layanan & promo per proyek ----------------
  const panelLayanan = HP.panelLayanan = (p) => {
    const LY = root.PBLayanan; const ly = S.set.layanan; if (!LY || !ly) return '';
    const it = BS.layananProyek(p, S.set); const pl = p.layanan || {}; const st = LY.statusPromo(ly.promo);
    const opsi = ly.items.filter((x) => (!x.tambahan || x.id === pl.id) && (!x.lini || x.lini === p.lini || x.id === pl.id)).sort((a, b) => Number(b.aktif) - Number(a.aktif));
    const pn = LY.tambahanTemplate && LY.tambahanTemplate(S.set);
    const panelPn = pn && it && !it.tambahan && !PB.bookChapter(p) ? `<label class="cek"><input type="checkbox" data-aksi-ubah="layanan-penyesuaian"${pl.penyesuaian ? ' checked' : ''}><span>Naskah di luar template: tambah <b>${esc(pn.nama)}</b> (${PB.rupiah(pn.harga)}) ke invoice<br><span class="kecil">Tidak ikut potongan promo. Centang bila naskah penulis tidak memakai template.</span></span></label>${pl.penyesuaian ? `<label class="cek" style="margin-left:24px"><input type="checkbox" data-aksi-ubah="layanan-penyesuaian-gratis"${pl.penyesuaian_gratis ? ' checked' : ''}><span>Gratiskan untuk proyek ini (mis. selama ${esc(ly.promo.nama || 'promo')})<br><span class="kecil">Baris tetap tampil di invoice dengan harga normal, lalu dipotong 100%.</span></span></label>` : ''}` : '';
    const lebih = it && !it.tambahan && !PB.bookChapter(p) && Number(it.hal_termasuk) > 0 && Number(it.tambah_harga) > 0;
    const panelHal = lebih ? `<label class="cek"><input type="checkbox" data-aksi-ubah="layanan-hal-gratis"${pl.tambahan_hal_gratis ? ' checked' : ''}><span>Gratiskan kelebihan halaman untuk proyek ini (di atas ${Number(it.hal_termasuk)} halaman, ${PB.rupiah(it.tambah_harga)} per ${Number(it.tambah_blok) || 50} halaman)<br><span class="kecil">Baris tambahan halaman tetap tampil di invoice dengan harga normal, lalu dipotong 100%. Proyek lain tetap membayar seperti biasa.</span></span></label>${pl.tambahan_hal_gratis ? `<label style="margin-left:24px">Keterangan potongan di invoice<input type="text" data-aksi-ubah="layanan-hal-alasan" value="${esc(pl.tambahan_hal_alasan || 'Promo klien pertama')}"></label>` : ''}` : '';
    const u = it ? BS.usulanLayanan(p, S.set, PB.bookChapter(p) ? { bab: { judul: '(per bab)' } } : {}) : null; const total = u ? BS.total({ baris: u.baris, diskon: u.diskon }) : 0;
    const bisaPromo = it && it.promo !== false && (pl.promo || st.tampil);
    return `<div class="panel${!['kurasi', 'gratis'].includes(p.keu.model) && !it ? ' peringatan' : ''}"><h2>Layanan yang dipilih</h2>${p.keu.model === 'kurasi' ? '<p class="kecil">Model kurasi: penulis tidak membayar, jadi tidak ada invoice.</p>' : p.keu.model === 'gratis' ? `<p class="kecil">Model gratis (${esc(DK.labelGratis(p.keu))}): invoice tetap dibuat dengan harga normal lalu dipotong 100%, total Rp0, dan otomatis lunas.</p>` : ''}
      <label>Layanan<select data-aksi-ubah="layanan-proyek">${['<option value="">— pilih layanan —</option>'].concat(opsi.map((x) => `<option value="${x.id}"${x.id === pl.id ? ' selected' : ''}>${esc(x.nama)} · ${PB.rupiah(x.harga)}/${esc(x.satuan || 'judul')}${x.aktif ? '' : ' (tidak tampil di website)'}</option>`)).join('')}</select></label>
      ${bisaPromo ? `<label class="cek"><input type="checkbox" data-aksi-ubah="layanan-promo"${pl.promo ? ' checked' : ''}><span>Ikut promo: <b>${esc(pl.promo ? (pl.promo_nama || ly.promo.nama) : ly.promo.nama)}</b> (${pl.promo ? pl.promo_persen : st.persen}%)${pl.promo ? ` · harga dikunci ${PB.tanggalID(pl.promo_tanggal)}` : st.sisa != null ? ` · sisa kuota ${st.sisa}` : ''}</span></label>` : it && it.promo !== false && !st.tampil ? `<p class="kecil redup">Promo tidak tersedia: ${esc(st.alasan)}.</p>` : ''}
      ${panelPn}${panelHal}${u ? `<p class="kecil">Perkiraan tagihan${PB.bookChapter(p) ? ' per bab' : ''}: <b>${PB.rupiah(total)}</b>${u.diskon ? ` (setelah potongan ${PB.rupiah(u.diskon)})` : ''}${!PB.bookChapter(p) ? ((hn) => (hn.hal ? ` · naskah <b>${hn.hal} halaman</b> (${esc(hn.label)})` : ' · jumlah halaman dihitung setelah naskah diunggah'))(BS.halamanNaskah(p)) : ''}. Invoice dibuat otomatis saat tahap Layout selesai.</p>` : ''}</div>`;
  };
  document.addEventListener('change', async (e) => {
    const el = e.target; if (!el || !el.dataset || !S.pk) return; const p = S.pk; const LY = root.PBLayanan; const ly = S.set.layanan;
    if (el.dataset.aksiUbah === 'layanan-proyek') { if (p.layanan && p.layanan.promo && el.value !== p.layanan.id) { const it = ly.items.find((x) => x.id === el.value); if (!it || it.promo === false) { ly.promo.terpakai = Math.max(0, (Number(ly.promo.terpakai) || 0) - 1); p.layanan.promo = false; await U.simpanSet('layanan'); } } p.layanan = Object.assign({}, p.layanan || {}, { id: el.value }); await U.simpanProyek(p, true); U.renderTetap(); }
    if (el.dataset.aksiUbah === 'layanan-penyesuaian' || el.dataset.aksiUbah === 'layanan-penyesuaian-gratis') {
      const pl = p.layanan || (p.layanan = {}); if (el.dataset.aksiUbah === 'layanan-penyesuaian') { pl.penyesuaian = el.checked; if (!el.checked) delete pl.penyesuaian_gratis; } else { pl.penyesuaian_gratis = el.checked; if (el.checked && ly.promo && ly.promo.nama) pl.penyesuaian_alasan = ly.promo.nama; else delete pl.penyesuaian_alasan; }
      await U.simpanProyek(p, true); const ada = S.keu && S.keu.some((x) => x.jenis === 'invoice' && x.proyek_id === p.id && !x.batal && x.jenis_dok !== 'penawaran');
      U.toast(ada ? 'Disimpan. Invoice proyek ini sudah ada; tambahkan baris Penyesuaian Naskah lewat invoice baru atau buat ulang invoicenya.' : 'Disimpan. Ikut masuk invoice yang dibuat otomatis saat tahap Layout selesai.', ada ? 'peringatan' : 'ok'); U.renderTetap();
    }
    if (el.dataset.aksiUbah === 'layanan-hal-gratis' || el.dataset.aksiUbah === 'layanan-hal-alasan') {
      const pl = p.layanan || (p.layanan = {});
      if (el.dataset.aksiUbah === 'layanan-hal-gratis') { pl.tambahan_hal_gratis = el.checked; if (el.checked) pl.tambahan_hal_alasan = pl.tambahan_hal_alasan || 'Promo klien pertama'; else delete pl.tambahan_hal_alasan; }
      else pl.tambahan_hal_alasan = el.value.trim() || 'Promo klien pertama';
      await U.simpanProyek(p, true);
      const HBs = root.PBHalBisnis; const diperbarui = HBs && HBs.perbaruiInvoiceLayanan ? await HBs.perbaruiInvoiceLayanan(p) : [];
      const sisa = S.keu && S.keu.some((x) => x.jenis === 'invoice' && x.proyek_id === p.id && !x.batal && x.jenis_dok !== 'penawaran' && !diperbarui.includes(x));
      U.toast(diperbarui.length ? `Disimpan. Invoice ${diperbarui.map((x) => x.nomor).join(', ')} diperbarui (total ${PB.rupiah(diperbarui[0].total)}). Bila sudah terkirim ke penulis, kirim ulang lewat pesan WhatsApp "Kirim invoice".` : sisa ? 'Disimpan. Invoice proyek ini sudah dibayar atau dibuat manual, jadi tidak diubah; buat invoice baru bila perlu.' : 'Disimpan. Ikut masuk invoice yang dibuat otomatis saat tahap Layout selesai.', sisa && !diperbarui.length ? 'peringatan' : 'ok'); U.renderTetap();
    }
    if (el.dataset.aksiUbah === 'layanan-promo') {
      const pl = p.layanan || (p.layanan = {});
      if (el.checked) { const st = LY.statusPromo(ly.promo); if (!st.tampil) { el.checked = false; return U.toast('Promo tidak tersedia: ' + st.alasan + '.', 'peringatan'); } Object.assign(pl, { promo: true, promo_nama: ly.promo.nama, promo_persen: st.persen, promo_tanggal: PB.hariIni() }); ly.promo.terpakai = (Number(ly.promo.terpakai) || 0) + 1; }
      else { pl.promo = false; ly.promo.terpakai = Math.max(0, (Number(ly.promo.terpakai) || 0) - 1); }
      await U.simpanSet('layanan'); await U.simpanProyek(p, true); U.toast(el.checked ? `Promo dikunci untuk proyek ini. Sisa kuota ${LY.statusPromo(ly.promo).sisa != null ? LY.statusPromo(ly.promo).sisa : '-'}.` : 'Promo dilepas; kuota dikembalikan.', 'ok'); U.renderTetap();
    }
  });
  AKSI['pakai-ai-novela'] = async () => { const p = S.pk; p.metadata.pernyataan_ai = p.metadata.ai_novela; await U.simpanProyek(p, true); U.renderTetap(); };
  TAB_FN.ringkasan = async (p) => {
    const kamus = U.kamus(); const bc = PB.bookChapter(p); const novel = p.lini === 'novel';
    const opsiBidang = novel ? D.GENRE_NOVEL.map((g) => ({ v: g.id, t: g.nama })) : D.BIDANG.map((b) => ({ v: b.id, t: b.nama }));
    const barisOrang = (p.penulis || []).map((x, i) => { const o = kamus[x.penulis_id]; return `<tr><td>${o ? esc(PB.namaLengkap(o)) : '<i>(terhapus)</i>'}</td><td><select data-ikat="pp:penulis.${i}.peran" data-render="1">${['penulis', 'editor'].map((v) => `<option${x.peran === v ? ' selected' : ''}>${v}</option>`).join('')}</select></td><td>${x.peran === 'editor' ? '-' : `<input type="number" min="0" max="100" data-ikat="pp:penulis.${i}.porsi" data-tipe="angka" value="${esc(x.porsi)}" placeholder="rata" style="max-width:90px">`}</td><td><button class="kecil bahaya" data-aksi="hapus-orang" data-i="${i}">Hapus</button></td></tr>`; }).join('');
    const itemHarga = BS.harga(S.set).filter((h) => !h.lini || h.lini === p.lini);
    return `${panelMasuk(p)}${panelFormulir(p)}${root.PBPesanWa ? root.PBPesanWa.panelProyek(p) : ''}<div class="grid2"><div class="panel"><h2>Data buku</h2>
      ${U.f.teks('Judul', 'pp:judul', p.judul)}${U.f.teks('Anak judul', 'pp:subjudul', p.subjudul)}${U.f.teks('Seri (opsional)', 'pp:seri', p.seri || '', { ket: 'mis. Seri Literatur Terbuka. Dicetak di pita sampul, halaman judul, dan halaman hak cipta. Kosong = tidak dicetak.' })}
      <div class="grid2">${U.f.pilih('Jenis buku', 'pp:jenis', p.jenis, opsiJenis())}${U.f.pilih(novel ? 'Genre' : 'Bidang ilmu', novel ? 'pp:genre' : 'pp:bidang', novel ? p.genre : p.bidang, opsiBidang)}</div>
      <div class="grid2">${U.f.pilih('Bahasa', 'pp:bahasa', p.bahasa, [{ v: 'id', t: 'Indonesia' }, { v: 'en', t: 'Inggris' }])}${U.f.teks('Edisi', 'pp:metadata.edisi', p.metadata.edisi)}</div>
      ${U.f.area(novel ? 'Sinopsis (untuk sampul belakang, Google Play, website)' : 'Sinopsis/abstrak buku (untuk sampul belakang, Google Play, website)', 'pp:metadata.sinopsis', p.metadata.sinopsis, { baris: 5 })}${root.PBHalSaran.tombol('sinopsis')}
      ${U.f.teks('Kata kunci', 'pp:metadata.kata_kunci', (p.metadata.kata_kunci || []).join(', '), { tipeData: 'daftar', ket: 'pisahkan dengan koma' })}
      </div><div>
      <div class="panel"><h2>${bc ? 'Editor buku' : 'Penulis'}</h2>${bc ? '<p class="kecil">Penulis bab diatur di tab Naskah. Di sini cukup editor buku.</p>' : PB.antologi(p) ? '<p class="kecil">Antologi: masukkan semua penulis karya, lalu pilih peran <b>editor</b> untuk penyunting kumpulan. Editor menandatangani SPKK dan ditulis sebagai kepengarangan di surat permohonan ISBN.</p>' : ''}
        <table class="tabel"><tr><th>Nama</th><th>Peran</th><th>Porsi royalti %</th><th></th></tr>${barisOrang || '<tr><td colspan="4" class="kosong">Belum ada.</td></tr>'}</table>
        <div class="baris"><select id="tambah-orang">${U.opsiPenulis(null, '— pilih dari daftar penulis —')}</select><button class="kecil" data-aksi="tambah-orang">Tambah</button><button class="kecil" data-aksi="nav" data-ke="#/penulis">Kelola penulis</button></div></div>
      <div class="panel"><h2>Kredit & pernyataan</h2>
        <div class="grid3">${U.f.teks('Penyunting', 'pp:metadata.penyunting', p.metadata.penyunting, { ket: 'boleh orang yang sama dengan direktur' })}${U.f.teks('Penata letak', 'pp:metadata.penata_letak', p.metadata.penata_letak)}${U.f.teks('Desain sampul', 'pp:metadata.desain_sampul', p.metadata.desain_sampul)}</div>
        ${U.f.area('Pernyataan penggunaan AI di halaman hak cipta (kosong bawaan; isi manual bila ada)', 'pp:metadata.pernyataan_ai', p.metadata.pernyataan_ai, { baris: 2 })}${p.metadata.ai_novela && p.metadata.pernyataan_ai !== p.metadata.ai_novela ? `<p class="kecil">ZIP Novela Studio memuat pernyataan AI: <i>${esc(p.metadata.ai_novela)}</i> <button class="kecil" data-aksi="pakai-ai-novela">Pakai pernyataan dari Novela</button></p>` : ''}
        ${U.f.teks('Pernyataan AI dari penulis (dipakai di surat keaslian)', 'pp:metadata.pernyataan_ai_penulis', p.metadata.pernyataan_ai_penulis || '', { ket: 'contoh: tidak ada; atau: dipakai untuk penyuntingan bahasa' })}</div>
      ${panelLayanan(p)}<div class="panel"><h2>Model biaya & royalti</h2>
        <div class="grid2">${U.f.pilih('Model', 'pp:keu.model', p.keu.model, [{ v: 'berbayar', t: 'Berbayar + royalti' }, { v: 'tanpa_royalti', t: 'Berbayar tanpa royalti (penjualan untuk penerbit)' }, { v: 'kurasi', t: 'Kurasi (tanpa biaya, bagi royalti)' }, { v: 'gratis', t: 'Gratis (layanan dibebaskan)' }], { render: true })}${U.f.angka('Royalti khusus %', 'pp:keu.royalti_persen', p.keu.royalti_persen, { ket: `kosong = bawaan ${BS.persenRoyalti(Object.assign({}, p, { keu: Object.assign({}, p.keu, { royalti_persen: null }) }), S.set)}%` })}</div>
        ${p.keu.model === 'gratis' ? panelGratis(p) : ''}
        <details><summary>Harga khusus untuk proyek ini</summary><p class="kecil">Kosongkan untuk memakai Daftar Harga. Invoice yang sudah dibuat tidak berubah.</p>${itemHarga.map((h) => U.f.angka(`${esc(h.nama)} <span class="kecil">(normal ${PB.rupiah(h.harga)})</span>`, `pp:keu.harga_khusus.${h.id}`, p.keu.harga_khusus[h.id])).join('')}</details>
        ${p.lini === 'novel' ? U.f.cek('Pakai ISBN untuk novel ini', 'pp:isbn.pakai', p.isbn.pakai, { render: true, ket: 'Tanpa ISBN tetap bisa terbit di Google Play. ISBN harus diajukan sebelum buku terbit.' }) : ''}
        ${U.f.cek('Penulis memesan pengurusan HKI', 'pp:hki.pilih', p.hki.pilih, { render: true })}</div></div></div>
      <div class="panel"><h2>Tahapan</h2><p class="kecil">Tidak ada tahap yang mengunci tahap lain. Status di sini hanya penanda kemajuan.</p>
      <table class="tabel"><tr><th>Tahap</th><th>Status</th><th>Tanggal</th><th>Catatan</th></tr>${D.TAHAPAN.map((x) => { const st = p.tahapan[x.id] || {}; return `<tr><td><b>${esc(x.nama)}</b><div class="kecil">${esc(x.ringkas)}</div></td><td><select data-ikat="pp:tahapan.${x.id}.status" data-render="1">${Object.entries(D.STATUS_TAHAP).map(([v, t]) => `<option value="${v}"${st.status === v ? ' selected' : ''}>${t}</option>`).join('')}</select></td><td class="kecil">${st.tanggal ? PB.tanggalID(st.tanggal) : '-'}</td><td><input data-ikat="pp:tahapan.${x.id}.catatan" value="${esc(st.catatan || '')}"></td></tr>`; }).join('')}</table></div>
      <div class="panel"><h2>Catatan proyek</h2><form data-kirim="tambah-catatan" class="baris"><input name="teks" placeholder="Catatan singkat, misalnya: penulis minta revisi judul bab 3" required><button class="utama" type="submit">Tambah</button></form>
      <ul>${(p.catatan || []).slice().reverse().map((c) => `<li><span class="kecil">${PB.tanggalID(c.tanggal)}</span> ${esc(c.teks)}</li>`).join('') || '<li class="kosong">Belum ada.</li>'}</ul>
      <hr><button class="bahaya kecil" data-aksi="hapus-proyek">Hapus proyek ini</button></div>`;
  };
  AKSI['tambah-orang'] = async () => { const id = document.getElementById('tambah-orang').value; if (!id) return; const p = S.pk; if (p.penulis.some((x) => x.penulis_id === id)) return U.toast('Sudah ada.', 'peringatan'); p.penulis.push({ penulis_id: id, peran: PB.bookChapter(p) ? 'editor' : 'penulis', porsi: '' }); await U.simpanProyek(p, true); U.renderTetap(); };
  AKSI['hapus-orang'] = async (el) => { S.pk.penulis.splice(+el.dataset.i, 1); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['tambah-catatan'] = async (f) => { const d = U.dataForm(f); S.pk.catatan.push({ tanggal: PB.hariIni(), teks: d.teks }); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['hapus-proyek'] = async () => { if (!U.konfirmasi(`Hapus proyek "${S.pk.judul}"? Catatan keuangan yang terkait tetap tersimpan.`)) return; await root.PBStore.hapusItem('proyek', S.pk.id); S.proyek = S.proyek.filter((x) => x.id !== S.pk.id); U.toast('Proyek dihapus.'); U.ke('#/proyek'); };

  // ---------------- TAB: Naskah ----------------
  const ringkasTemuan = (m) => { const t = (m && m.temuan) || []; const g = t.filter((x) => x.tingkat === 'galat').length, w = t.filter((x) => x.tingkat === 'peringatan').length; return g ? `<span class="badge b-galat">${g} galat</span>` : w ? `<span class="badge b-peringatan">${w} peringatan</span>` : '<span class="badge b-selesai">rapi</span>'; };
  const daftarTemuan = (m) => !m || !m.temuan.length ? '<p class="hijau">Tidak ada masalah template.</p>' : `<ul>${m.temuan.map((x) => `<li><span class="badge b-${x.tingkat}">${x.tingkat}</span> ${esc(x.pesan)}${x.jumlah > 1 ? ` <span class="kecil">(${x.jumlah}×)</span>` : ''}${x.contoh.length ? `<div class="kutip">${x.contoh.map(esc).join(' · ')}</div>` : ''}</li>`).join('')}</ul>`;
  const statistik = (m) => { const s = m.statistik || {}; return `<div class="kecil">${s.halaman_word ? `${s.halaman_word} halaman (file Word) · ` : ''}${(s.kata || 0).toLocaleString('id-ID')} kata · ${s.paragraf || 0} paragraf · ${s.gambar || 0} gambar · ${s.tabel || 0} tabel${s.rumus ? ` · ${s.rumus} rumus` : ''}${s.catatan_kaki ? ` · ${s.catatan_kaki} catatan kaki` : ''}</div>`; };
  U.htmlBlok = (blok, gambar, maks) => { let html = ''; let n = 0; for (const b of blok) { if (maks && n++ > maks) { html += '<p class="kecil">… (dipotong)</p>'; break; } if (b.t === 'karya') html += `<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">${b.daftar.map((x) => `<div style="text-align:center;width:140px">${gambar && x.rid && gambar[x.rid] ? `<img src="${gambar[x.rid].data}" alt="" style="width:100%">` : ''}<b>${esc(x.judul)}</b><br><i>${esc(x.tagline || '')}</i></div>`).join('')}</div>`; else if (b.t === 'tabel') html += `<table>${b.baris.slice(0, 8).map((r) => `<tr>${r.map((c) => `<td${c.colspan > 1 ? ` colspan="${c.colspan}"` : ''}>${esc(c.paragraf.map(teks).join(' '))}</td>`).join('')}</tr>`).join('')}</table>`; else if (b.t === 'gambar') html += gambar && gambar[b.rid] ? `<img src="${gambar[b.rid].data}" alt="">` : '<p class="merah">[gambar tidak terbaca]</p>'; else if (b.t === 'rumus') html += `<p><i>${esc(b.teks)}</i> <span class="badge b-peringatan">rumus</span></p>`; else if (b.t === 'pemisah') html += '<p style="text-align:center">* * *</p>'; else { const tag = { h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h3' }[b.t] || 'p'; const isi = (b.runs || []).map((r) => { let s = esc(r.x); if (r.b) s = `<b>${s}</b>`; if (r.i) s = `<i>${s}</i>`; if (r.sup) s = `<sup>${s}</sup>`; return s; }).join(''); html += `<${tag}${b.t === 'caption' ? ' class="ket"' : ''}>${b.t === 'li' ? '• ' : ''}${isi}${b.kandidat_judul ? ' <span class="badge b-peringatan">judul tanpa Style?</span>' : ''}</${tag}>`; } } return html; };
  const templateTombol = (p) => { const daftar = p.lini === 'novel' ? ['novel'] : PB.bookChapter(p) ? ['book_chapter', 'akademik'] : ['akademik']; return daftar.map((j) => `<button class="kecil" data-aksi="unduh-template" data-jenis="${j}">⬇ ${esc(DX.TEMPLATE[j].nama)}</button>`).join(' '); };
  AKSI['unduh-template'] = async (el) => { const j = el.dataset.jenis; const b = await U.sibuk('Membuat template…', () => DX.buatTemplate(j, { lini: U.lini(DX.TEMPLATE[j].lini) })); if (b) U.unduh(b, DX.TEMPLATE[j].berkas); };
  // ---------------- Rapikan ke template: kenali judul bab/subbab/keterangan yang tidak memakai Style ----------------
  // Tebakan dari pola teks; setiap usulan bisa dibatalkan. Baris yang tidak yakin tidak dipaksa.
  const RE_BAB = /^(bab|chapter)\s+([0-9]+|[ivxlcdm]+)\b\.?\s*[:.\-–]?\s*/i; const RE_DEPAN_BELAKANG = /^(kata pengantar|prakata|sambutan|persembahan|daftar pustaka|referensi|bibliografi|kepustakaan|lampiran(\s+\d+)?|tentang penulis|biodata penulis|profil penulis|glosarium|indeks|prolog|epilog|ucapan terima kasih)$/i;
  const RE_DI = /^(daftar isi|table of contents|contents)$/i; const RE_KET = /^(tabel|gambar|grafik|bagan)\s+\d+(\.\d+)*\s*[.:]?\s*\S/i;
  HP.rencanaRapikan = (m, lini) => {
    if (!m || !m.blok) return []; const out = []; const B = m.blok; let diAwal = -1; let dalamDaftar = false; const iH1 = B.findIndex((b) => b.t === 'h1');
    const tebal = (b) => (b.runs || []).filter((r) => (r.x || '').trim()).length && (b.runs || []).filter((r) => (r.x || '').trim()).every((r) => r.b);
    for (let i = 0; i < B.length; i++) {
      const b = B[i]; if (b && b.t === 'h1') dalamDaftar = DX.RE_DAFTAR_MANUAL.test(DX.teks(b.runs).replace(/\s+/g, ' ').trim().replace(/[:.]$/, ''));
      // isi Daftar Isi / Daftar Gambar ketikan penulis, baris daftar isi ("Bab 1. Judul<tab>11"), dan halaman judul sebelum Heading 1 pertama tidak pernah dijadikan judul
      if (i < iH1 || dalamDaftar || !b || b.t !== 'p' || !b.runs || DX.entriDaftarIsi(b)) continue; const t = DX.teks(b.runs).trim(); if (!t || t.length > 140) continue;
      if (RE_DI.test(t) || DX.RE_DAFTAR_MANUAL.test(t.replace(/[:.]$/, ''))) { let j = i + 1; while (j < B.length && B[j].t === 'p' && B[j].runs && (/(\.{3,}|…|\t)\s*[ivxlcdm\d]+\s*$/i.test(DX.teks(B[j].runs)) || /\s\d{1,3}\s*$/.test(DX.teks(B[j].runs).trim())) && DX.teks(B[j].runs).length < 160) j++; if (j > i + 1) { out.push({ jenis: 'daftar_isi', i, sampai: j, teks: `${t} (${j - i - 1} baris)`, ke: 'hapus' }); i = j - 1; diAwal = j; } continue; }
      const akhirTitik = /[.;,]$/.test(t) && !RE_BAB.test(t);
      // "BAB I" sendirian tidak pernah dijadikan judul. Bila judulnya di baris berikutnya (paragraf biasa), baris judul itu yang menjadi
      // Heading 1 dan baris "BAB I" dibuang (nomor bab dibuat dashboard). Bila baris berikutnya sudah Heading 1, tidak ada yang diusulkan.
      if (RE_BAB.test(t) && !t.replace(RE_BAB, '').trim()) { const n = B[i + 1]; const tn = n && n.t === 'p' && n.runs ? DX.teks(n.runs).trim() : ''; if (tn && tn.length < 120 && !/[.;,]$/.test(tn) && !RE_BAB.test(tn)) { out.push({ jenis: 'h1', i: i + 1, hapus: i, teks: `${t} · ${tn}`, ke: 'h1' }); i++; } continue; }
      if (RE_BAB.test(t) || RE_DEPAN_BELAKANG.test(t)) { if (!akhirTitik) out.push({ jenis: 'h1', i, teks: t, ke: 'h1' }); continue; }
      if (RE_KET.test(t) && t.length < 140) { out.push({ jenis: 'caption', i, teks: t, ke: 'caption' }); continue; }
      // novel: baris pendek bercetak tebal biasanya judul bab; yang di tengah halaman tercentang, sisanya "tidak yakin"
      if (lini === 'novel') { if (b.kandidat_judul && tebal(b) && t.length <= 60 && !akhirTitik) out.push({ jenis: 'h1', i, teks: t, ke: 'h1', tidak_yakin: !b.tengah }); continue; }
      if (akhirTitik || t.length > 110) continue;
      if (/^\d+\.\d+\.\d+\.?\s+\S/.test(t)) { out.push({ jenis: 'h3', i, teks: t, ke: 'h3' }); continue; }
      if (/^\d+\.\d+\.?\s+\S/.test(t) || (/^[A-H]\.\s+\S/.test(t) && (tebal(b) || t.length < 80))) { out.push({ jenis: 'h2', i, teks: t, ke: 'h2' }); continue; }
      if (/^\d+\.\s+\S/.test(t) && tebal(b)) { out.push({ jenis: 'h3', i, teks: t, ke: 'h3' }); continue; }
      if (b.kandidat_judul && tebal(b) && t.length < 90) out.push(/\p{L}/u.test(t) && t === t.toUpperCase() && t.length <= 70 ? { jenis: 'h1', i, teks: t, ke: 'h1', tidak_yakin: true } : { jenis: 'h2', i, teks: t, ke: 'h2', tidak_yakin: true });
    }
    return out;
  };
  const NAMA_RAPI = { h1: 'Judul bab / bagian depan-belakang (Heading 1)', h2: 'Subbab (Heading 2)', h3: 'Sub-subbab (Heading 3)', caption: 'Keterangan tabel/gambar (Caption)', daftar_isi: 'Daftar isi ketikan penulis (dibuang; dibuat otomatis saat layout)' };
  AKSI['rapikan-tinjau'] = (el) => {
    const p = S.pk; if (!HP.bisaRapikan(p.naskah.model)) return U.toast('Judul bab naskah ini sudah memakai Heading 1, jadi Rapikan tidak diperlukan.', 'ok');
    const R = HP.rencanaRapikan(p.naskah.model, p.lini); if (!R.length) return U.toast('Tidak ada yang perlu dirapikan.', 'ok');
    const grup = {}; R.forEach((x, k) => { (grup[x.jenis] = grup[x.jenis] || []).push(k); });
    const awal = el && el.dataset && el.dataset.awal ? `<div class="info kuning">Naskah ini belum sepenuhnya memakai template: ${p.naskah.model.blok.some((b) => b.t === 'h1') ? 'sebagian judul bab atau subbab' : 'judul bab'} belum memakai Style Heading. Dashboard mengenali calon judul di bawah ini dari pola teksnya (mis. "BAB I", "1.1", baris tebal pendek). Kotak teks, grafik bawaan Word, rumus, dan track changes tetap dicatat di Hasil cek template dan perlu diperbaiki manual.</div>` : '';
    U.modal('Rapikan ke template', `${awal}<p>Baris di bawah ini dikenali dari pola teksnya. Semua tercentang kecuali yang ditandai <i>tidak yakin</i>. Hapus centang yang keliru, lalu tekan <b>Terapkan</b>. Berkas asli penulis tidak berubah; yang dirapikan adalah naskah di dashboard.</p>
      <form data-kirim="rapikan-terapkan">${Object.keys(NAMA_RAPI).filter((j) => grup[j]).map((j) => `<details class="temuan" open><summary><b>${NAMA_RAPI[j]}</b> <span class="kecil">(${grup[j].length})</span></summary><div class="isi">${grup[j].map((k) => `<label class="cek"><input type="checkbox" name="k" value="${k}"${R[k].tidak_yakin ? '' : ' checked'}><span>${esc(R[k].teks.slice(0, 120))}${R[k].tidak_yakin ? ' <span class="kecil kuning">tidak yakin</span>' : ''}</span></label>`).join('')}</div></details>`).join('')}
      <div class="aksi"><button class="utama" type="submit">Terapkan</button><button type="button" data-aksi="tutup-modal">Batal</button></div></form>`, { lebar: true });
  };
  AKSI['rapikan-terapkan'] = async (f) => {
    const p = S.pk; const m = p.naskah.model; const R = HP.rencanaRapikan(m, p.lini); const pilih = new Set([].concat(U.dataForm(f).k || []).map(Number)); let n = 0; const hapus = new Set();
    R.forEach((x, k) => { if (!pilih.has(k)) return; if (x.ke === 'hapus') { for (let j = x.i; j < x.sampai; j++) hapus.add(m.blok[j]); n++; } else { const b = m.blok[x.i]; b.t = x.ke; delete b.kandidat_judul; if (x.hapus != null) hapus.add(m.blok[x.hapus]); n++; } });
    if (hapus.size) m.blok = m.blok.filter((b) => !hapus.has(b));
    // perbarui catatan template yang berkaitan
    const sisaManual = m.blok.filter((b) => b.kandidat_judul && b.t === 'p').length; m.temuan = (m.temuan || []).filter((t) => !(t.kode === 'tanpa_judul_bab' && m.blok.some((b) => b.t === 'h1')) && !(t.kode === 'judul_manual' && !sisaManual) && !(t.kode === 'keterangan_tanpa_style' && !m.blok.some((b) => b.t === 'p' && b.runs && RE_KET.test(DX.teks(b.runs).trim()))));
    const jm = m.temuan.find((t) => t.kode === 'judul_manual'); if (jm) jm.jumlah = sisaManual;
    p.rapikan = { tanggal: PB.hariIni(), jumlah: n }; U.tutupModal(); await U.simpanProyek(p, true); U.toast(`${n} baris dirapikan ke template. Struktur bab dibaca ulang.`, 'ok'); U.renderTetap();
  };
  // naskah dashboard → .docx bergaya template penerbit (Heading 1/2/3, Caption, Bibliography, gambar, tabel)
  // o.koreksi (v1.25): naskah sesudah semua perbaikan otomatis (paragraf kosong dibuang, keterangan palsu jadi paragraf,
  // huruf pertama keterangan kapital, kotak tetap ber-Style Kotak) untuk dikoreksi manual lalu diunggah lagi.
  HP.naskahTertata = async (p, o = {}) => {
    const m = p.naskah.model; const blok = [];
    if (p.judul) blok.push({ t: 'judul', teks: p.judul }); if (p.subjudul) blok.push({ t: 'subjudul', teks: p.subjudul });
    const sumber = o.koreksi ? DX.rapikanBlok(m.blok) : m.blok;
    sumber.forEach((b) => {
      if (b.t === 'gambar') { const g = m.gambar && m.gambar[b.rid]; if (g && /^data:image\/(png|jpe?g)/.test(g.data)) { const w = b.cx ? Math.min(14, b.cx / 360000) : 12; const h = b.cy && b.cx ? w * b.cy / b.cx : w * 0.6; blok.push({ t: 'gambar', data: g.data, lebar_cm: w, tinggi_cm: h }); } return; }
      if (b.t === 'tabel') { blok.push({ t: 'tabel', kepala: b.kepala, baris: (b.baris || []).map((r) => r.map((c) => ({ teks: c.lanjut ? '' : (c.paragraf || []).map((ps) => DX.teks(ps)).join('\n') }))) }); return; }
      if (b.t === 'rumus') { blok.push({ t: 'p', teks: b.teks || '' }); return; }
      if (b.t === 'pemisah') { blok.push({ t: 'pemisah', teks: '* * *' }); return; }
      if (b.runs) { const nb = { t: b.t === 'judul' ? 'judul' : b.t, runs: b.runs.map((r) => ({ x: r.x || '', b: r.b, i: r.i, sup: r.sup })) }; if (o.koreksi) { if (b.kotak) nb.kotak = true; if (b.t === 'caption') nb.runs = kapitalKeterangan(nb.runs); } blok.push(nb); }
    });
    return DX.buat({ judul: p.judul || 'Naskah', font: 'Times New Roman', ukuran: 12, margin_cm: [3, 3, 4, 3], blok });
  };
  // huruf pertama judul keterangan ("Gambar 6.2. peta ..." → "Gambar 6.2. Peta ...") dikapitalkan di run yang memuatnya
  const kapitalKeterangan = (runs) => {
    const t = DX.teks(runs); const mm = t.match(DX.RE_KET_AWAL); if (!mm || !mm[4] || !/^\p{Ll}/u.test(mm[4])) return runs;
    const pos = t.length - mm[4].length; let n = 0;
    return runs.map((r) => { const x = Object.assign({}, r); const a = n; n += String(x.x == null ? '' : x.x).length; if (!x.fn && pos >= a && pos < n) x.x = x.x.slice(0, pos - a) + x.x.charAt(pos - a).toUpperCase() + x.x.slice(pos - a + 1); return x; });
  };
  // v1.25 gerbang koreksi manual: unduh Word sesudah perbaikan otomatis → koreksi di Word → unggah lagi ke proyek yang sama.
  // Data dan pengaturan proyek tidak berubah; naskah asli penulis disimpan sebagai acuan pemeriksaan (p.naskah_asli).
  AKSI['unduh-koreksi'] = async () => {
    const p = S.pk; if (!p.naskah) return; await U.sibuk('Menerapkan perbaikan otomatis…', () => HP.perbaikanOtomatis(p)); const m = p.naskah.model;
    const lewat = m.blok.filter((b) => b.t === 'gambar' && !(m.gambar && m.gambar[b.rid] && /^data:image\/(png|jpe?g)/.test(m.gambar[b.rid].data))).length;
    const b = await U.sibuk('Menyusun Word untuk koreksi…', () => HP.naskahTertata(p, { koreksi: true })); if (!b) return;
    U.unduh(b, namaFile(p, 'untuk koreksi') + '.docx');
    U.toast(lewat ? `${lewat} gambar bukan PNG/JPG tidak ikut di Word. Jangan hapus tempatnya; unggah koreksi akan menandainya.` : 'Koreksi di Word tanpa mengganti Style, lalu unggah lagi lewat "Unggah koreksi".', lewat ? 'peringatan' : 'ok');
  };
  UNGGAH.koreksi = async (f) => {
    const p = S.pk; if (!p.naskah) return U.toast('Unggah naskah asli penulis dulu.', 'peringatan');
    const m = await U.sibuk('Membaca naskah koreksi…', () => bacaDocx(f)); if (!m) return;
    if (!p.naskah_asli) p.naskah_asli = { nama_file: p.naskah.nama_file, diunggah: p.naskah.diunggah, model: p.naskah.model };
    p.versi_naskah.push({ nama_file: p.naskah.nama_file, diunggah: p.naskah.diunggah, kata: (p.naskah.model.statistik || {}).kata || 0 });
    const qc = DX.bandingkanNaskah(p.naskah_asli.model, m);
    p.naskah = { nama_file: f.name, diunggah: new Date().toISOString(), model: m, koreksi: true, qc_asli: qc };
    p.catatan.push({ tanggal: PB.hariIni(), teks: `Koreksi manual diunggah (${f.name}). ${qc.status === 'aman' ? 'Semua bagian naskah asli masih ada.' : `${qc.bab_cek} bab perlu dicek terhadap naskah asli.`} Layout perlu dibuat ulang.` });
    await U.simpanProyek(p, true); U.toast(qc.status === 'aman' ? 'Koreksi terbaca. Semua bagian naskah asli masih ada. Buat ulang PDF.' : `Koreksi terbaca. ${qc.bab_cek} bab perlu dicek terhadap naskah asli (lihat panel Koreksi manual).`, qc.status === 'aman' ? 'ok' : 'peringatan'); U.renderTetap();
  };
  AKSI['koreksi-batal'] = async () => {
    const p = S.pk; if (!p.naskah_asli || !U.konfirmasi('Kembalikan naskah asli penulis dan buang hasil koreksi manual?')) return;
    p.versi_naskah.push({ nama_file: p.naskah.nama_file, diunggah: p.naskah.diunggah, kata: (p.naskah.model.statistik || {}).kata || 0 });
    p.naskah = p.naskah_asli; delete p.naskah_asli; p.catatan.push({ tanggal: PB.hariIni(), teks: 'Koreksi manual dibatalkan; naskah asli penulis dipakai lagi.' });
    await U.simpanProyek(p, true); U.renderTetap();
  };
  const panelKoreksi = (p) => {
    if (!p.naskah || PB.bookChapter(p)) return '';
    const q = p.naskah.koreksi && p.naskah.qc_asli; const usang = q && p.layout && p.layout.tanggal && p.layout.tanggal < p.naskah.diunggah;
    const hasil = !q ? '' : `<p>${q.status === 'aman' ? '<b class="hijau">Aman</b>: semua paragraf, judul, tabel, dan gambar naskah asli masih ada di naskah koreksi.' : `<b class="merah">Cek bagian ini</b>: ${q.bab_cek} bab berbeda dari naskah asli.`} <span class="kecil">Koreksi <b>${esc(p.naskah.nama_file)}</b> diunggah ${PB.tanggalID(p.naskah.diunggah)}; acuan: <b>${esc(p.naskah_asli ? p.naskah_asli.nama_file : '')}</b>.</span></p>
        ${usang ? '<div class="info kuning">Layout dibuat sebelum koreksi diunggah. Klik Pratinjau PDF atau buat draf lagi.</div>' : ''}
        ${q.bab_asli !== q.bab_baru ? `<div class="info kuning">Jumlah bab berubah: asli ${q.bab_asli}, koreksi ${q.bab_baru}.</div>` : ''}
        <table class="tabel"><tr><th>Bab</th><th>Kata asli → koreksi</th><th>Gambar</th><th>Tabel</th><th>Hasil</th></tr>${q.bab.map((b) => `<tr><td>${b.i + 1}. ${esc(b.judul || '')}</td><td>${b.kata_asli} → ${b.kata_baru}</td><td>${b.gambar_baru}/${b.gambar_asli}</td><td>${b.tabel_baru}/${b.tabel_asli}</td><td>${b.status === 'aman' ? '<span class="hijau">aman</span>' : `<span class="merah">cek</span>: ${esc(b.catatan.join('; '))}${b.hilang.length ? `<ul class="kecil">${b.hilang.map((h) => `<li>${esc(h.jenis)}: "${esc(h.teks)}…"</li>`).join('')}</ul>` : ''}`}</td></tr>`).join('')}</table>`;
    return `<div class="panel"><h2>Koreksi manual (Word)</h2><p class="kecil">Perbaikan otomatis berjalan setiap kali layout dibuat. Kalau masih ada yang perlu dibetulkan tangan: unduh Word ini (sudah memuat perbaikan otomatis dan Style template LARAYA), koreksi di Word tanpa mengganti Style, lalu unggah lagi. Judul, penulis, dan pengaturan proyek tidak berubah. Naskah asli penulis tetap disimpan sebagai acuan pemeriksaan.</p>
      <div class="aksi"><button data-aksi="unduh-koreksi">⬇ Unduh Word untuk koreksi</button><label class="tombol" style="margin:0">⬆ Unggah koreksi (.docx)<input type="file" accept=".docx" data-unggah="koreksi" hidden></label>${p.naskah_asli ? '<button class="kecil" data-aksi="koreksi-batal">Kembali ke naskah asli</button>' : ''}</div>${hasil}</div>`;
  };
  AKSI['unduh-naskah-tertata'] = async () => { const p = S.pk; const b = await U.sibuk('Menyusun naskah tertata…', () => HP.naskahTertata(p)); if (b) U.unduh(b, namaFile(p, 'naskah tertata') + '.docx'); };
  TAB_FN.naskah = async (p) => {
    if (PB.bookChapter(p)) return naskahBookChapter(p);
    const m = p.naskah && p.naskah.model; let isi = '';
    if (m) {
      const s = DX.susun(m); const bab = S.tmp && S.tmp.pratinjau_bab != null ? +S.tmp.pratinjau_bab : 0; const b = s.bab[bab];
      const bisaRapi = HP.bisaRapikan(m); const rp = bisaRapi ? HP.rencanaRapikan(m, p.lini) : [];
      isi = `<div class="grid2"><div class="panel"><h2>Hasil cek template ${ringkasTemuan(m)}</h2>${statistik(m)}${daftarTemuan(m)}
        <div class="info${rp.length ? ' kuning' : ''}">${rp.length ? `<b>${rp.length} baris</b> tampak seperti judul bab, subbab, atau keterangan tetapi tidak memakai Style template.` : bisaRapi ? 'Struktur naskah sudah memakai Style template.' : `Judul bab sudah memakai Heading 1 (${s.bab.length} bab terbaca), jadi Rapikan ke template tidak diperlukan.`} ${bisaRapi ? `<button class="kecil emas" data-aksi="rapikan-tinjau"${rp.length ? '' : ' disabled'}>Rapikan ke template…</button> ` : ''}<button class="kecil" data-aksi="unduh-naskah-tertata">⬇ Unduh naskah tertata (.docx)</button></div>
        <div class="aksi">${tombolTahap(p, 'template')}</div></div>
        <div class="panel"><h2>Struktur yang terbaca</h2>${s.judul_buku && s.judul_buku !== p.judul ? `<div class="info">Judul di naskah: <b>${esc(s.judul_buku)}</b> <button class="kecil" data-aksi="pakai-judul" data-judul="${esc(s.judul_buku)}" data-sub="${esc(s.subjudul || '')}">Pakai sebagai judul proyek</button></div>` : ''}
        ${panelKataGanti(p)}<dl class="dl"><dt>Bagian depan</dt><dd>${s.depan.map((x) => esc(x.judul)).join(', ') || '-'}</dd><dt>Bab (${s.bab.length})</dt><dd><ol style="margin:0;padding-left:18px">${s.bab.map((x) => `<li>${esc(x.judul)} <span class="kecil">(${x.blok.filter((y) => y.runs).reduce((n, y) => n + PB.jumlahKata(teks(y.runs)), 0).toLocaleString('id-ID')} kata)</span></li>`).join('')}</ol></dd><dt>Bagian belakang</dt><dd>${s.belakang.map((x) => esc(x.judul)).join(', ') || '-'}</dd>${s.tanpa_judul.length ? `<dt>Tanpa judul bab</dt><dd class="kuning">${s.tanpa_judul.length} paragraf sebelum Heading 1 pertama (tidak dicetak)</dd>` : ''}</dl></div></div>
        <div class="panel"><div class="baris"><h2 style="flex:1">Pratinjau isi</h2><select data-ikat="tmp:pratinjau_bab" data-render="1" style="max-width:320px">${s.bab.map((x, i) => `<option value="${i}"${i === bab ? ' selected' : ''}>Bab ${i + 1}: ${esc(x.judul.slice(0, 50))}</option>`).join('')}</select></div>
        <div class="naskah">${b ? `<h1>${esc(b.judul)}</h1>${U.htmlBlok(b.blok, m.gambar, 400)}` : '<p class="kosong">Tidak ada bab.</p>'}</div></div>`;
    }
    return `<div class="panel sorot"><h2>Unggah naskah</h2><p class="kecil">Format .docx sesuai template penerbit. Unggah ulang kapan saja (misalnya naskah revisi); versi lama dicatat.</p>
      <div class="baris"><label>Berkas naskah (.docx)<input type="file" accept=".docx" data-unggah="naskah"></label>${p.lini === 'novel' ? '<label>atau ZIP dari Novela Studio <span class="kecil">("Paket lengkap" disarankan)</span><input type="file" accept=".zip" data-unggah="zip-novela"></label>' : ''}</div>
      ${p.formulir && p.formulir.berkas ? `<div class="info">Masuk lewat Google Form${p.formulir.waktu ? ' (' + esc(p.formulir.waktu) + ')' : ''}. <a href="${esc(p.formulir.berkas)}" target="_blank" rel="noopener">Buka berkas di Google Drive</a>, unduh, lalu unggah di sini.</div>` : ''}
      ${p.naskah ? `<p>Naskah aktif: <b>${esc(p.naskah.nama_file)}</b> <span class="kecil">diunggah ${PB.tanggalID(p.naskah.diunggah)}</span></p>` : '<p class="kosong">Belum ada naskah.</p>'}
      ${p.versi_naskah.length ? `<details><summary>Riwayat versi (${p.versi_naskah.length})</summary><ul>${p.versi_naskah.map((v) => `<li>${esc(v.nama_file)} <span class="kecil">${PB.tanggalID(v.diunggah)} · ${(v.kata || 0).toLocaleString('id-ID')} kata</span></li>`).join('')}</ul></details>` : ''}
      <div class="aksi">${templateTombol(p)}</div><div class="aksi">${tombolTahap(p, 'masuk')}</div></div>${isi}`;
  };
  // ---------------- kata ganti di kata pengantar: "saya" (satu penulis/editor) atau "kami" (lebih dari satu) ----------------
  const RE_KG = /(?<![\p{L}\p{N}])(saya|kami)(?![\p{L}\p{N}])/giu;
  const sumberPengantar = (p) => { const bc = PB.bookChapter(p); const m = bc ? p.naskah_depan && p.naskah_depan.model : p.naskah && p.naskah.model; if (!m) return null; const s = DX.susun(m); const bagian = bc ? s.depan.concat(s.bab) : s.depan.filter((d) => d.jenis !== 'persembahan'); const r = PB.penulisProyek(p, U.kamus()); const jumlah = bc ? Math.max(1, r.editor.length) : Math.max(1, r.penulis.length); return { m, bagian, jumlah, bc }; };
  HP_kataGanti = root.PBKataGanti = (p) => {
    const z = sumberPengantar(p); if (!z || !z.bagian.length) return null; const harap = z.jumlah > 1 ? 'kami' : 'saya'; const salah = harap === 'kami' ? 'saya' : 'kami'; const temuan = [];
    z.bagian.forEach((d) => d.blok.forEach((b) => { if (!b.runs) return; const t = DX.teks(b.runs); const n = (t.match(RE_KG) || []).filter((w) => w.toLowerCase() === salah).length; if (n) temuan.push({ i: z.m.blok.indexOf(b), teks: t, n }); }));
    return { harap, salah, temuan, jumlah: z.jumlah, bc: z.bc, total: temuan.reduce((a, x) => a + x.n, 0) };
  };
  const gantiKG = (t, salah, harap) => t.replace(RE_KG, (w) => (w.toLowerCase() !== salah ? w : w[0] === w[0].toUpperCase() ? harap[0].toUpperCase() + harap.slice(1) : harap));
  const panelKataGanti = (p) => {
    const k = HP_kataGanti(p); if (!k || !k.total) return '';
    return `<div class="info kuning">Kata pengantar memakai "<b>${k.salah}</b>" ${k.total} kali, padahal ${k.bc ? 'editor' : 'penulis'} buku ini ${k.jumlah > 1 ? k.jumlah + ' orang' : 'satu orang'}; biasanya memakai "<b>${k.harap}</b>". <button class="kecil" data-aksi="kg-tinjau">Tinjau & ganti</button></div>`;
  };
  AKSI['kg-tinjau'] = () => {
    const k = HP_kataGanti(S.pk); if (!k || !k.temuan.length) return; const sorot = (t, f) => esc(t).replace(RE_KG, (w) => (w.toLowerCase() === k.salah ? `<mark>${f ? gantiKG(w, k.salah, k.harap) : w}</mark>` : w));
    U.modal(`Ganti "${k.salah}" menjadi "${k.harap}"`, `<p class="kecil">Centang paragraf yang ingin diubah. Lewati paragraf yang memang memakai "${k.salah}" dengan sengaja (misalnya kutipan atau "kami" yang berarti tim/lembaga).</p>
      <form data-kirim="kg-terapkan">${k.temuan.map((x) => `<label class="cek" style="align-items:flex-start;margin-bottom:10px"><input type="checkbox" name="i" value="${x.i}" checked><span><span class="kecil redup">Sebelum:</span> ${sorot(x.teks, false)}<br><span class="kecil redup">Sesudah:</span> ${sorot(x.teks, true)}</span></label>`).join('')}
      <div class="aksi"><button class="utama" type="submit">Terapkan</button><button type="button" data-aksi="tutup-modal">Batal</button></div></form>`, { lebar: true });
  };
  AKSI['kg-terapkan'] = async (f) => {
    const p = S.pk; const k = HP_kataGanti(p); const z = sumberPengantar(p); if (!k || !z) return; const pilih = new Set([].concat(U.dataForm(f).i || []).map(Number)); let n = 0;
    pilih.forEach((i) => { const b = z.m.blok[i]; if (!b || !b.runs) return; b.runs.forEach((r) => { if (typeof r.x === 'string') { const baru = gantiKG(r.x, k.salah, k.harap); if (baru !== r.x) { n += (r.x.match(RE_KG) || []).filter((w) => w.toLowerCase() === k.salah).length; r.x = baru; } } }); });
    U.tutupModal(); await U.simpanProyek(p, true); U.toast(`${n} kata diganti menjadi "${k.harap}".`, 'ok'); U.renderTetap();
  };
  AKSI['pakai-judul'] = async (el) => { S.pk.judul = el.dataset.judul; if (el.dataset.sub) S.pk.subjudul = el.dataset.sub; await U.simpanProyek(S.pk, true); U.renderTetap(); };
  const bacaDocx = async (f) => { const m = await DX.baca(f); return m; };
  UNGGAH.naskah = async (f) => {
    const p = S.pk; const m = await U.sibuk('Membaca naskah…', () => bacaDocx(f)); if (!m) return;
    if (p.naskah) p.versi_naskah.push({ nama_file: p.naskah.nama_file, diunggah: p.naskah.diunggah, kata: p.naskah.model && p.naskah.model.statistik ? p.naskah.model.statistik.kata : 0 });
    p.naskah = { nama_file: f.name, diunggah: new Date().toISOString(), model: m }; delete p.naskah_asli; // naskah baru dari penulis = acuan QC baru
    { const s = DX.susun(m); if (!p.judul) p.judul = s.judul_buku || f.name.replace(/\.docx$/i, ''); if (!p.subjudul && s.subjudul) p.subjudul = s.subjudul; }
    PB.setTahap(p, 'masuk', 'selesai'); if (p.tahapan.template.status === 'belum') PB.setTahap(p, 'template', 'proses');
    try { await HP.siapkanTemaSampul(p); } catch (e) { /* tema sampul dihitung lagi saat tab Sampul dibuka */ }
    await U.simpanProyek(p, true); U.toast(`Naskah terbaca: ${m.statistik.halaman_word ? m.statistik.halaman_word + ' halaman (file Word), ' : ''}${m.statistik.kata.toLocaleString('id-ID')} kata, ${m.temuan.length} catatan template.`, 'ok'); U.renderTetap();
    // naskah di luar template: langsung tawarkan Rapikan ke template (judul bab tanpa Heading 1 atau calon judul bab ditemukan)
    if (HP.perluRapikan(m, p.lini)) AKSI['rapikan-tinjau']({ dataset: { awal: '1' } });
  };
  // Rapikan hanya untuk naskah yang judul babnya belum (atau baru satu) memakai Heading 1. Naskah yang babnya sudah ber-Heading 1
  // tidak ditawari sama sekali, supaya baris daftar isi atau "BAB 1" tidak berubah menjadi bab palsu.
  HP.bisaRapikan = (m) => !!(m && m.blok) && DX.susun(m).bab.length < 2;
  HP.perluRapikan = (m, lini) => { if (!HP.bisaRapikan(m)) return false; const R = HP.rencanaRapikan(m, lini); return R.length > 0 && (!m.blok.some((b) => b.t === 'h1') || R.some((x) => x.jenis === 'h1' && !x.tidak_yakin)); };
  // ZIP dari Novela Studio (paket platform): novelah/01-info-buku.txt, novelah/bab/NN.txt, sampul
  // Novela Studio: ZIP paket lengkap (berisi .docx buku utuh) diutamakan; ZIP unggah platform (novelah/ + karyakarsa/) sebagai cadangan.
  // ZIP di dalam ZIP (mis. unggah-platform.zip di dalam paket lengkap) dibuka otomatis.
  const XMLE = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  HP.bacaDocxNovela = (xml) => {
    // paragraf: { gaya, teks, putus } dari word/document.xml buatan Novela Studio
    const par = []; (xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).forEach((p) => { const g = (p.match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || ''; const t = XMLE((p.match(/<w:t[^>]*>[\s\S]*?<\/w:t>/g) || []).map((x) => x.replace(/<[^>]+>/g, '')).join('')); par.push({ gaya: g, teks: t.trim(), putus: /<w:br w:type="page"\/>/.test(p) }); });
    const blok = []; let kata = 0; let ai = ''; let persembahan = []; let halaman = 0; let lewati = false; let sudahIsi = false; let jenisKini = '';
    const jenisBelakang = (j) => (/catatan|author'?s note/i.test(j) ? 'catatan' : /^(tentang|about)\b/i.test(j) ? 'tentang' : /karya lain|more (stories )?by/i.test(j) ? 'karya' : 'lain');
    for (let i = 0; i < par.length; i++) {
      const x = par[i]; if (x.putus) { halaman++; lewati = false; continue; } if (!x.teks && x.gaya !== 'Pemisah') continue;
      if (x.gaya === 'Heading1') {
        if (/^(daftar isi|contents)$/i.test(x.teks)) { lewati = true; continue; }
        const n = par[i + 1]; lewati = false;
        if (persembahan.length && !blok.some((b) => b.jenis === 'persembahan')) { blok.push({ t: 'h1', runs: [{ x: 'Persembahan' }], bagian: 'depan', jenis: 'persembahan' }); persembahan.forEach((t) => blok.push({ t: 'p', runs: [{ x: t, i: true }] })); }
        if (n && n.gaya === 'Heading2') { const ep = /^(epilog|epilogue|prolog|prologue)\b/i.test(x.teks); blok.push({ t: 'h1', runs: [{ x: ep ? x.teks.replace(/\s*[:·].*$/, '') : n.teks }], bagian: 'bab', tanpa_nomor: ep }); i++; sudahIsi = true; }
        else blok.push({ t: 'h1', runs: [{ x: x.teks }], bagian: 'belakang', jenis: jenisBelakang(x.teks) });
        jenisKini = blok[blok.length - 1].jenis || '';
        continue;
      }
      if (lewati) continue;
      if (!sudahIsi && !blok.length) { // halaman awal: judul, hak cipta, persembahan
        if (x.gaya === 'Kecil') { if (/kecerdasan buatan|generative ai|\bAI\b|Gemini/i.test(x.teks)) ai = x.teks; continue; }
        if (x.gaya === 'Subtitle' && halaman >= 2) { persembahan.push(x.teks); continue; }
        continue;
      }
      if (x.gaya === 'Pemisah') { blok.push({ t: 'pemisah', runs: [{ x: '* * *' }] }); continue; }
      if (jenisKini === 'karya') { blok.push({ t: '_karya', x: x.teks }); continue; }
      kata += PB.jumlahKata(x.teks); blok.push({ t: 'p', runs: [{ x: x.teks }] });
    }
    return { blok: HP.rakitKarya(blok), kata, ai };
  };
  // Baris "Karya Lain" (judul, tagline, ..., kalimat penutup) → satu blok kartu bergambar + penutup rata tengah
  const RE_PENUTUP_KARYA = /^(temukan|find|discover|baca juga|ikuti)\b/i;
  HP.rakitKarya = (blok) => {
    const out = []; let baris = [];
    const tutup = () => { if (!baris.length) return; const pen = baris.filter((t) => RE_PENUTUP_KARYA.test(t)); const isi = baris.filter((t) => !RE_PENUTUP_KARYA.test(t)); const daftar = [];
      for (let i = 0; i < isi.length; i += 2) daftar.push({ judul: isi[i], tagline: isi[i + 1] || '' });
      if (daftar.length) out.push({ t: 'karya', daftar }); pen.forEach((t) => out.push({ t: 'p', tengah: true, kecil: true, runs: [{ x: t, i: true }] })); baris = []; };
    blok.forEach((b) => { if (b.t === '_karya') baris.push(b.x); else { tutup(); out.push(b); } }); tutup(); return out;
  };
  // Kartu Karya Lain dari EPUB Novela (judul, tagline, sampul mini): lebih tepat daripada teks .docx
  HP.karyaDariEpub = async (zipEpub) => {
    const f = zipEpub.file(/(^|\/)karya\.xhtml$/i)[0]; if (!f) return null; const html = await f.async('string'); const dir = f.name.replace(/[^/]*$/, ''); const daftar = [];
    for (const m of html.matchAll(/<div class="karya[^"]*">([\s\S]*?)<\/div>/g)) {
      const src = (m[1].match(/<img[^>]*src="([^"]+)"/) || [])[1]; const j = (m[1].match(/<p class="kj">([\s\S]*?)<\/p>/) || [])[1]; const t = (m[1].match(/<p class="kt">([\s\S]*?)<\/p>/) || [])[1];
      if (!j) continue; let data = ''; const g = src && zipEpub.file(dir + src); if (g) data = `data:image/${/png$/i.test(src) ? 'png' : 'jpeg'};base64,` + await g.async('base64');
      daftar.push({ judul: XMLE(j.replace(/<[^>]+>/g, '')).trim(), tagline: t ? XMLE(t.replace(/<[^>]+>/g, '')).trim() : '', data });
    }
    return daftar.length ? daftar : null;
  };
  // Pasang gambar sampul ke blok karya: dari EPUB bila ada, jika tidak dari proyek di dashboard yang judulnya sama
  HP.pasangGambarKarya = (model, dariEpub) => {
    const norm = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); let n = 0;
    model.blok.forEach((b) => { if (b.t !== 'karya') return; if (dariEpub) b.daftar = dariEpub.map((x) => ({ judul: x.judul, tagline: x.tagline, data: x.data }));
      b.daftar.forEach((x) => { let data = x.data; delete x.data; if (!data) { const pr = (S.proyek || []).find((q) => q.id !== (S.pk && S.pk.id) && norm(q.judul) === norm(x.judul) && q.sampul && (q.sampul.jadi || q.sampul.mini)); if (pr) data = pr.sampul.jadi || pr.sampul.mini; }
        if (data) { const rid = 'karya' + (++n); model.gambar[rid] = { data, mime: /^data:image\/png/.test(data) ? 'image/png' : 'image/jpeg', nama: rid }; x.rid = rid; } }); });
  };
  const bukaZipNovela = async (zip) => { // kumpulkan berkas dari ZIP dan ZIP-di-dalamnya (satu tingkat)
    const semua = [zip]; for (const z of zip.file(/\.zip$/i)) { try { semua.push(await root.JSZip.loadAsync(await z.async('uint8array'))); } catch (e) { /* bukan ZIP */ } }
    const cari = (re) => { for (const z of semua) { const f = z.file(re); if (f.length) return f; } return []; };
    return { cari };
  };
  UNGGAH['zip-novela'] = async (f) => {
    const p = S.pk; const hasil = await U.sibuk('Membaca ZIP Novela…', async () => {
      const Z = await bukaZipNovela(await root.JSZip.loadAsync(f)); let blok = []; let kata = 0; let judul = ''; let sinopsis = ''; let ai = ''; let sumber = '';
      const docx = Z.cari(/^[^/]+\.docx$/i)[0];
      if (docx) { const dz = await root.JSZip.loadAsync(await docx.async('uint8array')); const xml = dz.file('word/document.xml') ? await dz.file('word/document.xml').async('string') : ''; const r = HP.bacaDocxNovela(xml); if (r.blok.some((b) => b.bagian === 'bab')) { blok = r.blok; kata = r.kata; ai = r.ai; sumber = 'paket'; } }
      if (!blok.length) {
        const babF = Z.cari(/(^|\/)novelah\/bab\/\d+\.txt$/).sort((a, b) => a.name.localeCompare(b.name));
        if (!babF.length) throw new Error('ZIP ini bukan ekspor Novela Studio. Gunakan "Paket lengkap" (disarankan) atau "Unggah platform" dari menu Ekspor Novela Studio.');
        for (const bf of babF) { const t = (await bf.async('string')).replace(/\r/g, ''); const [satu, ...sisa] = t.split('\n'); blok.push({ t: 'h1', runs: [{ x: satu.replace(/^(Bab|Chapter)\s+\d+\s*:\s*/i, '').trim() }], bagian: 'bab' }); sisa.join('\n').split(/\n\s*\n/).map((x) => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).forEach((par) => { kata += PB.jumlahKata(par); blok.push(/^(\*\s*){3}$/.test(par) ? { t: 'pemisah', runs: [{ x: '* * *' }] } : { t: 'p', runs: [{ x: par }] }); }); }
        const ep = Z.cari(/(^|\/)karyakarsa\/bab\/\d*-?epilog-naskah\.txt$/i)[0];
        if (ep) { blok.push({ t: 'h1', runs: [{ x: 'Epilog' }], bagian: 'bab', tanpa_nomor: true }); (await ep.async('string')).replace(/\r/g, '').split(/\n\s*\n/).map((x) => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).forEach((par) => { kata += PB.jumlahKata(par); blok.push(/^(\*\s*){3}$/.test(par) ? { t: 'pemisah', runs: [{ x: '* * *' }] } : { t: 'p', runs: [{ x: par }] }); }); }
        sumber = 'platform';
      }
      const info = Z.cari(/novelah\/01-info-buku\.txt$/)[0]; if (info) { const t = await info.async('string'); const mj = t.match(/JUDUL:\s*\n(.+)/); if (mj) judul = mj[1].trim(); const ms = t.match(/SINOPSIS:\s*\n([\s\S]*?)\n\s*\n(?:TAGLINE|GENRE|TAG)/); if (ms) sinopsis = ms[1].trim(); }
      const meta = Z.cari(/^blurb-dan-metadata\.txt$/i)[0]; if (meta) { const t = (await meta.async('string')).replace(/\r/g, ''); const mj = t.match(/^JUDUL:\s*(.+)$/m); if (mj && !judul) judul = mj[1].trim(); const ms = t.match(/BLURB PANJANG:\s*\n([\s\S]*?)\n\s*\n[A-Z ()]+:/); if (ms) sinopsis = ms[1].trim(); }
      const aiF = !ai && Z.cari(/^pernyataan-ai\.txt$/i)[0]; if (aiF) ai = (await aiF.async('string')).trim().split(/\n\s*\n/)[0];
      const sampul = Z.cari(/(^|\/)sampul-1600x2560\.jpg$/)[0]; const sampulB = Z.cari(/(^|\/)sampul-belakang[^/]*\.(jpe?g|png)$/i)[0];
      const model = { blok, gambar: {}, catatan: {}, temuan: [], statistik: { kata, paragraf: blok.length, gambar: 0, tabel: 0 } };
      let dariEpub = null; const epub = sumber === 'paket' && Z.cari(/^[^/]+\.epub$/i)[0]; if (epub) { try { dariEpub = await HP.karyaDariEpub(await root.JSZip.loadAsync(await epub.async('uint8array'))); } catch (e) { /* EPUB tidak terbaca: pakai teks .docx */ } }
      HP.pasangGambarKarya(model, dariEpub);
      return { model, judul, sinopsis, ai, sumber, sampul: sampul ? 'data:image/jpeg;base64,' + await sampul.async('base64') : '', belakang: sampulB ? `data:image/${/png$/i.test(sampulB.name) ? 'png' : 'jpeg'};base64,` + await sampulB.async('base64') : '' };
    });
    if (!hasil) return;
    if (p.naskah) p.versi_naskah.push({ nama_file: p.naskah.nama_file, diunggah: p.naskah.diunggah, kata: (p.naskah.model.statistik || {}).kata || 0 }); delete p.naskah_asli;
    p.naskah = { nama_file: f.name, diunggah: new Date().toISOString(), model: hasil.model, sumber: 'novela', jenis_zip: hasil.sumber };
    if (hasil.ai) p.metadata.ai_novela = hasil.ai; // tidak diisikan otomatis; tombol "Pakai pernyataan dari Novela" di Ringkasan
    if (hasil.judul && !p.judul) p.judul = hasil.judul; if (hasil.sinopsis && !p.metadata.sinopsis) p.metadata.sinopsis = hasil.sinopsis;
    if (hasil.sampul) { p.sampul.jadi = hasil.sampul; if (!p.sampul.jadi_logo) p.sampul.jadi_logo = Object.assign({}, SP.LOGO_JADI_BAWAAN); p.sampul.mini = await U.gambarKecil(hasil.sampul, 240, 0.8); }
    if (hasil.belakang) { p.sampul.jadi_belakang = hasil.belakang; if (!p.sampul.jadi_belakang_logo) p.sampul.jadi_belakang_logo = Object.assign({}, SP.LOGO_BELAKANG_BAWAAN); }
    PB.setTahap(p, 'masuk', 'selesai'); PB.setTahap(p, 'template', 'selesai', 'Dari Novela Studio'); await U.simpanProyek(p, true); if (hasil.sumber === 'platform') U.toast('ZIP unggah platform tidak memuat persembahan, Catatan Penulis, Tentang penulis, dan Karya Lain. Unggah "Paket lengkap" dari Novela Studio agar halaman pelengkap ikut.', 'peringatan');
    U.toast('Novel dari Novela Studio terbaca' + (hasil.sumber === 'paket' ? ' (paket lengkap, termasuk halaman pelengkap).' : '.') + (hasil.sampul ? ' Sampul Novela dipakai sebagai sampul jadi.' : '') + (hasil.sampul && !hasil.belakang ? ' ZIP Novela hanya memuat sampul depan: unggah sampul belakang di tab Sampul → Sampul jadi agar tidak dibuat otomatis.' : ''), hasil.sampul && !hasil.belakang ? 'peringatan' : 'ok'); U.renderTetap();
  };

  // book chapter
  const naskahBookChapter = (p) => {
    const HW = root.PBHalWeb; const STB = HW.STATUS_BAB; const aktif = p.bab_penulis.filter((b) => !['ditolak', 'abstrak'].includes(b.status)).length; const abstrak = p.bab_penulis.filter((b) => b.status === 'abstrak').length;
    const sub = p.cfc.subtema || []; const opsiSub = (v) => `<option value="">—</option>` + sub.map((x) => `<option value="${x.id}"${x.id === v ? ' selected' : ''}>${esc(x.nama || '(tanpa nama)')}</option>`).join('');
    return `${HW.panelCfc(p)}<div class="panel sorot"><h2>Bab-bab book chapter</h2><p class="kecil">Satu berkas .docx untuk setiap bab (template "satu bab book chapter"). ${aktif} bab aktif${abstrak ? ` · <b>${abstrak} abstrak menunggu keputusan</b>` : ''}${aktif < 5 ? ' · <span class="kuning">minimal 5 bab dianjurkan</span>' : ''}.</p>
      <table class="tabel"><tr><th>#</th><th>Judul bab</th>${sub.length ? '<th>Subtema</th>' : ''}<th>Penulis</th><th>Korespondensi</th><th>Status</th><th>Naskah</th><th></th></tr>
      ${p.bab_penulis.map((b, i) => `<tr${b.status === 'ditolak' ? ' class="redup"' : ''}><td>${i + 1}</td><td><input data-ikat="pp:bab_penulis.${i}.judul" value="${esc(b.judul)}">${b.abstrak || b.berkas_link ? `<button class="kecil" data-aksi="bab-abstrak" data-i="${i}">Abstrak</button>` : ''}</td>
        ${sub.length ? `<td><select data-ikat="pp:bab_penulis.${i}.subtema_id" data-render="1">${opsiSub(b.subtema_id)}</select></td>` : ''}
        <td><select multiple size="3" data-ikat-multi="${i}">${U.opsiPenulis(b.penulis_ids || [])}</select></td>
        <td><select data-ikat="pp:bab_penulis.${i}.korespondensi_id">${U.opsiPenulis(b.korespondensi_id, '—')}</select></td>
        <td><select data-ikat="pp:bab_penulis.${i}.status" data-render="1">${Object.entries(STB).map(([v, t]) => `<option value="${v}"${b.status === v ? ' selected' : ''}>${t}</option>`).join('')}</select></td>
        <td>${b.naskah ? `<span class="kecil">${esc(b.naskah.nama_file)}</span><br>${ringkasTemuan(b.naskah.model)} <span class="kecil">${(b.naskah.model.statistik.kata || 0).toLocaleString('id-ID')} kata</span>` : '<span class="kosong">belum</span>'}<br><input type="file" accept=".docx" data-unggah="bab" data-bab="${b.id}" style="max-width:190px"></td>
        <td><button class="kecil" data-aksi="bab-geser" data-i="${i}" data-arah="-1">↑</button><button class="kecil" data-aksi="bab-geser" data-i="${i}" data-arah="1">↓</button>${b.naskah ? `<button class="kecil" data-aksi="bab-lihat" data-i="${i}">Lihat</button>` : ''}<button class="kecil" data-aksi="bab-pesan" data-i="${i}" title="Pesan WhatsApp ke penulis">WA</button><button class="kecil bahaya" data-aksi="bab-hapus" data-i="${i}">×</button></td></tr>`).join('') || '<tr><td colspan="8" class="kosong">Belum ada bab. Tambahkan manual atau impor pendaftar dari Google Form di panel Call for chapter.</td></tr>'}</table>
      <div class="aksi"><button class="utama" data-aksi="bab-tambah">+ Tambah bab</button>${templateTombol(p)}</div><div class="aksi">${tombolTahap(p, 'masuk')} ${tombolTahap(p, 'template')}</div></div>
      <div class="panel"><h2>Bagian depan (opsional)</h2><p class="kecil">Prakata editor atau kata pengantar, satu berkas .docx dengan Heading 1 "Prakata".</p><input type="file" accept=".docx" data-unggah="naskah-depan">${p.naskah_depan ? `<p>Aktif: <b>${esc(p.naskah_depan.nama_file)}</b></p>` : ''}${panelKataGanti(p)}</div>`;
  };
  document.addEventListener('change', async (e) => { const el = e.target; if (el.dataset && el.dataset.ikatMulti != null && S.pk) { const i = +el.dataset.ikatMulti; S.pk.bab_penulis[i].penulis_ids = Array.from(el.selectedOptions).map((o) => o.value); if (!S.pk.bab_penulis[i].korespondensi_id) S.pk.bab_penulis[i].korespondensi_id = S.pk.bab_penulis[i].penulis_ids[0] || ''; await U.simpanProyek(S.pk); } });
  AKSI['bab-tambah'] = async () => { S.pk.bab_penulis.push({ id: PB.id('bab'), judul: '', penulis_ids: [], korespondensi_id: '', status: 'masuk', naskah: null, subtema_id: '', abstrak: '' }); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['bab-hapus'] = async (el) => { if (!U.konfirmasi('Hapus bab ini dari proyek?')) return; S.pk.bab_penulis.splice(+el.dataset.i, 1); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['bab-geser'] = async (el) => { const a = S.pk.bab_penulis; const i = +el.dataset.i, j = i + +el.dataset.arah; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['bab-lihat'] = (el) => { const b = S.pk.bab_penulis[+el.dataset.i]; const s = DX.susunBab(b.naskah.model); U.modal(b.judul || s.judul || 'Bab', `${statistik(b.naskah.model)}<h3>Cek template</h3>${daftarTemuan(b.naskah.model)}<h3>Pratinjau</h3><div class="naskah"><h1>${esc(s.judul)}</h1><p><b>${esc(s.penulis.join(', '))}</b><br><i>${esc(s.afiliasi.join('; '))}</i></p>${U.htmlBlok(s.abstrak, b.naskah.model.gambar)}${U.htmlBlok(s.blok, b.naskah.model.gambar, 300)}</div>`, { lebar: true }); };
  UNGGAH.bab = async (f, el) => {
    const b = S.pk.bab_penulis.find((x) => x.id === el.dataset.bab); const m = await U.sibuk('Membaca bab…', () => bacaDocx(f)); if (!m) return;
    b.naskah = { nama_file: f.name, diunggah: new Date().toISOString(), model: m }; const s = DX.susunBab(m); if (!b.judul) b.judul = s.judul;
    if (!b.penulis_ids.length && s.penulis.length) { for (const nm of s.penulis) { const u = U.uraiNama(nm); let o = S.penulis.find((x) => x.nama.toLowerCase() === u.nama.toLowerCase()); if (!o) { o = PB.penulisBaru(Object.assign(u, { afiliasi: s.afiliasi[0] || '' })); S.penulis.push(o); await U.simpan('penulis', o, true); } b.penulis_ids.push(o.id); } b.korespondensi_id = b.penulis_ids[0] || ''; }
    await U.simpanProyek(S.pk, true); U.toast(`Bab terbaca: ${m.statistik.kata.toLocaleString('id-ID')} kata.`, 'ok'); U.renderTetap();
  };
  UNGGAH['naskah-depan'] = async (f) => { const m = await U.sibuk('Membaca…', () => bacaDocx(f)); if (!m) return; S.pk.naskah_depan = { nama_file: f.name, diunggah: new Date().toISOString(), model: m }; await U.simpanProyek(S.pk, true); U.renderTetap(); };

  // ---------------- TAB: Editorial ----------------
  // putaran revisi: catatan editor → penulis merevisi → editor memeriksa → penulis menyetujui (sampai proof final)
  const panelRevisi = (p) => {
    const R = p.revisi || [];
    const st = (r) => (r.disetujui ? `<span class="hijau">disetujui penulis ${PB.tanggalID(r.disetujui)}</span>` : r.kembali ? `<span class="kuning">revisi diterima ${PB.tanggalID(r.kembali)}, perlu diperiksa</span>` : r.dikirim ? `<span class="kuning">menunggu revisi penulis sejak ${PB.tanggalID(r.dikirim)}</span>` : '<span class="redup">draf catatan</span>');
    return `<div class="panel"><h2>Putaran revisi</h2><p class="kecil">Setiap putaran: editor mengirim catatan, penulis merevisi dan mengirim balik, lalu penulis menyetujui hasilnya. Tandai putaran terakhir sebagai proof final.</p>
      ${R.map((r, i) => `<details class="kartu"${i === R.length - 1 && !r.disetujui ? ' open' : ''}><summary><b>Putaran ${r.ke}${r.final ? ' (proof final)' : ''}</b> · ${st(r)}</summary>
        ${U.f.area('Catatan editor', `pp:revisi.${i}.catatan_editor`, r.catatan_editor, { baris: 4 })}
        <div class="grid3">${U.f.tanggal('Dikirim ke penulis', `pp:revisi.${i}.dikirim`, r.dikirim, { render: true })}${U.f.tanggal('Revisi diterima', `pp:revisi.${i}.kembali`, r.kembali, { render: true })}${U.f.tanggal('Disetujui penulis', `pp:revisi.${i}.disetujui`, r.disetujui, { render: true })}</div>
        ${U.f.area('Tanggapan penulis', `pp:revisi.${i}.catatan_penulis`, r.catatan_penulis, { baris: 2 })}
        <div class="baris" style="align-items:center">${U.f.cek('Proof final (setelah disetujui, naskah dikunci untuk layout)', `pp:revisi.${i}.final`, r.final, { render: true })}<span style="flex:1"></span><button class="kecil" data-aksi="revisi-pdf" data-i="${i}">⬇ Catatan revisi (PDF)</button><button class="kecil bahaya" data-aksi="revisi-hapus" data-i="${i}">Hapus</button></div></details>`).join('') || '<p class="kosong">Belum ada putaran revisi.</p>'}
      <div class="aksi"><button class="kecil" data-aksi="revisi-tambah">+ Putaran revisi baru</button></div></div>`;
  };
  AKSI['revisi-tambah'] = async () => { const p = S.pk; p.revisi = p.revisi || []; const akhir = p.revisi[p.revisi.length - 1]; if (akhir && !akhir.disetujui && !U.konfirmasi(`Putaran ${akhir.ke} belum disetujui penulis. Tetap buat putaran baru?`)) return; p.revisi.push({ id: PB.id('rv'), ke: p.revisi.length + 1, tanggal: PB.hariIni(), catatan_editor: '', dikirim: '', kembali: '', disetujui: '', catatan_penulis: '', final: false }); if ((p.tahapan.penyuntingan || {}).status === 'belum') PB.setTahap(p, 'penyuntingan', 'proses'); await U.simpanProyek(p, true); U.renderTetap(); };
  AKSI['revisi-hapus'] = async (el) => { const p = S.pk; if (!U.konfirmasi('Hapus putaran revisi ini?')) return; p.revisi.splice(+el.dataset.i, 1); p.revisi.forEach((r, i) => { r.ke = i + 1; }); await U.simpanProyek(p, true); U.renderTetap(); };
  AKSI['revisi-pdf'] = async (el) => {
    const p = S.pk; const r = p.revisi[+el.dataset.i]; const pr = S.set.profil;
    const dok = { judul: 'Catatan Revisi', judul_berkas: `Catatan Revisi Putaran ${r.ke} - ${p.judul}`, blok: [
      { t: 'judul', teks: `CATATAN REVISI NASKAH${r.final ? ' (PROOF FINAL)' : ''}` }, { t: 'nomor', teks: `Putaran ${r.ke}` },
      { t: 'tabel', tanpa_garis: true, lebar: [0.3, 0.7], baris: [['Judul', ': ' + p.judul + (p.subjudul ? ': ' + p.subjudul : '')], ['Penulis', ': ' + (PB.bylineSampul(p, U.kamus()) || '-')], ['Tanggal', ': ' + PB.tanggalID(r.dikirim || PB.hariIni())], ['Editor', ': ' + (p.metadata.penyunting || pr.direktur || '')]] },
      { t: 'p', teks: '**Catatan editor**', sebelum: 6 }, { t: 'kotak', teks: r.catatan_editor || '-', ukuran: 10 },
      { t: 'p', teks: r.final ? 'Mohon periksa proof final ini. Bila sudah sesuai, berikan persetujuan tertulis; setelah itu naskah dikunci untuk tata letak dan pengajuan ISBN.' : 'Mohon kirimkan naskah hasil revisi beserta tanggapan atas setiap catatan.' },
      { t: 'ttd', kolom: [{ atas: ' ', jabatan: 'Penulis,', nama: PB.bylineSampul(p, U.kamus()) || '' }, { atas: `${pr.kota || ''}, ${PB.tanggalID(r.dikirim || PB.hariIni())}`, jabatan: 'Editor,', nama: p.metadata.penyunting || pr.direktur || '' }] }
    ] };
    const b = await U.sibuk('Membuat PDF…', () => DK.pdf(dok, pr)); if (b) U.unduh(b, PB.namaBerkas(dok.judul_berkas) + '.pdf');
  };
  TAB_FN.editorial = async (p) => {
    const pn = p.penilaian; if (!pn.kriteria || !pn.kriteria.length) { pn.kriteria = DK.KRITERIA_PENILAIAN[p.lini === 'novel' ? 'novel' : 'akademik'].map((n) => ({ nama: n, skor: '' })); U.simpanProyek(p); }
    const total = pn.kriteria.reduce((s, k) => s + (Number(k.skor) || 0), 0);
    const ceklis = (S.set.checklist[p.lini === 'novel' ? 'novel' : 'akademik'] || []);
    const kamus = U.kamus(); const orang = PB.bookChapter(p) ? PB.penulisProyek(p, kamus).penulis : PB.penulisProyek(p, kamus).penulis;
    return `<div class="grid2"><div class="panel"><h2>Penilaian kelayakan</h2>
      <table class="tabel"><tr><th>Aspek</th><th>Skor</th></tr>${pn.kriteria.map((k, i) => `<tr><td>${esc(k.nama)}</td><td><select data-ikat="pp:penilaian.kriteria.${i}.skor" data-tipe="angka" data-render="1">${['', 1, 2, 3, 4, 5].map((v) => `<option value="${v}"${String(k.skor) === String(v) ? ' selected' : ''}>${v === '' ? '—' : v}</option>`).join('')}</select></td></tr>`).join('')}<tr class="total"><td>Jumlah</td><td>${total} / ${pn.kriteria.length * 5}</td></tr></table>
      <div class="grid2">${U.f.teks('Penilai', 'pp:penilaian.penilai', pn.penilai)}${U.f.tanggal('Tanggal', 'pp:penilaian.tanggal', pn.tanggal)}</div>
      ${U.f.pilih('Keputusan', 'pp:penilaian.keputusan', pn.keputusan, [{ v: '', t: '— belum —' }, { v: 'terima', t: 'Diterima' }, { v: 'revisi_kecil', t: 'Diterima dengan revisi kecil' }, { v: 'revisi_besar', t: 'Revisi besar, dinilai ulang' }, { v: 'tolak', t: 'Ditolak' }])}
      ${U.f.area('Catatan penilai', 'pp:penilaian.catatan', pn.catatan, { baris: 3 })}
      <div class="aksi">${U.tombolFormat('dok', { jenis: 'kendali' }, 'Lembar kendali editorial:')}</div><div class="aksi">${tombolTahap(p, 'penilaian')}</div></div>
      <div class="panel"><h2>Telaah & penyuntingan isi</h2>
      ${p.telaah.map((t, i) => `<div class="kartu"><div class="grid2">${U.f.teks('Penelaah', `pp:telaah.${i}.reviewer`, t.reviewer)}${U.f.tanggal('Tanggal', `pp:telaah.${i}.tanggal`, t.tanggal)}</div>${U.f.pilih('Rekomendasi', `pp:telaah.${i}.rekomendasi`, t.rekomendasi, [{ v: '', t: '—' }, { v: 'terima', t: 'Layak terbit' }, { v: 'revisi', t: 'Layak setelah revisi' }, { v: 'tolak', t: 'Tidak layak' }], { render: false })}${U.f.area('Catatan telaah', `pp:telaah.${i}.catatan`, t.catatan, { baris: 3 })}<div class="aksi">${U.tombolFormat('dok', { jenis: 'telaah', i }, 'Lembar telaah:')}<button class="kecil bahaya" data-aksi="hapus-telaah" data-i="${i}">Hapus</button></div></div>`).join('') || '<p class="kosong">Belum ada telaah.</p>'}
      <div class="aksi"><button class="kecil" data-aksi="tambah-telaah">+ Tambah telaah</button>${U.tombolFormat('dok', { jenis: 'telaah', i: -1 }, 'Formulir kosong:')}</div>
      <p class="kecil">Naskah revisi diunggah lewat tab Naskah; versi lama tetap tercatat sebagai jejak editorial.</p><div class="aksi">${tombolTahap(p, 'penyuntingan')}</div></div></div>
      ${panelRevisi(p)}
      <div class="grid2"><div class="panel"><h2>Checklist kebijakan</h2><p class="kecil">Sebaiknya lengkap sebelum pengajuan ISBN. Tidak menghentikan alur.</p>${ceklis.map((c) => U.f.cek(esc(c.teks), `pp:checklist.${c.id}`, p.checklist[c.id])).join('')}
      <p class="kecil">${ceklis.filter((c) => p.checklist[c.id]).length} dari ${ceklis.length} tercentang.</p></div>
      <div class="panel"><h2>Persetujuan akhir penulis</h2>${U.f.tanggal('Tanggal disetujui', 'pp:persetujuan.tanggal', p.persetujuan.tanggal)}${U.f.area('Catatan', 'pp:persetujuan.catatan', p.persetujuan.catatan, { baris: 2 })}
      <p class="kecil">Penulis menandatangani satu dokumen saja: <b>Perjanjian dan Persetujuan Penerbitan</b> (${PB.bookChapter(p) ? 'satu per bab, ditandatangani penulis bab itu' : 'satu untuk semua penulis'}). Lembar kendali editorial cukup ditandatangani editor dan penerbit.</p><div class="aksi">${HP.tombolPerjanjian(p)}</div><div class="aksi">${U.tombolFormat('dok', { jenis: 'kendali' }, 'Lembar kendali editorial:')}</div><div class="aksi">${tombolTahap(p, 'persetujuan')}</div></div></div>`;
  };
  AKSI['tambah-telaah'] = async () => { S.pk.telaah.push({ reviewer: '', tanggal: PB.hariIni(), rekomendasi: '', catatan: '' }); if (S.pk.tahapan.penyuntingan.status === 'belum') PB.setTahap(S.pk, 'penyuntingan', 'proses'); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['hapus-telaah'] = async (el) => { S.pk.telaah.splice(+el.dataset.i, 1); await U.simpanProyek(S.pk, true); U.renderTetap(); };

  // ---------------- TAB: Pemeriksaan ----------------
  const muatKamus = () => new Promise((res, rej) => { if (root.PB_KAMUS_DASAR) return res(); const s = document.createElement('script'); s.src = 'js/kamus.js'; s.onload = res; s.onerror = () => rej(new Error('Kamus gagal dimuat.')); document.head.appendChild(s); });
  TAB_FN.periksa = async (p) => {
    const h = p.periksa.hasil; const adaNaskah = PB.bookChapter(p) ? p.bab_penulis.some((b) => b.naskah) : !!(p.naskah && p.naskah.model);
    const daftar = h ? h.kelompok.map((k) => `<details class="temuan"${k.tingkat !== 'info' && h.kelompok.length < 12 ? ' open' : ''}><summary><span class="badge b-${k.tingkat}">${k.tingkat}</span> ${esc(k.judul)} <span class="kecil">(${k.jumlah})</span></summary><div class="isi">${k.keterangan ? `<p class="kecil">${esc(k.keterangan)}</p>` : ''}<ul>${k.item.slice(0, 80).map((x) => `<li><span class="kode">${esc(x.lokasi || '')}</span> ${x.kata ? `<b>${esc(x.kata)}</b>` : ''}${x.saran ? ` → <span class="hijau">${esc(x.saran)}</span>` : ''}${x.jumlah > 1 ? ` <span class="kecil">(${x.jumlah}×)</span>` : ''}${k.kode === 'mirip' && x.kata && x.saran ? ` <button class="kecil utama" data-aksi="mirip-ganti" data-kata="${esc(x.kata)}" data-saran="${esc(x.saran)}" title="Ganti kata ini di seluruh naskah">Ganti</button>` : ''}${(k.kode === 'ejaan' || k.kode === 'mirip') && x.kata ? ` <button class="kecil" data-aksi="kenal-kata" data-kata="${esc(x.kata)}">Kenal</button>` : ''}${x.konteks ? `<div class="kutip">${esc(x.konteks)}</div>` : ''}</li>`).join('')}</ul>${k.item.length > 80 ? `<p class="kecil">… ${k.jumlah - 80} temuan lain ada di laporan.</p>` : ''}${KODE_NOMOR.includes(k.kode) ? '<button class="kecil utama" data-aksi="nomor-tinjau">Rapikan penomoran</button>' : ''}<button class="kecil" data-aksi="abaikan-kelompok" data-kode="${k.kode}">Abaikan jenis temuan ini untuk buku ini</button></div></details>`).join('') : '';
    return `<div class="panel sorot"><h2>Pemeriksaan otomatis</h2><p class="kecil">Ejaan (kamus kata dasar ±30.000 kata + imbuhan), kata tidak baku, kata depan, spasi & tanda baca, kata ganda, huruf kapital${p.lini !== 'novel' ? ', sitasi ↔ daftar pustaka (termasuk tahun yang beda), keseragaman format daftar pustaka dan sitasi, rujukan tabel/gambar, penomoran keterangan, struktur bab' : ''}, tabel yang terlalu lebar atau bersel gabung, tabel berupa gambar, gambar buram atau melayang${p.lini !== 'novel' ? ', tabel/gambar tanpa sumber' : ''}. Temuan tidak menghentikan tahap. Kesalahan yang tetap berupa kata benar (misalnya "dari" tertulis "dan") tidak tertangkap; bacaan editor tetap diperlukan.</p>
      <div class="aksi"><button class="utama" data-aksi="jalankan-periksa"${adaNaskah ? '' : ' disabled'}>${h ? 'Periksa ulang' : 'Jalankan pemeriksaan'}</button>${h ? U.tombolFormat('dok', { jenis: 'proofreading' }, 'Laporan:') : ''}<button class="kecil" data-aksi="nav" data-ke="#/pengaturan/kamus">Kamus penerbit (${S.set.kamus.length} kata)</button></div>
      ${adaNaskah ? panelPerbaikan(p) : ''}
      ${h ? `<p>Diperiksa ${PB.tanggalID(h.tanggal)} · ${h.kata.toLocaleString('id-ID')} kata · <span class="badge b-galat">${h.ringkas.galat} galat</span> <span class="badge b-peringatan">${h.ringkas.peringatan} peringatan</span> <span class="badge b-info">${h.ringkas.info} catatan</span></p>` : ''}
      ${p.periksa.abaikan.length ? `<p class="kecil">Diabaikan: ${p.periksa.abaikan.map((x) => `<span class="chip">${esc(x)}<button data-aksi="batal-abaikan" data-kode="${esc(x)}">×</button></span>`).join('')}</p>` : ''}
      <div class="aksi">${tombolTahap(p, 'proofreading')}</div></div>${p.lini !== 'novel' && adaNaskah ? panelNomor(p) : ''}${daftar}`;
  };
  // ---------------- Rapikan penomoran tabel & gambar (buku akademik & book chapter) ----------------
  // Mengubah teks keterangan dan rujukan langsung di model naskah, jadi layout PDF/EPUB dan ekspor Word ikut memakai nomor baru.
  // Isi asli setiap paragraf yang diubah disimpan di p.penomoran.riwayat agar bisa dikembalikan (selama naskah belum diunggah ulang).
  const KODE_NOMOR = ['nomor_tanpa_bab', 'nomor_bab', 'nomor_loncat'];
  const sumberNomor = (p) => {
    const bc = PB.bookChapter(p); const B = U.buku(p);
    const naskah = bc ? (p.bab_penulis || []).filter((b) => b.status !== 'ditolak' && b.naskah && b.naskah.model).map((b) => ({ kunci: 'bab:' + b.id, model: b.naskah.model, diunggah: b.naskah.diunggah || '' }))
      : p.naskah && p.naskah.model ? [{ kunci: 'naskah', model: p.naskah.model, diunggah: p.naskah.diunggah || '' }] : [];
    let no = 0;
    const bab = B.bab.map((b, i) => { if (!b.tanpa_nomor) no++; return { lokasi: `Bab ${i + 1}`, judul: b.judul, nomor: bc ? null : no, blok: b.tanpa_nomor ? [] : b.blok }; });
    return { bc, bab, naskah };
  };
  const modelNomor = (p, kunci) => { if (kunci === 'naskah') return p.naskah && p.naskah.model ? { model: p.naskah.model, diunggah: p.naskah.diunggah || '' } : null; const b = (p.bab_penulis || []).find((x) => 'bab:' + x.id === kunci); return b && b.naskah && b.naskah.model ? { model: b.naskah.model, diunggah: b.naskah.diunggah || '' } : null; };
  const bisaBatal = (p) => { const r = p.penomoran && p.penomoran.riwayat && p.penomoran.riwayat[0]; return !!r && r.naskah.every((n) => { const m = modelNomor(p, n.kunci); return m && m.diunggah === n.diunggah; }); };
  const panelNomor = (p) => {
    const r = p.penomoran && p.penomoran.riwayat && p.penomoran.riwayat[0];
    return `<div class="panel"><h2>Penomoran tabel & gambar</h2><p class="kecil">${PB.bookChapter(p) ? 'Book chapter: tabel dan gambar dinomori berurutan di setiap bab tanpa nomor bab (Tabel 1, Tabel 2).' : 'Buku akademik: tabel dan gambar dinomori per bab (Tabel 2.1, Gambar 2.3).'} Gambar, Grafik, dan Bagan memakai satu urutan. Rujukan di teks dalam bab yang sama ikut diperbarui; rujukan yang tidak jelas maksudnya hanya ditandai untuk dicek. Daftar perubahan ditampilkan dulu sebelum disimpan.</p>
      <div class="aksi"><button class="utama" data-aksi="nomor-tinjau">Rapikan penomoran</button>${r && bisaBatal(p) ? `<button data-aksi="nomor-batal">Kembalikan seperti sebelum dirapikan</button>` : ''}</div>
      ${r ? `<p class="kecil">Terakhir dirapikan ${PB.tanggalID(r.tanggal)}: ${r.keterangan} keterangan dan ${r.rujukan} rujukan diubah${r.cek ? `, ${r.cek} rujukan perlu dicek manual` : ''}.${bisaBatal(p) ? '' : ' Naskah sudah diunggah ulang, jadi perapian itu tidak bisa dikembalikan lagi.'}</p>` : ''}</div>`;
  };
  const tabelNomor = (R) => {
    const ket = R.keterangan.length ? `<h3>Keterangan tabel & gambar (${R.keterangan.length})</h3><table class="tabel"><tr><th>Lokasi</th><th>Lama</th><th>Baru</th><th>Judul</th></tr>${R.keterangan.map((x) => `<tr><td>${esc(x.lokasi)}</td><td>${esc(x.label + ' ' + x.lama)}</td><td class="hijau"><b>${esc(x.label + ' ' + x.baru)}</b></td><td class="kecil">${esc(x.judul)}</td></tr>`).join('')}</table>` : '';
    const ruj = R.rujukan.length ? `<h3>Rujukan di teks (${R.rujukan.length})</h3><ul>${R.rujukan.map((x) => `<li><span class="kode">${esc(x.lokasi)}</span> ${esc(x.kata)} → <span class="hijau"><b>${esc(x.baru)}</b></span>${x.sel ? ' <span class="kecil">(di dalam tabel)</span>' : ''}<div class="kutip">${esc(x.konteks)}</div></li>`).join('')}</ul>` : '';
    const cek = R.cek.length ? `<h3>Perlu dicek manual (${R.cek.length})</h3><p class="kecil">Tidak diubah otomatis. Sesuaikan di naskah bila perlu.</p><ul>${R.cek.map((x) => `<li><span class="kode">${esc(x.lokasi)}</span> <b>${esc(x.kata)}</b>: ${esc(x.alasan)}${x.konteks ? `<div class="kutip">${esc(x.konteks)}</div>` : ''}</li>`).join('')}</ul>` : '';
    return ket + ruj + cek;
  };
  AKSI['nomor-tinjau'] = () => {
    const p = S.pk; const z = sumberNomor(p); if (!z.bab.length) return U.toast('Belum ada bab yang terbaca. Unggah naskah dulu.', 'peringatan');
    const R = root.PBPeriksa.rencanaPenomoran(z.bab); const ada = R.keterangan.length + R.rujukan.length;
    U.modal('Rapikan penomoran tabel & gambar', `${ada ? `<p>Periksa perubahan di bawah. Naskah baru berubah setelah tombol <b>Simpan perubahan</b> ditekan, dan bisa dikembalikan dari tab Pemeriksaan selama naskah belum diunggah ulang.</p>` : '<div class="info">Penomoran keterangan dan rujukan sudah rapi; tidak ada yang perlu diubah.</div>'}${tabelNomor(R)}
      <form data-kirim="nomor-terapkan"><div class="aksi">${ada ? '<button class="utama" type="submit">Simpan perubahan</button>' : ''}<button type="button" data-aksi="tutup-modal">${ada ? 'Batal' : 'Tutup'}</button></div></form>`, { lebar: true });
  };
  AKSI['nomor-terapkan'] = async () => {
    const p = S.pk; const z = sumberNomor(p); const PR = root.PBPeriksa; const R = PR.rencanaPenomoran(z.bab);
    if (!R.keterangan.length && !R.rujukan.length) { U.tutupModal(); return U.toast('Penomoran sudah rapi; tidak ada yang diubah.', 'ok'); }
    const item = []; const sudah = new Set();
    R.keterangan.concat(R.rujukan).forEach((e) => {
      if (sudah.has(e.runs)) return; sudah.add(e.runs);
      for (const n of z.naskah) { const i = n.model.blok.indexOf(e.blok); if (i >= 0) { item.push({ kunci: n.kunci, i, sel: e.sel, runs: JSON.parse(JSON.stringify(e.runs)) }); break; } }
    });
    const n = PR.terapkanPenomoran(R);
    p.penomoran = p.penomoran || {};
    p.penomoran.riwayat = [{ tanggal: new Date().toISOString(), keterangan: R.keterangan.length, rujukan: R.rujukan.length, cek: R.cek.length, naskah: z.naskah.map((x) => ({ kunci: x.kunci, diunggah: x.diunggah })), item }].concat(p.penomoran.riwayat || []).slice(0, 5);
    U.tutupModal(); await U.simpanProyek(p, true);
    U.toast(`Penomoran dirapikan: ${n} perubahan disimpan${R.cek.length ? `, ${R.cek.length} rujukan perlu dicek manual` : ''}. Layout PDF dan EPUB memakai nomor baru.`, 'ok');
    if (p.periksa && p.periksa.hasil) await AKSI['jalankan-periksa'](); else U.renderTetap();
  };
  AKSI['nomor-batal'] = async () => {
    const p = S.pk; if (!bisaBatal(p)) return U.toast('Perapian terakhir tidak bisa dikembalikan karena naskah sudah diunggah ulang.', 'peringatan');
    if (!U.konfirmasi('Kembalikan keterangan dan rujukan tabel/gambar seperti sebelum dirapikan terakhir kali?')) return;
    const r = p.penomoran.riwayat[0]; let n = 0;
    r.item.forEach((x) => {
      const m = modelNomor(p, x.kunci); const b = m && m.model.blok[x.i]; if (!b) return;
      if (x.sel) { const c = b.baris && b.baris[x.sel[0]] && b.baris[x.sel[0]][x.sel[1]]; if (!c || !c.paragraf[x.sel[2]]) return; const ps = c.paragraf[x.sel[2]]; ps.length = 0; x.runs.forEach((y) => ps.push(y)); }
      else { if (!b.runs) return; b.runs.length = 0; x.runs.forEach((y) => b.runs.push(y)); }
      n++;
    });
    p.penomoran.riwayat = p.penomoran.riwayat.slice(1);
    await U.simpanProyek(p, true); U.toast(`${n} paragraf dikembalikan seperti sebelum dirapikan.`, 'ok');
    if (p.periksa && p.periksa.hasil) await AKSI['jalankan-periksa'](); else U.renderTetap();
  };
  // ---------------- Terapkan perbaikan aman (spasi, tanda baca, kata tidak baku → baku) ----------------
  // Hanya perbaikan yang pasti aman; tebakan ejaan dan isi kalimat tidak pernah diubah. Isi asli paragraf yang diubah
  // disimpan di p.perbaikan.riwayat agar bisa dikembalikan selama naskah belum diunggah ulang.
  const sumberPerbaikan = (p) => {
    const z = [];
    if (p.naskah && p.naskah.model) z.push({ kunci: 'naskah', model: p.naskah.model, diunggah: p.naskah.diunggah || '' });
    if (PB.bookChapter(p) && p.naskah_depan && p.naskah_depan.model) z.push({ kunci: 'naskah_depan', model: p.naskah_depan.model, diunggah: p.naskah_depan.diunggah || '' });
    if (PB.bookChapter(p)) (p.bab_penulis || []).filter((b) => b.status !== 'ditolak' && b.naskah && b.naskah.model).forEach((b) => z.push({ kunci: 'bab:' + b.id, model: b.naskah.model, diunggah: b.naskah.diunggah || '' }));
    return z;
  };
  const modelPerbaikan = (p, kunci) => { if (kunci === 'naskah_depan') return p.naskah_depan && p.naskah_depan.model ? { model: p.naskah_depan.model, diunggah: p.naskah_depan.diunggah || '' } : null; return modelNomor(p, kunci); };
  const rencanaPerbaikan = (p) => {
    const naskah = sumberPerbaikan(p); const set = new Set(); naskah.forEach((n) => n.model.blok.forEach((b) => set.add(b)));
    const str = T.struktur(U.buku(p)); const R = root.PBPeriksa.rencanaPerbaikan(str, { abaikan: p.periksa.abaikan, novel: p.lini === 'novel', boleh: (b) => set.has(b), kamus: kamusPeriksa() });
    R.urut = [];
    if (p.lini !== 'novel') {
      const RP = root.PBPeriksa.rencanaPustaka(str, { abaikan: p.periksa.abaikan, boleh: (b) => set.has(b) }); R.item = R.item.concat(RP.item); Object.entries(RP.per).forEach(([k, v]) => { R.per[k] = (R.per[k] || 0) + v; });
      if (!p.periksa.abaikan.includes('kel:pustaka_urut')) R.urut = root.PBPeriksa.rencanaUrutPustaka(str, { boleh: (b) => set.has(b) });
    }
    return { R, naskah };
  };
  const kamusPeriksa = () => S.set.kamus.concat(...S.penulis.map((o) => `${o.nama} ${o.gelar_depan || ''}`.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean)));
  const kunciSumber = (p) => sumberPerbaikan(p).map((n) => n.kunci + '@' + n.diunggah).join('|');
  // Terapkan perbaikan yang dipilih + urutan daftar pustaka (dihitung ulang sesudah teks berubah). Isi asli paragraf dan
  // urutan blok dicatat di riwayat agar bisa dikembalikan; log berisi daftar perubahan yang ditampilkan di tab Pemeriksaan.
  const terapkanRencana = (p, R, naskah, pilih, urutkan, otomatis) => {
    const item = []; const sudah = new Set(); const log = [];
    R.item.forEach((e, i) => {
      if (!pilih.has(i)) return; if (log.length < 600) log.push({ kode: e.kode, lokasi: e.lokasi, kiri: e.kiri, lama: e.lama, ganti: e.ganti, kanan: e.kanan, miring: e.miring });
      if (sudah.has(e.runs)) return; sudah.add(e.runs);
      for (const n of naskah) { const k = n.model.blok.indexOf(e.blok); if (k >= 0) { item.push({ kunci: n.kunci, i: k, sel: e.sel, runs: JSON.parse(JSON.stringify(e.runs)) }); break; } }
    });
    const per = {}; R.item.forEach((e, i) => { if (pilih.has(i)) per[e.kode] = (per[e.kode] || 0) + 1; });
    let n = pilih.size ? root.PBPeriksa.terapkanPerbaikan(R, pilih) : 0;
    const urut = [];
    if (urutkan && p.lini !== 'novel') {
      const set = new Set(); naskah.forEach((x) => x.model.blok.forEach((b) => set.add(b)));
      root.PBPeriksa.rencanaUrutPustaka(T.struktur(U.buku(p)), { boleh: (b) => set.has(b) }).forEach((sg) => {
        const nk = naskah.find((x) => sg.blok.every((b) => x.model.blok.includes(b))); if (!nk) return;
        const pos = sg.blok.map((b) => nk.model.blok.indexOf(b)).sort((a, b) => a - b); const asal = sg.urut.map((b) => nk.model.blok.indexOf(b));
        sg.urut.forEach((b, j) => { nk.model.blok[pos[j]] = b; }); urut.push({ kunci: nk.kunci, pos, asal });
        per.pustaka_urut = (per.pustaka_urut || 0) + 1; n++; log.push({ kode: 'pustaka_urut', lokasi: sg.lokasi, kiri: '', lama: sg.contoh, ganti: `${sg.blok.length} entri diurutkan menurut abjad`, kanan: '' });
      });
    }
    if (!n) return 0;
    p.perbaikan = p.perbaikan || {};
    p.perbaikan.riwayat = [{ tanggal: new Date().toISOString(), jumlah: n, per, otomatis: !!otomatis, naskah: naskah.map((x) => ({ kunci: x.kunci, diunggah: x.diunggah })), item, urut, log }].concat(p.perbaikan.riwayat || []).slice(0, 5);
    return n;
  };
  // Perbaikan otomatis sebelum layout (v1.25): sekali untuk setiap versi naskah. Dialog novel tidak diubah.
  // Bila dikembalikan, tidak diterapkan lagi sampai naskah diunggah ulang.
  HP.perbaikanOtomatis = async (p, paksa) => {
    if (!sumberPerbaikan(p).length) return 0; const kunci = kunciSumber(p);
    if (!paksa && p.perbaikan && p.perbaikan.otomatis_untuk === kunci) return 0;
    await muatKamus(); const { R, naskah } = rencanaPerbaikan(p);
    const pilih = new Set(); R.item.forEach((e, i) => { if (!e.dialog) pilih.add(i); });
    const n = terapkanRencana(p, R, naskah, pilih, R.urut.length > 0, true);
    p.perbaikan = p.perbaikan || {}; p.perbaikan.otomatis_untuk = kunci;
    await U.simpanProyek(p, true);
    if (n) U.toast(`${n} perbaikan otomatis diterapkan ke naskah (daftarnya di tab Pemeriksaan, bisa dikembalikan).`, 'ok');
    return n;
  };
  const bisaBatalPerbaikan = (p) => { const r = p.perbaikan && p.perbaikan.riwayat && p.perbaikan.riwayat[0]; return !!r && r.naskah.every((n) => { const m = modelPerbaikan(p, n.kunci); return m && m.diunggah === n.diunggah; }); };
  const panelPerbaikan = (p) => {
    const r = p.perbaikan && p.perbaikan.riwayat && p.perbaikan.riwayat[0]; const PR = root.PBPeriksa;
    const log = r && r.log && r.log.length ? `<details class="temuan"><summary><b>Daftar perubahan otomatis</b> <span class="kecil">(${r.jumlah} perubahan, ${PB.tanggalID(r.tanggal)})</span></summary><div class="isi"><p class="kecil">${Object.entries(r.per || {}).map(([k, v]) => `${esc((PR && PR.JENIS_PERBAIKAN[k]) || k)}: ${v}`).join(' · ')}</p><ul>${r.log.slice(0, 300).map((x) => `<li><span class="kode">${esc(x.lokasi || '')}</span> <span class="kecil redup">${esc((PR && PR.JENIS_PERBAIKAN[x.kode]) || x.kode)}</span><br>${esc(x.kiri || '')}<mark>${titik(x.lama || '') || '&nbsp;'}</mark>${esc(x.kanan || '')} → ${esc(x.kiri || '')}<mark class="hijau">${x.miring ? `<i>${esc(x.ganti)}</i>` : titik(x.ganti || '') || '∅'}</mark>${esc(x.kanan || '')}</li>`).join('')}</ul>${r.log.length > 300 ? `<p class="kecil">… dan ${r.log.length - 300} perubahan lain.</p>` : ''}</div></details>` : '';
    return `<div class="aksi"><button class="utama" data-aksi="perbaikan-otomatis">Terapkan semua perbaikan otomatis</button><button data-aksi="perbaikan-tinjau">Tinjau dulu…</button>${r && bisaBatalPerbaikan(p) ? '<button class="kecil" data-aksi="perbaikan-batal">Kembalikan perbaikan terakhir</button>' : ''}</div>
      <p class="kecil">Diterapkan otomatis sekali sebelum layout dibuat (Pratinjau/PDF/EPUB/Word koreksi) untuk setiap naskah yang diunggah: spasi dan tanda baca, Rp dan %, kata tidak baku → baku, kata depan di/ke dipisah, awalan di- disambung (hanya kata yang ada di kamus), huruf kapital di awal kalimat (opsi pilihan ganda, singkatan, dan isi kurung dilewati), bentuk sitasi diseragamkan ke bentuk mayoritas; di daftar pustaka: nama penulis dan tahun gaya APA, huruf miring, DOI, titik di akhir, urut abjad per kelompok. Entri pustaka yang tidak terbaca polanya hanya ditandai. Kemungkinan salah ketik tidak pernah diganti otomatis (pakai tombol Ganti per kata). Sitasi yang tidak ada di daftar pustaka dan tabel/gambar tanpa sumber tetap untuk dijawab penulis.${r ? ` Terakhir diterapkan ${PB.tanggalID(r.tanggal)}: ${r.jumlah} perbaikan.${bisaBatalPerbaikan(p) ? '' : ' Naskah sudah diunggah ulang, jadi perbaikan itu tidak bisa dikembalikan lagi.'}` : ''}</p>${log}`;
  };
  AKSI['perbaikan-otomatis'] = async () => {
    const p = S.pk; const n = await U.sibuk('Menerapkan perbaikan otomatis…', () => HP.perbaikanOtomatis(p, true)); if (n == null) return;
    if (!n) U.toast('Tidak ada yang perlu diperbaiki otomatis.', '');
    if (p.periksa && p.periksa.hasil) await AKSI['jalankan-periksa'](); else U.renderTetap();
  };
  // satu klik untuk kemungkinan salah ketik: ganti kata itu (utuh, besar-kecil huruf mengikuti aslinya) di seluruh naskah
  AKSI['mirip-ganti'] = async (el) => {
    const p = S.pk; const lama = el.dataset.kata; const baru = el.dataset.saran; if (!lama || !baru) return;
    const naskah = sumberPerbaikan(p); const PR = root.PBPeriksa; const re = new RegExp(`(?<![\\p{L}\\d-])${lama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d-])`, 'giu');
    const item = []; const log = []; let n = 0;
    const ganti = (runs, kunci, i, sel, lokasi) => {
      if (!runs || !runs.every((r) => typeof r.x === 'string' || r.x == null)) return; const t = DX.teks(runs); const cocok = [...t.matchAll(re)]; if (!cocok.length) return;
      item.push({ kunci, i, sel, runs: JSON.parse(JSON.stringify(runs)) });
      cocok.reverse().forEach((m) => { const w = m[0]; const g = w === w.toUpperCase() && w.length > 1 ? baru.toUpperCase() : /^\p{Lu}/u.test(w) ? baru[0].toUpperCase() + baru.slice(1) : baru; if (PR.gantiRentang(runs, m.index, m.index + w.length, g)) { n++; if (log.length < 200) log.push({ kode: 'mirip', lokasi, kiri: t.slice(Math.max(0, m.index - 32), m.index), lama: w, ganti: g, kanan: t.slice(m.index + w.length, m.index + w.length + 32) }); } });
    };
    naskah.forEach((nk) => nk.model.blok.forEach((b, i) => { if (b.t === 'tabel') (b.baris || []).forEach((r, ri) => r.forEach((c, ci) => (c.paragraf || []).forEach((ps, pi) => ganti(ps, nk.kunci, i, [ri, ci, pi], 'tabel')))); else ganti(b.runs, nk.kunci, i, null, b.t); }));
    if (!n) return U.toast(`"${lama}" tidak ditemukan lagi di naskah.`, 'peringatan');
    p.perbaikan = p.perbaikan || {};
    p.perbaikan.riwayat = [{ tanggal: new Date().toISOString(), jumlah: n, per: { mirip: n }, naskah: naskah.map((x) => ({ kunci: x.kunci, diunggah: x.diunggah })), item, urut: [], log }].concat(p.perbaikan.riwayat || []).slice(0, 5);
    const h = p.periksa.hasil; if (h) h.kelompok.forEach((k) => { if (k.kode === 'mirip') { k.item = k.item.filter((x) => x.kata !== lama); k.jumlah = k.item.length; } });
    await U.simpanProyek(p, true); U.toast(`"${lama}" diganti menjadi "${baru}" (${n}×). Bisa dikembalikan dengan "Kembalikan perbaikan terakhir".`, 'ok'); U.renderTetap();
  };
  const MAKS_TAMPIL = 150;
  const titik = (t) => esc(t).replace(/ /g, '<span class="redup">·</span>');
  AKSI['perbaikan-tinjau'] = async () => {
    const p = S.pk; const z = await U.sibuk('Menyiapkan daftar perbaikan…', async () => { await muatKamus(); return rencanaPerbaikan(p); }); if (!z) return;
    const R = z.R; const PR = root.PBPeriksa;
    if (!R.item.length && !R.urut.length) return U.modal('Terapkan perbaikan', '<div class="info">Tidak ada spasi, tanda baca, kata tidak baku, atau format daftar pustaka yang perlu dirapikan.</div><div class="aksi"><button data-aksi="tutup-modal">Tutup</button></div>');
    const grup = {}; R.item.forEach((x, i) => { (grup[x.kode] = grup[x.kode] || []).push(i); });
    const isi = Object.keys(PR.JENIS_PERBAIKAN).filter((k) => grup[k]).map((k) => {
      const daftar = grup[k]; const tampil = daftar.slice(0, MAKS_TAMPIL);
      return `<details class="temuan" open><summary><b>${esc(PR.JENIS_PERBAIKAN[k])}</b> <span class="kecil">(${daftar.length})</span></summary><div class="isi">
        <div class="aksi"><button type="button" class="kecil" data-aksi="perbaikan-centang" data-kode="${k}" data-nilai="1">Centang semua</button><button type="button" class="kecil" data-aksi="perbaikan-centang" data-kode="${k}" data-nilai="0">Kosongkan</button></div>
        ${tampil.map((i) => { const x = R.item[i]; return `<label class="cek" style="align-items:flex-start;margin-bottom:8px"><input type="checkbox" name="i" value="${i}" data-g="${k}"${x.dialog ? '' : ' checked'}><span><span class="kode">${esc(x.lokasi)}</span>${x.dialog ? ' <span class="kecil kuning">di dalam dialog, dibiarkan kecuali dicentang</span>' : ''}<br><span class="kecil redup">Sebelum:</span> ${esc(x.kiri)}<mark>${titik(x.lama) || '&nbsp;'}</mark>${esc(x.kanan)}<br><span class="kecil redup">Sesudah:</span> ${esc(x.kiri)}<mark class="hijau">${x.miring ? `<i>${esc(x.ganti)}</i>` : titik(x.ganti) || '∅'}</mark>${esc(x.kanan)}</span></label>`; }).join('')}
        ${daftar.length > MAKS_TAMPIL ? `<label class="cek"><input type="checkbox" name="g" value="${k}" data-g="${k}" checked><span>Terapkan juga ${daftar.length - MAKS_TAMPIL} perbaikan sejenis lainnya yang tidak ditampilkan</span></label>` : ''}</div></details>`;
    }).join('') + (R.urut.length ? `<details class="temuan" open><summary><b>${esc(PR.JENIS_PERBAIKAN.pustaka_urut)}</b> <span class="kecil">(${R.urut.length} kelompok)</span></summary><div class="isi"><label class="cek"><input type="checkbox" name="urut" value="1" checked><span>Urutkan entri menurut abjad nama penulis di setiap kelompok daftar pustaka (${R.urut.map((x) => esc(x.contoh)).join('; ')}). Dihitung sesudah perbaikan nama penulis.</span></label></div></details>` : '');
    U.modal('Terapkan perbaikan', `<p>Semua perbaikan tercentang. Hapus centang yang tidak ingin diubah, lalu tekan <b>Terapkan</b>. Tanda · berarti spasi. Naskah lain tidak disentuh, dan perbaikan bisa dikembalikan dari tab Pemeriksaan selama naskah belum diunggah ulang.</p>
      <form data-kirim="perbaikan-terapkan">${isi}<div class="aksi"><button class="utama" type="submit">Terapkan</button><button type="button" data-aksi="tutup-modal">Batal</button></div></form>`, { lebar: true });
  };
  AKSI['perbaikan-centang'] = (el) => { document.querySelectorAll(`#modal-isi input[data-g="${el.dataset.kode}"]`).forEach((c) => { c.checked = el.dataset.nilai === '1'; }); };
  AKSI['perbaikan-terapkan'] = async (f) => {
    const p = S.pk; const d = U.dataForm(f); const pilihI = new Set([].concat(d.i || []).map(Number)); const pilihG = new Set([].concat(d.g || []));
    await muatKamus(); const { R, naskah } = rencanaPerbaikan(p);
    const grup = {}; R.item.forEach((x, i) => { (grup[x.kode] = grup[x.kode] || []).push(i); });
    const pilih = new Set(pilihI); Object.entries(grup).forEach(([k, a]) => { if (pilihG.has(k)) a.slice(MAKS_TAMPIL).forEach((i) => { if (!R.item[i].dialog) pilih.add(i); }); });
    const urutkan = !!d.urut && R.urut.length > 0;
    if (!pilih.size && !urutkan) { U.tutupModal(); return U.toast('Tidak ada perbaikan yang dicentang.', 'peringatan'); }
    const n = terapkanRencana(p, R, naskah, pilih, urutkan, false);
    U.tutupModal(); await U.simpanProyek(p, true);
    U.toast(`${n} perbaikan diterapkan ke naskah. Layout PDF dan EPUB memakai teks yang sudah rapi.`, 'ok');
    if (p.periksa && p.periksa.hasil) await AKSI['jalankan-periksa'](); else U.renderTetap();
  };
  AKSI['perbaikan-batal'] = async () => {
    const p = S.pk; if (!bisaBatalPerbaikan(p)) return U.toast('Perbaikan terakhir tidak bisa dikembalikan karena naskah sudah diunggah ulang.', 'peringatan');
    if (!U.konfirmasi('Kembalikan paragraf yang diubah oleh perbaikan terakhir seperti semula?')) return;
    const r = p.perbaikan.riwayat[0]; let n = 0;
    (r.urut || []).slice().reverse().forEach((u) => { const m = modelPerbaikan(p, u.kunci); if (!m) return; const kini = u.pos.map((q) => m.model.blok[q]); kini.forEach((b, j) => { m.model.blok[u.asal[j]] = b; }); n++; });
    r.item.forEach((x) => {
      const m = modelPerbaikan(p, x.kunci); const b = m && m.model.blok[x.i]; if (!b) return;
      if (x.sel) { const c = b.baris && b.baris[x.sel[0]] && b.baris[x.sel[0]][x.sel[1]]; if (!c || !c.paragraf[x.sel[2]]) return; const ps = c.paragraf[x.sel[2]]; ps.length = 0; x.runs.forEach((y) => ps.push(y)); }
      else { if (!b.runs) return; b.runs.length = 0; x.runs.forEach((y) => b.runs.push(y)); }
      n++;
    });
    p.perbaikan.riwayat = p.perbaikan.riwayat.slice(1);
    await U.simpanProyek(p, true); U.toast(`${n} paragraf dikembalikan seperti sebelum perbaikan.`, 'ok');
    if (p.periksa && p.periksa.hasil) await AKSI['jalankan-periksa'](); else U.renderTetap();
  };
  U.buku = (p) => T.susunBuku(p, S.set, U.kamus());
  AKSI['jalankan-periksa'] = async () => {
    const p = S.pk; const h = await U.sibuk('Memeriksa naskah… (bisa beberapa detik)', async () => { await muatKamus(); const B = U.buku(p); const L = B.lini || {}; const lebar = L.ukuran && L.margin_mm ? (L.ukuran.lebar_mm - L.margin_mm[0] - L.margin_mm[2]) * 72 / 25.4 : 320; return root.PBPeriksa.periksa(T.struktur(B), { lebar_isi_pt: lebar, akademik: p.lini !== 'novel', book_chapter: PB.bookChapter(p), kamus: kamusPeriksa(), abaikan: p.periksa.abaikan }); });
    if (!h) return; p.periksa.hasil = h; p.periksa.tanggal = h.tanggal; if (p.tahapan.proofreading.status === 'belum') PB.setTahap(p, 'proofreading', 'proses'); await U.simpanProyek(p, true); U.renderTetap();
  };
  AKSI['kenal-kata'] = async (el) => { const w = el.dataset.kata.toLowerCase(); if (!S.set.kamus.includes(w)) S.set.kamus.push(w); await U.simpanSet('kamus'); const h = S.pk.periksa.hasil; if (h) h.kelompok.forEach((k) => { if (k.kode === 'ejaan' || k.kode === 'mirip') { k.item = k.item.filter((x) => x.kata !== w); k.jumlah = k.item.length; } }); await U.simpanProyek(S.pk, true); U.toast(`"${w}" ditambahkan ke kamus penerbit.`, 'ok'); U.renderTetap(); };
  AKSI['abaikan-kelompok'] = async (el) => { const k = 'kel:' + el.dataset.kode; if (!S.pk.periksa.abaikan.includes(k)) S.pk.periksa.abaikan.push(k); if (S.pk.periksa.hasil) S.pk.periksa.hasil.kelompok = S.pk.periksa.hasil.kelompok.filter((x) => x.kode !== el.dataset.kode); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['batal-abaikan'] = async (el) => { S.pk.periksa.abaikan = S.pk.periksa.abaikan.filter((x) => x !== el.dataset.kode); await U.simpanProyek(S.pk, true); U.renderTetap(); };

  // ---------------- TAB: Layout & ekspor ----------------
  U.sampulData = async (p) => { const c = U.ctx(p); const depan = SP.keData(await SP.depanAkhir(p, c, 1600), 'image/jpeg', 0.92); const belakang = SP.keData(await SP.belakangAkhir(p, c, 1600), 'image/jpeg', 0.92); return { depan, belakang }; };
  U.buatPdf = async (p, opsi) => {
    const B = U.buku(p); if (!B.bab.length) throw new Error('Belum ada bab yang terbaca. Unggah naskah dulu.');
    const sp = (opsi.sampul !== false || opsi.belakang !== false) ? await U.sampulData(p) : {};
    const hasil = await T.pdf(B, S.set, Object.assign({ sampulDepan: opsi.sampul !== false ? sp.depan : '', sampulBelakang: opsi.belakang !== false ? sp.belakang : '' }, opsi));
    if (!opsi.dummy && !opsi.cuplikan && !opsi.tanda_pembeli) { Object.assign(p.layout, hasil.statistik, { tanggal: new Date().toISOString() }); await U.simpanProyek(p, true); }
    return hasil;
  };
  const namaFile = (p, akhiran) => PB.namaBerkas(`${p.judul}${akhiran ? ' - ' + akhiran : ''}`);
  TAB_FN.layout = async (p) => {
    const lini = U.lini(p.lini); const L = p.layout || {}; const j = PB.jenis(p); const min = j.min_halaman_inti || 0;
    const opsiLayout = p.layout.opsi || (p.layout.opsi = { sampul: true, belakang: true });
    return `<div class="grid2"><div class="panel sorot"><h2>Buat berkas buku</h2><p class="kecil">Lini <b>${esc(lini.nama)}</b>: ${esc(lini.ukuran.nama)}, huruf isi ${esc(lini.font_isi)} ${lini.ukuran_isi} pt. Ubah gaya lini di Pengaturan → Lini.</p>
      ${U.f.pilih('Ukuran huruf dasar (isi, bagian depan, daftar isi)', 'pp:layout.opsi.ukuran_isi', String(opsiLayout.ukuran_isi || ''), [{ v: '', t: `Ikuti lini (${lini.ukuran_isi} pt)` }, { v: '9.5', t: '9,5 pt' }, { v: '10', t: '10 pt' }, { v: '10.5', t: '10,5 pt' }, { v: '11', t: '11 pt' }], { ket: 'Untuk dibaca di ponsel, 10 pt adalah batas bawah yang nyaman.' })}${U.f.cek('Sertakan sampul depan sebagai halaman pertama', 'pp:layout.opsi.sampul', opsiLayout.sampul !== false)}${U.f.cek('Sertakan sampul belakang di halaman terakhir', 'pp:layout.opsi.belakang', opsiLayout.belakang !== false)}
      <div class="aksi"><button class="utama" data-aksi="pdf" data-mode="pratinjau">Pratinjau PDF</button><button data-aksi="pdf" data-mode="final">⬇ PDF final</button>${lini.epub || p.lini === 'novel' ? '<button data-aksi="epub">⬇ EPUB</button>' : '<button class="kecil" data-aksi="epub">⬇ EPUB (opsional)</button>'}</div>
      <div class="aksi"><button class="emas" data-aksi="pdf" data-mode="draf" title="PDF lengkap bertanda DRAF dan nama penulis di setiap halaman, untuk diperiksa penulis sebelum PDF final">⬇ Draf untuk penulis (ber-watermark)</button>${root.PBPesanWa ? '<button class="kecil" data-aksi="wa-pesan" data-kode="draf">Pesan WA draf</button>' : ''}</div>
      <div class="aksi"><button data-aksi="pdf" data-mode="dummy">⬇ PDF ber-watermark (pengajuan ISBN)</button><button data-aksi="pdf" data-mode="cuplikan">⬇ Cuplikan (bab 1) untuk website/Scholar</button></div>
      <div class="aksi">${tombolTahap(p, 'layout')}</div></div>
      <div class="panel"><h2>Hitungan halaman</h2>${L.halaman_total ? `<dl class="dl"><dt>Total halaman PDF</dt><dd>${L.halaman_total}</dd><dt>Halaman romawi</dt><dd>${L.halaman_romawi} (${PB.romawi(L.halaman_romawi)})</dd><dt>Halaman isi (arab)</dt><dd>${L.halaman_arab || '-'}</dd><dt>Halaman inti (Bab 1 s.d. bab terakhir)</dt><dd><b class="${min && L.halaman_inti < min ? 'merah' : 'hijau'}">${L.halaman_inti}</b>${min ? ` <span class="kecil">(syarat ${esc(j.nama)}: minimal ${min})</span>` : ''}</dd><dt>Ukuran berkas</dt><dd>${(L.ukuran_kb / 1024).toFixed(1)} MB</dd><dt>Dibuat</dt><dd>${PB.tanggalID(L.tanggal)}</dd></dl>
        ${min && L.halaman_inti < min ? `<div class="info merah">Halaman inti kurang ${min - L.halaman_inti} dari syarat ${min}. Periksa dengan tim PAK apakah cara hitung kampus sama.</div>` : ''}
        ${L.halaman_total ? ((L.penyesuaian || []).length ? `<details class="kecil"><summary>${L.penyesuaian.length} penyesuaian otomatis agar halaman rapi (judul ikut teksnya, tabel dan gambar tidak terpotong, tidak ada satu baris paragraf sendirian)</summary><ul>${L.penyesuaian.map((g) => `<li>Halaman ${g.hal}: ${g.jenis}</li>`).join('')}</ul></details>` : '<p class="kecil hijau">Tidak ada penyesuaian halaman yang diperlukan.</p>') : ''}
        ${PB.bookChapter(p) && L.rentang_bab ? `<h3>Rentang halaman per bab</h3><table class="tabel"><tr><th>Bab</th><th>Halaman</th></tr>${L.rentang_bab.map((r) => { const b = p.bab_penulis.filter((x) => x.status !== 'ditolak' && x.naskah)[r.i]; return `<tr><td>${r.i + 1}. ${esc(b ? b.judul : '')}</td><td>${r.dari}–${r.sampai}</td></tr>`; }).join('')}</table>` : ''}` : '<p class="kosong">Belum dihitung. Klik "Pratinjau PDF".</p>'}</div></div>${panelQc(p)}${panelKoreksi(p)}`;
  };
  // v1.24: pemeriksaan otomatis naskah asli vs PDF hasil layout (per bab)
  const panelQc = (p) => {
    const q = (p.layout || {}).qc; const usang = q && p.layout.tanggal && q.tanggal < p.layout.tanggal;
    const isi = !q ? '<p class="kosong">Belum diperiksa. Pemeriksaan berjalan otomatis saat membuat draf untuk penulis atau PDF final, atau klik tombol di bawah.</p>'
      : `<p>${q.status === 'aman' ? '<b class="hijau">Aman</b>: semua bab di PDF memuat teks, tabel, dan gambar naskah.' : `<b class="merah">Cek bagian ini</b>: ${q.bab_cek} bab perlu diperiksa sebelum draf dikirim ke penulis.`} <span class="kecil">Diperiksa ${PB.tanggalID(q.tanggal)}${usang ? '; layout sudah dibuat ulang sesudahnya, periksa lagi' : ''}.</span></p>
        <table class="tabel"><tr><th>Bab</th><th>Halaman</th><th>Kata naskah → PDF</th><th>Gambar</th><th>Tabel</th><th>Hasil</th></tr>${q.bab.map((b) => `<tr><td>${b.i + 1}. ${esc(b.judul || '')}</td><td>${b.dari}–${b.sampai}</td><td>${b.kata_naskah} → ${b.kata_layout}</td><td>${b.gambar_layout}/${b.gambar_naskah}</td><td>${b.tabel_naskah - b.tabel_hilang}/${b.tabel_naskah}</td><td>${b.status === 'aman' ? '<span class="hijau">aman</span>' : `<span class="merah">cek</span>: ${esc(b.catatan.join('; '))}${b.hilang.length ? `<ul class="kecil">${b.hilang.map((h) => `<li>${esc(h.jenis)}: "${esc(h.teks)}…"</li>`).join('')}</ul>` : ''}`}</td></tr>`).join('')}</table>`;
    return `<div class="panel"><h2>Pemeriksaan otomatis: naskah vs PDF</h2><p class="kecil">Setiap paragraf, judul, tabel, dan gambar naskah Word dicari di PDF hasil layout, per bab. Kata di PDF sedikit lebih banyak karena nomor daftar dan label ikut terhitung.</p>${isi}<div class="aksi"><button class="kecil" data-aksi="qc-periksa">Periksa sekarang</button></div></div>`;
  };
  const jalankanQc = async (p, hasil) => { const halaman = await U.isiHalamanPdf(hasil.blob); const qc = T.periksaQc(U.buku(p), halaman, hasil.statistik); p.layout.qc = qc; await U.simpanProyek(p, true); return qc; };
  const namaDraf = (p) => { const k = U.kamus(); const r = PB.penulisProyek(p, k); return (PB.bookChapter(p) ? r.editor.concat(r.penulis) : r.penulis.concat(r.editor)).map(PB.namaLengkap).filter(Boolean).join(', '); };
  AKSI['qc-periksa'] = async () => {
    const p = S.pk; const o = p.layout.opsi || {};
    const qc = await U.sibuk('Menyusun PDF dan memeriksa naskah vs layout…', async () => jalankanQc(p, await U.buatPdf(p, { sampul: o.sampul !== false, belakang: o.belakang !== false })));
    if (qc) { U.toast(qc.status === 'aman' ? 'Pemeriksaan selesai: aman.' : `Pemeriksaan selesai: ${qc.bab_cek} bab perlu dicek.`, qc.status === 'aman' ? '' : 'peringatan'); U.renderTetap(); }
  };
  // PDF final tanpa nomor ISBN padahal buku ber-ISBN: halaman balik judul akan menulis "dalam proses pengajuan"
  const peringatanIsbn = (p) => { if (p.isbn && p.isbn.pakai && !PB.isbnSah(p.isbn.nomor)) U.toast('Nomor ISBN belum diisi: balik judul menulis "ISBN: (dalam proses pengajuan)" dan barcode belum ada. Jangan unggah berkas ini ke Google Play Books; isi nomor ISBN di tab ISBN & Terbit lalu buat ulang.', 'peringatan'); };
  // catatan berkas yang pernah dibuat/dikirim (tab Berkas)
  HP.catatBerkas = async (p, kunci, nilai) => { p.berkas = p.berkas || {}; p.berkas[kunci] = Object.assign({}, p.berkas[kunci], nilai || { dibuat: PB.hariIni() }); await U.simpanProyek(p); };
  AKSI.pdf = async (el) => {
    const p = S.pk; const mode = el.dataset.mode; const o = p.layout.opsi || {};
    if (!['dummy', 'preliminari'].includes(mode)) await U.sibuk('Menerapkan perbaikan otomatis…', () => HP.perbaikanOtomatis(p));
    if (mode === 'final') peringatanIsbn(p);
    if (mode === 'draf') {
      // draf untuk penulis: PDF lengkap (sampul ikut), diperiksa otomatis, lalu diberi tanda DRAF + nama penulis di setiap halaman
      const r = await U.sibuk('Menyusun draf untuk penulis dan memeriksa naskah vs layout…', async () => { const h = await U.buatPdf(p, { sampul: o.sampul !== false, belakang: o.belakang !== false }); const qc = await jalankanQc(p, h); const blob = await T.capDraf(h.blob, await U.muatPdfLib(), namaDraf(p)); return { blob, qc }; });
      if (!r) return; U.unduh(r.blob, namaFile(p, 'DRAF untuk pemeriksaan penulis') + '.pdf'); await HP.catatBerkas(p, 'pdf_draf');
      if (p.tahapan.layout.status === 'belum') { PB.setTahap(p, 'layout', 'proses'); await U.simpanProyek(p, true); }
      U.toast(r.qc.status === 'aman' ? 'Draf siap. Pemeriksaan otomatis: aman.' : `Draf siap, tetapi ${r.qc.bab_cek} bab perlu dicek dulu (lihat Pemeriksaan otomatis) sebelum dikirim ke penulis.`, r.qc.status === 'aman' ? '' : 'peringatan'); U.renderTetap(); return;
    }
    const hasil = await U.sibuk(mode === 'dummy' ? 'Menyusun PDF ber-watermark…' : mode === 'cuplikan' ? 'Menyusun cuplikan…' : 'Menyusun PDF (dua lintasan)…', () => U.buatPdf(p, { sampul: o.sampul !== false && mode !== 'preliminari', belakang: o.belakang !== false && mode !== 'cuplikan' && mode !== 'preliminari', dummy: mode === 'dummy' || mode === 'preliminari', preliminari: mode === 'preliminari', cuplikan: mode === 'cuplikan', maks_px_gambar: mode === 'cuplikan' ? 1400 : 2200, kualitas_gambar: mode === 'cuplikan' ? 0.75 : 0 }));
    if (!hasil) return;
    if (mode === 'pratinjau') { U.buka(hasil.blob); if (p.tahapan.layout.status === 'belum') { PB.setTahap(p, 'layout', 'proses'); await U.simpanProyek(p, true); } U.renderTetap(); }
    else { U.unduh(hasil.blob, namaFile(p, mode === 'dummy' ? 'naskah pengajuan ISBN' : mode === 'preliminari' ? 'halaman preliminari' : mode === 'cuplikan' ? 'cuplikan' : '') + '.pdf'); await HP.catatBerkas(p, 'pdf_' + mode); if (mode === 'cuplikan' && hasil.blob.size > 5 * 1024 * 1024) U.toast('Cuplikan lebih dari 5 MB; Google Scholar menyarankan PDF di bawah 5 MB.', 'peringatan'); if (mode === 'final') { const qc = await U.sibuk('Memeriksa naskah vs layout…', () => jalankanQc(p, hasil)); if (qc && qc.status !== 'aman') U.toast(`Pemeriksaan otomatis: ${qc.bab_cek} bab perlu dicek (lihat tab Layout).`, 'peringatan'); U.renderTetap(); } }
  };
  AKSI.epub = async () => { const p = S.pk; await U.sibuk('Menerapkan perbaikan otomatis…', () => HP.perbaikanOtomatis(p)); const b = await U.sibuk('Menyusun EPUB…', async () => { const sp = await U.sampulData(p); return T.epub(U.buku(p), S.set, { sampulDepan: sp.depan }); }); if (b) { U.unduh(b, namaFile(p) + '.epub'); await HP.catatBerkas(p, 'epub'); } };

  // ---------------- TAB: Sampul ----------------
  const opsiLogoJadi = (k, o) => `${U.f.pilih('Posisi', `pp:sampul.${k}.posisi`, o.posisi || 'otomatis', [['otomatis', 'Otomatis (area paling lengang)'], ['kiri-bawah', 'Kiri bawah'], ['tengah-bawah', 'Tengah bawah'], ['kanan-bawah', 'Kanan bawah'], ['kiri-atas', 'Kiri atas'], ['tengah-atas', 'Tengah atas'], ['kanan-atas', 'Kanan atas']].map(([v, t]) => ({ v, t })), { render: true })}${U.f.pilih('Versi logo', `pp:sampul.${k}.versi`, o.versi || 'otomatis', [{ v: 'otomatis', t: 'Otomatis (menyesuaikan latar)' }, { v: 'putih', t: 'Putih' }, { v: 'warna', t: 'Berwarna' }], { render: true })}${U.f.pilih('Ukuran', `pp:sampul.${k}.ukuran`, o.ukuran || 'kecil', [{ v: 'kecil', t: 'Kecil' }, { v: 'sedang', t: 'Sedang' }, { v: 'besar', t: 'Besar' }], { render: true })}`;
  TAB_FN.sampul = async (p) => {
    if (p.sampul.jadi) { if (!p.sampul.jadi_logo) p.sampul.jadi_logo = Object.assign({}, SP.LOGO_JADI_BAWAAN); else if (!p.sampul.jadi_logo.v) Object.assign(p.sampul.jadi_logo, { posisi: 'otomatis', ukuran: 'kecil', v: 2 }); }
    if (p.sampul.jadi_belakang && !p.sampul.jadi_belakang_logo) p.sampul.jadi_belakang_logo = Object.assign({}, SP.LOGO_BELAKANG_BAWAAN);
    const lini = U.lini(p.lini); const novel = lini.id === 'novel'; const sp = p.sampul; const c = U.ctx(p);
    await HP.siapkanTemaSampul(p, c);
    const pal = SP.palet(p, lini); const tx = SP.teksSampul(p, c.kamus, lini); const tema = sp.palet_tema;
    const bid = D.BIDANG.find((b) => b.id === p.bidang) || D.BIDANG[0]; const po = sp.prompt_opsi || (sp.prompt_opsi = {});
    const motifOpsi = [...new Set([tema && tema.motif, tema && tema.motif2].filter(Boolean).concat(bid.motif))];
    const gayaBaru = [{ v: 'diagonal', t: 'Diagonal: artwork penuh, bidang warna miring' }, { v: 'panel', t: 'Panel: kartu judul di kiri, artwork di kanan' }, { v: 'minimal', t: 'Minimal: latar terang, artwork berbingkai' }];
    const gayaOpsi = novel ? [{ v: '', t: 'Bawaan lini (ilustrasi)' }, { v: 'ilustrasi', t: 'Ilustrasi penuh' }, { v: 'tipografi', t: 'Tipografi + pola' }].concat(gayaBaru) : [{ v: '', t: 'Bawaan lini (pita)' }, { v: 'pita', t: 'Pita: artwork atas, panel judul bawah' }, { v: 'bingkai', t: 'Bingkai: artwork penuh, gradasi' }, { v: 'tipografi', t: 'Tipografi + pola (tanpa artwork)' }].concat(gayaBaru);
    const fontOpsi = ['Source Serif 4', 'Libre Baskerville', 'Playfair Display', 'DM Serif Display', 'Lora', 'Montserrat', 'Source Sans 3'].map((x) => ({ v: x, t: x }));
    return `<div class="grid2"><div>
      ${sp.jadi && !sp.jadi_belakang && p.naskah && p.naskah.sumber === 'novela' ? '<div class="info kuning">Sampul depan dari Novela sudah terpasang. ZIP Novela tidak memuat sampul belakang: unggah <b>sampul-belakang</b> dari Novela di panel "Sampul jadi → Belakang" di bawah agar sampul belakang tidak dibuat otomatis.</div>' : ''}
      ${sp.jadi || sp.jadi_belakang ? `<div class="panel peringatan"><b>Memakai sampul jadi</b> (${[sp.jadi ? 'depan' : '', sp.jadi_belakang ? 'belakang' : ''].filter(Boolean).join(' & ')}). Pengaturan langkah 1–3 hanya berlaku untuk sisi yang belum memakai sampul jadi. Atur logo di panel "Sampul jadi" di bawah.</div>` : ''}
      <div class="panel"><h2>1. Prompt artwork</h2><p class="kecil">Salin prompt ke Gemini, buat gambarnya, lalu unggah di langkah 2. Prompt tersimpan di arsip proyek.</p><div class="info kecil">Belum yakin konsepnya? ${root.PBHalSaran.tombol('artwork')}</div>
        ${novel ? U.f.teks('Adegan/simbol utama', 'pp:sampul.prompt_opsi.adegan', po.adegan, { ket: 'contoh: kunci kamar kos tua di atas surat yang basah' }) + U.f.teks('Suasana', 'pp:sampul.prompt_opsi.suasana', po.suasana) : U.f.pilih('Motif konseptual', 'pp:sampul.prompt_opsi.motif', po.motif || motifOpsi[0], motifOpsi.map((m, i) => ({ v: m, t: m + (tema && i < [tema.motif, tema.motif2].filter(Boolean).length ? ' (dari tema naskah)' : '') })).concat([{ v: po.motif_kustom || '', t: '(tulis sendiri di bawah)' }]), { render: false })}
        ${!novel ? U.f.teks('Motif tulis sendiri (mengganti pilihan di atas bila diisi)', 'pp:sampul.prompt_opsi.motif_kustom', po.motif_kustom) : ''}
        ${U.f.pilih('Gaya visual', 'pp:sampul.prompt_opsi.gaya_art', po.gaya_art || D.GAYA_ARTWORK[0], D.GAYA_ARTWORK.map((g) => ({ v: g, t: g })), { render: false })}<div class="grid2">${U.f.pilih('Pencahayaan', 'pp:sampul.prompt_opsi.cahaya', po.cahaya || '', [{ v: '', t: '(bebas)' }].concat(D.CAHAYA_ARTWORK.map((g) => ({ v: g, t: g }))), { render: false })}${U.f.pilih('Sudut pandang', 'pp:sampul.prompt_opsi.sudut', po.sudut || '', [{ v: '', t: '(bebas)' }].concat(D.SUDUT_ARTWORK.map((g) => ({ v: g, t: g }))), { render: false })}</div>
        ${U.f.teks('Inti isi untuk prompt (opsional)', 'pp:sampul.prompt_opsi.inti', po.inti, { ket: 'kosong = dua kalimat pertama sinopsis' })}${U.f.teks('Catatan tambahan', 'pp:sampul.prompt_opsi.tambahan', po.tambahan)}
        <div class="aksi"><button class="utama" data-aksi="buat-prompt">Buat prompt</button>${sp.prompt ? '<button data-aksi="salin-prompt">Salin prompt</button>' : ''}</div>${sp.prompt ? `<pre>${esc(sp.prompt)}</pre>` : ''}
        ${(sp.riwayat_prompt || []).length > 1 ? `<details><summary>Arsip prompt (${sp.riwayat_prompt.length})</summary>${sp.riwayat_prompt.map((r) => `<p class="kecil">${PB.tanggalID(r.tanggal)}</p><pre>${esc(r.prompt)}</pre>`).join('')}</details>` : ''}</div>
      <div class="panel"><h2>2. Artwork & tata letak</h2>
        <div class="baris"><label>Unggah artwork (PNG/JPG)<input type="file" accept="image/*" data-unggah="artwork"></label>${sp.gambar ? '<button class="kecil bahaya" data-aksi="hapus-artwork">Hapus artwork</button>' : ''}</div>
        ${U.f.pilih('Gaya sampul', 'pp:sampul.gaya', sp.gaya || '', gayaOpsi)}
        <div class="grid2">${U.f.pilih('Huruf judul', 'pp:sampul.font_judul', sp.font_judul || lini.sampul.font_judul, fontOpsi)}${novel ? U.f.pilih('Posisi judul', 'pp:sampul.posisi_judul', sp.posisi_judul || 'atas', [{ v: 'atas', t: 'Atas' }, { v: 'bawah', t: 'Bawah' }]) : ''}</div>
        ${sp.gambar ? `<div class="grid2"><label>Geser artwork kiri–kanan<input type="range" min="0" max="1" step="0.05" data-ikat="pp:sampul.fokus_x" data-tipe="angka" data-render="1" value="${sp.fokus_x == null ? 0.5 : sp.fokus_x}"></label><label>Geser atas–bawah<input type="range" min="0" max="1" step="0.05" data-ikat="pp:sampul.fokus_y" data-tipe="angka" data-render="1" value="${sp.fokus_y == null ? 0.5 : sp.fokus_y}"></label></div>` : ''}
        <h3>Palet</h3>${tema && tema.tema && tema.tema.length ? `<p class="kecil">Tema naskah: <b>${esc(tema.tema.join(', '))}</b>${sp.palet && sp.palet.length ? (sp.palet_nama ? ` · palet dipakai: ${esc(sp.palet_nama)}` : ' · palet diatur manual') : SP.paletTemaAktif(p) ? ` · palet bawaan mengikuti tema (${esc(tema.nama.replace(/^Tema naskah:\s*/, ''))})` : ''}</p>` : ''}<div class="baris">${[0, 1, 2, 3].map((i) => `<label style="flex:0 0 auto">${['Latar', 'Aksen', 'Terang', 'Pendamping'][i]}<input type="color" data-aksi-warna="${i}" value="${pal[i] || '#888888'}"></label>`).join('')}<button class="kecil" data-aksi="palet-lain">Palet lain</button><button class="kecil" data-aksi="palet-pustaka">Pilih dari pustaka</button>${sp.gambar ? '<button class="kecil" data-aksi="palet-artwork">Warna dari artwork</button>' : ''}<button class="kecil" data-aksi="reset-palet">Kembali ke palet ${tema ? 'tema naskah' : novel ? 'lini' : 'bidang'}</button></div>${sp.palet_nama ? `<p class="kecil redup">Palet: ${esc(sp.palet_nama)}</p>` : ''}
        <h3>Teks sampul</h3><div class="grid2">${U.f.teks('Judul', 'pp:sampul.teks.judul', sp.teks.judul, { ket: 'kosong = judul proyek', render: true })}${U.f.teks('Anak judul', 'pp:sampul.teks.subjudul', sp.teks.subjudul, { render: true })}${U.f.pilih('Nama penulis di sampul', 'pp:sampul.nama_mode', sp.nama_mode || 'semua', [{ v: 'semua', t: PB.bookChapter(p) ? 'Semua kontributor' : 'Semua penulis' }].concat(PB.bookChapter(p) ? [{ v: 'editor', t: 'Editor saja' }] : [], [{ v: 'dkk', t: 'Nama pertama, dkk.' }]), { ket: 'lebih dari 5 nama ditulis di pita bawah sampul' })}${U.f.teks('Nama di sampul (manual)', 'pp:sampul.teks.byline', sp.teks.byline, { ket: 'kosong = otomatis; pisahkan nama dengan titik koma', render: true })}${!novel ? U.f.teks('Label kecil di atas (opsional)', 'pp:sampul.teks.label', sp.teks.label != null ? sp.teks.label : tx.label, { ket: 'kosong = tidak ada', render: true }) : ''}</div>
        ${novel ? U.f.warna('Warna judul (opsional, kosong = otomatis)', 'pp:sampul.warna_judul', sp.warna_judul || '#ffffff') : ''}</div>
      <div class="panel"><h2>3. Sampul belakang</h2>${U.f.area('Teks belakang', 'pp:sampul.belakang.teks', sp.belakang.teks || p.metadata.sinopsis, { baris: 5, ket: 'kosong = sinopsis', render: true })}${root.PBHalSaran.tombol('sinopsis')}<div class="grid2">${U.f.warna('Warna latar', 'pp:sampul.belakang.warna', sp.belakang.warna || pal[0])}</div>
        <p class="kecil">Barcode ISBN otomatis muncul setelah nomor ISBN diisi di tab ISBN & Terbit. Untuk e-book, ISBN juga dicetak di halaman hak cipta.</p></div>
      <div class="panel"><h2>Sampul jadi (opsional)</h2><p class="kecil">Bila penulis membawa sampul sendiri (mis. dari Novela Studio), unggah di sini. Gambar dipakai apa adanya; dashboard hanya menempelkan logo penerbit (bisa dimatikan) dan, di sampul belakang, barcode ISBN. Halaman judul dan halaman hak cipta di dalam buku tetap memuat identitas penerbit.</p>
        <div class="grid2"><div><b>Depan</b> ${sp.jadi ? '<span class="kecil">✓ terpasang</span>' : ''}<input type="file" accept="image/*" data-unggah="sampul-jadi">${sp.jadi ? '<button class="kecil bahaya" data-aksi="hapus-sampul-jadi" data-sisi="depan">Hapus sampul jadi depan</button>' : ''}</div>
          <div><b>Belakang</b> ${sp.jadi_belakang ? '<span class="kecil">✓ terpasang</span>' : ''}<input type="file" accept="image/*" data-unggah="sampul-jadi-belakang">${sp.jadi_belakang ? '<button class="kecil bahaya" data-aksi="hapus-sampul-jadi" data-sisi="belakang">Hapus sampul jadi belakang</button>' : ''}</div></div>
        ${sp.jadi ? `<h3>Logo penerbit di sampul depan</h3><div class="grid2">${U.f.cek('Tempel logo LARAYA', 'pp:sampul.jadi_logo.tampil', (sp.jadi_logo || SP.LOGO_JADI_BAWAAN).tampil !== false, { render: true })}${opsiLogoJadi('jadi_logo', sp.jadi_logo || SP.LOGO_JADI_BAWAAN)}</div>` : ''}
        ${sp.jadi_belakang ? `<h3>Sampul belakang</h3><div class="grid2">${U.f.cek('Tempel logo LARAYA', 'pp:sampul.jadi_belakang_logo.tampil', (sp.jadi_belakang_logo || SP.LOGO_BELAKANG_BAWAAN).tampil !== false, { render: true })}${U.f.cek('Tempel barcode ISBN (bila ISBN sudah ada)', 'pp:sampul.jadi_barcode', sp.jadi_barcode !== false, { render: true, ket: 'matikan bila sampul sudah memuat barcode' })}${(sp.jadi_belakang_logo || SP.LOGO_BELAKANG_BAWAAN).tampil !== false ? opsiLogoJadi('jadi_belakang_logo', Object.assign({}, SP.LOGO_BELAKANG_BAWAAN, sp.jadi_belakang_logo)) : ''}</div>` : ''}</div>
      </div>
      <div><div class="panel" style="position:sticky;top:70px"><h2>Pratinjau</h2><div class="grid2"><div><img id="pv-depan" class="pratinjau" alt="Sampul depan"><div class="kecil">Depan</div></div><div><img id="pv-belakang" class="pratinjau" alt="Sampul belakang"><div class="kecil">Belakang</div></div></div>
        <h3>Uji tampilan kecil</h3><p class="kecil">Begini sampul terlihat di daftar Google Play. Judul harus tetap terbaca.</p><div style="display:flex;gap:14px;align-items:flex-end"><img id="pv-kecil" class="mini-sampul" alt=""><img id="pv-sangat" class="mini-sampul sangat" alt=""></div>
        <div class="aksi"><button class="utama" data-aksi="unduh-sampul" data-sisi="depan">⬇ Depan (JPG)</button><button data-aksi="unduh-sampul" data-sisi="belakang">⬇ Belakang</button>${p.isbn.nomor && PB.isbnSah(p.isbn.nomor) ? '<button data-aksi="unduh-barcode">⬇ Barcode ISBN</button>' : ''}</div><div class="aksi">${tombolTahap(p, 'sampul')}</div></div></div></div>`;
  };
  const pratinjauSampul = async (p) => {
    const c = U.ctx(p); const d = document.getElementById('pv-depan'); if (!d) return;
    const depan = SP.keData(await SP.depanAkhir(p, c, 900), 'image/jpeg', 0.85); d.src = depan;
    document.getElementById('pv-belakang').src = SP.keData(await SP.belakangAkhir(p, c, 900), 'image/jpeg', 0.85);
    document.getElementById('pv-kecil').src = depan; document.getElementById('pv-sangat').src = depan;
    const mini = await U.gambarKecil(depan, 240, 0.8); if (mini !== p.sampul.mini) { p.sampul.mini = mini; U.simpanProyek(p); }
  };
  document.addEventListener('change', async (e) => { const el = e.target; if (el.dataset && el.dataset.aksiWarna != null && S.pk) { const p = S.pk; const lini = U.lini(p.lini); const pal = SP.palet(p, lini).slice(); pal[+el.dataset.aksiWarna] = el.value; p.sampul.palet = pal; p.sampul.palet_nama = ''; await U.simpanProyek(p, true); U.renderTetap(); } });
  AKSI['reset-palet'] = async () => { const sp = S.pk.sampul; sp.palet = null; sp.palet_ke = 0; sp.palet_nama = ''; if (sp.palet_tema) sp.palet_tema_pakai = true; await U.simpanProyek(S.pk, true); U.renderTetap(); };
  // tema naskah → palet dan motif bawaan sampul; dihitung ulang bila naskah atau judul berubah
  HP.kunciTemaSampul = (p) => { const nk = PB.bookChapter(p) ? (p.bab_penulis || []).filter((b) => b.naskah).map((b) => b.naskah.diunggah).join('|') : p.naskah && p.naskah.model ? p.naskah.diunggah || p.naskah.nama_file || 'naskah' : ''; return nk ? [nk, p.judul, p.subjudul, p.genre, p.bidang, 't2'].join('~') : ''; };
  HP.siapkanTemaSampul = async (p, c) => {
    const R = root.PBSaran; const sp = p.sampul; const kunci = HP.kunciTemaSampul(p); if (!R || !kunci || sp.palet_tema_kunci === kunci) return false;
    let pt = null; try { pt = R.paletTema(R.konteks(p, S.set, (c || U.ctx(p)).kamus)); } catch (e) { pt = null; }
    sp.palet_tema = pt; sp.palet_tema_kunci = kunci;
    // proyek yang sudah punya artwork atau palet pilihan tidak diubah diam-diam
    if (pt && sp.palet_tema_pakai == null) sp.palet_tema_pakai = !(sp.palet && sp.palet.length) && !sp.gambar && !sp.jadi;
    await U.simpanProyek(p); return true;
  };
  // tombol "Palet lain": berganti palet bergiliran dari palet bidang/lini dan pustaka palet
  const modalPalet = (judul, daftar) => { S.tmp = S.tmp || {}; S.tmp.palet_pilihan = daftar; U.modal(judul, `<div class="grid2">${daftar.map((d, i) => `<button class="kartu-palet" data-aksi="palet-pakai" data-i="${i}" style="text-align:left;padding:8px"><div style="display:flex;height:34px;border-radius:6px;overflow:hidden;margin-bottom:6px">${d.palet.map((w) => `<span style="flex:1;background:${esc(w)}"></span>`).join('')}</div><span class="kecil">${esc(d.nama)}${d.suasana ? ' · ' + esc(d.suasana) : ''}</span></button>`).join('')}</div>`, { lebar: true }); };
  AKSI['palet-pustaka'] = () => { const p = S.pk; const daftar = SP.daftarPalet(p, U.lini(p.lini)); const urut = ['Bawaan'].concat([...new Set(D.PALET_SAMPUL.map((x) => x.suasana).filter(Boolean))]); modalPalet('Pustaka palet', daftar.slice().sort((a, b) => urut.indexOf(a.suasana || 'Bawaan') - urut.indexOf(b.suasana || 'Bawaan'))); };
  AKSI['palet-artwork'] = async () => { const d = await U.sibuk('Membaca warna artwork…', () => SP.paletDariGambar(S.pk.sampul.gambar)); if (d && d.length) modalPalet('Palet dari warna artwork', d); };
  AKSI['palet-pakai'] = async (el) => { const d = (S.tmp.palet_pilihan || [])[+el.dataset.i]; if (!d) return; const p = S.pk; p.sampul.palet = d.palet.slice(); p.sampul.palet_nama = d.nama; U.tutupModal(); await U.simpanProyek(p, true); U.renderTetap(); };
  AKSI['palet-lain'] = async () => {
    const p = S.pk; const daftar = SP.daftarPalet(p, U.lini(p.lini)); const ke = ((p.sampul.palet_ke || 0) + 1) % daftar.length;
    p.sampul.palet = daftar[ke].palet.slice(); p.sampul.palet_ke = ke; p.sampul.palet_nama = daftar[ke].nama; await U.simpanProyek(p, true); U.renderTetap();
  };
  AKSI['buat-prompt'] = async () => { const p = S.pk; const po = p.sampul.prompt_opsi || {}; const o = Object.assign({}, po); if (po.motif_kustom) o.motif = po.motif_kustom; p.sampul.prompt = SP.prompt(p, U.ctx(p), o); p.sampul.riwayat_prompt = [{ tanggal: new Date().toISOString(), prompt: p.sampul.prompt }].concat(p.sampul.riwayat_prompt || []).slice(0, 12); if (p.tahapan.sampul.status === 'belum') PB.setTahap(p, 'sampul', 'proses'); await U.simpanProyek(p, true); U.renderTetap(); };
  AKSI['salin-prompt'] = () => U.salinTeks(S.pk.sampul.prompt);
  UNGGAH.artwork = async (f) => { const d = await U.bacaBerkasData(f); S.pk.sampul.gambar = await U.gambarKecil(d, 2400, 0.92); await U.simpanProyek(S.pk, true); U.toast('Artwork dipasang.', 'ok'); U.renderTetap(); };
  UNGGAH['sampul-jadi'] = async (f) => { const d = await U.bacaBerkasData(f); S.pk.sampul.jadi = await U.gambarKecil(d, 2560, 0.92); if (!S.pk.sampul.jadi_logo) S.pk.sampul.jadi_logo = Object.assign({}, SP.LOGO_JADI_BAWAAN); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  UNGGAH['sampul-jadi-belakang'] = async (f) => { const d = await U.bacaBerkasData(f); S.pk.sampul.jadi_belakang = await U.gambarKecil(d, 2560, 0.92); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['hapus-artwork'] = async () => { S.pk.sampul.gambar = ''; await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['hapus-sampul-jadi'] = async (el) => { if (el && el.dataset.sisi === 'belakang') S.pk.sampul.jadi_belakang = ''; else S.pk.sampul.jadi = ''; await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['unduh-sampul'] = async (el) => { const p = S.pk; const c = U.ctx(p); const b = await U.sibuk('Membuat gambar…', async () => (el.dataset.sisi === 'depan' ? SP.keBlob(await SP.depanAkhir(p, c, 1600)) : SP.keBlob(await SP.belakangAkhir(p, c, 1600)))); if (b) U.unduh(b, namaFile(p, 'sampul ' + el.dataset.sisi) + '.jpg'); };
  AKSI['unduh-barcode'] = async () => { const c = SP.barcode(S.pk.isbn.nomor, 8); if (c) U.unduh(await SP.keBlob(c, 'image/png'), `barcode ${PB.isbnDigit(S.pk.isbn.nomor)}.png`); };

  // ---------------- TAB: Promosi ----------------
  TAB_FN.promosi = async (p) => root.PBHalWeb.tabPromosi(p);

  // ---------------- TAB: ISBN & Terbit ----------------
  // ---------------- TAB: ISBN & Terbit ----------------
  // Alur pengajuan ISBN dari sisi penerbit, bertahap dengan status. Tanggal tiap langkah disimpan di p.isbn.alur.
  const EMAIL_ISBN = 'isbn@mail.perpusnas.go.id';
  const ukuranMB = (n) => (n / 1048576).toFixed(2).replace('.', ',') + ' MB';
  const panjangData = (d) => Math.round(((String(d || '').split(',')[1] || '').length) * 3 / 4);
  HP.bisacProyek = (p) => { const B = root.PBBisac; const s = B ? B.saran(p, 1)[0] : null; return p.metadata.bisac || (s && s.kode) || ((p.lini === 'novel' ? (D.GENRE_NOVEL.find((g) => g.id === p.genre) || {}) : (D.BIDANG.find((b) => b.id === p.bidang) || {})).bisac) || ''; };
  HP.alurIsbn = (p) => {
    const a = p.isbn.alur || {}; const pr = S.set.profil; const isbnOk = PB.isbnSah(p.isbn.nomor || ''); const g = (S.set.web && S.set.web.github) || {}; const webTerakhir = g.terakhir && g.terakhir.tanggal ? g.terakhir.tanggal.slice(0, 10) : '';
    const terbuka = (p.isbn.perbaikan || []).filter((x) => !x.selesai);
    const kdtTelat = isbnOk && PB.mintaKdt(p) && p.isbn.tanggal_isbn && !p.isbn.kdt && !p.isbn.kdt_gambar && PB.hariIni() > PB.tambahHariKerja(p.isbn.tanggal_isbn, 3);
    return [
      { id: 'penilaian', nama: 'Penilaian mandiri oleh tim penerbit', selesai: !!a.penilaian, tanggal: a.penilaian },
      { id: 'berkas', nama: 'Berkas: SPKK bertanda tangan penulis, blok penerbit, satu PDF lampiran ber-e-meterai', selesai: !!(p.isbn.spkk_final && p.isbn.lampiran_meterai && p.isbn.lampiran_meterai.ukuran <= 2 * 1048576), tanggal: p.isbn.lampiran_meterai && p.isbn.lampiran_meterai.tanggal, info: (() => { const n = [p.isbn.spkk_kirim, p.isbn.spkk_ttd, p.isbn.spkk_final, a.berkas, p.isbn.lampiran_meterai].filter(Boolean).length; return `${n} dari 5 langkah`; })() },
      { id: 'katalog', nama: 'Halaman katalog buku tayang di website', selesai: !!(p.web.tampil && a.katalog), tanggal: a.katalog },
      { id: 'diajukan', nama: 'Diajukan di isbn.perpusnas.go.id', selesai: !!p.isbn.diajukan, tanggal: p.isbn.diajukan, info: !p.isbn.diajukan && p.isbn.siap_ajukan ? 'siap diajukan sejak ' + PB.tanggalID(p.isbn.siap_ajukan) : '' },
      { id: 'perbaikan', nama: 'Perbaikan bila ada notifikasi masalah', selesai: !!p.isbn.diajukan && !terbuka.length && (isbnOk || (p.isbn.perbaikan || []).length > 0), tanggal: '', info: terbuka.length ? `${terbuka.length} notifikasi belum selesai` : (p.isbn.perbaikan || []).length ? 'semua sudah diperbaiki' : 'tidak ada notifikasi' },
      { id: 'diterima', nama: 'ISBN dan barcode diterima', selesai: isbnOk && !!p.isbn.tanggal_isbn, tanggal: p.isbn.tanggal_isbn },
      { id: 'kdt', nama: PB.mintaKdt(p) ? 'KDT diterima' : 'KDT (tidak diminta)', selesai: !PB.mintaKdt(p) || !!(p.isbn.kdt || p.isbn.kdt_gambar), tanggal: a.kdt, peringatan: kdtTelat, info: PB.mintaKdt(p) ? '' : 'formulir ISBN diisi "Tidak" untuk KDT' },
      { id: 'kolofon', nama: 'ISBN dan KDT masuk balik judul, berkas final dibuat ulang', selesai: !!a.kolofon, tanggal: a.kolofon },
      { id: 'akses', nama: 'Titik akses ketersediaan buku siap (Google Play, toko langsung, atau WhatsApp)', selesai: root.PBAlur ? root.PBAlur.akses(p).ok : false, tanggal: '', info: root.PBAlur ? (root.PBAlur.akses(p).jalur.map((j) => j.id).join(', ') || 'belum ada') : '' },
      { id: 'terbit', nama: 'Terbit dan bukti terbit diisi di Perpusnas', selesai: PB.sudahTerbit(p) && !!p.isbn.bukti_terbit, tanggal: p.isbn.bukti_terbit },
      { id: 'website', nama: 'Website diperbarui (ISBN tampil, label "Segera terbit" hilang)', selesai: PB.sudahTerbit(p) && !!webTerakhir && webTerakhir >= p.metadata.tanggal_terbit && (!p.isbn.tanggal_isbn || webTerakhir >= p.isbn.tanggal_isbn), tanggal: webTerakhir },
      { id: 'serah', nama: 'Serah simpan', selesai: !!(p.isbn.serah_simpan || (p.serah_simpan && p.serah_simpan.tanggal)), tanggal: p.isbn.serah_simpan || (p.serah_simpan && p.serah_simpan.tanggal) }
    ].map((x) => Object.assign(x, { pr }));
  };
  const tandaLangkah = (x, aktif) => (x.selesai ? '<span class="hijau">✓</span>' : x.peringatan ? '<span class="merah">!</span>' : aktif ? '<span class="kuning">✱</span>' : '<span class="redup">○</span>');
  const isiLangkah = (p, x) => {
    const a = p.isbn.alur; const kamus = U.kamus(); const o = DK.penandaSpkk(p, kamus); const pr = S.set.profil; const tombolTandai = (id, label) => (a[id] ? `<span class="kecil">Ditandai ${PB.tanggalID(a[id])}</span> <button class="kecil" data-aksi="isbn-alur" data-langkah="${id}" data-batal="1">Batalkan</button>` : `<button class="kecil emas" data-aksi="isbn-alur" data-langkah="${id}">${label}</button>`);
    if (x.id === 'penilaian') return `${panelCekIsbn(p)}<div class="aksi">${tombolTandai('penilaian', 'Tandai lulus penilaian mandiri')}</div>`;
    if (x.id === 'berkas') {
      const st = p.isbn.spkk_ttd; const fn = p.isbn.spkk_final; const lm = p.isbn.lampiran_meterai; const sb = root.PBAlur ? root.PBAlur.bayar(p) : { ok: true }; const setuju = (p.tahapan.persetujuan || {}).status === 'selesai';
      const tanda = (ok) => (ok ? '<span class="hijau">✓</span>' : '<span class="merah">✗</span>');
      const belum = !setuju || !sb.ok;
      return `${belum ? `<div class="info kuning">Berkas bisa disiapkan sekarang. Pengajuan baru terbuka setelah:<br>${tanda(setuju)} Persetujuan penulis ditandai selesai (data bibliografis dikunci)<br>${tanda(sb.ok)} Pembayaran: ${esc(sb.teks)}</div>` : ''}
      <ol class="kecil langkah-berkas" style="padding-left:18px">
        <li>${tanda(p.isbn.spkk_kirim)} <b>SPKK versi penulis</b>: tanpa kop (sesuai templat Perpusnas) dan berisi lengkap, kolom penerbit dibiarkan kosong. Kirim ke ${o ? esc(PB.namaLengkap(o)) : 'penulis'} untuk ditandatangani: ${o ? U.tombolFormat('dok', { jenis: 'spkkPenulis', penulis: o.id }) : '<span class="kosong">Tambahkan penulis.</span>'} <button class="kecil" data-aksi="wa-pesan" data-kode="spkk">Pesan WhatsApp + petunjuk</button> ${p.isbn.spkk_kirim ? `<span class="kecil">dikirim ${PB.tanggalID(p.isbn.spkk_kirim)}</span>` : '<button class="kecil" data-aksi="spkk-tandai-kirim">Tandai sudah dikirim</button>'}
          ${o ? `<br><span class="redup">Data yang tercetak: ${esc(DK.namaKtp(o))} · NIK ${o.nik ? 'terisi' : '<b class="merah">kosong</b>'} · alamat ${o.alamat ? 'terisi' : '<b class="merah">kosong</b>'} · HP ${o.wa || o.telepon ? 'terisi' : '<b class="merah">kosong</b>'}. <a href="#" data-aksi="penulis-ubah" data-id="${o.id}">Ubah data penulis</a></span>` : ''}</li>
        <li>${tanda(st)} <b>Unggah SPKK yang sudah ditandatangani penulis</b> (PDF, atau foto/pindaian JPG/PNG). Halaman pertama diratakan menjadi gambar halaman A4 agar tanda tangan pasti tampil: <label class="kecil" style="display:inline-block"><input type="file" accept="application/pdf,image/*" data-unggah="spkk-ttd"></label>
          ${st ? `<br><span class="hijau">${esc(st.nama)} · ${PB.tanggalID(st.tanggal)}</span> <button class="kecil" data-aksi="lihat-berkas-isbn" data-kunci="spkk_ttd">Lihat</button> <button class="kecil bahaya" data-aksi="hapus-berkas-isbn" data-kunci="spkk_ttd">Hapus</button>${st.halaman > 1 ? ` <span class="kuning">Berkas ${st.halaman} halaman; hanya halaman 1 yang dipakai.</span>` : ''}` : ''}</li>
        <li>${tanda(fn)} <b>Tempel blok penerbit</b> (nama direktur, tanda tangan, stempel) di kolom Penanggung jawab Penerbit pada surat yang ditandatangani penulis. Isi surat tidak diubah. ${st ? `<button class="kecil emas" data-aksi="spkk-tempel">${fn ? 'Atur ulang posisi' : 'Atur posisi & susun SPKK final'}</button>` : '<span class="redup">(setelah langkah 2)</span>'} ${fn ? `<span class="hijau">SPKK final ${PB.tanggalID(fn.tanggal)}</span> <button class="kecil" data-aksi="lihat-berkas-isbn" data-kunci="spkk_final">Lihat</button>` : ''}</li>
        <li>${tanda(a.berkas)} <b>Satu PDF lampiran</b>: surat permohonan + SPKK final + halaman judul, balik judul, kata pengantar, daftar isi; dikecilkan otomatis bila di atas 1,5 MB: <button class="kecil emas" data-aksi="isbn-gabungan"${fn ? '' : ' disabled'}>⬇ PDF lampiran untuk e-meterai</button>${a.berkas ? ` <span class="kecil">dibuat ${PB.tanggalID(a.berkas)}${a.ukuran_gabungan ? ', ' + ukuranMB(a.ukuran_gabungan) : ''}</span>` : ''} · surat permohonan saja: ${U.tombolFormat('dok', { jenis: 'suratIsbn' })} · <button class="kecil" data-aksi="pdf" data-mode="preliminari">⬇ Halaman awal</button></li>
        <li>${tanda(lm && lm.ukuran <= 2 * 1048576)} <b>Bubuhkan e-meterai paling akhir</b> pada halaman SPKK di PDF lampiran itu (di luar dashboard), lalu unggah hasilnya. Berkas ini dipakai apa adanya dan tidak diolah lagi: <label class="kecil" style="display:inline-block"><input type="file" accept="application/pdf" data-unggah="lampiran-meterai"></label>
          ${lm ? `<br><span class="${(lm.ukuran || 0) > 2 * 1048576 ? 'merah' : 'hijau'}">${esc(lm.nama)} · ${ukuranMB(lm.ukuran || 0)}${(lm.ukuran || 0) > 2 * 1048576 ? ' (di atas 2 MB, akan ditolak Perpusnas; kecilkan PDF sebelum e-meterai lalu ulangi)' : ''}</span> <button class="kecil" data-aksi="lihat-berkas-isbn" data-kunci="lampiran_meterai">Lihat</button> <button class="kecil bahaya" data-aksi="hapus-berkas-isbn" data-kunci="lampiran_meterai">Hapus</button>` : ''}</li></ol>
        <p class="kecil">Tanda tangan penulis tidak pernah ditempel otomatis. E-meterai rusak bila PDF diubah atau digabung lagi, jadi selalu dibubuhkan pada berkas final. Setelah e-meterai, jangan buka lalu simpan ulang PDF di aplikasi lain.</p>`;
    }
    if (x.id === 'akses') {
      const A = root.PBAlur; const ak = A.akses(p); const gp = A.akunGplay();
      return `<p class="kecil">Perpusnas meminta bukti terbit berupa tautan akses yang publik dan permanen, dan e-book harus terbit paling lambat 10 hari kerja setelah ISBN keluar. Minimal satu jalur wajib ada sebelum tahap Terbit; boleh platform sementara (mis. Mayar, KaryaKarsa) selama Google Play belum siap. Tidak menghalangi pengajuan ISBN.</p>
        <ul class="ceklis kecil"><li class="${gp === 'disetujui' ? 'hijau' : 'kuning'}">${gp === 'disetujui' ? '✓' : '!'} Akun Google Play Books: ${gp === 'disetujui' ? 'disetujui' : gp === 'diperiksa' ? 'sedang diperiksa (bisa sampai 30 hari kerja; buku pertama tayang ±7 hari setelah disetujui)' : 'belum dibuat'} <a href="#/pengaturan/profil">ubah</a></li>
        <li class="${p.metadata.url_gplay || (gp === 'disetujui' && a.gplay_draf) ? 'hijau' : 'redup'}">${p.metadata.url_gplay ? '✓ Tautan Google Play terpasang' : gp === 'disetujui' ? `${a.gplay_draf ? '✓' : '○'} Entri buku di Partner Center disiapkan (metadata, harga, sampul; tinggal unggah berkas ber-ISBN) ${tombolTandai('gplay_draf', 'Tandai sudah disiapkan')}` : '○ Google Play belum bisa diandalkan untuk judul ini'}</li>
        <li class="${PB.platformJual(p).length ? 'hijau' : 'redup'}">${PB.platformJual(p).length ? '✓' : '○'} Platform lain (Mayar, KaryaKarsa, Lynk, Gumroad, dll.; boleh sementara sampai Google Play siap):${editorPlatform(p)}</li>
        <li class="${p.metadata.akses_wa ? 'hijau' : 'redup'}">${U.f.cek('Pemesanan via WhatsApp (darurat): transfer ke rekening PT, file dikirim manual', 'pp:metadata.akses_wa', p.metadata.akses_wa, { render: true })}</li></ul>
        <p class="kecil">${ak.ok ? '<span class="hijau">Titik akses siap.</span> Halaman buku di website menampilkan tombol beli sesuai urutan: Google Play, platform lain, lalu WhatsApp.' : '<span class="merah">Belum ada titik akses.</span>'}</p>`;
    }
    if (x.id === 'katalog') {
      const url = PB.urlBuku(p, pr); const L = p.layout || {}; const ada = [['sampul', p.sampul.jadi || p.sampul.gambar || p.sampul.mini], ['judul', p.judul], ['penulis', (p.penulis || []).length || (p.bab_penulis || []).length], ['jumlah halaman', L.halaman_total], ['harga', p.metadata.harga_jual], ['sinopsis', p.metadata.sinopsis]];
      return `<p class="kecil">Perpusnas memeriksa tautan katalog: sampul, judul, penulis, jumlah halaman, "ISBN (dalam proses)", harga, dan sinopsis. "ISBN (dalam proses)" tampil otomatis selama nomor ISBN belum diisi.</p>
        <p class="kecil">${ada.map(([n, ok]) => `${ok ? '<span class="hijau">✓</span>' : '<span class="merah">✗</span>'} ${n}`).join(' · ')}</p>
        ${U.f.cek('Tampilkan di website penerbit' + (PB.sudahTerbit(p) ? '' : ' (dengan label "Segera terbit")'), 'pp:web.tampil', p.web.tampil, { render: true })}
        <p class="kecil">Alamat: ${url ? `<code>${esc(url)}</code>` : '<span class="kuning">isi domain di Profil</span>'}</p>
        <div class="aksi"><button class="kecil emas" data-aksi="web-terbit">🚀 Perbarui website</button>${tombolTandai('katalog', 'Saya sudah cek halamannya tayang')}</div>`;
    }
    if (x.id === 'diajukan') {
      const g = root.PBAlur.gerbangAjukan(p); const siap = g.every((y) => y.ok || !y.wajib);
      return `<h3 class="kecil" style="margin:0">Gerbang wajib sebelum mengajukan</h3>${root.PBAlur.daftarHtml(p, g)}
        ${siap ? `<div class="aksi"><button class="emas" data-aksi="zip-isbn">⬇ Paket berkas ISBN (ZIP + lembar isian)</button><button data-aksi="pdf" data-mode="dummy">⬇ Naskah ber-watermark</button></div>
        ${p.isbn.siap_ajukan ? `<p class="kecil hijau">Ditandai siap diajukan ${PB.tanggalID(p.isbn.siap_ajukan)}: halaman buku di website kini memuat "ISBN: Dalam proses pengajuan" (setelah website diperbarui).</p>` : `<p class="kecil">Tekan tombol ini tepat sebelum mengajukan: baris "ISBN: Dalam proses pengajuan" dipasang di halaman buku dan website diperbarui.</p><div class="aksi"><button class="utama" data-aksi="isbn-siap">Siap diajukan: perbarui website</button></div>`}
        ${U.f.tanggal('Tanggal diajukan di isbn.perpusnas.go.id', 'pp:isbn.diajukan', p.isbn.diajukan, { render: true })}${p.isbn.diajukan ? '<div class="aksi"><button class="kecil" data-aksi="wa-pesan" data-kode="isbn_diajukan">Pesan WhatsApp: ISBN sedang diajukan</button></div>' : ''}`
        : `<p class="kecil merah">Lengkapi gerbang di atas dulu. Paket berkas dan tanggal pengajuan terbuka setelah semuanya hijau.</p>${p.isbn.diajukan ? U.f.tanggal('Tanggal diajukan', 'pp:isbn.diajukan', p.isbn.diajukan, { render: true }) : ''}`}`;
    }
    if (x.id === 'perbaikan') return `<table class="tabel kecil"><tr><th>Tanggal</th><th>Isi notifikasi / masalah</th><th>Status</th><th></th></tr>${(p.isbn.perbaikan || []).map((r, i) => `<tr><td>${PB.tanggalID(r.tanggal)}</td><td>${esc(r.catatan)}</td><td>${r.selesai ? `<span class="hijau">diperbaiki ${PB.tanggalID(r.selesai)}</span>` : '<span class="kuning">perlu diperbaiki</span>'}</td><td>${r.selesai ? '' : `<button class="kecil" data-aksi="isbn-perbaikan-selesai" data-i="${i}">Selesai</button>`} <button class="kecil bahaya" data-aksi="isbn-perbaikan-hapus" data-i="${i}">Hapus</button></td></tr>`).join('') || '<tr><td colspan="4" class="kosong">Belum ada notifikasi.</td></tr>'}</table>
      <form data-kirim="isbn-perbaikan" class="baris"><input type="date" name="tanggal" value="${PB.hariIni()}" style="max-width:160px"><input name="catatan" placeholder="Contoh: SPKK belum bermeterai; judul di surat berbeda dengan halaman judul" required><button class="kecil" type="submit">Catat</button></form>`;
    if (x.id === 'diterima') { const ok = p.isbn.nomor ? PB.isbnSah(p.isbn.nomor) : null; return `<p class="kecil">${p.isbn.nomor ? `ISBN <b>${esc(p.isbn.nomor)}</b> ${ok ? '<span class="hijau">✓ sah</span>' : '<span class="merah">✗ angka pemeriksa tidak cocok</span>'}${p.isbn.tanggal_isbn ? ' · keluar ' + PB.tanggalID(p.isbn.tanggal_isbn) : ''}` : 'Belum ada nomor ISBN.'}</p><div class="aksi"><button class="kecil emas" data-aksi="isbn-catat">Catat ISBN, tanggal terbit, dan tautan Google Play</button></div>
      ${p.isbn.tanggal_isbn && !p.metadata.tanggal_terbit ? `<div class="info kuning">Buku harus terbit paling lambat ${PB.tanggalID(PB.tambahHariKerja(p.isbn.tanggal_isbn, S.set.tenggat.terbit_setelah_isbn_hari_kerja))} (${S.set.tenggat.terbit_setelah_isbn_hari_kerja} hari kerja setelah ISBN keluar).</div>` : ''}<p class="kecil">Barcode dibuat otomatis dari nomor ISBN di halaman balik judul.</p>`; }
    if (x.id === 'kdt') return `${x.peringatan ? `<div class="info merah">KDT belum diterima lebih dari 3 hari kerja setelah ISBN keluar. Kirim email konfirmasi ke <b>${EMAIL_ISBN}</b>. <button class="kecil" data-aksi="salin-email-kdt">Salin teks email</button></div>` : p.isbn.tanggal_isbn && !p.isbn.kdt && !p.isbn.kdt_gambar ? `<p class="kecil">Bila KDT belum diterima setelah 3 hari kerja (${PB.tanggalID(PB.tambahHariKerja(p.isbn.tanggal_isbn, 3))}), konfirmasi ke ${EMAIL_ISBN}.</p>` : ''}
      ${U.f.area('KDT (salin dari Perpusnas)', 'pp:isbn.kdt', p.isbn.kdt, { baris: 4, ket: 'atau unggah gambar KDT', render: true })}<div class="baris"><label>Gambar KDT<input type="file" accept="image/*" data-unggah="kdt"></label>${p.isbn.kdt_gambar ? '<button class="kecil bahaya" data-aksi="hapus-kdt">Hapus gambar</button>' : ''}</div>`;
    if (x.id === 'kolofon') return `<p class="kecil">Buat ulang PDF dan EPUB final di tab Layout agar balik judul memuat ISBN, barcode, dan KDT. ${p.layout && p.layout.tanggal ? `PDF terakhir dibuat ${PB.tanggalID(p.layout.tanggal)}${p.isbn.tanggal_isbn && p.layout.tanggal < p.isbn.tanggal_isbn ? ' <span class="kuning">(sebelum ISBN keluar)</span>' : ''}.` : ''}</p><div class="aksi"><button class="kecil" data-aksi="nav" data-ke="#/proyek/${p.id}/layout">Buka tab Layout</button>${tombolTandai('kolofon', 'Tandai sudah dibuat ulang')}</div>`;
    if (x.id === 'terbit') return `<p class="kecil">Setelah buku tayang, masuk ke isbn.perpusnas.go.id → judul ini → isi penandaan terbit dan tautan ketersediaan yang permanen.</p>
      <div class="baris" style="align-items:flex-end">${U.f.teks('Tautan ketersediaan (permanen)', 'pp:isbn.tautan_terbit', p.isbn.tautan_terbit || PB.urlBuku(p, pr) || p.metadata.url_gplay || '', { ket: 'disarankan: halaman buku di website penerbit' })}<button class="kecil" data-aksi="salin-tautan-terbit">Salin</button></div>
      <div class="grid2">${U.f.tanggal('Tanggal terbit', 'pp:metadata.tanggal_terbit', p.metadata.tanggal_terbit, { render: true })}${U.f.tanggal('Bukti terbit diisi pada', 'pp:isbn.bukti_terbit', p.isbn.bukti_terbit, { render: true })}</div>`;
    if (x.id === 'website') return `<p class="kecil">${p.metadata.tanggal_terbit && !PB.sudahTerbit(p) ? `Label "Segera terbit" baru hilang setelah tanggal terbit (${PB.tanggalID(p.metadata.tanggal_terbit)}) lewat. Perbarui website lagi pada atau sesudah tanggal itu.` : !p.metadata.tanggal_terbit ? 'Isi tanggal terbit dulu.' : 'Tekan tombol di bawah agar ISBN tampil dan label "Segera terbit" hilang.'} ${x.tanggal ? 'Terakhir diperbarui ' + PB.tanggalID(x.tanggal) + '.' : ''}</p><div class="aksi"><button class="emas" data-aksi="web-terbit">🚀 Perbarui website</button></div>`;
    if (x.id === 'serah') return `${U.f.tanggal('Serah simpan ke Perpusnas & perpustakaan provinsi dilakukan pada', 'pp:serah_simpan.tanggal', (p.serah_simpan && p.serah_simpan.tanggal) || p.isbn.serah_simpan, { render: true })}
      ${p.isbn.bukti_terbit && !(p.serah_simpan && p.serah_simpan.tanggal) && !p.isbn.serah_simpan ? `<div class="info kuning">Pengingat serah simpan: ${PB.tanggalID(PB.tambahHari(p.isbn.bukti_terbit, S.set.tenggat.serah_simpan_hari))} (${S.set.tenggat.serah_simpan_hari} hari sejak bukti terbit; periksa ketentuan yang berlaku).</div>` : ''}<div class="aksi"><button class="kecil" data-aksi="zip-serah-simpan">⬇ Paket serah simpan (ZIP)</button></div>`;
    return '';
  };
  const panelAlurIsbn = (p) => {
    const L = HP.alurIsbn(p); const aktif = L.find((x) => !x.selesai); const n = L.filter((x) => x.selesai).length; const buka = (S.tmp && S.tmp.isbn_buka) || (aktif && aktif.id);
    return `<p class="kecil">${n} dari ${L.length} langkah selesai.${aktif ? ` Langkah sekarang: <b>${esc(aktif.nama)}</b>.` : ' Semua langkah selesai.'}</p>
      ${S.set.profil.bimbingan_isbn ? '' : `<div class="info">Admin ISBN baru? Daftarkan admin ke <b>Bimbingan Edukasi dan Konsultasi Layanan ISBN</b> melalui email ${EMAIL_ISBN}. ${U.f.cek('Admin sudah didaftarkan', 'set:profil.bimbingan_isbn', false, { render: true })}</div>`}
      ${L.map((x, i) => `<details class="langkah-isbn"${buka === x.id ? ' open' : ''}><summary data-aksi="isbn-buka" data-langkah="${x.id}">${tandaLangkah(x, aktif && aktif.id === x.id)} <b>${i + 1}. ${esc(x.nama)}</b> <span class="kecil redup">${x.tanggal ? PB.tanggalID(x.tanggal) : x.info || ''}</span></summary><div style="padding:6px 0 10px 22px">${isiLangkah(p, x)}</div></details>`).join('')}`;
  };
  // daftar tautan platform penjualan (selain Google Play)
  const editorPlatform = (p) => { const d = Array.isArray(p.metadata.platform) ? p.metadata.platform : []; return `<div class="daftar-platform">${d.map((x, i) => `<div class="baris" style="gap:6px;align-items:flex-end;margin:4px 0"><input data-ikat="pp:metadata.platform.${i}.nama" value="${esc(x.nama || '')}" placeholder="Nama platform (mis. Mayar)" style="max-width:180px"><input data-ikat="pp:metadata.platform.${i}.url" value="${esc(x.url || '')}" placeholder="https://..." style="flex:1"><button class="kecil bahaya" data-aksi="platform-hapus" data-i="${i}">Hapus</button></div>`).join('')}<button class="kecil" data-aksi="platform-tambah">+ Tambah platform</button></div>`; };
  AKSI['platform-tambah'] = async () => { const p = S.pk; p.metadata.platform = Array.isArray(p.metadata.platform) ? p.metadata.platform : []; if (p.metadata.url_toko && !p.metadata.platform.length) { p.metadata.platform.push({ nama: 'Toko langsung', url: p.metadata.url_toko }); p.metadata.url_toko = ''; } p.metadata.platform.push({ nama: '', url: '' }); await U.simpanProyek(p, true); U.renderTetap(); };
  AKSI['platform-hapus'] = async (el) => { const p = S.pk; p.metadata.platform.splice(+el.dataset.i, 1); await U.simpanProyek(p, true); U.renderTetap(); };
  // Tanggal pengajuan ISBN: satu pilihan tanggal untuk seluruh berkas ISBN (mis. disiapkan Desember, diajukan Januari)
  HP.panelTanggalIsbn = (p) => {
    const t = PB.tanggalPengajuanIsbn(p); const kini = PB.hariIni(); const thBuku = PB.tahunBuku(p);
    const sudahKeluar = !!(p.isbn.spkk_kirim || p.isbn.spkk_ttd);
    return `<div class="panel" style="background:#f7f5ef"><label>Tanggal pengajuan ISBN <span class="kecil">kosong = tanggal hari ini (${PB.tanggalID(kini)})</span>
      <input type="date" data-aksi-ubah="isbn-tgl-pengajuan" value="${esc(t)}" min="${kini}" style="max-width:180px"></label>
      ${t ? '<button class="kecil" data-aksi="isbn-tgl-pengajuan-hapus">Kembali ke tanggal hari ini</button>' : ''}
      <p class="kecil">Dipakai pada surat permohonan ISBN, SPKK, dan PDF lampiran, termasuk bulan dan tahun pada nomor suratnya. Dokumen lain (invoice, kuitansi, perjanjian, surat keterangan) tetap memakai tanggal saat dibuat. Hanya bisa diisi tanggal hari ini atau sesudahnya, tidak bisa untuk memundurkan tanggal.</p>
      <p class="kecil">Tahun di buku saat ini: <b>${thBuku}</b> (${p.metadata.tanggal_terbit ? 'dari Tanggal terbit' : t ? 'dari Tanggal pengajuan ISBN' : 'tahun berjalan'}). Setelah mengubah tanggal ini, buat ulang PDF/layout agar tahun di halaman hak cipta ikut berubah.</p>
      ${t && sudahKeluar ? '<p class="kecil kuning">SPKK versi penulis sudah pernah dikirim atau ditandatangani. Bila tanggalnya harus sama dengan tanggal ini, kirim ulang SPKK versi penulis.</p>' : ''}</div>`;
  };
  // v1.19: isian formulir ISBN per proyek: KDT (bawaan per lini) dan alamat halaman buku yang dikunci
  HP.panelDataIsbn = (p) => {
    const bawaan = p.lini === 'novel' ? 'Tidak' : 'Ya'; const url = PB.urlBuku(p, S.set.profil); const kunci = PB.slugTerkunci(p);
    return `<div class="panel" style="background:#f7f5ef"><div class="grid2">${U.f.pilih('Memerlukan KDT? (formulir ISBN)', 'pp:isbn.kdt_minta', p.isbn.kdt_minta || '', [{ v: '', t: `Ikuti lini buku (${bawaan})` }, { v: 'ya', t: 'Ya' }, { v: 'tidak', t: 'Tidak' }], { ket: 'bawaan: Ya untuk akademik, Tidak untuk novel' })}
      <div><b class="kecil">Alamat halaman buku (link publikasi)</b><p class="kecil" style="margin:4px 0">${url ? `<code>${esc(url)}</code>` : '<span class="kuning">isi domain di Profil</span>'}</p><p class="kecil ${kunci ? 'hijau' : ''}">${kunci ? '🔒 Terkunci sejak ISBN siap diajukan. Perpusnas mencatat alamat ini, jadi mengubah judul tidak mengubah alamatnya.' : 'Disimpan saat paket berkas ISBN dibuat, lalu dikunci saat Bapak menekan "Siap diajukan".'}</p></div></div>
      ${PB.mintaKdt(p) ? '' : '<p class="kecil">Tanpa KDT: langkah "KDT diterima" dilewati, dan balik judul memakai kotak data buku.</p>'}</div>`;
  };
  const aturTglIsbn = async (p, nilai) => { p.isbn.tanggal_pengajuan = nilai; await U.simpanProyek(p, true); U.renderTetap(); };
  document.addEventListener('change', async (e) => {
    const el = e.target; if (!el || !el.dataset || el.dataset.aksiUbah !== 'isbn-tgl-pengajuan' || !S.pk) return;
    const v = el.value; if (v && v < PB.hariIni()) { U.toast('Tanggal pengajuan ISBN hanya boleh hari ini atau sesudahnya.', 'peringatan'); el.value = PB.tanggalPengajuanIsbn(S.pk); return; }
    await aturTglIsbn(S.pk, v || '');
    if (v) U.toast(`Berkas ISBN memakai tanggal ${PB.tanggalID(v)}. Buat ulang PDF/layout agar tahun di buku ikut berubah.`, 'ok');
  });
  AKSI['isbn-tgl-pengajuan-hapus'] = async () => { await aturTglIsbn(S.pk, ''); U.toast('Berkas ISBN kembali memakai tanggal hari ini.', 'ok'); };
  TAB_FN.isbn = async (p) => {
    const kamus = U.kamus(); const orang = PB.penulisProyek(p, kamus); const para = PB.bookChapter(p) ? orang.penulis : orang.penulis.concat(orang.editor.filter((e) => !orang.penulis.includes(e)));
    const ceklis = S.set.checklist[p.lini === 'novel' ? 'novel' : 'akademik'] || []; const kurang = ceklis.filter((c) => !p.checklist[c.id]);
    const B = root.PBBisac; const saran = B ? B.saran(p, 6) : []; const kini = HP.bisacProyek(p); const dikenal = B && B.cari(kini);
    const hkiTerkait = (S.hki || []).filter((h) => h.proyek_id === p.id);
    const isbnOk = PB.isbnSah(p.isbn.nomor || ''); const daftarSert = PB.bookChapter(p) ? orang.editor.map((e) => ({ o: e, peran: 'Editor' })).concat(orang.penulis.map((x) => ({ o: x, peran: 'Penulis bab' }))) : orang.penulis.map((x) => ({ o: x, peran: 'Penulis' })).concat(orang.editor.filter((e) => !orang.penulis.includes(e)).map((e) => ({ o: e, peran: 'Editor' })));
    return `<div class="grid2"><div>
      <div class="panel ${p.isbn.pakai ? 'sorot' : ''}"><h2>Alur pengajuan ISBN</h2>${p.lini === 'novel' ? U.f.cek('Pakai ISBN untuk novel ini', 'pp:isbn.pakai', p.isbn.pakai, { render: true }) : ''}
      ${p.isbn.pakai ? `${kurang.length ? `<div class="info kuning">Checklist kebijakan belum lengkap (${kurang.length}): ${kurang.map((c) => esc(c.teks.split('.')[0])).join('; ')}.</div>` : ''}${HP.panelTanggalIsbn(p)}${HP.panelDataIsbn(p)}${panelAlurIsbn(p)}`
        : '<p class="kecil">Tanpa ISBN. Buku tetap bisa terbit di Google Play (Google memberi kode sendiri). Bila nanti ingin ber-ISBN, terbitkan sebagai edisi baru.</p>'}
        <div class="aksi">${tombolTahap(p, 'isbn')}</div></div>
      <div class="panel"><h2>HKI (pencatatan hak cipta)</h2>${U.f.cek('Penulis memesan pengurusan HKI', 'pp:hki.pilih', p.hki.pilih, { render: true, ket: 'masuk rincian biaya layanan' })}
        ${p.hki.pilih ? `<div class="aksi">${para.map((o) => U.tombolFormat('dok', { jenis: 'kuasaHki', penulis: o.id }, 'Surat persetujuan ' + esc(o.nama) + ':')).join(' ')}</div>` : ''}<p class="kecil">Berkas HKI dikelola di menu <a href="#/hki">HKI</a>, untuk buku LARAYA maupun karya lain. Penulis tetap pencipta dan pemegang hak cipta.</p>
        ${hkiTerkait.length ? `<ul class="kecil">${hkiTerkait.map((h) => `<li><a href="#/hki/${h.id}">${esc(h.judul || '(tanpa judul)')}</a> · ${esc((root.PBHki && root.PBHki.namaStatus(h.status)) || h.status)}</li>`).join('')}</ul>` : ''}
        <div class="aksi"><button class="kecil" data-aksi="hki-dari-proyek" data-proyek="${p.id}">+ Buat berkas HKI dari buku ini</button></div></div></div>
      <div><div class="panel sorot"><h2>Terbit</h2>
        <div class="grid3">${U.f.tanggal('Tanggal terbit', 'pp:metadata.tanggal_terbit', p.metadata.tanggal_terbit, { render: true })}${U.f.angka('Harga jual Google Play (Rp)', 'pp:metadata.harga_jual', p.metadata.harga_jual, { render: true, ket: 'tampil di website' })}${U.f.angka('Harga jual langsung/WA (Rp)', 'pp:metadata.harga_langsung', p.metadata.harga_langsung, { ket: 'kosong = sama', render: true })}</div>
        ${kalkulatorHarga(p)}
        <div class="panel" style="background:#f7f5ef"><b>Cara memperoleh buku (titik akses)</b> <span class="kecil">tombol beli di halaman buku tampil berurutan: Google Play → platform lain → WhatsApp</span>
          ${U.f.teks('Tautan Google Play Books', 'pp:metadata.url_gplay', p.metadata.url_gplay, { render: true })}<b class="kecil">Platform lain</b>${editorPlatform(p)}
          ${U.f.cek('Terima pemesanan via WhatsApp (transfer ke rekening PT, file dikirim manual)', 'pp:metadata.akses_wa', p.metadata.akses_wa, { render: true })}
          <p class="kecil">${root.PBAlur && root.PBAlur.akses(p).ok ? '<span class="hijau">✓ Titik akses siap.</span>' : '<span class="merah">✗ Belum ada cara memperoleh buku. Wajib ada sebelum tahap Terbit (bukti terbit Perpusnas memerlukan tautan akses).</span>'}</p></div>
        <div class="panel" style="background:#f7f5ef"><b>Website</b>${U.f.cek('Tampilkan di website penerbit' + (PB.sudahTerbit(p) ? '' : ' (dengan label "Segera terbit")'), 'pp:web.tampil', p.web.tampil, { render: true, ket: 'Wajib dicentang sebelum ISBN diajukan: halaman katalog judul yang diajukan harus sudah ada di website.' })}
          <div class="grid2">${PB.slugTerkunci(p) ? U.f.teks('Alamat halaman (slug)', 'pp:web.slug', PB.slugBuku(p), { ket: '🔒 terkunci: ISBN sudah diajukan dengan alamat ini', atr: { readonly: true } }) : U.f.teks('Alamat halaman (slug)', 'pp:web.slug', p.web.slug, { ket: 'kosong = ' + PB.slug(p.judul) + '; dikunci saat ISBN siap diajukan', render: true })}${U.f.teks('Tautan khusus (opsional)', 'pp:metadata.url_web', p.metadata.url_web, { ket: 'kosong = otomatis' })}</div>
          <p class="kecil">Alamat: ${PB.urlBuku(p, S.set.profil) ? `<code>${esc(PB.urlBuku(p, S.set.profil))}</code>` : `<code>buku/${esc(PB.slugBuku(p))}/</code> <span class="kuning">(isi domain di Profil)</span>`} · <a href="#/website/ekspor">Bangun website →</a></p>
          <div class="aksi"><button class="kecil emas" data-aksi="web-terbit">🚀 Perbarui website</button></div></div>
        <div class="panel" style="background:#f7f5ef"><b>Kode subjek BISAC</b>
          ${U.f.teks('Kode', 'pp:metadata.bisac', kini, { render: true, ket: kini ? (dikenal ? esc(dikenal.ket) : B && B.sah(kini) ? 'kode di luar daftar saran; periksa di daftar resmi' : '<span class="merah">format kode: 3 huruf + 6 angka, mis. BUS041000</span>') : '' })}
          ${saran.length ? `<p class="kecil" style="margin-bottom:2px">Saran untuk buku ini (dari bidang/genre, judul, kata kunci, sinopsis):</p><div class="baris" style="flex-wrap:wrap;gap:4px">${saran.map((x) => `<button class="kecil${x.kode === kini ? ' utama' : ''}" data-aksi="bisac-pilih" data-kode="${x.kode}" title="${esc(x.ket)}">${x.kode} · ${esc(x.ket)}</button>`).join('')}</div>` : ''}
          <details><summary class="kecil">Cari kode lain</summary><input id="bisac-cari" placeholder="ketik: pajak, gizi, pemasaran, romansa…" style="margin:6px 0"><div id="bisac-daftar" style="max-height:220px;overflow:auto">${(B ? B.DAFTAR : []).map((x) => `<div class="bisac-baris kecil" data-cari="${esc((x.kode + ' ' + x.ket + ' ' + x.kata.join(' ')).toLowerCase())}"><button class="kecil" data-aksi="bisac-pilih" data-kode="${x.kode}">${x.kode}</button> ${esc(x.ket)}</div>`).join('')}</div></details>
          <p class="kecil">Daftar resmi BISAC milik BISG dan tidak boleh disalin ke aplikasi, jadi dashboard hanya memuat pilihan kode yang lazim dengan keterangan sendiri. Kode lain bisa diketik langsung; periksa di <a href="${B ? B.URL_RESMI : '#'}" target="_blank" rel="noopener">daftar resmi BISG</a>.</p></div>
        <div class="aksi"><button data-aksi="gplay-lembar">⬇ Paket Google Play Books (ZIP)</button><button class="kecil" data-aksi="paket-web">⬇ Paket halaman buku (manual)</button></div>
        <p class="kecil">Untuk SINTA: dosen mengklaim buku dengan ISBN; data diambil dari Perpusnas, jadi pastikan judul dan nama penulis sama persis.</p><div class="aksi">${tombolTahap(p, 'terbit')}</div></div>
      <div class="panel"><h2>Pascaterbit</h2>
        <div class="aksi">${PB.bookChapter(p) ? p.bab_penulis.filter((b) => b.status !== 'ditolak').map((b) => U.tombolFormat('dok', { jenis: 'keteranganTerbit', bab: b.id }, 'Ket. bab ' + esc((b.judul || '').slice(0, 20)) + ':')).join(' ') : para.map((o) => U.tombolFormat('dok', { jenis: 'keteranganTerbit', penulis: o.id }, 'Surat keterangan ' + esc(o.nama) + ':')).join(' ')}</div>
        <h3>Sertifikat penulis</h3>${isbnOk || !p.isbn.pakai ? `${PB.sudahTerbit(p) ? '' : '<p class="kecil kuning">Buku belum terbit (tanggal terbit belum diisi atau belum lewat). Sertifikat sebaiknya diberikan setelah terbit.</p>'}<div class="aksi">${daftarSert.map((x) => `<span class="baris" style="display:inline-flex;gap:4px">${esc(x.o.nama)} (${x.peran.toLowerCase()}): <button class="kecil" data-aksi="dok" data-jenis="sertifikat" data-penulis="${x.o.id}" data-format="pratinjau" title="Pratinjau & atur tanda tangan/stempel">👁</button><button class="kecil" data-aksi="dok" data-jenis="sertifikat" data-penulis="${x.o.id}" data-format="pdf">PDF</button></span>`).join(' ') || '<span class="kosong">Tambahkan penulis.</span>'}</div><div class="aksi"><button class="kecil emas" data-aksi="sertifikat-zip">⬇ Semua sertifikat (ZIP)</button></div><p class="kecil">Memuat judul, ${p.isbn.pakai ? 'ISBN, ' : ''}tanggal terbit, nomor sertifikat, dan tanda tangan direktur.${p.isbn.pakai ? '' : ' Buku tanpa ISBN: baris ISBN tidak dicetak.'}</p>` : '<p class="kecil">Tersedia setelah nomor ISBN yang sah dicatat.</p>'}
        <div class="aksi">${tombolTahap(p, 'pascaterbit')}</div></div></div></div>`;
  };
  AKSI['isbn-buka'] = (el) => { S.tmp = S.tmp || {}; const d = el.closest('details'); if (!d) return; d.open = !d.open; S.tmp.isbn_buka = d.open ? el.dataset.langkah : '-'; };
  AKSI['isbn-alur'] = async (el) => {
    const p = S.pk; const id = el.dataset.langkah;
    if (id === 'penilaian' && !el.dataset.batal) { const kurang = HP.cekIsbn(p).filter((x) => !x.ok && x.wajib).length; if (kurang && !U.konfirmasi(`Masih ada ${kurang} hal wajib yang belum beres. Tetap tandai lulus penilaian mandiri?`)) return; }
    if (el.dataset.batal) delete p.isbn.alur[id]; else p.isbn.alur[id] = PB.hariIni();
    S.tmp = S.tmp || {}; S.tmp.isbn_buka = ''; await U.simpanProyek(p, true); U.renderTetap();
  };
  AKSI['isbn-perbaikan'] = async (f) => { const d = U.dataForm(f); const p = S.pk; p.isbn.perbaikan.push({ tanggal: d.tanggal || PB.hariIni(), catatan: d.catatan.trim(), selesai: '' }); S.tmp = S.tmp || {}; S.tmp.isbn_buka = 'perbaikan'; await U.simpanProyek(p, true); U.renderTetap(); };
  AKSI['isbn-perbaikan-selesai'] = async (el) => { const p = S.pk; p.isbn.perbaikan[+el.dataset.i].selesai = PB.hariIni(); S.tmp = S.tmp || {}; S.tmp.isbn_buka = 'perbaikan'; await U.simpanProyek(p, true); U.renderTetap(); };
  AKSI['isbn-perbaikan-hapus'] = async (el) => { if (!U.konfirmasi('Hapus catatan perbaikan ini?')) return; const p = S.pk; p.isbn.perbaikan.splice(+el.dataset.i, 1); await U.simpanProyek(p, true); U.renderTetap(); };
  // Catat ISBN: sekaligus tanggal terbit (menghapus label "Segera terbit" setelah lewat) dan tautan Google Play
  // ---------------- pembaruan website otomatis ----------------
  // Tiga momen: "Siap diajukan", nomor ISBN diisi/diubah, tautan Google Play diisi. Memakai alur tombol "Perbarui website"
  // (hal-web.js: HW.terbitOtomatis). Penyimpanan tidak pernah tertahan; bila gagal hanya muncul catatan.
  HP.webOtomatis = async (alasan) => {
    const HW = root.PBHalWeb;
    if (!HW || !HW.terbitOtomatis) { U.toast('Website belum diperbarui. Tekan "Perbarui website" bila perlu.', 'peringatan'); return false; }
    try { return await HW.terbitOtomatis(alasan); } catch (e) { console.error(e); U.toast('Website belum diperbarui: ' + (e.message || e) + ' Tekan "Perbarui website" bila perlu.', 'peringatan'); return false; }
  };
  // Saat tautan Google Play diisi: buku sudah tayang hari ini? Ya = tanggal terbit hari ini (label "Segera terbit" hilang).
  const tanyaTayang = (p) => { const hari = PB.hariIni(); if (p.metadata.tanggal_terbit === hari) return false; if (!U.konfirmasi('Buku sudah tayang hari ini?\n\nOK = tanggal terbit diganti ke hari ini dan label "Segera terbit" hilang.\nBatal = tanggal terbit tidak diubah.')) return false; p.metadata.tanggal_terbit = hari; return true; };
  HP.tanyaTayang = tanyaTayang;
  (U.padaUbah = U.padaUbah || []).push(async (ikat, lama, baru) => {
    if (ikat !== 'pp:metadata.url_gplay' || !S.pk) return; const u = String(baru || '').trim(); if (!u || u === String(lama || '').trim()) return;
    const p = S.pk; if (tanyaTayang(p)) await U.simpanProyek(p, true);
    await HP.webOtomatis('tautan Google Play');
  });
  AKSI['isbn-catat'] = () => {
    const p = S.pk; U.modal('Catat ISBN dan data terbit', `<form data-kirim="isbn-catat-simpan">
      <div class="grid2"><label>Nomor ISBN<input name="nomor" value="${esc(p.isbn.nomor || '')}" placeholder="978-623-..." required></label><label>Tanggal ISBN keluar<input type="date" name="tanggal_isbn" value="${esc(p.isbn.tanggal_isbn || PB.hariIni())}" required></label></div>
      <div class="grid2"><label>Tanggal terbit <span class="kecil">label "Segera terbit" hilang setelah tanggal ini</span><input type="date" name="tanggal_terbit" value="${esc(p.metadata.tanggal_terbit || '')}"></label><label>Tautan Google Play Books<input name="url_gplay" value="${esc(p.metadata.url_gplay || '')}" placeholder="https://play.google.com/store/books/details?id=..."></label></div>
      <p class="kecil">Setelah disimpan, website diperbarui otomatis bila nomor ISBN atau tautan Google Play berubah. Buat ulang PDF/EPUB final (tab Layout) agar ISBN tercetak di buku.</p><div class="aksi"><button class="utama" type="submit">Simpan</button></div></form>`);
  };
  AKSI['isbn-catat-simpan'] = async (f) => {
    const d = U.dataForm(f); const p = S.pk; const nomor = d.nomor.trim();
    if (!PB.isbnSah(nomor) && !U.konfirmasi('Angka pemeriksa ISBN tidak cocok. Tetap simpan?')) return;
    const u = (d.url_gplay || '').trim(); if (u && !/^https:\/\/play\.google\.com\//.test(u) && !U.konfirmasi('Tautan Google Play biasanya diawali https://play.google.com/. Tetap simpan?')) return;
    const nomorBaru = nomor !== (p.isbn.nomor || ''); const gplayBaru = !!u && u !== (p.metadata.url_gplay || '');
    p.isbn.nomor = nomor; p.isbn.tanggal_isbn = d.tanggal_isbn; if (d.tanggal_terbit) p.metadata.tanggal_terbit = d.tanggal_terbit; if (u) p.metadata.url_gplay = u;
    U.tutupModal(); if (gplayBaru) tanyaTayang(p);
    await U.simpanProyek(p, true); U.toast(nomorBaru ? 'ISBN dicatat. Buat ulang berkas final (tab Layout) agar nomor ISBN tercetak di buku.' : 'Data terbit dicatat.', 'ok'); U.renderTetap();
    if (nomorBaru || gplayBaru) await HP.webOtomatis(nomorBaru ? 'nomor ISBN' : 'tautan Google Play');
  };
  AKSI['salin-email-kdt'] = () => { const p = S.pk; const pr = S.set.profil; U.salinTeks(`Kepada: ${EMAIL_ISBN}\nPerihal: Konfirmasi KDT untuk ISBN ${p.isbn.nomor}\n\nYth. Tim Layanan ISBN Perpustakaan Nasional RI,\n\nKami dari ${pr.nama_pt || pr.merek} ingin mengonfirmasi Katalog Dalam Terbitan (KDT) untuk buku berikut, yang ISBN-nya telah terbit pada ${PB.tanggalID(p.isbn.tanggal_isbn)}:\n\nJudul: ${p.judul}${p.subjudul ? ': ' + p.subjudul : ''}\nISBN: ${p.isbn.nomor}\n\nSampai hari ini KDT belum kami terima. Mohon bantuan informasinya.\n\nTerima kasih.\n\n${pr.admin_isbn || pr.direktur || ''}\n${pr.nama_pt || pr.merek || ''}`); };
  AKSI['bisac-pilih'] = async (el) => { S.pk.metadata.bisac = el.dataset.kode; await U.simpanProyek(S.pk, true); U.toast('Kode BISAC: ' + el.dataset.kode, 'ok'); U.renderTetap(); };
  document.addEventListener('input', (e) => { if (e.target && e.target.id === 'bisac-cari') { const t = e.target.value.toLowerCase().trim(); document.querySelectorAll('#bisac-daftar .bisac-baris').forEach((r) => { r.style.display = !t || r.dataset.cari.includes(t) ? '' : 'none'; }); } });
  // berkas PDF yang diunggah (SPKK bertanda tangan penulis, lampiran ber-e-meterai)
  const pdfDariGambar = async (dataUrl) => { const L = await U.muatPdfLib(); const jpg = await U.gambarKecil(dataUrl, 2000, 0.85); const doc = await L.PDFDocument.create(); const img = await doc.embedJpg(jpg); const W = 595.28, H = 841.89; const s = Math.min(W / img.width, H / img.height); const pg = doc.addPage([W, H]); pg.drawImage(img, { x: (W - img.width * s) / 2, y: (H - img.height * s) / 2, width: img.width * s, height: img.height * s }); return new Blob([await doc.save()], { type: 'application/pdf' }); };
  const blobKeData = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
  const dataKeBlob = async (d) => (await fetch(d)).blob();
  // SPKK: unggahan penulis (halaman 1 diratakan menjadi gambar A4), lalu blok penerbit ditempel di kolomnya
  UNGGAH['spkk-ttd'] = async (f) => {
    const p = S.pk; const hasil = await U.sibuk('Membaca SPKK bertanda tangan…', async () => { const r = await U.ratakanBerkas(f, f.type); return { nama: f.name, tanggal: PB.hariIni(), ukuran: f.size, halaman: r.halaman, data: await blobKeData(f), rata: r.data }; });
    if (!hasil) return; p.isbn.spkk_ttd = { nama: hasil.nama, tanggal: hasil.tanggal, ukuran: hasil.ukuran, halaman: hasil.halaman, data: hasil.data }; p.isbn.spkk_rata = hasil.rata; delete p.isbn.spkk_final; delete p.isbn.alur.berkas;
    S.tmp = S.tmp || {}; S.tmp.isbn_buka = 'berkas'; await U.simpanProyek(p, true); U.renderTetap(); await bukaTempelSpkk(p);
  };
  // letak bawaan blok penerbit: dihitung dari SPKK versi penulis (jangkar kolom penerbit) + posisi tanda tangan/stempel SPKK di Profil
  const tempelBawaan = async (p) => {
    const pr = S.set.profil; const k = U.kamus(); const o = DK.penandaSpkk(p, k); const c = await ctxDok(p, 'keaslian', o && o.id);
    await DK.pdf(DK.spkk(p, c, 'penulis', o), pr, { pratinjau: true }); const T = DK.tataTerakhir || {}; const J = (T.jangkar || {}).penerbit || { hal: 1, y: 560 };
    const lebar = DK.LEBAR_ISI / 2; const kolX = 56; const ps = DK.posisi(pr, 'keaslian', 'penerbit', lebar, false);
    const rasio = await new Promise((ok) => { if (!pr.ttd) return ok(0.42); const i = new Image(); i.onload = () => ok(i.height / i.width || 0.42); i.onerror = () => ok(0.42); i.src = pr.ttd; });
    const out = [{ id: 'nama', jenis: 'nama', hal: 1, teks: pr.direktur || '', x: kolX, y: J.y + 69, w: lebar, h: 15, ukuran: 10.5 }];
    out.push({ id: 'ttd', jenis: 'ttd', hal: 1, src: pr.ttd || '', ada: !!pr.ttd, x: kolX + ps.ttd.x, y: J.y + ps.ttd.y, w: ps.ttd.w, h: ps.ttd.w * rasio });
    out.push({ id: 'stempel', jenis: 'stempel', hal: 1, src: await DK.stempelAktif(pr), ada: true, x: kolX + ps.stempel.x, y: J.y + ps.stempel.y, w: ps.stempel.w, h: ps.stempel.w });
    (T.item || []).filter((x) => x.jenis === 'meterai').forEach((m) => out.push(Object.assign({}, m, { id: 'meterai', hal: 1 })));
    return out;
  };
  const bukaTempelSpkk = async (p) => {
    if (!p.isbn.spkk_rata) return U.toast('Unggah SPKK bertanda tangan penulis dulu.', 'peringatan');
    const pr = S.set.profil; let item = p.isbn.spkk_tempel && p.isbn.spkk_tempel.length ? PB.salin(p.isbn.spkk_tempel) : await tempelBawaan(p);
    // gambar dipasang ulang dari Profil (tanda tangan/stempel terbaru), letak dari yang tersimpan
    for (const x of item) { if (x.jenis === 'ttd') { x.src = pr.ttd || ''; x.ada = !!pr.ttd; } if (x.jenis === 'stempel') x.src = await DK.stempelAktif(pr); if (x.jenis === 'nama') x.teks = pr.direktur || ''; }
    const simpanLetak = async (it) => { p.isbn.spkk_tempel = it.map((x) => { const y = Object.assign({}, x); delete y.src; return y; }); await U.simpanProyek(p); };
    await U.aturTempelSpkk({ latar: p.isbn.spkk_rata, item, simpan: simpanLetak, ulang: async () => { p.isbn.spkk_tempel = null; await U.simpanProyek(p); await bukaTempelSpkk(p); },
      selesai: async (it) => {
        if (!pr.ttd && !U.konfirmasi('Tanda tangan direktur belum diunggah (Pengaturan → Profil). Susun SPKK final tanpa tanda tangan direktur?')) return;
        const blob = await U.sibuk('Menyusun SPKK final…', () => U.spkkFinalPdf(p.isbn.spkk_rata, it, pr)); if (!blob) return;
        await simpanLetak(it); p.isbn.spkk_final = { nama: `SPKK final - ${namaFile(p)}.pdf`, tanggal: PB.hariIni(), ukuran: blob.size, data: await blobKeData(blob) }; delete p.isbn.alur.berkas;
        await U.simpanProyek(p, true); U.tutupModal(); U.toast('SPKK final tersusun. Lanjut: buat satu PDF lampiran untuk e-meterai.', 'ok'); U.renderTetap();
      } });
  };
  AKSI['spkk-tempel'] = async () => { const p = S.pk; await bukaTempelSpkk(p); };
  AKSI['spkk-tandai-kirim'] = async () => { const p = S.pk; p.isbn.spkk_kirim = PB.hariIni(); S.tmp = S.tmp || {}; S.tmp.isbn_buka = 'berkas'; await U.simpanProyek(p, true); U.renderTetap(); };
  AKSI['isbn-siap'] = async () => {
    const p = S.pk; const kurang = root.PBAlur.gerbangAjukan(p).filter((x) => !x.ok && x.wajib); if (kurang.length) return U.toast('Belum siap: ' + kurang.map((x) => x.teks).join('; '), 'peringatan');
    p.isbn.siap_ajukan = PB.hariIni(); PB.kunciSlug(p); if (p.web && !p.web.tampil) p.web.tampil = true; S.tmp = S.tmp || {}; S.tmp.isbn_buka = 'diajukan'; await U.simpanProyek(p, true); U.renderTetap();
    await HP.webOtomatis('siap diajukan');
  };
  UNGGAH['lampiran-meterai'] = async (f) => {
    const p = S.pk; if (f.size > 2 * 1048576) U.toast(`Ukuran ${ukuranMB(f.size)}: di atas batas 2 MB Perpusnas.`, 'peringatan');
    const data = await U.sibuk('Menyimpan lampiran ber-e-meterai…', () => blobKeData(f)); if (!data) return;
    p.isbn.lampiran_meterai = { nama: f.name, tanggal: PB.hariIni(), ukuran: f.size, data }; p.isbn.alur.berkas = p.isbn.alur.berkas || PB.hariIni(); S.tmp = S.tmp || {}; S.tmp.isbn_buka = 'berkas'; await U.simpanProyek(p, true); U.renderTetap();
  };
  AKSI['lihat-berkas-isbn'] = async (el) => { const b = S.pk.isbn[el.dataset.kunci]; if (b) U.buka(await dataKeBlob(b.data)); };
  AKSI['hapus-berkas-isbn'] = async (el) => { if (!U.konfirmasi('Hapus berkas ini dari dashboard?')) return; delete S.pk.isbn[el.dataset.kunci]; await U.simpanProyek(S.pk, true); U.renderTetap(); };
  // satu PDF lampiran: surat permohonan + SPKK bertanda tangan penulis + halaman awal; dikecilkan bila > 1,5 MB
  HP.pdfLampiran = async (p) => {
    const c = await ctxDok(p, 'suratIsbn'); const profil = S.set.profil; const k = U.kamus();
    const surat = await DK.pdf(DK.suratIsbn(p, c), profil);
    const spkk = p.isbn.spkk_final ? await dataKeBlob(p.isbn.spkk_final.data) : await DK.pdf(DK.spkk(p, c, 'draf', DK.penandaSpkk(p, k)), profil);
    const pre = await U.buatPdf(p, { sampul: false, belakang: false, dummy: true, preliminari: true });
    let gab = await U.gabungPdf([surat, spkk, pre.blob]); let dikecilkan = false;
    if (gab.size > 1.5 * 1048576) { const kecil = await U.kecilkanPdf(gab, 1.5 * 1048576); if (kecil && kecil.size < gab.size) { gab = kecil; dikecilkan = true; } }
    return { blob: gab, surat, spkk, pre: pre.blob, dikecilkan, ttdPenulis: !!p.isbn.spkk_final };
  };
  AKSI['isbn-gabungan'] = async () => {
    const p = S.pk; if (!p.isbn.spkk_final && !U.konfirmasi('SPKK final (tanda tangan penulis + blok penerbit) belum tersusun. Buat PDF lampiran dengan SPKK draf, hanya untuk dicek?')) return;
    const r = await U.sibuk('Menyusun satu PDF lampiran…', () => HP.pdfLampiran(p)); if (!r) return;
    U.unduh(r.blob, `Lampiran ISBN untuk e-meterai - ${namaFile(p)}.pdf`);
    if (r.ttdPenulis) { p.isbn.alur.berkas = PB.hariIni(); p.isbn.alur.ukuran_gabungan = r.blob.size; }
    S.tmp = S.tmp || {}; S.tmp.isbn_buka = 'berkas'; await U.simpanProyek(p, true);
    U.toast(`PDF lampiran ${ukuranMB(r.blob.size)}${r.dikecilkan ? ' (sudah dikecilkan)' : ''}.${r.blob.size > 2 * 1048576 ? ' Masih di atas 2 MB: kecilkan gambar di halaman awal atau scan SPKK.' : ' Bubuhkan e-meterai pada halaman SPKK, lalu unggah hasilnya.'}`, r.blob.size > 2 * 1048576 ? 'peringatan' : 'ok'); U.renderTetap();
  };
  UNGGAH.kdt = async (f) => { S.pk.isbn.kdt_gambar = await U.gambarKecil(await U.bacaBerkasData(f), 1600, 0.92); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['hapus-kdt'] = async () => { S.pk.isbn.kdt_gambar = ''; await U.simpanProyek(S.pk, true); U.renderTetap(); };
  // ---------------- pemeriksaan sebelum pengajuan ISBN (tim penilaian mandiri) ----------------
  const sama = (a, b) => String(a || '').toLowerCase().replace(/\s+/g, ' ').trim() === String(b || '').toLowerCase().replace(/\s+/g, ' ').trim();
  HP.cekIsbn = (p) => {
    const k = U.kamus(); const pr = S.set.profil; const r = PB.penulisProyek(p, k); const out = []; const cek = (ok, teks, wajib) => out.push({ ok: !!ok, teks, wajib: wajib !== false });
    const url = PB.urlBuku(p, pr); const slugOtomatis = !(p.web && p.web.slug);
    cek(p.web.tampil && url, `Halaman katalog buku tampil di website${url ? ': ' + url : ''}`);
    cek(!slugOtomatis || PB.slugBuku(p).length <= 60, 'Alamat halaman buku pendek dan tidak terpotong (atur di "Alamat halaman (slug)")', false);
    cek(p.sampul.jadi || p.sampul.gambar || p.sampul.mini, 'Sampul final tersedia');
    cek(p.metadata.sinopsis, 'Sinopsis terisi (tampil di katalog)'); cek(p.metadata.harga_jual, 'Harga jual terisi (katalog terbitan yang diperjualbelikan)', false);
    const m = PB.bookChapter(p) ? p.naskah_depan && p.naskah_depan.model : p.naskah && p.naskah.model; const s0 = m ? DX.susun(m) : null;
    cek(PB.bookChapter(p) ? (p.bab_penulis || []).some((b) => b.naskah) : p.naskah, 'Naskah akhir sudah diunggah');
    cek(s0 && s0.depan.concat(PB.bookChapter(p) ? s0.bab : []).some((d) => /pengantar|prakata/i.test(d.judul)), 'Kata pengantar ada');
    if (s0 && s0.judul_buku) cek(sama(s0.judul_buku, p.judul), `Judul di naskah sama dengan judul proyek ("${s0.judul_buku}")`);
    if (p.sampul.teks && p.sampul.teks.judul) cek(sama(p.sampul.teks.judul, p.judul), 'Judul di sampul sama dengan judul proyek');
    const urut = (PB.bookChapter(p) ? r.editor : r.penulis).map(PB.namaLengkap); const manual = p.sampul.teks && p.sampul.teks.byline ? p.sampul.teks.byline.split(/\s*;\s*|\n+/).filter(Boolean) : null;
    if (manual && (p.sampul.nama_mode || 'semua') === 'semua' && !PB.bookChapter(p)) cek(manual.length === urut.length && manual.every((n, i) => sama(n, urut[i])), 'Urutan nama penulis di sampul sama dengan urutan di halaman judul, kolofon, dan SPKK');
    if (p.sampul.jadi) cek(false, 'Sampul jadi (gambar): periksa sendiri bahwa judul dan urutan nama penulisnya sama persis', false);
    const o = DK.penandaSpkk(p, k);
    if (!o) cek(false, 'Penanda tangan SPKK belum ada: tambahkan penulis (book chapter dan antologi: editor)');
    else { const kurang = [[o.nik, 'NIK'], [o.alamat, 'alamat'], [o.wa || o.telepon, 'nomor HP']].filter(([v]) => !v).map(([, t]) => t); cek(!kurang.length, kurang.length ? `Identitas ${PB.namaLengkap(o)} untuk isi SPKK: ${kurang.join(', ')} belum diisi` : `Identitas ${PB.namaLengkap(o)} untuk isi SPKK lengkap (nama KTP, NIK, alamat, HP)`); out[out.length - 1].tombol = { aksi: 'penulis-ubah', data: { id: o.id }, label: 'Isi data penulis' }; }
    const kp = [[pr.nama_pt, 'nama PT'], [pr.direktur, 'nama direktur'], [pr.admin_isbn, 'admin ISBN'], [pr.alamat, 'alamat']].filter(([v]) => !v).map(([, t]) => t);
    cek(!kp.length, kp.length ? `Profil penerbit: ${kp.join(', ')} belum diisi (Pengaturan → Profil)` : 'Profil penerbit lengkap (nama PT, direktur, admin ISBN, alamat)'); cek(pr.ttd, pr.ttd ? 'Tanda tangan direktur diunggah' : 'Tanda tangan direktur belum diunggah (Pengaturan → Profil)', false);
    return out;
  };
  const panelCekIsbn = (p) => { const c = HP.cekIsbn(p); const kurang = c.filter((x) => !x.ok && x.wajib).length; return `<details class="panel ${kurang ? 'peringatan' : ''}" ${kurang ? 'open' : ''}><summary><b>Pemeriksaan sebelum pengajuan</b> <span class="kecil">${kurang ? `${kurang} hal wajib belum beres` : 'siap diajukan'}</span></summary>${root.PBAlur ? root.PBAlur.daftarHtml(p, c.map((x) => Object.assign({ tab: 'isbn' }, x))) : ''}</details>`; };
  // lembar isian formulir "Tambah Permohonan ISBN" di isbn.perpusnas.go.id
  HP.lembarIsbn = (p, nama) => {
    const k = U.kamus(); const r = PB.penulisProyek(p, k); const lini = U.lini(p.lini); const L = p.layout || {}; const md = p.metadata; const pr = S.set.profil;
    const kep = (PB.karyaEditor(p) ? r.editor.map((o) => ['editor', PB.namaLengkap(o)]) : r.penulis.map((o) => ['penulis', PB.namaLengkap(o)]).concat(r.editor.map((o) => ['editor', PB.namaLengkap(o)])));
    const tgl = md.tanggal_terbit || PB.tambahHari(PB.tanggalDokIsbn(p), 30); const gbr = (PB.bookChapter(p) ? (p.bab_penulis || []).some((b) => b.naskah && Object.keys(b.naskah.model.gambar || {}).length) : p.naskah && Object.keys(p.naskah.model.gambar || {}).length);
    const baris = [['Jenis permohonan ISBN', 'Lepas'], ['Judul buku', p.judul + (p.subjudul ? ' : ' + p.subjudul : '')], ['Kepengarangan (peran — nama, sesuai urutan di buku)', kep.map(([a, b]) => `${a} — ${b}`).join('\n')],
      ['Media terbitan ISBN', 'Digital (PDF)'], ['Kelompok pembaca', p.lini === 'novel' ? 'Dewasa' : 'Dewasa'], ['Jenis pustaka', p.lini === 'novel' ? 'Fiksi' : 'Non Fiksi'], ['Kategori jenis pustaka', 'Non Terjemahan'],
      ['Memerlukan KDT?', PB.mintaKdt(p) ? 'Ya' : 'Tidak'], ['Perkiraan bulan dan tahun terbit', `${PB.BULAN[+tgl.slice(5, 7) - 1]} ${tgl.slice(0, 4)}`], ['Provinsi tempat terbit', pr.provinsi || ''], ['Kota/kabupaten tempat terbit', pr.kota || ''],
      ['Distributor (opsional, berupa tautan)', md.url_gplay || '(kosongkan; tautan Google Play Books belum ada)'], ['Deskripsi / abstrak buku', md.sinopsis || ''], ['Jumlah halaman', L.halaman_total ? `${PB.romawi(L.halaman_romawi || 0).toLowerCase()}, ${L.halaman_arab || ''}` : '(buat PDF final dulu di tab Layout)'],
      ['Tinggi buku (cm)', String(lini.ukuran.tinggi_mm / 10).replace('.', ',')], ['Edisi buku', md.edisi || 'Edisi pertama'], ['Seri buku', md.seri || ''], ['Ada ilustrasi?', gbr ? 'Ya' : 'Tidak'],
      ['Dummy buku yang akan terbit (unggah)', nama.dummy], ['File attachment (unggah)', nama.lampiran + '  ← bubuhkan e-meterai dulu'], ['Cover buku (unggah)', nama.sampul], ['URL / link publikasi buku', PB.urlBuku(p, pr) || '']];
    return `LEMBAR ISIAN FORMULIR PERMOHONAN ISBN\n${p.judul}\n\nMasuk isbn.perpusnas.go.id → Permohonan Baru, lalu isi sesuai urutan berikut.\n\n${baris.map(([a, v]) => `${a}:\n${v}\n`).join('\n')}\nCatatan:\n- Judul dan urutan nama penulis harus sama persis di surat, sampul, halaman judul, balik judul, dan kata pengantar.\n- Link publikasi adalah halaman buku di website penerbit (bukan Google Drive, bukan tautan toko). Alamat ini sudah dikunci di dashboard, jadi tidak berubah walau judul diubah.\n- Ruas Distributor opsional dan berupa tautan: isi tautan Google Play Books bila sudah ada, kosongkan bila belum.\n- Setelah ISBN keluar: isi nomor ISBN di dashboard, buat ulang PDF/EPUB final, terbitkan paling lambat 2 minggu, lalu isi bukti terbit.\n`;
  };
  // Nama berkas di ZIP ISBN sengaja pendek: Windows membatasi alamat lengkap berkas sekitar 260 karakter,
  // dan judul panjang yang muncul di nama folder hasil ekstrak sekaligus di nama berkas membuat PDF tidak bisa dibuka.
  HP.NAMA_ZIP_ISBN = { lampiran: '1 Lampiran.pdf', lampiran_belum: '1 Lampiran - BELUM E-METERAI.pdf', dummy: '2 Dummy.pdf', sampul: '3 Cover.jpg', lembar: '0 Lembar isian ISBN.txt', surat: 'Terpisah/Surat permohonan.pdf', spkk: 'Terpisah/SPKK.pdf', awal: 'Terpisah/Halaman awal.pdf' };
  HP.judulPendek = (judul, maks) => { maks = maks || 40; const j = PB.namaBerkas(judul); if (j.length <= maks) return j; const potong = j.slice(0, maks); const kata = potong.replace(/\s+\S*$/, ''); return (kata.length >= maks / 2 ? kata : potong).replace(/[\s._-]+$/, ''); };
  HP.namaZipIsbn = (p) => `${HP.judulPendek(p.judul, 40)} - berkas ISBN.zip`;
  AKSI['zip-isbn'] = async () => {
    const p = S.pk; PB.kunciSlug(p); const b = await U.sibuk('Menyusun paket berkas ISBN…', async () => {
      const zip = new root.JSZip(); const c = await ctxDok(p, 'suratIsbn'); const profil = S.set.profil; const k = U.kamus();
      const nama = Object.assign({}, HP.NAMA_ZIP_ISBN);
      const lm = p.isbn.lampiran_meterai; const r = await HP.pdfLampiran(p); const surat = r.surat; const spkk = r.spkk; const pre = { blob: r.pre };
      // lampiran yang sudah ber-e-meterai dipakai apa adanya (tidak diubah sama sekali)
      if (lm) zip.file(nama.lampiran, await (await fetch(lm.data)).blob()); else { nama.lampiran = HP.NAMA_ZIP_ISBN.lampiran_belum; zip.file(nama.lampiran, r.blob); }
      const h = await U.buatPdf(p, { sampul: false, belakang: false, dummy: true }); zip.file(nama.dummy, h.blob);
      const sp = await U.sampulData(p); if (sp && sp.depan) zip.file(nama.sampul, await (await fetch(sp.depan)).blob());
      zip.file(nama.lembar, HP.lembarIsbn(p, nama));
      zip.file(nama.surat, surat); zip.file(nama.spkk, spkk); zip.file(nama.awal, pre.blob);
      return zip.generateAsync({ type: 'blob' });
    }); if (b) { U.unduh(b, HP.namaZipIsbn(p)); HP.catatBerkas(p, 'zip_isbn'); if (!p.isbn.lampiran_meterai) U.toast('Lampiran di ZIP belum ber-e-meterai. Unggah PDF lampiran yang sudah ber-e-meterai di langkah "Berkas lengkap" lalu unduh ZIP lagi.', 'peringatan'); if (!p.isbn.diajukan) PB.setTahap(p, 'isbn', 'proses'); if (!p.web.tampil) { p.web.tampil = true; U.toast('Buku ditandai tampil di website (label "Segera terbit"). Perbarui website sebelum mengajukan ISBN.', 'peringatan'); } await U.simpanProyek(p, true); U.renderTetap(); }
  };
  // Paket Google Play Books: berkas buku + sampul + lembar isian berurutan sesuai formulir Pusat Partner + checklist
  // Kalkulator: berapa yang diterima penerbit dan penulis per eksemplar terjual
  const kalkulatorHarga = (p) => {
    const h = Number(p.metadata.harga_jual) || 0; const hl = Number(p.metadata.harga_langsung) || h; if (!h && !hl) return '<p class="kecil redup">Isi harga untuk melihat perkiraan penerimaan per eksemplar.</p>';
    const ppnTermasuk = !(S.tmp && S.tmp.kalk_ppn === false); const tarifPpn = 11; const persenR = BS.persenRoyalti(p, S.set);
    const dasar = ppnTermasuk ? h / (1 + tarifPpn / 100) : h; const rp = (x) => 'Rp' + Math.round(x).toLocaleString('id-ID');
    const kolom = [['Google Play 52%', dasar * 0.52], ['Google Play 70%', dasar * 0.7], ['Jual langsung', hl]].filter((x) => x[1] > 0);
    return `<div class="panel" style="background:#f7f5ef"><b>Kalkulator harga (per eksemplar)</b>
      ${U.f.cek(`Harga Google Play sudah termasuk PPN ${tarifPpn}% (dipungut Google untuk pembeli Indonesia)`, 'tmp:kalk_ppn', ppnTermasuk, { render: true })}
      <table class="tabel"><tr><th></th>${kolom.map((k) => `<th>${k[0]}</th>`).join('')}</tr>
      <tr><td>Diterima penerbit</td>${kolom.map((k) => `<td>${rp(k[1])}</td>`).join('')}</tr>
      <tr><td>Royalti penulis (${String(persenR).replace('.', ',')}%, bruto)</td>${kolom.map((k) => `<td>${rp(k[1] * persenR / 100)}</td>`).join('')}</tr>
      <tr><td><b>Sisa penerbit</b></td>${kolom.map((k) => `<td><b>${rp(k[1] * (1 - persenR / 100))}</b></td>`).join('')}</tr></table>
      <p class="kecil">Bagi hasil Google Play: 52% untuk penerbit di sebagian besar negara; 70% hanya bila penjualan terjadi di negara yang memenuhi syarat (lihat Pusat Partner → Pembayaran). Indonesia saat ini tidak tampak dalam daftar 70%, jadi pakai kolom 52% sebagai patokan. Royalti dihitung dari penerimaan penerbit (sama dengan menu Royalti) dan masih dipotong PPh sesuai status penulis. Angka ini perkiraan: kurs, pajak negara pembeli, dan potongan harga Google bisa membuat penerimaan sebenarnya berbeda.</p></div>`;
  };
  const metaBaris = (p) => {
    const k = U.kamus(); const o = PB.penulisProyek(p, k); const md = p.metadata; const h = p.layout || {}; const novel = p.lini === 'novel';
    const kontributor = PB.bookChapter(p) ? o.editor.map((x) => `${PB.namaLengkap(x)} [Editor]`).concat(o.penulis.map((x) => `${PB.namaLengkap(x)} [Kontributor]`)) : o.penulis.map((x) => `${PB.namaLengkap(x)} [Penulis]`).concat(o.editor.map((x) => `${PB.namaLengkap(x)} [Editor]`));
    return [
      ['Judul', p.judul], ['Subjudul', p.subjudul || ''], ['Kontributor (nama [peran])', kontributor.join('; ')],
      ['ID buku / ISBN', p.isbn.pakai && PB.isbnSah(p.isbn.nomor) ? PB.isbnDigit(p.isbn.nomor) : '(tanpa ISBN: biarkan Google membuat ID buku GGKEY)'],
      ['Penerbit', S.set.profil.merek || ''], ['Tanggal terbit', md.tanggal_terbit || ''], ['Bahasa', p.bahasa === 'en' ? 'Inggris' : 'Indonesia'],
      ['Jumlah halaman', h.halaman_total || ''], ['Subjek (BISAC)', HP.bisacProyek(p)], ['Kata kunci', (md.kata_kunci || []).join(', ')],
      ['Deskripsi', md.sinopsis || ''], ['Edisi', md.edisi || 'Edisi pertama'], ['Seri / nomor seri', md.seri || ''],
      ['Konten dewasa', novel ? 'Periksa: tandai bila memuat konten dewasa' : 'Tidak'],
      ['Harga (IDR)', md.harga_jual || ''], ['Wilayah jual', 'Seluruh dunia (atau Indonesia saja)'], ['Pratinjau', '20% (disarankan)'], ['Salin-tempel teks', '10–20% (pilihan di Setelan; Google menyarankan minimal 10%)'],
      ['Berkas', `${namaFile(p)}.pdf${U.lini(p.lini).epub ? ` dan ${namaFile(p)}.epub` : ''}; sampul: ${namaFile(p, 'sampul depan')}.jpg`]];
  };
  AKSI['gplay-lembar'] = async () => { peringatanIsbn(S.pk);
    const p = S.pk; const b = await U.sibuk('Menyusun paket Google Play Books…', async () => {
      const zip = new root.JSZip(); const baris = metaBaris(p); const o = p.layout.opsi || {};
      const pdf = await U.buatPdf(p, { sampul: o.sampul !== false, belakang: o.belakang !== false }); zip.file(`${namaFile(p)}.pdf`, pdf.blob);
      const sp = await U.sampulData(p);
      if (U.lini(p.lini).epub) zip.file(`${namaFile(p)}.epub`, await T.epub(U.buku(p), S.set, { sampulDepan: sp.depan }));
      zip.file(`${namaFile(p, 'sampul depan')}.jpg`, await (await fetch(sp.depan)).blob());
      const checklist = ['Masuk ke play.google.com/books/publish dengan akun penerbit.', 'Katalog buku → Tambah buku → isi Informasi buku sesuai lembar isian (urutan sama dengan formulir).', 'Konten: unggah PDF' + (U.lini(p.lini).epub ? ' dan EPUB' : '') + ' serta sampul depan (JPG). Google memeriksa berkas beberapa saat.', 'Harga: isi harga IDR. Buka tabel "Effective prices" (Harga efektif) di halaman Harga untuk memastikan harga yang tampil ke pembeli di tiap negara (termasuk pajak dan konversi kurs), lalu setujui Persyaratan Layanan terbaru bila diminta agar buku bisa dijual.', 'Setelan: wilayah jual, persentase pratinjau, salin-tempel 10–20%, dan perlindungan DRM (disarankan aktif).', 'Publikasikan. Setelah tayang, salin tautan Google Play ke dashboard (tab ISBN & Terbit) agar website dan materi promosi ikut memakainya.', p.isbn.pakai ? 'Bila ber-ISBN: setelah tayang, isi bukti terbit di isbn.perpusnas.go.id (tenggat ' + S.set.tenggat.terbit_setelah_isbn_hari_kerja + ' hari kerja sejak ISBN keluar).' : 'Tanpa ISBN: Google membuat ID buku sendiri.'];
      const teks = `PAKET GOOGLE PLAY BOOKS: ${p.judul}\n\nLEMBAR ISIAN (urutan mengikuti formulir Pusat Partner)\n\n${baris.map(([a, v]) => `${a}:\n${v == null ? '' : v}\n`).join('\n')}\n\nCHECKLIST PUBLIKASI\n${checklist.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n`;
      zip.file('00 LEMBAR ISIAN & CHECKLIST.txt', teks); zip.file('metadata.csv', BS.csv([baris.map((x) => x[0]), baris.map((x) => x[1])]));
      return zip.generateAsync({ type: 'blob' });
    }); if (b) { U.unduh(b, namaFile(p, 'Google Play Books') + '.zip'); await HP.catatBerkas(p, 'gplay'); }
  };
  AKSI['salin-tautan-terbit'] = () => { const p = S.pk; U.salinTeks(p.isbn.tautan_terbit || PB.urlBuku(p, S.set.profil) || p.metadata.url_gplay || ''); };
  // Paket serah simpan: berkas final + metadata untuk diserahkan ke Perpusnas dan perpustakaan provinsi
  AKSI['zip-serah-simpan'] = async () => {
    const p = S.pk; const b = await U.sibuk('Menyusun paket serah simpan…', async () => {
      const zip = new root.JSZip(); const o = p.layout.opsi || {}; const pr = S.set.profil;
      const pdf = await U.buatPdf(p, { sampul: o.sampul !== false, belakang: o.belakang !== false }); zip.file(`${namaFile(p)}.pdf`, pdf.blob);
      const sp = await U.sampulData(p); if (U.lini(p.lini).epub) zip.file(`${namaFile(p)}.epub`, await T.epub(U.buku(p), S.set, { sampulDepan: sp.depan }));
      zip.file(`${namaFile(p, 'sampul depan')}.jpg`, await (await fetch(sp.depan)).blob());
      const baris = metaBaris(p).filter(([a]) => !/Harga|Wilayah|Pratinjau|Salin-tempel|Konten dewasa|Berkas/.test(a));
      baris.push(['KDT', p.isbn.kdt || ''], ['Tautan ketersediaan', p.isbn.tautan_terbit || PB.urlBuku(p, pr) || p.metadata.url_gplay || ''], ['Penerbit (badan hukum)', `${pr.nama_pt || ''}, ${[pr.alamat, pr.kota, pr.provinsi].filter(Boolean).join(', ')}`]);
      zip.file('00 METADATA & PETUNJUK.txt', `PAKET SERAH SIMPAN: ${p.judul}\n\n${baris.map(([a, v]) => `${a}: ${v == null ? '' : v}`).join('\n')}\n\nPETUNJUK\n1. Kewajiban serah simpan dihitung sejak bukti terbit diisi di situs ISBN.\n2. Serahkan karya rekam (PDF${U.lini(p.lini).epub ? '/EPUB' : ''}) kepada Perpustakaan Nasional dan Perpustakaan Provinsi Kalimantan Timur melalui kanal yang mereka tetapkan; simpan tanda terimanya.\n3. Catat tanggal penyerahan di dashboard (tab ISBN & Terbit).\n`);
      return zip.generateAsync({ type: 'blob' });
    }); if (b) { U.unduh(b, namaFile(p, 'serah simpan') + '.zip'); await HP.catatBerkas(p, 'serah'); }
  };
  AKSI['paket-web'] = async () => {
    const p = S.pk; const b = await U.sibuk('Menyusun paket website…', async () => {
      const zip = new root.JSZip(); const k = U.kamus(); const o = PB.penulisProyek(p, k); const md = p.metadata; const slug = PB.namaBerkas(p.judul).toLowerCase().replace(/\s+/g, '-');
      const sp = await U.sampulData(p); zip.file('sampul-katalog.jpg', await (await fetch(await U.gambarKecil(sp.depan, 600, 0.85))).blob());
      const cup = await U.buatPdf(p, { sampul: true, belakang: false, cuplikan: true, maks_px_gambar: 1400, kualitas_gambar: 0.75 }); zip.file(`${slug}-cuplikan.pdf`, cup.blob);
      const penulis = (PB.bookChapter(p) ? o.editor : o.penulis).map(PB.namaLengkap);
      const data = { judul: p.judul, subjudul: p.subjudul, jenis: PB.jenis(p).nama, lini: U.lini(p.lini).nama, penulis: o.penulis.map(PB.namaLengkap), editor: o.editor.map(PB.namaLengkap), isbn: p.isbn.nomor || '', tanggal_terbit: md.tanggal_terbit, sinopsis: md.sinopsis, kata_kunci: md.kata_kunci, halaman: (p.layout || {}).halaman_total || '', google_play: md.url_gplay, berkas_sampul: 'sampul-katalog.jpg', berkas_cuplikan: `${slug}-cuplikan.pdf`, bab: PB.bookChapter(p) ? p.bab_penulis.filter((x) => x.status !== 'ditolak').map((x, i) => ({ no: i + 1, judul: x.judul, penulis: (x.penulis_ids || []).map((id) => PB.namaLengkap(k[id])), halaman: ((p.layout.rentang_bab || [])[i] || {}) })) : undefined };
      zip.file('data.json', JSON.stringify(data, null, 2));
      const url = md.url_web || `https://${S.set.profil.website || 'contoh.id'}/buku/${slug}/`;
      const meta = [`<meta name="citation_title" content="${esc(p.judul + (p.subjudul ? ': ' + p.subjudul : ''))}">`, ...penulis.map((n2) => `<meta name="citation_author" content="${esc(n2)}">`), `<meta name="citation_publication_date" content="${esc((md.tanggal_terbit || PB.hariIni()).replace(/-/g, '/'))}">`, `<meta name="citation_publisher" content="${esc(S.set.profil.merek)}">`, p.isbn.nomor ? `<meta name="citation_isbn" content="${esc(PB.isbnDigit(p.isbn.nomor))}">` : '', `<meta name="citation_language" content="${p.bahasa}">`, `<meta name="citation_abstract_html_url" content="${esc(url)}">`, `<meta name="citation_pdf_url" content="${esc(url + slug + '-cuplikan.pdf')}">`, (md.kata_kunci || []).length ? `<meta name="citation_keywords" content="${esc(md.kata_kunci.join('; '))}">` : ''].filter(Boolean).join('\n');
      // v1.19: tag Google Scholar hanya untuk buku akademik
      if (p.lini !== 'novel') zip.file('meta-google-scholar.html', `<!-- Tempel di <head> halaman buku: ${url} -->\n${meta}\n`);
      zip.file('BACA.txt', `Paket untuk halaman buku "${p.judul}" di website penerbit.\n\n- data.json: data buku untuk katalog.\n- sampul-katalog.jpg: gambar sampul untuk daftar buku.\n- ${slug}-cuplikan.pdf: cuplikan (bagian depan + bab 1), di bawah 5 MB, untuk diunduh bebas.\n${p.lini !== 'novel' ? '- meta-google-scholar.html: tag yang ditempel di <head> halaman buku agar Google Scholar mengenali buku ini.\n\nSyarat Google Scholar: satu halaman per buku, minimal abstrak/sinopsis dapat dibaca tanpa login, dan PDF berteks (bukan hasil pindai).\n' : ''}`);
      return zip.generateAsync({ type: 'blob' });
    }); if (b) U.unduh(b, namaFile(p, 'paket website') + '.zip');
  };

  // ---------------- TAB: Dokumen ----------------
  // penanda tangan Perjanjian dan Persetujuan Penerbitan: semua penulis (dan editor) buku; book chapter: penulis bab itu
  HP.penandaPerjanjian = (p, bab) => {
    const k = U.kamus(); if (bab) return (bab.penulis_ids || []).map((id) => k[id]).filter(Boolean);
    const r = PB.penulisProyek(p, k); return r.penulis.concat(r.editor.filter((e) => !r.penulis.includes(e)));
  };
  HP.babPerjanjian = (p) => (p.bab_penulis || []).filter((b) => !['ditolak', 'abstrak'].includes(b.status));
  HP.tombolPerjanjian = (p) => (PB.bookChapter(p) ? HP.babPerjanjian(p).map((b) => U.tombolFormat('dok', { jenis: 'perjanjianBersama', bab: b.id }, 'Perjanjian & persetujuan bab ' + esc((b.judul || '').slice(0, 20)) + ':')).join(' ') : U.tombolFormat('dok', { jenis: 'perjanjianBersama' }, 'Perjanjian dan Persetujuan Penerbitan:'));
  // perjanjian per penulis versi lama: tetap bisa diunduh ulang bila pernah dibuat
  const perjanjianLama = (p) => Object.keys(p.berkas || {}).filter((k) => /^perjanjian:/.test(k)).map((k) => k.slice(11)).concat(Object.keys(p.nomor_dok || {}).filter((k) => /^perjanjian_/.test(k)).map((k) => k.slice(11))).filter((id, i, a) => id && a.indexOf(id) === i && U.kamus()[id]);
  HP.JENIS_DOK_ISBN = ['suratIsbn', 'keaslian', 'spkkDraf', 'spkkPenulis'];
  const ctxDok = async (p, jenis, kunciExtra) => {
    const kode = { suratIsbn: 'isbn', perjanjian: 'perjanjian', perjanjianBersama: 'perjanjian', keteranganTerbit: 'keterangan', kuasaHki: 'kuasa', sertifikat: 'sertifikat' }[jenis];
    // berkas ISBN (surat permohonan, SPKK, lampiran) memakai Tanggal pengajuan ISBN; dokumen lain memakai tanggal hari ini
    const dokIsbn = HP.JENIS_DOK_ISBN.includes(jenis); const tanggal = dokIsbn ? PB.tanggalDokIsbn(p) : PB.hariIni();
    let nomor = '';
    if (kode) {
      p.nomor_dok = p.nomor_dok || {}; const k = jenis + (kunciExtra ? '_' + kunciExtra : '');
      // nomor surat ISBN mengikuti bulan dan tahun tanggal suratnya: dibuat ulang bila bulan/tahunnya berubah
      let ulang = !p.nomor_dok[k];
      if (dokIsbn && !ulang) { const bl = (p.nomor_dok_bulan || {})[k]; ulang = bl ? bl !== tanggal.slice(0, 7) : !!PB.tanggalPengajuanIsbn(p); }
      if (ulang) { p.nomor_dok[k] = await U.nomor(kode, dokIsbn ? tanggal : undefined); if (dokIsbn) { p.nomor_dok_bulan = p.nomor_dok_bulan || {}; p.nomor_dok_bulan[k] = tanggal.slice(0, 7); } await U.simpanProyek(p, true); }
      nomor = p.nomor_dok[k];
    }
    return { profil: S.set.profil, set: S.set, kamus: U.kamus(), tanggal, nomor, pakai_ttd: !(S.tmp && S.tmp.pakai_ttd === false) };
  };
  HP.ctxDok = ctxDok;
  // membangun objek dokumen (dipakai untuk unduh dan untuk pratinjau yang dibangun ulang saat posisi tanda tangan digeser)
  const buatDok = async (p, jenis, ds) => {
    const kamus = U.kamus(); const o = ds.penulis ? kamus[ds.penulis] : null; const bab = ds.bab ? p.bab_penulis.find((x) => x.id === ds.bab) : null;
    const c = await ctxDok(p, ['spkkDraf', 'spkkPenulis'].includes(jenis) ? 'keaslian' : jenis, (o && o.id) || (bab && bab.id));
    if (jenis === 'telaah') return DK.telaah(p, c, +ds.i >= 0 ? p.telaah[+ds.i] : null);
    if (jenis === 'pernyataanHki') { const r = PB.penulisProyek(p, kamus); return DK.pernyataanHki(p, c, r.penulis.length ? r.penulis : r.editor); }
    if (jenis === 'perjanjianBersama') { const inv = S.keu.filter((x) => x.jenis === 'invoice' && x.proyek_id === p.id && !x.batal && x.jenis_dok !== 'penawaran' && (!bab || x.bab_id === bab.id)); const harga = inv.reduce((a, x) => a + (BS.gratis(x) ? x.baris.reduce((t, b) => t + (Number(b.qty) || 0) * (Number(b.harga) || 0), 0) : x.total || 0), 0); return DK.perjanjianBersama(p, Object.assign(c, { harga }), { penulis: HP.penandaPerjanjian(p, bab), bab }); }
    if (jenis === 'keteranganTerbit' && !bab && !o) return DK.keteranganTerbit(p, c, { semua: true });
    if (jenis === 'keteranganTerbit') { let rentang = null; if (bab && p.layout.rentang_bab) { const i = p.bab_penulis.filter((x) => x.status !== 'ditolak' && x.naskah).findIndex((x) => x.id === bab.id); rentang = (p.layout.rentang_bab.find((r) => r.i === i)) || null; } return DK.keteranganTerbit(p, c, { penulis: o, bab, rentang }); }
    if (jenis === 'perjanjian') { const inv = S.keu.find((x) => x.jenis === 'invoice' && x.proyek_id === p.id && x.penulis_id === (o && o.id) && x.jenis_dok !== 'penawaran'); return DK.perjanjian(p, Object.assign(c, { harga: inv ? inv.total : 0 }), o); }
    if (jenis === 'spkkDraf') return DK.spkk(p, c, 'draf', o);
    if (jenis === 'spkkPenulis') return DK.spkk(p, c, 'penulis', o);
    if (jenis === 'sertifikat') { const r = PB.penulisProyek(p, kamus); const peran = PB.bookChapter(p) ? (r.editor.includes(o) ? 'Editor' : 'Penulis bab') : (r.penulis.includes(o) ? 'Penulis' : 'Editor'); return DK.sertifikat(p, c, o, peran); }
    return DK[jenis](p, c, o);
  };
  HP.daftarSertifikat = (p) => { const k = U.kamus(); const r = PB.penulisProyek(p, k); return PB.bookChapter(p) ? r.editor.map((o) => ({ o, peran: 'Editor' })).concat(r.penulis.map((o) => ({ o, peran: 'Penulis bab' }))) : r.penulis.map((o) => ({ o, peran: 'Penulis' })).concat(r.editor.filter((e) => !r.penulis.includes(e)).map((o) => ({ o, peran: 'Editor' }))); };
  AKSI['sertifikat-zip'] = async () => {
    const p = S.pk; const b = await U.sibuk('Membuat sertifikat semua penulis…', async () => { const zip = new root.JSZip(); for (const x of HP.daftarSertifikat(p)) { const dok = await buatDok(p, 'sertifikat', { penulis: x.o.id }); zip.file(PB.namaBerkas(dok.judul_berkas) + '.pdf', await DK.pdf(dok, S.set.profil)); } return zip.generateAsync({ type: 'blob' }); });
    if (b) { U.unduh(b, namaFile(p, 'sertifikat') + '.zip'); p.berkas_jadi = p.berkas_jadi || {}; p.berkas_jadi.sertifikat = PB.hariIni(); await U.simpanProyek(p); }
  };
  AKSI.dok = async (el) => {
    const p = S.pk; const jenis = el.dataset.jenis; const fmt = el.dataset.format || 'pdf'; const ds = Object.assign({}, el.dataset);
    const b = await U.sibuk('Membuat dokumen…', async () => {
      const dok = await buatDok(p, jenis, ds);
      if (fmt === 'pratinjau') return { dok };
      return { blob: fmt === 'docx' ? await DK.docx(dok, S.set.profil) : await DK.pdf(dok, S.set.profil), nama: PB.namaBerkas(dok.judul_berkas || dok.judul) + '.' + fmt };
    });
    if (b && b.blob) await HP.catatBerkas(p, jenis + (ds.penulis ? ':' + ds.penulis : ds.bab ? ':' + ds.bab : ''));
    if (b && b.dok) { await U.pratinjauDok({ judul: b.dok.judul, buat: () => buatDok(p, jenis, ds) }); return; }
    if (b) U.unduh(b.blob, b.nama);
  };
  TAB_FN.dokumen = async (p) => {
    const kamus = U.kamus(); const r = PB.penulisProyek(p, kamus); const para = PB.bookChapter(p) ? r.penulis : r.penulis.concat(r.editor);
    const per = (jenis, label) => para.map((o) => `<tr><td>${label}</td><td>${esc(PB.namaLengkap(o))}</td><td>${U.tombolFormat('dok', { jenis, penulis: o.id })}</td></tr>`).join('');
    return `${HP.peringatanMasuk(p)}<div class="panel"><h2>Semua dokumen proyek</h2>${U.f.cek('Pakai tanda tangan dan stempel digital dari Profil Penerbit', 'tmp:pakai_ttd', !(S.tmp && S.tmp.pakai_ttd === false))}
      ${U.f.cek('Pakai kolom meterai di Perjanjian dan Persetujuan Penerbitan', 'pp:dok_opsi.meterai', !!(p.dok_opsi && p.dok_opsi.meterai), { ket: 'Bawaan mati. Meterai adalah pajak dokumen, bukan syarat sahnya perjanjian. Bila kelak dokumen perlu dipakai sebagai alat bukti, meterai masih bisa dilunasi lewat pemeteraian kemudian (dengan denda).' })}
      ${PB.bookChapter(p) ? '' : U.f.cek('Buat surat keterangan terbit per penulis', 'pp:dok_opsi.keterangan_per_penulis', !!(p.dok_opsi && p.dok_opsi.keterangan_per_penulis), { render: true, ket: 'Bawaan: satu surat memuat semua penulis. Centang bila ada penulis yang butuh surat atas namanya sendiri (mis. berkas angka kredit dosen).' })}
      <p class="kecil">Nomor surat dibuat otomatis sekali dan dipakai lagi saat dokumen yang sama dicetak ulang. Format bisa diubah di Pengaturan → Profil.</p>
      <table class="tabel"><tr><th>Dokumen</th><th>Untuk</th><th>Unduh</th></tr>
      ${PB.bookChapter(p) ? HP.babPerjanjian(p).map((b) => `<tr><td>Perjanjian dan Persetujuan Penerbitan <span class="kecil">(ditandatangani semua penulis bab)</span></td><td>Bab: ${esc(b.judul)}<div class="kecil">${esc(HP.penandaPerjanjian(p, b).map(PB.namaLengkap).join('; ') || 'penulis bab belum diisi')}</div></td><td>${U.tombolFormat('dok', { jenis: 'perjanjianBersama', bab: b.id })}</td></tr>`).join('') : `<tr><td>Perjanjian dan Persetujuan Penerbitan <span class="kecil">(satu dokumen, ditandatangani penerbit dan semua penulis)</span></td><td>${esc(HP.penandaPerjanjian(p).map(PB.namaLengkap).join('; ') || '-')}</td><td>${U.tombolFormat('dok', { jenis: 'perjanjianBersama' })}</td></tr>`}
      ${perjanjianLama(p).map((id) => `<tr><td>Perjanjian penerbitan per penulis <span class="kecil">(versi lama; yang sudah ditandatangani tetap berlaku)</span></td><td>${esc(PB.namaLengkap(kamus[id]))}</td><td>${U.tombolFormat('dok', { jenis: 'perjanjian', penulis: id })}</td></tr>`).join('')}${DK.penandaSpkk(p, kamus) ? `<tr><td>Pernyataan keaslian karya <span class="kecil">(versi penulis: kolom penerbit kosong; ditandatangani penulis, blok penerbit ditempel di tab ISBN)</span></td><td>${esc(PB.namaLengkap(DK.penandaSpkk(p, kamus)))}</td><td>${U.tombolFormat('dok', { jenis: 'spkkPenulis', penulis: DK.penandaSpkk(p, kamus).id })}</td></tr>` : ''}
      ${PB.bookChapter(p) ? p.bab_penulis.filter((b) => !['ditolak', 'abstrak'].includes(b.status)).map((b) => `<tr><td>Surat keterangan terbit/penerimaan</td><td>Bab: ${esc(b.judul)}</td><td>${U.tombolFormat('dok', { jenis: 'keteranganTerbit', bab: b.id })}</td></tr>`).join('') : p.dok_opsi && p.dok_opsi.keterangan_per_penulis ? per('keteranganTerbit', 'Surat keterangan terbit/penerimaan') : `<tr><td>Surat keterangan terbit/penerimaan <span class="kecil">(satu surat untuk semua penulis)</span></td><td>Semua penulis</td><td>${U.tombolFormat('dok', { jenis: 'keteranganTerbit' })}</td></tr>`}
      <tr><td>Lembar kendali editorial <span class="kecil">(penilaian, telaah, pemeriksaan, persetujuan akhir)</span></td><td>Buku</td><td>${U.tombolFormat('dok', { jenis: 'kendali' })}</td></tr>
      ${p.isbn && p.isbn.pakai ? `<tr><td>Draf pernyataan keaslian karya <span class="kecil">(tanpa tanda tangan, untuk cek data penulis)</span></td><td>${esc(PB.namaLengkap(DK.penandaSpkk(p, kamus) || {}))}</td><td>${DK.penandaSpkk(p, kamus) ? U.tombolFormat('dok', { jenis: 'spkkDraf', penulis: DK.penandaSpkk(p, kamus).id }) : ''}</td></tr><tr><td>Surat permohonan ISBN</td><td>Perpusnas</td><td>${U.tombolFormat('dok', { jenis: 'suratIsbn' })}</td></tr>` : ''}
      ${PB.isbnSah((p.isbn && p.isbn.nomor) || '') ? para.map((o) => `<tr><td>Sertifikat ${PB.bookChapter(p) ? 'penulis bab' : 'penulis/editor'}</td><td>${esc(PB.namaLengkap(o))}</td><td><button class="kecil" data-aksi="dok" data-jenis="sertifikat" data-penulis="${o.id}" data-format="pratinjau">👁</button><button class="kecil" data-aksi="dok" data-jenis="sertifikat" data-penulis="${o.id}" data-format="pdf">PDF</button></td></tr>`).join('') : ''}
      ${p.hki && p.hki.pilih ? `${per('kuasaHki', 'Surat persetujuan pengurusan HKI')}<tr><td>Surat pernyataan pencipta (HKI)</td><td>DJKI</td><td>${U.tombolFormat('dok', { jenis: 'pernyataanHki' })}</td></tr>` : ''}
      <tr><td colspan="3" class="kecil">Berkas HKI lengkap (formulir data, KTP, surat pernyataan pemegang hak cipta) ada di menu <a href="#/hki">HKI</a>.</td></tr></table>
      <p class="kecil">Dokumen kerja lain ada di tabnya: formulir telaah kosong (Editorial) dan laporan pemeriksaan lengkap (Pemeriksaan).${p.isbn && p.isbn.pakai ? '' : ' Surat permohonan ISBN muncul bila buku memakai ISBN.'}${p.hki && p.hki.pilih ? '' : ' Dokumen HKI muncul bila HKI dipilih.'}</p></div>`;
  };

  // ---------------- TAB: Berkas (kelengkapan semua dokumen) ----------------
  // ○ belum bisa dibuat (disebut yang kurang) · ◐ siap dibuat · ✓ sudah jadi · ✍ ditandatangani penulis · 🔏 ber-e-meterai · ✉ dikirim
  const IKON = { belum: '<span class="redup" title="belum bisa dibuat">○</span>', siap: '<span class="kuning" title="siap dibuat">◐</span>', jadi: '<span class="hijau" title="sudah jadi">✓</span>', ttd: '<span title="sudah ditandatangani penulis">✍</span>', meterai: '<span title="sudah ber-e-meterai">🔏</span>', kirim: '<span title="sudah dikirim">✉</span>' };
  HP.daftarBerkas = (p) => {
    const k = U.kamus(); const r = PB.penulisProyek(p, k); const para = PB.bookChapter(p) ? r.penulis : r.penulis.concat(r.editor.filter((e) => !r.penulis.includes(e))); const bz = p.berkas || {}; const o = DK.penandaSpkk(p, k); const L = p.layout || {}; const a = p.isbn.alur || {};
    const dok = (jenis, data) => ({ dok: jenis, data: data || {} });
    const baris = (kunci, nama, untuk, kondisi, opsi) => { const c = bz[kunci] || {}; const st = !kondisi.ok ? 'belum' : (opsi.jadi || c.dibuat) ? 'jadi' : 'siap'; return Object.assign({ kunci, nama, untuk, st, kurang: kondisi.ok ? '' : kondisi.kurang, tanggal: opsi.jadi || c.dibuat || '', ttd: opsi.ttd, meterai: opsi.meterai, kirim: c.dikirim || opsi.kirim || '', bisaKirim: opsi.bisaKirim !== false }, opsi); };
    const g = [];
    const adm = { judul: 'Perjanjian & administrasi', item: [] };
    const syaratPj = (orang) => { const tanpa = orang.filter((x) => !x.alamat); return { ok: orang.length > 0 && !tanpa.length, kurang: !orang.length ? 'penulis belum diisi' : `alamat ${tanpa.map((x) => x.nama).join(', ')} belum diisi` }; };
    if (PB.bookChapter(p)) HP.babPerjanjian(p).forEach((b) => { const orang = HP.penandaPerjanjian(p, b); adm.item.push(baris('perjanjianBersama:' + b.id, 'Perjanjian dan Persetujuan Penerbitan (bab)', `${b.judul} · ${orang.map(PB.namaLengkap).join('; ')}`, syaratPj(orang), { aksi: dok('perjanjianBersama', { bab: b.id }), zip: true })); });
    else { const orang = HP.penandaPerjanjian(p); adm.item.push(baris('perjanjianBersama', 'Perjanjian dan Persetujuan Penerbitan', orang.map(PB.namaLengkap).join('; ') || '-', syaratPj(orang), { aksi: dok('perjanjianBersama'), zip: true })); }
    perjanjianLama(p).forEach((id) => adm.item.push(baris('perjanjian:' + id, 'Perjanjian penerbitan per penulis (versi lama)', PB.namaLengkap(k[id]), { ok: true }, { aksi: dok('perjanjian', { penulis: id }), zip: true })));
    if (p.isbn.pakai) {
      const idOk = o && o.nik && o.alamat && (o.wa || o.telepon);
      adm.item.push(baris('spkkPenulis:' + (o ? o.id : ''), 'SPKK versi penulis (kolom penerbit kosong)', o ? PB.namaLengkap(o) : '-', { ok: !!idOk, kurang: o ? 'NIK/alamat/HP penanda tangan belum lengkap' : 'penulis belum ada' }, { aksi: o ? dok('spkkPenulis', { penulis: o.id }) : null, kirim: p.isbn.spkk_kirim, zip: true }));
      adm.item.push(baris('spkk_ttd', 'SPKK bertanda tangan penulis (unggahan)', o ? PB.namaLengkap(o) : '-', { ok: !!p.isbn.spkk_ttd, kurang: 'belum diunggah (tab ISBN → Berkas)' }, { jadi: p.isbn.spkk_ttd && p.isbn.spkk_ttd.tanggal, ttd: !!p.isbn.spkk_ttd, simpan: 'spkk_ttd', bisaKirim: false }));
      adm.item.push(baris('spkk_final', 'SPKK final (+ blok penerbit)', 'Perpusnas', { ok: !!p.isbn.spkk_ttd, kurang: 'menunggu SPKK bertanda tangan penulis' }, { jadi: p.isbn.spkk_final && p.isbn.spkk_final.tanggal, ttd: !!p.isbn.spkk_final, simpan: 'spkk_final', bisaKirim: false }));
      adm.item.push(baris('suratIsbn', 'Surat permohonan ISBN', 'Perpusnas', { ok: true }, { aksi: dok('suratIsbn'), bisaKirim: false, zip: true }));
      adm.item.push(baris('lampiran', 'Satu PDF lampiran untuk e-meterai', 'Perpusnas', { ok: !!p.isbn.spkk_final, kurang: 'menunggu SPKK final' }, { jadi: a.berkas, aksiLain: 'isbn-gabungan', bisaKirim: false }));
      adm.item.push(baris('lampiran_meterai', 'PDF lampiran ber-e-meterai (unggahan)', 'Perpusnas', { ok: !!a.berkas, kurang: 'buat PDF lampiran dulu' }, { jadi: p.isbn.lampiran_meterai && p.isbn.lampiran_meterai.tanggal, meterai: !!p.isbn.lampiran_meterai, simpan: 'lampiran_meterai', bisaKirim: false }));
      adm.item.push(baris('zip_isbn', 'Paket berkas ISBN (ZIP + lembar isian)', 'Perpusnas', { ok: root.PBAlur.siapAjukan(p), kurang: 'gerbang pengajuan belum lengkap' }, { jadi: (bz.zip_isbn || {}).dibuat, bisaKirim: false }));
    }
    g.push(adm);
    const ed = { judul: 'Editorial', item: [] };
    ed.item.push(baris('penilaian', 'Lembar penilaian kelayakan', 'Internal', { ok: !!(p.penilaian && p.penilaian.keputusan), kurang: 'keputusan penilaian belum diisi' }, { aksi: dok('penilaian'), bisaKirim: false, zip: true }));
    ed.item.push(baris('proofreading', 'Laporan proofreading', 'Penulis', { ok: !!(p.periksa && p.periksa.hasil), kurang: 'pemeriksaan belum dijalankan' }, { aksi: dok('proofreading'), zip: true }));
    ed.item.push(baris('kendali', 'Lembar kendali editorial', 'Internal', { ok: true }, { aksi: dok('kendali'), bisaKirim: false, zip: true }));
    g.push(ed);
    const ku = { judul: 'Keuangan', item: [] };
    S.keu.filter((x) => x.jenis === 'invoice' && x.proyek_id === p.id && !x.batal).forEach((inv) => { const st = BS.status(inv, S.keu); ku.item.push(Object.assign(baris('inv:' + inv.id, `${inv.jenis_dok === 'penawaran' ? 'Penawaran' : 'Invoice'} ${inv.nomor} · ${PB.rupiah(inv.total)} · ${BS.LABEL_STATUS[st]}`, PB.namaLengkap(k[inv.penulis_id]) || (inv.ditujukan || {}).nama || '-', { ok: true }, { jadi: inv.tanggal, inv: inv.id, zip: true }), {})); S.keu.filter((b) => b.jenis === 'bayar' && b.invoice_id === inv.id).forEach((by) => ku.item.push(baris('kw:' + by.id, `Kuitansi ${by.nomor || ''} · ${PB.rupiah(by.jumlah)}`, PB.namaLengkap(k[inv.penulis_id]) || '-', { ok: true }, { jadi: by.tanggal, kw: by.id, zip: true }))); });
    if (!ku.item.length) ku.item.push(baris('inv_kosong', 'Invoice', '-', { ok: false, kurang: p.keu.model === 'kurasi' ? 'model kurasi: tanpa invoice' : p.keu.model === 'gratis' ? 'model gratis: invoice Rp0 dibuat otomatis saat tahap Layout selesai (pilih layanan di Ringkasan)' : 'dibuat otomatis saat tahap Layout selesai (pilih layanan di Ringkasan)' }, { bisaKirim: false }));
    g.push(ku);
    const tb = { judul: 'Terbit', item: [] };
    tb.item.push(baris('pdf_final', 'PDF final buku', 'Google Play / website', { ok: !!(p.naskah || (p.bab_penulis || []).some((b) => b.naskah)), kurang: 'naskah belum diunggah' }, { jadi: (bz.pdf_final || {}).dibuat || L.tanggal, aksiLain: 'pdf', aksiData: { mode: 'final' }, bisaKirim: true }));
    tb.item.push(baris('epub', 'EPUB', 'Google Play', { ok: !!p.naskah || PB.bookChapter(p), kurang: 'naskah belum diunggah' }, { jadi: (bz.epub || {}).dibuat, aksiLain: 'epub', bisaKirim: false }));
    tb.item.push(baris('gplay', 'Paket Google Play Books (ZIP)', 'Google Play', { ok: !!L.halaman_total, kurang: 'buat PDF final dulu' }, { jadi: (bz.gplay || {}).dibuat, aksiLain: 'gplay-lembar', bisaKirim: false }));
    tb.item.push(baris('web', 'Halaman buku di website', 'Publik', { ok: !!p.web.tampil, kurang: 'belum dicentang tampil di website' }, { jadi: p.web.tampil && ((S.set.web.github || {}).terakhir || {}).tanggal ? ((S.set.web.github || {}).terakhir || {}).tanggal.slice(0, 10) : '', bisaKirim: false }));
    g.push(tb);
    const ps = { judul: 'Pascaterbit', item: [] }; const terbit = PB.sudahTerbit(p) || !!p.metadata.tanggal_terbit;
    if (PB.bookChapter(p)) p.bab_penulis.filter((b) => b.status !== 'ditolak' && b.naskah).forEach((b) => ps.item.push(baris('keteranganTerbit:' + b.id, 'Surat keterangan terbit (bab)', b.judul, { ok: true }, { aksi: dok('keteranganTerbit', { bab: b.id }), zip: true })));
    else if (p.dok_opsi && p.dok_opsi.keterangan_per_penulis) para.forEach((x) => ps.item.push(baris('keteranganTerbit:' + x.id, 'Surat keterangan terbit/penerimaan', PB.namaLengkap(x), { ok: true }, { aksi: dok('keteranganTerbit', { penulis: x.id }), zip: true })));
    else ps.item.push(baris('keteranganTerbit', 'Surat keterangan terbit/penerimaan (semua penulis)', para.map(PB.namaLengkap).join('; ') || '-', { ok: true }, { aksi: dok('keteranganTerbit'), zip: true }));
    const sertOk = terbit && (!p.isbn.pakai || PB.isbnSah(p.isbn.nomor || ''));
    HP.daftarSertifikat(p).forEach((x) => ps.item.push(baris('sertifikat:' + x.o.id, `Sertifikat ${x.peran.toLowerCase()}`, PB.namaLengkap(x.o), { ok: sertOk, kurang: !terbit ? 'tanggal terbit belum diisi' : 'nomor ISBN yang sah belum dicatat' }, { aksi: dok('sertifikat', { penulis: x.o.id }), zip: true })));
    if (p.isbn.pakai) ps.item.push(baris('serah', 'Paket serah simpan (ZIP)', 'Perpusnas & perpustakaan provinsi', { ok: PB.isbnSah(p.isbn.nomor || ''), kurang: 'ISBN belum diterima' }, { jadi: (bz.serah || {}).dibuat, aksiLain: 'zip-serah-simpan', bisaKirim: false }));
    g.push(ps);
    return g;
  };
  TAB_FN.berkas = async (p) => {
    const G = HP.daftarBerkas(p); const semua = [].concat(...G.map((x) => x.item)); const jadi = semua.filter((x) => x.st === 'jadi').length; const siap = semua.filter((x) => x.st === 'siap').length; const belum = semua.filter((x) => x.st === 'belum').length;
    const tombol = (x) => {
      if (x.st === 'belum') return '';
      if (x.aksi) return U.tombolFormat('dok', Object.assign({ jenis: x.aksi.dok }, x.aksi.data));
      if (x.inv) return U.tombolFormat('inv-unduh', { id: x.inv }); if (x.kw) return `<button class="kecil" data-aksi="kw-unduh" data-format="pratinjau" data-id="${x.kw}">👁</button><button class="kecil" data-aksi="kw-unduh" data-id="${x.kw}">PDF</button>`;
      if (x.simpan) return p.isbn[x.simpan] ? `<button class="kecil" data-aksi="lihat-berkas-isbn" data-kunci="${x.simpan}">Lihat</button>` : `<button class="kecil" data-aksi="nav" data-ke="#/proyek/${p.id}/isbn">Buka tab ISBN</button>`;
      if (x.aksiLain) return `<button class="kecil" data-aksi="${x.aksiLain}"${Object.entries(x.aksiData || {}).map(([a, v]) => ` data-${a}="${esc(v)}"`).join('')}>⬇ Buat</button>`;
      return '';
    };
    return `<div class="panel"><div class="baris" style="align-items:center"><h2 style="flex:1;margin:0">Kelengkapan berkas</h2><span class="kecil">${IKON.jadi} ${jadi} jadi · ${IKON.siap} ${siap} siap dibuat · ${IKON.belum} ${belum} belum bisa</span> <button class="emas" data-aksi="berkas-zip">⬇ Unduh semua yang sudah jadi & siap (ZIP)</button></div>
      <p class="kecil">${IKON.belum} belum bisa dibuat · ${IKON.siap} siap dibuat · ${IKON.jadi} sudah jadi · ${IKON.ttd} ditandatangani penulis · ${IKON.meterai} ber-e-meterai · ${IKON.kirim} dikirim. ZIP memuat dokumen surat, invoice, kuitansi, sertifikat, dan berkas unggahan; PDF/EPUB buku diunduh dari tab Layout.</p></div>
      ${G.map((gr) => `<div class="panel"><h2>${esc(gr.judul)}</h2><table class="tabel"><tr><th style="width:68px">Status</th><th>Dokumen</th><th>Untuk</th><th>Keterangan</th><th>Berkas</th><th>Dikirim</th></tr>${gr.item.map((x) => `<tr><td>${IKON[x.st]}${x.ttd ? ' ' + IKON.ttd : ''}${x.meterai ? ' ' + IKON.meterai : ''}${x.kirim ? ' ' + IKON.kirim : ''}</td><td>${esc(x.nama)}</td><td class="kecil">${esc(x.untuk || '')}</td><td class="kecil ${x.st === 'belum' ? 'merah' : ''}">${x.st === 'belum' ? '✗ ' + esc(x.kurang) : x.tanggal ? 'dibuat ' + PB.tanggalID(x.tanggal) : 'siap dibuat'}</td><td>${tombol(x)}</td><td>${x.bisaKirim && x.st !== 'belum' ? `<label class="cek kecil"><input type="checkbox" data-aksi-ubah="berkas-kirim" data-kunci="${esc(x.kunci)}"${x.kirim ? ' checked' : ''}><span>${x.kirim ? PB.tanggalID(x.kirim) : 'tandai'}</span></label>` : ''}</td></tr>`).join('')}</table></div>`).join('')}`;
  };
  document.addEventListener('change', async (e) => { const el = e.target; if (!el || !el.dataset || el.dataset.aksiUbah !== 'berkas-kirim' || !S.pk) return; const p = S.pk; const k = el.dataset.kunci; if (k.startsWith('spkkPenulis')) p.isbn.spkk_kirim = el.checked ? PB.hariIni() : ''; await HP.catatBerkas(p, k, { dikirim: el.checked ? PB.hariIni() : '' }); U.renderTetap(); });
  AKSI['berkas-zip'] = async () => {
    const p = S.pk; const G = HP.daftarBerkas(p); const pr = S.set.profil; const kamus = U.kamus();
    const b = await U.sibuk('Menyusun ZIP berkas…', async () => {
      const zip = new root.JSZip(); let n = 0;
      for (const gr of G) for (const x of gr.item) {
        if (x.st === 'belum') continue; const map = PB.namaBerkas(gr.judul) + '/';
        try {
          if (x.aksi && x.zip) { const d = await buatDok(p, x.aksi.dok, Object.assign({}, x.aksi.data)); zip.file(map + PB.namaBerkas(d.judul_berkas || d.judul) + '.pdf', await DK.pdf(d, pr)); n++; }
          else if (x.inv) { const inv = S.keu.find((y) => y.id === x.inv); const d = DK.invoice(inv, { profil: pr, set: S.set, kamus, pakai_ttd: true, terbayar: BS.terbayar(inv, S.keu) }); zip.file(map + PB.namaBerkas(d.judul_berkas) + '.pdf', await DK.pdf(d, pr)); n++; }
          else if (x.kw) { const by = S.keu.find((y) => y.id === x.kw); const inv = S.keu.find((y) => y.id === by.invoice_id); const d = DK.kuitansi(by, inv, { profil: pr, set: S.set, kamus, pakai_ttd: true }); zip.file(map + PB.namaBerkas(d.judul_berkas) + '.pdf', await DK.pdf(d, pr)); n++; }
          else if (x.simpan && p.isbn[x.simpan]) { const f = p.isbn[x.simpan]; const ext = /^data:application\/pdf/.test(f.data) ? 'pdf' : /^data:image\/png/.test(f.data) ? 'png' : 'jpg'; zip.file(map + PB.namaBerkas(x.nama) + '.' + ext, await (await fetch(f.data)).blob()); n++; }
        } catch (err) { console.warn('berkas', x.nama, err); }
      }
      return n ? zip.generateAsync({ type: 'blob' }) : null;
    });
    if (b) U.unduh(b, namaFile(p, 'berkas') + '.zip'); else U.toast('Belum ada berkas yang bisa diunduh.', 'peringatan');
  };

  // ---------------- TAB: Keuangan proyek ----------------
  TAB_FN.keuangan = async (p) => HP.peringatanMasuk(p) + await root.PBHalBisnis.keuanganProyek(p);

  root.PBTabProyek = TAB_FN;
})(window);
