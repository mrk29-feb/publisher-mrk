/* ==========================================================================
   PUBLISHER STUDIO MRK: BERANDA, PENULIS, PENGATURAN, CADANGAN, PANDUAN
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const S = root.PBS; const U = root.PBU; const HAL = root.PBHal; const AKSI = root.PBAksi; const UNGGAH = root.PBUnggah;
  const BS = root.PBBisnis; const SP = root.PBSampul; const esc = U.esc; const rp = PB.rupiah;
  const HL = {}; root.PBHalLain = HL;

  // jenis buku menentukan lini
  document.addEventListener('change', (e) => { const el = e.target; if (el.dataset && el.dataset.ikat === 'pp:jenis' && S.pk) { const j = D.JENIS_BUKU[el.value]; if (j) { S.pk.lini = j.lini; if (j.lini === 'novel') S.pk.isbn.pakai = false; else S.pk.isbn.pakai = true; U.simpanProyek(S.pk); } } }, true);

  // ---------------- Beranda ----------------
  // pengingat rekap keuangan: 10 hari pertama setiap bulan (rekap bulan lalu); Januari juga rekap tahunan
  HL.pengingatRekap = () => {
    const d = new Date(); if (d.getDate() > 10) return null; const b = new Date(d.getFullYear(), d.getMonth() - 1, 1); const periode = PB.iso(b).slice(0, 7);
    const sudah = (S.set.profil.rekap_dilihat || '') >= periode; if (sudah) return null;
    return d.getMonth() === 0 ? { periode, mode: 'tahun', judul: `Rekap keuangan ${b.getFullYear()} siap.`, teks: 'Laba rugi, neraca, rekap per bulan, dan royalti per penulis untuk tutup tahun.' } : { periode, mode: 'bulan', judul: `Rekap keuangan ${PB.bulanID(periode)} siap.`, teks: 'Ringkasan pemasukan, pengeluaran, dan royalti bulan lalu.' };
  };
  AKSI['rekap-buka'] = async (el) => { const r = HL.pengingatRekap(); S.set.profil.rekap_dilihat = el.dataset.periode; await U.simpanSet('profil'); S.tmp = S.tmp || {}; const b = el.dataset.periode.split('-'); if (r && r.mode === 'tahun') { S.tmp.lap_mode = 'tahun'; S.tmp.lap_tahun = b[0]; } else { S.tmp.lap_mode = 'bulan'; S.tmp.lap_tahun = b[0]; S.tmp.lap_bulan = b[1]; } U.ke('#/laporan'); };
  AKSI['rekap-tutup'] = async (el) => { S.set.profil.rekap_dilihat = el.dataset.periode; await U.simpanSet('profil'); U.renderTetap(); };
  HAL.beranda = async () => {
    S.pk = null; const aktif = S.proyek.filter((p) => p.status === 'aktif'); const kamus = U.kamus();
    const perTahap = D.TAHAPAN.map((t) => ({ t, n: aktif.filter((p) => { const a = PB.tahapAktif(p); return a && a.id === t.id; }).length }));
    const tenggat = [].concat(...S.proyek.filter((p) => p.status !== 'arsip').map((p) => PB.tenggat(p, S.set).map((x) => Object.assign({ p, ke: `#/proyek/${p.id}/isbn`, nama: p.judul }, x))));
    if (root.PBHki) { await root.PBHki.tandai(); root.PBHki.pengingat().forEach((x) => tenggat.push(Object.assign({ nama: 'HKI' }, x))); }
    tenggat.sort((a, b) => a.sisa - b.sisa);
    const masuk = S.proyek.filter((p) => p.masuk && !['diterima', 'ditolak'].includes(p.masuk.status));
    const rekap = HL.pengingatRekap();
    const inv = S.keu.filter((x) => x.jenis === 'invoice' && ['belum', 'sebagian'].includes(BS.status(x, S.keu)));
    const piutang = inv.reduce((s, x) => s + x.total - BS.terbayar(x, S.keu), 0);
    const L = BS.laporan(S.keu, `${new Date().getFullYear()}-01-01`, PB.hariIni(), S.set, S.proyek);
    const cad = S.set.cadangan_terakhir; const hariCad = cad ? PB.selisihHari(cad, PB.hariIni()) : null;
    const royaltiUtang = L.utang_royalti.reduce((s, x) => s + x.neto, 0);
    return `${S.set.profil.data_contoh ? '<div class="panel peringatan"><b>Profil penerbit masih data contoh.</b> Isi nama PT, merek, alamat, dan logo di <a href="#/pengaturan/profil">Pengaturan → Profil</a> sebelum membuat dokumen resmi. Dashboard tetap bisa dicoba dengan data contoh.</div>' : ''}
      ${hariCad == null || hariCad >= S.set.tenggat.cadangan_hari ? `<div class="panel peringatan"><b>Cadangan data.</b> ${cad ? `Cadangan terakhir ${hariCad} hari lalu.` : 'Belum pernah mencadangkan.'} Data hanya tersimpan di peramban perangkat ini. <button class="kecil utama" data-aksi="cadangan-unduh">Unduh cadangan sekarang</button></div>` : ''}
      ${rekap ? `<div class="panel"><b>${esc(rekap.judul)}</b> ${esc(rekap.teks)} <button class="kecil utama" data-aksi="rekap-buka" data-periode="${rekap.periode}">Lihat rekap</button> <button class="kecil" data-aksi="rekap-tutup" data-periode="${rekap.periode}">Nanti saja</button></div>` : ''}
      ${masuk.length ? `<div class="panel"><b>Naskah masuk menunggu keputusan: ${masuk.length}.</b> ${masuk.slice(0, 4).map((p) => `<a href="#/proyek/${p.id}/ringkasan">${esc(p.judul)}</a> (${esc(PB.namaStatusMasuk(p.masuk.status))})`).join(', ')}</div>` : ''}
      <h1>${esc(S.set.profil.merek || 'Beranda')}</h1>
      ${root.PBAlur ? root.PBAlur.panelBeranda() : ''}
      <div class="grid4"><div class="panel klik kartu" data-aksi="nav" data-ke="#/proyek"><div class="kecil">Proyek aktif</div><div class="angka-besar">${aktif.length}</div><div class="kecil">${S.proyek.filter((p) => p.status === 'terbit').length} sudah terbit</div></div>
      <div class="panel kartu klik" data-aksi="nav" data-ke="#/bisnis/invoice"><div class="kecil">Piutang</div><div class="angka-besar">${rp(piutang)}</div><div class="kecil">${inv.length} invoice belum lunas</div></div>
      <div class="panel kartu klik" data-aksi="nav" data-ke="#/laporan"><div class="kecil">Pendapatan ${new Date().getFullYear()}</div><div class="angka-besar">${rp(L.laba_rugi.pendapatan)}</div><div class="kecil">laba ${rp(L.laba_rugi.laba)}</div></div>
      <div class="panel kartu klik" data-aksi="nav" data-ke="#/bisnis/royalti"><div class="kecil">Royalti terutang</div><div class="angka-besar">${rp(royaltiUtang)}</div><div class="kecil">${L.utang_royalti.length} baris</div></div></div>
      <div class="grid2"><div class="panel"><h2>Tenggat</h2>${tenggat.length ? `<ul>${tenggat.slice(0, 10).map((x) => `<li class="${x.sisa < 0 ? 'merah' : x.sisa <= 3 ? 'kuning' : ''}"><a href="${x.ke}"><b>${esc(x.nama)}</b></a>: ${esc(x.teks)} ${!x.batas ? '' : x.sisa < 0 ? `(lewat ${-x.sisa} ${x.satuan || 'hari'})` : `(${x.sisa} ${x.satuan || 'hari'} lagi)`}</li>`).join('')}</ul>` : '<p class="kosong">Tidak ada tenggat terbuka.</p>'}
        <h3>Batas PKP ${L.tahun}</h3><p class="kecil">${rp(L.omzet_tahun)} dari ${rp(L.batas_pkp)}</p>${U.batang(L.omzet_tahun, L.batas_pkp, L.omzet_tahun / L.batas_pkp > 0.9 ? 'bahaya' : L.omzet_tahun / L.batas_pkp > 0.7 ? 'awas' : '')}</div>
      <div class="panel"><h2>Proyek aktif per tahap</h2><table class="tabel">${perTahap.filter((x) => x.n).map((x) => `<tr><td>${esc(x.t.nama)}</td><td class="kanan">${x.n}</td></tr>`).join('') || '<tr><td class="kosong">Belum ada proyek aktif.</td></tr>'}</table>
        <div class="aksi"><button class="utama" data-aksi="proyek-baru">+ Proyek baru</button><button data-aksi="penulis-ubah">+ Penulis baru</button></div></div></div>
      <div class="panel"><h2>Terakhir diubah</h2>${S.proyek.slice().sort((a, b) => (b.diubah || '').localeCompare(a.diubah || '')).slice(0, 5).map((p) => `<div class="baris" style="align-items:center"><span style="flex:3"><a href="#/proyek/${p.id}/ringkasan"><b>${esc(p.judul || '(tanpa judul)')}</b></a> <span class="kecil">${esc(PB.jenis(p).nama)} · ${esc(PB.bylineSampul(p, kamus))}</span></span><span style="flex:1">${U.batang(PB.kemajuan(p), 100)}</span></div>`).join('') || '<p class="kosong">Belum ada.</p>'}</div>`;
  };

  AKSI['libur-bawaan'] = async () => { S.set.tenggat.libur = D.LIBUR_BAWAAN.slice(); await U.simpanSet('tenggat'); U.renderTetap(); };
  // ---------------- Penulis ----------------
  HAL.penulis = async () => {
    S.pk = null; const cari = (S.tmp && S.tmp.cari_penulis || '').toLowerCase();
    const daftar = S.penulis.filter((o) => !cari || PB.namaLengkap(o).toLowerCase().includes(cari) || (o.afiliasi || '').toLowerCase().includes(cari)).sort((a, b) => a.nama.localeCompare(b.nama));
    const bukuDari = (id) => S.proyek.filter((p) => (p.penulis || []).some((x) => x.penulis_id === id) || (p.bab_penulis || []).some((b) => (b.penulis_ids || []).includes(id)));
    return `<div class="baris" style="align-items:center"><h1 style="flex:1">Penulis</h1><input data-ikat="tmp:cari_penulis" data-render="1" placeholder="Cari nama atau institusi" value="${esc(S.tmp && S.tmp.cari_penulis || '')}" style="max-width:280px"><button class="utama" data-aksi="penulis-ubah">+ Penulis</button></div>
      <div class="panel"><table class="tabel"><tr><th>Nama</th><th>Afiliasi</th><th>Kontak</th><th>Buku</th><th></th></tr>${daftar.map((o) => `<tr><td><b>${esc(PB.namaLengkap(o))}</b>${o.bio ? '' : ' <span class="kecil">(tanpa bio)</span>'}</td><td>${esc(o.afiliasi || '')}</td><td class="kecil">${esc([o.email, o.wa].filter(Boolean).join(' · '))}</td><td class="kecil">${bukuDari(o.id).map((p) => `<a href="#/proyek/${p.id}/ringkasan">${esc(p.judul)}</a>`).join(', ')}</td><td><button class="kecil" data-aksi="penulis-ubah" data-id="${o.id}">Ubah</button></td></tr>`).join('') || '<tr><td colspan="5" class="kosong">Belum ada penulis.</td></tr>'}</table></div>`;
  };
  AKSI['penulis-ubah'] = (el) => {
    const o = el.dataset.id ? S.penulis.find((x) => x.id === el.dataset.id) : PB.penulisBaru(); const r = o.rekening || {};
    U.modal(el.dataset.id ? 'Ubah penulis' : 'Penulis baru', `<form data-kirim="penulis-simpan" data-id="${el.dataset.id || ''}">
      <div class="grid3"><label>Gelar depan<input name="gelar_depan" value="${esc(o.gelar_depan)}" placeholder="Dr."></label><label>Nama<input name="nama" value="${esc(o.nama)}" required></label><label>Gelar belakang<input name="gelar_belakang" value="${esc(o.gelar_belakang)}" placeholder="S.E., M.M."></label></div>
      <div class="grid2"><label>Afiliasi/institusi<input name="afiliasi" value="${esc(o.afiliasi)}"></label><label>NIDN/NIP (opsional)<input name="nidn" value="${esc(o.nidn)}"></label><label>Email<input name="email" type="email" value="${esc(o.email)}"></label><label>WhatsApp<input name="wa" value="${esc(o.wa)}"></label></div>
      <label>Alamat<input name="alamat" value="${esc(o.alamat)}"></label>
      <div class="grid2"><label>NIK (untuk surat pernyataan keaslian karya)<input name="nik" inputmode="numeric" value="${esc(o.nik)}"></label><label>Nama sesuai KTP <span class="kecil">(isi bila nama di atas adalah nama pena)</span><input name="nama_ktp" value="${esc(o.nama_ktp)}"></label></div>
      <p class="kecil">NIK dan alamat hanya tersimpan di browser ini dan tidak pernah tampil di website. Tanda tangan penulis tidak disimpan: penulis menandatangani SPKK sendiri.</p>
      <div class="grid3"><label>NPWP/NIK (untuk pemotongan pajak royalti)<input name="npwp" value="${esc(o.npwp)}"></label><label>Status pajak<select name="jenis_wp"><option value="op"${o.jenis_wp !== 'badan' ? ' selected' : ''}>Orang pribadi</option><option value="badan"${o.jenis_wp === 'badan' ? ' selected' : ''}>Badan</option></select></label><label>Bank<input name="bank" value="${esc(r.bank)}"></label><label>No. rekening<input name="rek" value="${esc(r.nomor)}"></label><label>Atas nama<input name="an" value="${esc(r.atas_nama)}"></label></div>
      <label>Biodata singkat (untuk halaman "Tentang Penulis")<textarea name="bio" rows="4">${esc(o.bio)}</textarea></label>
      <div class="aksi"><button class="utama" type="submit">Simpan</button>${el.dataset.id ? '<button type="button" class="bahaya" data-aksi="penulis-hapus" data-id="' + o.id + '">Hapus</button>' : ''}</div></form>`, { lebar: true });
  };
  AKSI['penulis-simpan'] = async (f) => {
    const d = U.dataForm(f); let o = f.dataset.id ? S.penulis.find((x) => x.id === f.dataset.id) : null; if (!o) { o = PB.penulisBaru(); S.penulis.push(o); }
    ['gelar_depan', 'nama', 'gelar_belakang', 'afiliasi', 'nidn', 'email', 'wa', 'alamat', 'npwp', 'jenis_wp', 'bio', 'nik', 'nama_ktp'].forEach((k) => { o[k] = (d[k] || '').trim(); }); o.rekening = { bank: d.bank, nomor: d.rek, atas_nama: d.an };
    await U.simpan('penulis', o, true); U.tutupModal(); U.toast('Penulis disimpan.', 'ok'); U.renderTetap();
  };
  AKSI['penulis-hapus'] = async (el) => { const id = el.dataset.id; if (S.proyek.some((p) => (p.penulis || []).some((x) => x.penulis_id === id) || (p.bab_penulis || []).some((b) => (b.penulis_ids || []).includes(id)))) return U.toast('Penulis masih terhubung ke proyek; lepaskan dulu dari proyek.', 'peringatan'); if (!U.konfirmasi('Hapus penulis ini?')) return; await root.PBStore.hapusItem('penulis', id); S.penulis = S.penulis.filter((x) => x.id !== id); U.tutupModal(); U.renderTetap(); };

  // ---------------- Pengaturan ----------------
  const TAB_P = [['profil', 'Profil penerbit'], ['lini', 'Lini'], ['harga', 'Harga & royalti'], ['pajak', 'Pajak'], ['teks', 'Teks dokumen'], ['checklist', 'Checklist'], ['kamus', 'Kamus'], ['tenggat', 'Tenggat'], ['whatsapp', 'WhatsApp Business']];
  HAL.pengaturan = async (r) => {
    S.pk = null; const tab = r.id || 'profil'; const pr = S.set.profil; let isi = '';
    if (tab === 'profil') {
      const gbr = (k, label, ket) => `<div><b>${label}</b> <span class="kecil">${ket || ''}</span><div class="baris" style="align-items:center">${pr[k] ? `<img src="${pr[k]}" style="max-height:60px;max-width:160px;background:${k === 'logo_putih' ? '#1f3a5f' : '#fff'};border:1px solid #ddd;padding:4px">` : '<span class="kosong">belum ada</span>'}<input type="file" accept="image/png,image/jpeg,image/svg+xml" data-unggah="profil-gambar" data-k="${k}" style="max-width:230px">${pr[k] ? `<button class="kecil bahaya" data-aksi="hapus-profil-gambar" data-k="${k}">Hapus</button>` : ''}</div></div>`;
      isi = `${pr.data_contoh ? '<div class="info kuning">Masih data contoh. Setelah PT dan nama penerbit siap, ganti isinya di sini; semua dokumen otomatis ikut berubah.</div>' : ''}
        <div class="grid2"><div>${U.f.teks('Nama PT (sesuai AHU)', 'set:profil.nama_pt', pr.nama_pt)}${U.f.teks('Merek penerbit (di sampul & website)', 'set:profil.merek', pr.merek)}<div class="grid2">${U.f.teks('Identitas', 'set:profil.identitas', pr.identitas, { ket: 'mis. Digital Publishing House' })}${U.f.teks('Tagline', 'set:profil.tagline', pr.tagline, { ket: 'dipakai di website, sampul belakang, promosi' })}</div>${U.f.teks('Singkatan (untuk nomor surat)', 'set:profil.singkatan', pr.singkatan)}
          <div class="grid2">${U.f.teks('Nama direktur', 'set:profil.direktur', pr.direktur)}${U.f.teks('Jabatan', 'set:profil.jabatan', pr.jabatan)}</div>
          ${U.f.teks('Alamat', 'set:profil.alamat', pr.alamat)}<div class="grid3">${U.f.teks('Kota', 'set:profil.kota', pr.kota)}${U.f.teks('Provinsi', 'set:profil.provinsi', pr.provinsi)}${U.f.teks('Kode pos', 'set:profil.kode_pos', pr.kode_pos)}</div>
          <div class="grid3">${U.f.teks('Telepon kantor', 'set:profil.telepon', pr.telepon)}${U.f.teks('WhatsApp bisnis', 'set:profil.wa', pr.wa, { ket: 'untuk tombol WA di website & promosi' })}${U.f.teks('Email', 'set:profil.email', pr.email)}</div>
          <div class="grid3">${U.f.teks('Domain website', 'set:profil.website', pr.website, { ket: 'tanpa https, mis. penerbitanda.com' })}${U.f.teks('Instagram', 'set:profil.instagram', pr.instagram, { ket: 'tanpa @' })}${U.f.teks('Tautan Google Form kirim naskah', 'set:profil.form_naskah', pr.form_naskah)}</div>
          <div class="grid3">${U.f.teks('NIB', 'set:profil.nib', pr.nib)}${U.f.teks('No. sertifikat pendirian (AHU)', 'set:profil.sertifikat_pt', pr.sertifikat_pt)}${U.f.teks('NPWP badan', 'set:profil.npwp', pr.npwp)}</div>
          ${U.f.teks('No. anggota IKAPI (bila ada)', 'set:profil.ikapi', pr.ikapi)}
          <div class="grid2">${U.f.teks('Admin ISBN', 'set:profil.admin_isbn', pr.admin_isbn, { ket: 'ditulis di surat permohonan ISBN' })}${U.f.pilih('Akun Google Play Books (Partner Center)', 'set:profil.gplay_status', pr.gplay_status || 'belum', [{ v: 'belum', t: 'Belum dibuat' }, { v: 'diperiksa', t: 'Sedang diperiksa Google (buku pertama sudah diterbitkan)' }, { v: 'disetujui', t: 'Disetujui' }], { ket: 'akun baru diperiksa hingga 30 hari kerja; buku pertama tayang ±7 hari setelah disetujui, berikutnya 12–24 jam' })}${U.f.area('Tim penilaian mandiri (satu per baris: Nama — Peran)', 'set:profil.tim_penilaian', pr.tim_penilaian, { baris: 3, ket: 'kosong = direktur (ketua) dan admin ISBN (anggota)' })}</div>
          ${U.f.area('Dewan redaksi (untuk website; satu orang per baris: Nama — Peran — Afiliasi)', 'set:profil.dewan_redaksi', pr.dewan_redaksi, { baris: 3 })}
          <div class="grid3">${U.f.teks('Bank', 'set:profil.rekening.bank', (pr.rekening || {}).bank)}${U.f.teks('No. rekening', 'set:profil.rekening.nomor', (pr.rekening || {}).nomor)}${U.f.teks('Atas nama', 'set:profil.rekening.atas_nama', (pr.rekening || {}).atas_nama)}</div>
          ${U.f.teks('Format nomor surat', 'set:profil.format_nomor', pr.format_nomor, { ket: 'kode: {kode} {nomor} {singkatan} {bulan_romawi} {bulan} {tahun}' })}<p class="kecil">Contoh: ${esc(PB.nomorBerikut({}, 'invoice', pr).nomor)}</p></div>
        <div><p class="kecil">Logo lengkap sudah memuat nama penerbit, jadi nama tidak dicetak ulang di sampul, kop, dan website. Ikon dipakai untuk favicon, logo kecil dashboard, dan sampul bila logo lengkap belum ada.</p>${gbr('logo', 'Logo lengkap', 'simbol + nama; PNG transparan atau SVG')}${gbr('logo_putih', 'Logo lengkap versi putih', 'untuk sampul & promosi berlatar gelap')}${gbr('ikon', 'Ikon', 'simbol saja, persegi')}${gbr('ttd', 'Tanda tangan direktur (foto di kertas putih; latar dihapus otomatis)', 'PNG transparan; dipakai bila dipilih')}<div><b>Stempel</b> <span class="kecil">${pr.stempel ? 'hasil unggahan (menggantikan stempel otomatis)' : 'dibuat otomatis dari ikon dan nama PT'}</span><div class="baris" style="align-items:center"><img id="pv-stempel" src="${pr.stempel || ''}" style="height:84px;width:84px;background:#fff;border:1px solid #ddd;padding:3px${pr.stempel ? '' : ';opacity:0'}"><button class="kecil" data-aksi="unduh-stempel">⬇ PNG</button><label class="kecil" style="flex:0 0 auto">Ganti dengan pindaian stempel fisik<input type="file" accept="image/png,image/jpeg" data-unggah="profil-gambar" data-k="stempel" style="max-width:200px"></label>${pr.stempel ? '<button class="kecil bahaya" data-aksi="hapus-profil-gambar" data-k="stempel">Kembali ke otomatis</button>' : ''}</div></div>
          <div class="panel"><h3>Dokumen penerbit</h3><p class="kecil">Pendaftaran akun di isbn.perpusnas.go.id: pilih jenis pemohon <b>Badan Hukum → Perseroan Perorangan</b>. Unggah (PDF): surat pernyataan ini (ditandatangani pimpinan, distempel, e-meterai), sertifikat pendaftaran pendirian PT Perorangan dari AHU, dan NIB beserta lampiran KBLI 58110. Akta notaris tidak wajib untuk Perseroan Perorangan.</p>${U.tombolFormat('dok-penerbit', { jenis: 'keanggotaanIsbn' }, 'Surat pernyataan keanggotaan ISBN:')}<p class="kecil" style="margin-top:8px">Perpusnas mengimbau penerbit membentuk tim penilaian mandiri dan memberitahukannya ke isbn@mail.perpusnas.go.id (surat B.536/3.2/BPP.01.00/III.2025).</p>${U.tombolFormat('dok-penerbit', { jenis: 'timPenilaian' }, 'Pemberitahuan tim penilaian mandiri:')}</div>
          ${pr.logo ? '' : `<div class="panel"><h3>Prompt logo</h3><p class="kecil">Bila belum punya logo, buat dengan Gemini memakai prompt ini, lalu rapikan.</p><pre>${esc(SP.promptLogo(pr, {}))}</pre><button class="kecil" data-aksi="salin-prompt-logo">Salin</button></div>`}</div></div>`;
    } else if (tab === 'lini') {
      isi = S.set.lini.map((l, i) => `<div class="panel"><h2>${esc(l.nama)}</h2><div class="grid3">${U.f.teks('Nama lini', `set:lini.${i}.nama`, l.nama)}${U.f.teks('Label di sampul', `set:lini.${i}.label_sampul`, l.label_sampul)}${U.f.teks('Nama ukuran', `set:lini.${i}.ukuran.nama`, l.ukuran.nama)}
        ${U.f.angka('Lebar (mm)', `set:lini.${i}.ukuran.lebar_mm`, l.ukuran.lebar_mm)}${U.f.angka('Tinggi (mm)', `set:lini.${i}.ukuran.tinggi_mm`, l.ukuran.tinggi_mm)}${U.f.pilih('Huruf isi', `set:lini.${i}.font_isi`, l.font_isi, [{ v: 'SourceSerif', t: 'Source Serif 4' }, { v: 'Lora', t: 'Lora' }])}
        ${U.f.angka('Ukuran huruf isi (pt)', `set:lini.${i}.ukuran_isi`, l.ukuran_isi, { atr: { step: '0.5' } })}${U.f.angka('Spasi baris', `set:lini.${i}.spasi`, l.spasi, { atr: { step: '0.05' } })}${U.f.pilih('Huruf judul bab', `set:lini.${i}.font_judul`, l.font_judul, [{ v: 'SourceSans', t: 'Source Sans 3' }, { v: 'DMSerif', t: 'DM Serif Display' }])}
        ${U.f.pilih('Gaya sampul bawaan', `set:lini.${i}.sampul.gaya`, l.sampul.gaya, [{ v: 'pita', t: 'Pita' }, { v: 'bingkai', t: 'Bingkai' }, { v: 'tipografi', t: 'Tipografi' }, { v: 'ilustrasi', t: 'Ilustrasi penuh' }, { v: 'diagonal', t: 'Diagonal' }, { v: 'panel', t: 'Panel' }, { v: 'minimal', t: 'Minimal' }])}${U.f.warna('Warna utama', `set:lini.${i}.sampul.warna`, l.sampul.warna)}${U.f.warna('Warna aksen', `set:lini.${i}.sampul.warna2`, l.sampul.warna2)}</div>
        <div class="baris">${U.f.cek('Daftar tabel & gambar', `set:lini.${i}.daftar_tabel_gambar`, l.daftar_tabel_gambar)}${U.f.cek('Buat EPUB', `set:lini.${i}.epub`, l.epub)}${U.f.cek('ISBN wajib', `set:lini.${i}.isbn_wajib`, l.isbn_wajib)}</div>
        <p class="kecil">Margin (mm) kiri, atas, kanan, bawah: ${l.margin_mm.join(', ')}</p></div>`).join('') + '<p class="kecil">Lini baru bisa ditambahkan di versi berikutnya tanpa membongkar dashboard (struktur sudah disiapkan).</p>';
    } else if (tab === 'harga') isi = HL.panelHarga();
    else if (tab === 'pajak') { const pj = S.set.pajak; isi = `<div class="info">${esc(pj.catatan || D.PAJAK_BAWAAN.catatan)}</div><div class="grid3">${U.f.angka('Tarif PPh badan (%)', 'set:pajak.tarif_pph_badan', pj.tarif_pph_badan)}${U.f.angka('Batas peredaran bruto untuk fasilitas (Rp)', 'set:pajak.batas_31e_omzet', pj.batas_31e_omzet)}${U.f.angka('Bagian peredaran bruto yang mendapat pengurangan (Rp)', 'set:pajak.batas_31e_bagian', pj.batas_31e_bagian)}${U.f.angka('Tarif potong royalti, orang pribadi (%)', 'set:pajak.pph_royalti_op', pj.pph_royalti_op)}${U.f.angka('Tarif potong royalti, badan (%)', 'set:pajak.pph_royalti_badan', pj.pph_royalti_badan)}${U.f.angka('Batas omzet PKP (Rp)', 'set:pajak.batas_pkp', pj.batas_pkp)}</div>${U.f.cek('Pakai fasilitas pengurangan tarif 50% dalam estimasi', 'set:pajak.fasilitas_31e', pj.fasilitas_31e)}${U.f.area('Catatan pajak', 'set:pajak.catatan', pj.catatan, { baris: 2 })}`; }
    else if (tab === 'teks') {
      isi = `<p class="kecil">Placeholder dalam kurung kurawal diisi otomatis. Perjanjian: {nomor} {tanggal} {kota} {direktur} {pt} {alamat_penerbit} {penerbit} {penulis} {alamat_penulis} {judul} {jenis} {masa} {royalti} {harga}.</p><p class="kecil">Teks perjanjian ini juga dipakai untuk dokumen <b>Perjanjian dan Persetujuan Penerbitan</b>. Dashboard menambahkan sendiri judul gabungan, tabel para penulis (bila lebih dari satu), pasal Persetujuan Naskah Akhir, kalimat biaya untuk model kurasi/gratis, dan penutup yang membolehkan tiap penulis menandatangani salinan PDF yang sama.</p>
        ${U.f.angka('Masa lisensi bawaan (tahun)', 'set:masa_lisensi', S.set.masa_lisensi)}
        ${U.f.area('Perjanjian penerbitan', 'set:perjanjian', S.set.perjanjian || D.PERJANJIAN, { baris: 18, kode: true })}<button class="kecil" data-aksi="reset-teks" data-k="perjanjian">Kembalikan teks bawaan</button>
        <div class="panel"><h2>Centang persetujuan di Google Form kirim naskah</h2>
          <p class="kecil">Dashboard tidak bisa mengubah Google Form Anda, jadi tambahkan sendiri sekali: buka formulir kirim naskah dalam mode edit → <b>+ Tambahkan pertanyaan</b> → jenis <b>Kotak centang</b> → judul "Persetujuan" → isi pilihannya dengan kalimat centang di bawah → tempel ketentuan ringkas sebagai <b>Deskripsi</b> pertanyaan (⋮ → Deskripsi) → nyalakan <b>Wajib diisi</b>. Penulis yang sudah mengisi formulir sebelum centang ini ada tetap tercakup, karena ketentuan lengkapnya ditandatangani di Perjanjian dan Persetujuan Penerbitan.</p>
          ${U.f.teks('Kalimat centang ({penerbit})', 'set:teks_pola.centang_form', S.set.teks_pola.centang_form || '')}
          <pre>${esc(HL.teksForm('centang_form'))}</pre><button class="kecil" data-aksi="salin-teks-form" data-k="centang_form">Salin kalimat centang</button>
          ${U.f.area('Ketentuan ringkas ({penerbit} {masa})', 'set:teks_pola.ketentuan_umum', S.set.teks_pola.ketentuan_umum || '', { baris: 7 })}
          <pre>${esc(HL.teksForm('ketentuan_umum'))}</pre><button class="kecil" data-aksi="salin-teks-form" data-k="ketentuan_umum">Salin ketentuan</button>
          <p class="kecil">Formulir call for chapter yang dibuat lewat tombol "Buat Google Form" sudah memakai kedua teks ini (berlaku untuk formulir yang dibuat setelah versi ini).</p></div>
        ${Object.entries({ keaslian: 'Pernyataan keaslian ({judul} {ai})', persetujuan: 'Persetujuan akhir ({judul} {penerbit})', keterangan_terbit: 'Pembuka surat keterangan ({penerbit} {status_terbit})', persetujuan_hki: 'Isi surat persetujuan pengurusan HKI ({judul} {penerbit})', pernyataan_hki: 'Pernyataan pencipta HKI ({judul})' }).map(([k, l]) => U.f.area(l, `set:teks_pola.${k}`, S.set.teks_pola[k], { baris: 4 })).join('')}`;
    } else if (tab === 'checklist') isi = ['akademik', 'novel'].map((l) => `<h2>Lini ${l}</h2><label>Satu butir per baris<textarea data-checklist="${l}" rows="8">${esc((S.set.checklist[l] || []).map((c) => c.teks).join('\n'))}</textarea></label>`).join('') + '<p class="kecil">Simpan otomatis saat kolom ditinggalkan.</p>';
    else if (tab === 'kamus') isi = `<p class="kecil">Kata yang dianggap benar oleh pemeriksa ejaan untuk semua buku (istilah bidang, nama tempat, serapan). Satu kata per baris.</p>${U.f.area('Kamus penerbit', 'set:kamus', S.set.kamus.join('\n'), { baris: 16, tipeData: 'baris' })}`;
    else if (tab === 'whatsapp') isi = root.PBPesanWa ? root.PBPesanWa.halamanBisnis() : '';
    else if (tab === 'tenggat') isi = `<div class="grid3">${U.f.angka('Batas terbit setelah ISBN keluar (hari kerja)', 'set:tenggat.terbit_setelah_isbn_hari_kerja', S.set.tenggat.terbit_setelah_isbn_hari_kerja)}${U.f.angka('Batas serah simpan setelah terbit (hari)', 'set:tenggat.serah_simpan_hari', S.set.tenggat.serah_simpan_hari, { ket: 'periksa ketentuan yang berlaku' })}${U.f.angka('Pengingat cadangan (hari)', 'set:tenggat.cadangan_hari', S.set.tenggat.cadangan_hari)}</div>
      ${U.f.area('Hari libur nasional & cuti bersama (satu tanggal per baris, format 2027-01-01)', 'set:tenggat.libur', (S.set.tenggat.libur || []).join('\n'), { baris: 10, tipeData: 'baris', ket: 'tidak dihitung sebagai hari kerja untuk tenggat terbit 10 hari kerja dan KDT 3 hari kerja; bawaan: SKB 3 Menteri 2027' })}<div class="aksi"><button class="kecil" data-aksi="libur-bawaan">Kembalikan daftar bawaan</button></div>`;
    return `<h1>Pengaturan</h1><div class="tabs">${TAB_P.map(([k, n]) => `<button class="tab${tab === k ? ' aktif' : ''}" data-aksi="nav" data-ke="#/pengaturan/${k}">${n}</button>`).join('')}</div><div class="panel">${isi}</div>`;
  };
  // checklist: teks per baris → daftar objek
  document.addEventListener('change', async (e) => { const el = e.target; if (el.dataset && el.dataset.checklist) { const l = el.dataset.checklist; const lama = S.set.checklist[l]; S.set.checklist[l] = el.value.split('\n').map((x) => x.trim()).filter(Boolean).map((t, i) => { const ada = (Array.isArray(lama) ? lama : []).find((c) => c.teks === t); return ada || { id: 'c' + i + '_' + t.slice(0, 12).replace(/\W/g, ''), teks: t }; }); await U.simpanSet('checklist'); } });
  AKSI['unduh-stempel'] = async () => { const d = await root.PBDokumen.stempelAktif(S.set.profil); const b = await (await fetch(d)).blob(); U.unduh(b, `Stempel ${PB.namaBerkas(S.set.profil.nama_pt || 'penerbit')}.png`); };
  HAL.pengaturan_setelah = async () => { const el = document.getElementById('pv-stempel'); if (el && !S.set.profil.stempel) { el.src = await root.PBDokumen.stempelAktif(S.set.profil); el.style.opacity = 1; } };
  UNGGAH['profil-gambar'] = async (f, el) => { const d = await U.bacaBerkasData(f); const k = el.dataset.k; S.set.profil[k] = k === 'ttd' ? await U.hapusLatar(d, 900) : await U.gambarKecil(d, /^logo/.test(k) ? 1600 : 900); S.set.profil.data_contoh = false; await U.simpanSet('profil'); U.renderTetap(); };
  AKSI['hapus-profil-gambar'] = async (el) => { S.set.profil[el.dataset.k] = ''; await U.simpanSet('profil'); U.renderTetap(); };
  AKSI['dok-penerbit'] = async (el) => { const fmt = el.dataset.format || 'pdf'; const ctxP = async () => { const c = { profil: S.set.profil, set: S.set, tanggal: PB.hariIni(), pakai_ttd: !(S.tmp && S.tmp.pakai_ttd === false) }; if (el.dataset.jenis === 'timPenilaian') { S.set.profil.nomor_tim = S.set.profil.nomor_tim || await U.nomor('umum'); await U.simpanSet('profil'); c.nomor = S.set.profil.nomor_tim; } return c; };
    if (fmt === 'pratinjau') { const c0 = await ctxP(); const d0 = root.PBDokumen[el.dataset.jenis](c0); return U.pratinjauDok({ judul: d0.judul, buat: async () => root.PBDokumen[el.dataset.jenis](await ctxP()) }); }
    const b = await U.sibuk('Membuat dokumen…', async () => { const c = await ctxP(); const dok = root.PBDokumen[el.dataset.jenis](c); return { blob: fmt === 'docx' ? await root.PBDokumen.docx(dok, S.set.profil) : await root.PBDokumen.pdf(dok, S.set.profil), nama: PB.namaBerkas(dok.judul_berkas || dok.judul) + '.' + fmt }; }); if (b) U.unduh(b.blob, b.nama); };
  HL.teksForm = (k) => PB.isi((S.set.teks_pola && S.set.teks_pola[k]) || D.TEKS_POLA[k] || '', { penerbit: S.set.profil.merek || S.set.profil.nama_pt || 'penerbit', masa: S.set.masa_lisensi || 5 });
  AKSI['salin-teks-form'] = (el) => U.salinTeks(HL.teksForm(el.dataset.k));
  AKSI['salin-prompt-logo'] = () => U.salinTeks(SP.promptLogo(S.set.profil, {}));
  AKSI['reset-teks'] = async (el) => { if (!U.konfirmasi('Kembalikan ke teks bawaan?')) return; S.set[el.dataset.k] = null; await U.simpanSet(el.dataset.k); U.renderTetap(); };

  HL.panelHarga = () => {
    const h = S.set.harga;
    return `<p class="kecil">Ubah harga kapan saja. Invoice yang sudah dibuat menyimpan harga saat dibuat, jadi tidak ikut berubah.</p>
      <table class="tabel"><tr><th>Layanan</th><th>Satuan</th><th>Lini</th><th class="kanan">Harga (Rp)</th><th></th></tr>${h.items.map((x) => `<tr><td>${esc(x.nama)}${x.layanan_id ? ' <span class="kecil">(Layanan Penerbitan)</span>' : x.manual ? ' <span class="kecil">(tambahan)</span>' : ''}</td><td>${esc(x.satuan)}</td><td>${esc(x.lini || 'semua')}</td><td class="kanan"><input type="number" data-harga="${x.id}" value="${x.harga}" style="max-width:140px;text-align:right"></td><td>${x.manual && !x.layanan_id ? `<button class="kecil" data-aksi="harga-hapus" data-id="${x.id}">Hapus</button>` : ''}</td></tr>`).join('')}</table>
      <form data-kirim="harga-tambah" class="baris"><label>Layanan tambahan<input name="nama" required placeholder="mis. Desain ilustrasi isi"></label><label>Satuan<input name="satuan" value="judul" required style="max-width:110px"></label><label>Lini<select name="lini"><option value="">semua</option><option value="akademik">akademik</option><option value="novel">novel</option></select></label><label>Harga (Rp)<input type="number" name="harga" min="0" required style="max-width:140px"></label><button class="emas">Tambah layanan</button></form>
      <p class="kecil">Layanan tambahan ikut muncul di pilihan baris invoice dan di PDF rincian layanan. Hanya layanan yang dinyalakan di Website → Layanan Penerbitan yang tampil di website (laman Layanan). Baris bertanda (Layanan Penerbitan) diatur dari sana; harga yang diubah di sini ikut berubah di sana.</p>
      <div class="grid3">${U.f.angka('Royalti model berbayar (%)', 'set:royalti.berbayar_persen', S.set.royalti.berbayar_persen)}${U.f.angka('Royalti model kurasi (%)', 'set:royalti.kurasi_persen', S.set.royalti.kurasi_persen)}${U.f.angka('Masa lisensi perjanjian (tahun)', 'set:masa_lisensi', S.set.masa_lisensi)}</div>
      <details><summary>Riwayat perubahan harga (${(h.riwayat || []).length})</summary><table class="tabel"><tr><th>Tanggal</th><th>Layanan</th><th class="kanan">Lama</th><th class="kanan">Baru</th></tr>${(h.riwayat || []).map((r) => `<tr><td>${PB.tanggalID(r.tanggal)}</td><td>${esc(r.nama)}</td><td class="kanan">${rp(r.lama)}</td><td class="kanan">${rp(r.baru)}</td></tr>`).join('') || '<tr><td colspan="4" class="kosong">Belum ada.</td></tr>'}</table></details>`;
  };
  AKSI['harga-tambah'] = async (f) => {
    const d = U.dataForm(f); const nama = String(d.nama || '').trim(); if (!nama) return;
    if (!S.set.harga) S.set.harga = { items: PB.salin(D.HARGA_BAWAAN), riwayat: [] };
    const it = { id: 'm_' + Date.now().toString(36), nama, harga: Math.max(0, Math.round(Number(d.harga) || 0)), satuan: String(d.satuan || '').trim() || 'judul', lini: d.lini || '', manual: true };
    S.set.harga.items.push(it); (S.set.harga.riwayat = S.set.harga.riwayat || []).unshift({ tanggal: new Date().toISOString(), id: it.id, nama: it.nama, lama: 0, baru: it.harga, ket: 'layanan ditambahkan' });
    await U.simpanSet('harga'); U.toast('Layanan ditambahkan.', 'ok'); U.renderTetap();
  };
  AKSI['harga-hapus'] = async (el) => {
    const h = S.set.harga; const it = h && h.items.find((x) => x.id === el.dataset.id && x.manual && !x.layanan_id); if (!it) return;
    if (!U.konfirmasi(`Hapus layanan "${it.nama}"? Invoice yang sudah dibuat tidak berubah.`)) return;
    h.items = h.items.filter((x) => x !== it); await U.simpanSet('harga'); U.toast('Layanan dihapus.', 'ok'); U.renderTetap();
  };
  document.addEventListener('change', async (e) => { const el = e.target; if (el.dataset && el.dataset.harga) { S.set.harga = BS.ubahHarga(S.set.harga, el.dataset.harga, el.value); await U.simpanSet('harga'); if (root.PBLayanan && root.PBLayanan.dariHarga(S.set, el.dataset.harga)) await U.simpanSet('layanan'); U.toast('Harga diperbarui.', 'ok'); U.renderTetap(); } });

  // ---------------- Cadangan ----------------
  HAL.cadangan = async () => {
    S.pk = null; const cad = S.set.cadangan_terakhir; const n = (k) => S[k].length;
    const ukuran = JSON.stringify({ p: S.proyek, k: S.keu, n: S.penulis }).length;
    return `<h1>Cadangan data</h1><div class="grid2"><div class="panel sorot"><h2>Unduh cadangan</h2><p>Semua data (${n('proyek')} proyek, ${n('penulis')} penulis, ${n('keu')} catatan keuangan, ${(S.hki || []).length} berkas HKI, pengaturan, naskah, dan gambar) dalam satu berkas, sekitar ${(ukuran / 1048576).toFixed(1)} MB.</p><p class="kecil">${cad ? 'Terakhir: ' + PB.tanggalID(cad) : 'Belum pernah.'} Data hanya tersimpan di peramban perangkat ini, jadi cadangan rutin adalah satu-satunya pengaman bila perangkat rusak atau data peramban terhapus.</p>
      <p class="kecil">🔒 Berkas cadangan <b>dikunci dengan kata sandi dashboard</b>. Simpan di Google Drive atau flashdisk; tanpa kata sandi, isinya tidak bisa dibaca. Jika kata sandi dashboard nanti diganti, cadangan lama tetap bisa dibuka dengan kata sandi lamanya. Scan KTP di menu HKI <b>tidak</b> ikut cadangan.</p><button class="utama" data-aksi="cadangan-unduh">⬇ Unduh cadangan terkunci</button></div>
      <div class="panel"><h2>Pulihkan / pindah perangkat</h2><p class="kecil"><b>Gabung</b>: data di berkas menimpa data dengan id yang sama, sisanya tetap. <b>Ganti semua</b>: data di perangkat ini dihapus dulu. Berkas cadangan lama (sebelum v1.8, belum terkunci) tetap bisa dipulihkan.</p>
      <label>Berkas cadangan (.json)<input type="file" accept=".json" data-unggah="cadangan"></label>${U.f.pilih('Cara memulihkan', 'tmp:mode_pulih', (S.tmp && S.tmp.mode_pulih) || 'gabung', [{ v: 'gabung', t: 'Gabung' }, { v: 'ganti', t: 'Ganti semua' }], { render: false })}</div></div>`;
  };
  AKSI['cadangan-unduh'] = async () => {
    const isi = await U.sibuk('Menyiapkan dan mengunci cadangan…', async () => root.PBStore.kunciCadangan(await root.PBStore.ekspor(), root.PB_SANDI ? root.PB_SANDI() : ''));
    if (!isi) return; U.unduh(new Blob([JSON.stringify(isi)], { type: 'application/json' }), `cadangan-publisher-studio-${PB.hariIni()}.json`); S.set.cadangan_terakhir = PB.hariIni(); await U.simpanSet('cadangan_terakhir'); U.renderTetap();
  };
  const pulihkan = async (data) => {
    const mode = (S.tmp && S.tmp.mode_pulih) || 'gabung'; if (mode === 'ganti' && !U.konfirmasi('Ganti SEMUA data di perangkat ini dengan isi cadangan?')) return;
    const ok = await U.sibuk('Memulihkan…', async () => { await root.PBStore.impor(data, mode); await U.muat(); return true; }); if (ok) { U.tutupModal(); U.toast('Data dipulihkan.', 'ok'); U.ke('#/beranda'); }
  };
  UNGGAH.cadangan = async (f) => {
    let data; try { data = JSON.parse(await U.bacaTeks(f)); } catch (e) { U.toast('Berkas ini bukan cadangan Publisher Studio MRK.', 'galat'); return; }
    if (!data || data.aplikasi !== 'publisher-studio-mrk') { U.toast('Berkas ini bukan cadangan Publisher Studio MRK.', 'galat'); return; }
    if (!data.terenkripsi) return pulihkan(data); // cadangan lama (belum terkunci)
    const sandi = root.PB_SANDI ? root.PB_SANDI() : '';
    let buka = null; if (sandi) { try { buka = await U.sibuk('Membuka cadangan…', async () => { try { return await root.PBStore.bukaCadangan(data, sandi); } catch (e) { return null; } }); } catch (e) { buka = null; } }
    if (buka) return pulihkan(buka);
    S.tmp = S.tmp || {}; S.tmp.cadangan_terkunci = data;
    U.modal('Buka cadangan', `<form data-kirim="cadangan-sandi"><p class="kecil">Cadangan ini dikunci dengan kata sandi yang berbeda dari kata sandi dashboard sekarang (mungkin kata sandi lama). Masukkan kata sandi saat cadangan dibuat.</p><label>Kata sandi cadangan<input type="password" name="sandi" autocomplete="off" required></label><div class="baris"><button class="utama" type="submit">Buka dan pulihkan</button></div></form>`);
  };
  AKSI['cadangan-sandi'] = async (f) => {
    const data = S.tmp && S.tmp.cadangan_terkunci; if (!data) return U.tutupModal();
    const sandi = U.dataForm(f).sandi; f.reset();
    const buka = await U.sibuk('Membuka cadangan…', () => root.PBStore.bukaCadangan(data, sandi)); if (!buka) return;
    S.tmp.cadangan_terkunci = null; await pulihkan(buka);
  };

  // ---------------- Panduan ----------------
  HAL.panduan = async () => `<h1>Panduan singkat</h1><details class="panel"><summary><b>Tutorial: tarik jawaban Google Form otomatis (Apps Script)</b></summary>${root.PBHalWeb ? root.PBHalWeb.tutorialTarik() : ''}</details><div class="grid2"><div class="panel"><h2>Satu buku dari naskah sampai terbit</h2><ol class="panduan">
    <li><b>Penulis</b>: tambahkan data penulis (nama, gelar, afiliasi, kontak, biodata), atau impor otomatis dari Google Form.</li>
    <li><b>Proyek baru</b>: pilih jenis buku. Lini (akademik/novel) mengikuti jenisnya.</li>
    <li><b>Naskah</b>: kirim template .docx ke penulis, lalu unggah naskahnya. Lihat "Hasil cek template"; bila ada galat, minta penulis memperbaiki Style-nya. Book chapter: isi panel Call for chapter (subtema, kuota, jadwal, tautan formulir), impor pendaftar, putuskan abstrak, lalu satu berkas per bab.</li>
    <li><b>Editorial</b>: isi lembar penilaian, catat telaah, minta penulis mengunggah naskah revisi (unggah ulang di tab Naskah).</li>
    <li><b>Pemeriksaan</b>: jalankan pemeriksaan otomatis, perbaiki di Word, unggah ulang, periksa lagi. Untuk buku akademik dan book chapter, tombol <b>Rapikan penomoran</b> menomori ulang keterangan tabel dan gambar per bab (Tabel 2.1; book chapter: Tabel 1, 2, 3) beserta rujukannya di teks, setelah daftar perubahannya dicek. Rujukan yang tidak jelas maksudnya hanya ditandai. Perapian terakhir bisa dikembalikan selama naskah belum diunggah ulang.</li>
    <li><b>Keuangan</b>: buat invoice dari proyek (book chapter: invoice per bab), catat pembayaran, unduh kuitansi.</li>
    <li><b>Sampul</b>: buat prompt, buat gambar di Gemini, unggah, atur teks dan warna. Cek tampilan kecil.</li>
    <li><b>Layout</b>: pratinjau PDF, periksa halaman inti (buku referensi/monograf minimal 125). Kirim PDF ke penulis; catat persetujuannya di tab Editorial.</li>
    <li><b>ISBN</b> (bila dipakai): unduh paket berkas ISBN (buku otomatis ditandai tampil di website dengan label "Segera terbit"), perbarui website, tanda tangani berkas, ajukan di isbn.perpusnas.go.id. Setelah ISBN keluar, isi nomor & KDT, buat ulang PDF final. Terbitkan dalam 10 hari kerja.</li>
    <li><b>Terbit</b>: unggah PDF/EPUB dan sampul ke Google Play (pakai lembar isian), isi tanggal terbit, harga, dan tautannya. Perbarui website (menu Website → Ekspor) dan buat paket promosi (tab Promosi).</li>
    <li><b>Pascaterbit</b>: serah simpan, surat keterangan terbit untuk penulis, HKI bila dipesan.</li></ol></div>
    <div><div class="panel"><h2>Rutin</h2><ul class="panduan"><li>Setiap uang masuk dari Google: catat di Bisnis → Pendapatan Google Play.</li><li>Pembelian lewat WhatsApp: Bisnis → Penjualan langsung, lalu kirim PDF bertanda pembeli.</li><li>Calon penulis bertanya biaya: arahkan ke laman Layanan Penerbitan di website (harga paket dan batas halamannya), lalu kirim PDF Rincian Layanan (Bisnis → Daftar harga) untuk rincian lengkap. Layanan dan promo diatur di Website → Layanan Penerbitan.</li><li>Kiriman naskah dari Google Form: Website → Formulir naskah → impor CSV.</li><li>Website: perbarui setiap ada buku baru, perubahan status, atau kabar (Website → Ekspor, lalu unggah ke GitHub).</li><li>Setiap periode royalti: Bisnis → Royalti → Hitung, lalu bayar dan unduh laporan per penulis. Setor PPh yang dipotong (Kas lain-lain).</li><li>Biaya (domain, honor reviewer, iklan): Bisnis → Biaya.</li><li><b>Cadangan seminggu sekali</b> (menu Cadangan). Simpan berkasnya di Google Drive.</li></ul></div>
    <div class="panel"><h2>Template naskah</h2><p class="kecil">Kirim ke penulis sebelum menulis.</p><div class="aksi">${Object.entries(root.PBDocx.TEMPLATE).map(([k, t]) => `<button class="kecil" data-aksi="unduh-template" data-jenis="${k}">⬇ ${esc(t.nama)}</button>`).join('')}</div></div>
    <div class="panel"><h2>Batas dashboard</h2><ul class="panduan kecil"><li>Pemeriksa ejaan berbasis aturan; salah ketik yang membentuk kata benar tidak tertangkap.</li><li>Rumus Equation Editor tampil sebagai teks sederhana; sisipkan rumus sebagai gambar.</li><li>Unggah ke Perpusnas, Google Play, dan DJKI tetap manual.</li><li>Laporan keuangan dan estimasi pajak adalah bahan kerja, bukan SPT.</li></ul></div></div></div>`;
})(window);
