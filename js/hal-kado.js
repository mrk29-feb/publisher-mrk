/* ==========================================================================
   PUBLISHER STUDIO MRK: HALAMAN KOTAK KADO
   Alur: pilih novel (tata letak Selesai) → atur kado → Buat kado (draf) → Kirim semua draf → bagikan undangan.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const S = root.PBS; const U = root.PBU; const HAL = root.PBHal; const AKSI = root.PBAksi; const KD = root.PBKado; const GH = root.PBGitHub;
  const esc = U.esc;
  const PESAN = {
    cicip: 'Novel ini belum rilis, tapi aku ingin kamu jadi salah satu yang pertama membacanya.\nIni beberapa bab awalnya, khusus untukmu.\nSemoga kamu betah dan penasaran dengan lanjutannya.\nKalau suka, bantu kenalkan ke temanmu lewat story ya.',
    utuh: 'Ini kado kecil dariku: novel utuh, khusus untukmu.\nTerima kasih sudah jadi teman yang selalu ada.\nSemoga ceritanya menemanimu di sela hari yang sibuk.\nKalau suka, bantu kenalkan ke temanmu lewat story ya.'
  };
  const st = () => { S.tmp = S.tmp || {}; const t = S.tmp.kado || (S.tmp.kado = { proyek: '', jenis: 'cicip', dari: 0, sampai: 2, untuk: '', pengirim: 'byLia', pesan: PESAN.cicip, warna: '', kutipan: '0', kutipan_sendiri: '', pdf: true, epub: true }); return t; };
  const RENDER = { render: true }; // isian yang bergantung pada pilihan ini digambar ulang saat berubah
  const novelSiap = () => S.proyek.filter(KD.siap).sort((a, b) => String(a.judul || '').localeCompare(String(b.judul || ''), 'id'));
  // buku disimpan per novel selama Bapak di halaman ini; dibuang tiap pindah halaman agar naskah yang baru diubah ikut terbaca
  const cacheBuku = new Map();
  const buku = (p) => { const m = (p.naskah && p.naskah.model) || p; const c = cacheBuku.get(p.id); if (c && c.m === m) return c.b; const b = U.buku(p); cacheBuku.set(p.id, { m, b }); return b; };
  root.addEventListener('hashchange', () => cacheBuku.clear());

  HAL.kado = async () => {
    S.pk = null; const t = st(); const daftar = novelSiap();
    if (!daftar.find((p) => p.id === t.proyek)) t.proyek = daftar[0] ? daftar[0].id : '';
    const p = S.proyek.find((x) => x.id === t.proyek);
    if (p && t.proyek_lalu !== p.id) { // novel berganti: semua isian yang bergantung pada novel diatur ulang
      t.proyek_lalu = p.id; const n = buku(p).bab.length;
      t.dari = 0; t.sampai = Math.max(0, Math.min(2, n - 1)); t.warna = ''; t.kutipan = '0'; t.kutipan_sendiri = ''; t.rek = null; t.rek_kunci = '';
    }
    const semua = KD.semua(S); const draf = semua.filter((x) => x.status === 'draf');
    const halKado = KD.halKado(S.set).replace(/^https?:\/\//, '');
    const langkah = `<div class="panel sorot"><h2>Alur singkat</h2><ol class="panduan">
      <li>Selesaikan tata letak novel di proyeknya (tahap <b>Layout</b> berstatus Selesai). Kado memakai hasil itu, lengkap dengan logo dan kolofon.</li>
      <li>Di bawah: pilih novel, jenis kado, nama penerima, lalu pilih satu kutipan dari rekomendasi.</li>
      <li>Klik <b>🎁 Buat kado (draf)</b>. Ulangi untuk penerima lain.</li>
      <li>Klik <b>🚀 Kirim semua draf</b>. Semua kado terkirim sekaligus ke <b>${esc(halKado)}</b> (memakai token GitHub dari menu Website).</li>
      <li>Buka <b>Undangan</b> di daftar kado, lalu kirim gambar dan pesannya lewat WA atau DM.</li></ol></div>`;
    return `<h1>Kotak Kado</h1><p class="kecil">Kado novel bernama penerima dari byLia, diterbitkan ${esc(S.set.profil.merek || 'LARAYA')}. Penerima membuka kotak berpita, membaca surat dari Lia, lalu membaca di browser dengan pita pembatas, bisa unduh EPUB/PDF, dan membagikan story.</p>
      ${langkah}${panelBuat(daftar, p, t)}${panelDaftar(semua, draf, halKado)}`;
  };

  function panelBuat(daftar, p, t) {
    if (!daftar.length) return '<div class="panel"><h2>Buat kado</h2><p class="kosong">Belum ada novel yang tata letaknya Selesai. Buka proyek novel → tab Layout, buat PDF, lalu tandai tahap Layout Selesai.</p></div>';
    const B = buku(p); const bab = KD.daftarBab(B); const data = KD.data(p);
    const n = bab.length; t.dari = Math.min(Math.max(0, +t.dari || 0), n - 1); t.sampai = Math.min(Math.max(t.dari, +t.sampai || 0), n - 1);
    const cicip = t.jenis === 'cicip';
    const a = cicip ? t.dari : 0; const z = cicip ? t.sampai : n - 1;
    const kenaTanda = cicip ? bab.slice(a, z + 1).filter((x) => data.tanda[x.i]) : [];
    const opsiBab = bab.map((x) => ({ v: x.i, t: x.label + (x.judul && x.judul !== x.label ? ': ' + x.judul : '') }));
    const kunciRek = [p.id, a, z, JSON.stringify(data.tanda), B.bab.length].join('|');
    if (t.rek_kunci !== kunciRek) { t.rek = KD.rekomendasiKutipan(B, a, z, data.tanda); t.rek_kunci = kunciRek; if (t.kutipan !== 'sendiri') t.kutipan = t.rek.length ? '0' : 'sendiri'; }
    const kw = t.warna || KD.kunciWarna(p);
    const opsiWarna = [{ v: '', t: `Otomatis dari genre (${KD.WARNA[KD.kunciWarna(p)].label})` }].concat(Object.entries(KD.WARNA).map(([k, w]) => ({ v: k, t: w.label })));
    const gplay = p.metadata && p.metadata.url_gplay;
    const tandaBaris = bab.map((x) => `<tr${x.i >= a && x.i <= z ? ' style="background:rgba(201,162,39,.08)"' : ''}><td>${esc(x.label)}</td><td>${esc(x.judul && x.judul !== x.label ? x.judul : '')}</td><td><select data-kado-tanda="${x.i}"><option value="">—</option><option value="titik_balik"${data.tanda[x.i] === 'titik_balik' ? ' selected' : ''}>Titik balik</option><option value="akhir"${data.tanda[x.i] === 'akhir' ? ' selected' : ''}>Bagian akhir</option></select></td></tr>`).join('');
    const rek = (t.rek || []).map((q, i) => `<label class="cek"><input type="radio" name="kado-kutipan" data-ikat="tmp:kado.kutipan" data-render="1" value="${i}"${t.kutipan === String(i) ? ' checked' : ''}><span>“${esc(q.teks)}” <span class="kecil">${esc(q.bab)}</span></span></label>`).join('');
    return `<div class="panel"><h2>Buat kado</h2>
      <div class="grid2"><div>
        ${U.f.pilih('Novel', 'tmp:kado.proyek', p.id, daftar.map((x) => ({ v: x.id, t: x.judul || '(tanpa judul)' })), RENDER)}
        ${U.f.pilih('Jenis kado', 'tmp:kado.jenis', t.jenis, [{ v: 'cicip', t: 'Cicip: beberapa bab sebelum rilis' }, { v: 'utuh', t: 'Utuh: novel lengkap (teman dekat)' }], RENDER)}
        ${cicip ? `<div class="baris">${U.f.pilih('Dari', 'tmp:kado.dari', t.dari, opsiBab, RENDER)}${U.f.pilih('Sampai', 'tmp:kado.sampai', t.sampai, opsiBab.filter((x) => x.v >= t.dari), RENDER)}</div>
          <p class="kecil">Kado ini berisi <b>${esc(KD.teksRentang(bab, a, z))}</b> dari ${bab.filter((x) => x.no).length} bab.</p>
          ${kenaTanda.length ? `<p class="kuning">⚠ Rentang ini memuat bab yang Bapak tandai: ${kenaTanda.map((x) => `${esc(x.label)} (${data.tanda[x.i] === 'akhir' ? 'bagian akhir' : 'titik balik'})`).join(', ')}. Pembaca bisa terkena bocoran cerita.</p>` : ''}` : '<p class="kecil">Semua bab, halaman depan, dan halaman belakang ikut. Cocok untuk teman yang Bapak kenal baik.</p>'}
        ${U.f.teks('Nama penerima', 'tmp:kado.untuk', t.untuk, { atr: { placeholder: 'mis. Alya' } })}
        ${U.f.teks('Dari', 'tmp:kado.pengirim', t.pengirim)}
        ${U.f.area('Surat dari Lia', 'tmp:kado.pesan', t.pesan, { baris: 4, ket: 'satu baris = satu kalimat yang muncul pelan-pelan' })}
        ${U.f.pilih('Warna kado', 'tmp:kado.warna', t.warna, opsiWarna, RENDER)}
        <div class="baris">${U.f.cek('Sertakan EPUB', 'tmp:kado.epub', t.epub)}${U.f.cek('Sertakan PDF', 'tmp:kado.pdf', t.pdf)}</div>
        <p class="kecil">EPUB dan PDF memakai logo dan kolofon ${esc(S.set.profil.merek || 'LARAYA')}, dengan tanda "Kado untuk (nama)" di setiap halaman PDF.</p>
      </div><div>
        <h3>Kutipan untuk story</h3>
        <p class="kecil">Rekomendasi dari bab yang dikadokan, sebelum bab bertanda. Pilih satu; penerima melihatnya di story yang mereka bagikan.</p>
        ${rek || '<p class="kosong">Belum ada kalimat yang cocok. Tulis sendiri di bawah.</p>'}
        <label class="cek"><input type="radio" name="kado-kutipan" data-ikat="tmp:kado.kutipan" data-render="1" value="sendiri"${t.kutipan === 'sendiri' ? ' checked' : ''}><span>Tulis sendiri</span></label>
        ${t.kutipan === 'sendiri' ? U.f.area('Kutipan', 'tmp:kado.kutipan_sendiri', t.kutipan_sendiri, { baris: 2 }) : ''}
        ${cicip ? `<h3>Ajakan lanjut baca</h3>${U.f.teks('Tautan KaryaKarsa novel ini', `pr:${p.id}:kado.url_karyakarsa`, data.url_karyakarsa, { ket: 'kosongkan bila belum ada' })}<p class="kecil">${gplay ? 'Tautan Google Play Books dari metadata ikut ditampilkan.' : 'Tautan Google Play Books belum diisi di metadata. Bila keduanya kosong, penerima melihat "Lanjutannya segera".'}</p>` : ''}
        <details${kenaTanda.length ? ' open' : ''}><summary>Tandai bab titik balik / bagian akhir (${Object.keys(data.tanda).filter((k) => data.tanda[k]).length})</summary><p class="kecil">Dipakai untuk peringatan bocoran dan agar kutipan tidak diambil dari bab ini.</p><table class="tabel">${tandaBaris}</table></details>
      </div></div>
      <div class="baris" style="align-items:center;margin-top:10px"><button class="emas" data-aksi="kado-buat">🎁 Buat kado (draf)</button><span class="kecil">Warna: ${esc(KD.WARNA[kw].label)}. Kado tersimpan sebagai draf sampai Bapak klik Kirim.</span></div>
    </div>`;
  }

  function panelDaftar(semua, draf, halKado) {
    const baris = semua.map((x) => `<tr><td><b>${esc(x.untuk)}</b><br><span class="kecil">dari ${esc(x.dari)}</span></td><td>${esc(x._p.judul || '')}<br><span class="kecil">${x.jenis === 'cicip' ? 'Cicip · ' + esc(x.rentang) : 'Utuh'}${x.pdf ? ' · PDF' : ''}${x.epub ? ' · EPUB' : ''}</span></td><td><code>${esc(x.kode)}</code></td>
      <td>${x.status === 'terkirim' ? `<span class="badge b-selesai">Terkirim</span><br><span class="kecil">${esc(PB.tanggalID ? PB.tanggalID(String(x.dikirim).slice(0, 10)) : String(x.dikirim).slice(0, 10))}</span>` : '<span class="badge b-peringatan">Draf</span>'}</td>
      <td><button class="kecil" data-aksi="kado-undangan" data-p="${x._p.id}" data-id="${x.id}">Undangan</button> ${x.status === 'draf' ? `<button class="kecil" data-aksi="kado-hapus" data-p="${x._p.id}" data-id="${x.id}">Hapus draf</button>` : `<button class="kecil" data-aksi="kado-tarik" data-p="${x._p.id}" data-id="${x.id}">Tarik</button>`}</td></tr>`).join('');
    return `<div class="panel"><div class="baris" style="align-items:center"><h2 style="flex:1">Daftar kado</h2><button class="utama" data-aksi="kado-kirim">${draf.length ? `🚀 Kirim ${draf.length} draf ke ${esc(halKado)}` : `🔄 Perbarui halaman ${esc(halKado)}`}</button></div>
      <p class="kecil">Kirim memakai token GitHub yang sudah disimpan di menu Website. Halaman pembuka kado ikut terkirim, dan tetap ada saat Bapak menerbitkan ulang website. "Tarik" menghapus berkas kado itu dari website, jadi kodenya tidak bisa dibuka lagi.</p>
      ${semua.length ? `<table class="tabel"><tr><th>Penerima</th><th>Kado</th><th>Kode</th><th>Status</th><th></th></tr>${baris}</table>` : '<p class="kosong">Belum ada kado.</p>'}</div>`;
  }

  // tanda bab (titik balik / akhir)
  document.addEventListener('change', async (e) => {
    const el = e.target; if (!el.dataset || el.dataset.kadoTanda == null) return;
    const p = S.proyek.find((x) => x.id === st().proyek); if (!p) return;
    const d = KD.data(p); if (el.value) d.tanda[el.dataset.kadoTanda] = el.value; else delete d.tanda[el.dataset.kadoTanda];
    await U.simpanProyek(p); U.renderTetap();
  });
  // isian kado yang menggambar ulang halaman tidak melompat ke atas
  document.addEventListener('change', (e) => {
    const el = e.target; if (el.dataset && String(el.dataset.ikat || '').startsWith('tmp:kado.')) U._jagaGulir = true;
  }, true);
  // pesan bawaan ikut jenis kado bila belum diubah
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el.dataset || el.dataset.ikat !== 'tmp:kado.jenis') return;
    const t = st(); if (!t.pesan || t.pesan === PESAN.cicip || t.pesan === PESAN.utuh) t.pesan = PESAN[el.value] || PESAN.cicip;
  }, true);

  AKSI['kado-buat'] = async () => {
    const t = st(); const p = S.proyek.find((x) => x.id === t.proyek); if (!p) return;
    const untuk = String(t.untuk || '').trim(); if (!untuk) { U.toast('Isi nama penerima dulu.', 'peringatan'); return; }
    if (!t.pdf && !t.epub && !U.konfirmasi('Kado tanpa EPUB dan PDF: penerima hanya bisa membaca di browser. Lanjutkan?')) return;
    const kutipan = t.kutipan === 'sendiri' ? String(t.kutipan_sendiri || '').trim() : ((t.rek || [])[+t.kutipan] || {}).teks || '';
    const kutipanBab = t.kutipan === 'sendiri' ? '' : ((t.rek || [])[+t.kutipan] || {}).bab || '';
    const d = KD.data(p);
    const o = { jenis: t.jenis, dari: +t.dari, sampai: +t.sampai, untuk, pengirim: String(t.pengirim || 'byLia').trim() || 'byLia', pesan: t.pesan, warna: t.warna, kutipan, kutipanBab, pdf: !!t.pdf, epub: !!t.epub, karyakarsa: String(d.url_karyakarsa || '').trim(), gplay: (p.metadata && p.metadata.url_gplay) || '' };
    const x = await U.sibuk('Membuat kado…', () => KD.buat(S, p, o, (m) => { const el = document.querySelector('.memuat'); if (el) el.textContent = m; }));
    if (!x) return;
    t.untuk = ''; U.toast(`Kado untuk ${x.untuk} dibuat (draf). Kode: ${x.kode}`, 'ok'); U.renderTetap();
  };

  const cari = (el) => { const p = S.proyek.find((y) => y.id === el.dataset.p); const x = p && KD.data(p).daftar.find((y) => y.id === el.dataset.id); return { p, x }; };
  AKSI['kado-hapus'] = async (el) => {
    const { p, x } = cari(el); if (!x || x.status !== 'draf') return;
    if (!U.konfirmasi(`Hapus draf kado untuk ${x.untuk}?`)) return;
    await KD.hapusDraf(x); const d = KD.data(p); d.daftar = d.daftar.filter((y) => y.id !== x.id); await U.simpanProyek(p, true); U.renderTetap();
  };
  AKSI['kado-undangan'] = async (el) => {
    const { p, x } = cari(el); if (!x) return;
    const b = await U.sibuk('Membuat undangan…', () => KD.undangan(S, p, x)); if (!b) return;
    const url = URL.createObjectURL(b); S.tmp.kado_undangan = { blob: b, nama: PB.namaBerkas(`Undangan kado ${x.untuk}`) + '.png', teks: KD.teksPesan(S, p, x) };
    U.modal(`Undangan untuk ${x.untuk}`, `${x.status === 'draf' ? '<p class="kuning">Kado ini masih draf. Kirim dulu ke website sebelum undangan dibagikan, supaya kodenya bisa dibuka.</p>' : ''}
      <div class="grid2"><div><img src="${url}" alt="Undangan" style="width:100%;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.15)"></div>
      <div><label>Pesan WA / DM<textarea rows="9" readonly id="kado-teks">${esc(S.tmp.kado_undangan.teks)}</textarea></label>
      <div class="aksi"><button class="utama" data-aksi="kado-undangan-salin">Salin pesan</button><button data-aksi="kado-undangan-unduh">⬇ Gambar undangan</button><button data-aksi="kado-undangan-tautan" data-url="${esc(KD.tautanKado(S.set, x.kode))}">Salin tautan</button></div>
      <p class="kecil">Kode ${esc(x.kode)} hanya untuk ${esc(x.untuk)}. Siapa pun yang tahu kodenya bisa membuka kado ini.</p></div></div>`, { lebar: true });
  };
  AKSI['kado-undangan-salin'] = () => U.salinTeks(S.tmp.kado_undangan.teks);
  AKSI['kado-undangan-unduh'] = () => U.unduh(S.tmp.kado_undangan.blob, S.tmp.kado_undangan.nama);
  AKSI['kado-undangan-tautan'] = (el) => U.salinTeks(el.dataset.url);

  // kirim semua draf: satu commit, tanpa menghapus berkas lain
  AKSI['kado-kirim'] = async () => {
    const draf = KD.semua(S).filter((x) => x.status === 'draf');
    const HW = root.PBHalWeb; const akses = await HW.ambilToken(); if (!akses) return;
    const files = await U.sibuk('Menyiapkan berkas…', async () => {
      const f = await KD.berkasSitus(S.set);
      for (const x of draf) {
        const isi = await KD.idb(x.sid); if (!isi) throw new Error(`Berkas kado untuk ${x.untuk} tidak ada di browser ini. Hapus draf itu lalu buat ulang.`);
        f['kado/k/' + x.sid + '.bin'] = { blob: new Blob([isi]) };
        for (const j of ['pdf', 'epub']) if (x[j]) { const u = await KD.idb(x.sid + '-' + j); if (!u) throw new Error(`Berkas ${j.toUpperCase()} kado untuk ${x.untuk} hilang. Hapus draf itu lalu buat ulang.`); f['kado/k/' + x.sid + '-' + j + '.bin'] = { blob: new Blob([u]) }; }
      }
      return f;
    }); if (!files) return;
    const r = await U.sibuk('Membandingkan dengan repo…', () => GH.rencana({ repo: akses.repo, cabang: akses.cabang, token: akses.token, files, progres: (m) => { const el = document.querySelector('.memuat'); if (el) el.textContent = m; } })); if (!r) return;
    r.hapus = []; // Kotak Kado tidak pernah menghapus berkas website lain
    const ukuran = r.ubah.concat(r.baru).reduce((a, x) => a + x.ukuran, 0);
    S.tmp.kado_kirim = { r, token: akses.token, ids: draf.map((x) => [x._p.id, x.id]) };
    if (!draf.length) {
      if (!r.ubah.length && !r.baru.length) { U.toast('Halaman kado di website sudah versi terbaru.', 'ok'); S.tmp.kado_kirim = null; return; }
      U.modal('Perbarui halaman kado', `<p>Halaman pembuka kado di <b>${esc(akses.repo)}</b> akan diperbarui ke versi dashboard ini: ${r.baru.length} berkas baru, ${r.ubah.length} diperbarui. Kado yang sudah terkirim tetap bisa dibuka dengan kode yang sama.</p>
        <div class="aksi"><button class="emas" data-aksi="kado-kirim-jalan">Perbarui sekarang</button><button data-aksi="tutup-modal">Batal</button></div>`);
      return;
    }
    U.modal('Kirim kado ke website', `<p>${draf.length} kado (${draf.map((x) => esc(x.untuk)).join(', ')}) akan dikirim ke <b>${esc(akses.repo)}</b>: ${r.baru.length} berkas baru, ${r.ubah.length} diperbarui, ukuran ${(ukuran / 1048576).toFixed(1).replace('.', ',')} MB. Tidak ada berkas website yang dihapus.</p>
      <p class="kecil">Berkas kado terenkripsi; nama penerima tidak terbaca di repo. Kado bisa dibuka 1–3 menit setelah terkirim.</p>
      <div class="aksi"><button class="emas" data-aksi="kado-kirim-jalan">Kirim sekarang</button><button data-aksi="tutup-modal">Batal</button></div>`);
  };
  AKSI['kado-kirim-jalan'] = async () => {
    const k = S.tmp && S.tmp.kado_kirim; if (!k) return; U.tutupModal();
    const n = k.ids.length;
    const h = k.r.ubah.length || k.r.baru.length ? await U.sibuk('Mengunggah kado…', () => GH.jalankan(k.r, { token: k.token, pesan: n ? `Kotak Kado: ${n} kado baru` : 'Kotak Kado: perbarui halaman kado', progres: (m) => { const el = document.querySelector('.memuat'); if (el) el.textContent = m; } })) : { sha: '' };
    S.tmp.kado_kirim = null; if (!h) return;
    const kini = new Date().toISOString(); const disimpan = new Set();
    for (const [pid, id] of k.ids) { const p = S.proyek.find((y) => y.id === pid); const x = p && KD.data(p).daftar.find((y) => y.id === id); if (x) { x.status = 'terkirim'; x.dikirim = kini; disimpan.add(p); } }
    for (const p of disimpan) await U.simpanProyek(p, true);
    U.toast(n ? `${n} kado terkirim. Bisa dibuka 1–3 menit lagi. Bagikan lewat tombol Undangan.` : 'Halaman kado diperbarui. Versi baru aktif 1–3 menit lagi.', 'ok'); U.renderTetap();
  };
  AKSI['kado-tarik'] = async (el) => {
    const { p, x } = cari(el); if (!x) return;
    if (!U.konfirmasi(`Tarik kado untuk ${x.untuk}? Berkasnya dihapus dari website dan kode ${x.kode} tidak bisa dibuka lagi. Posisi baca di perangkat penerima ikut tidak berguna.`)) return;
    const akses = await root.PBHalWeb.ambilToken(); if (!akses) return;
    const r = await U.sibuk('Membaca repo…', () => GH.rencana({ repo: akses.repo, cabang: akses.cabang, token: akses.token, files: {} })); if (!r) return;
    r.hapus = KD.jalurKado(x).filter((j) => r.ada[j]);
    if (r.hapus.length) { const h = await U.sibuk('Menarik kado…', () => GH.jalankan(r, { token: akses.token, pesan: 'Kotak Kado: tarik 1 kado' })); if (!h) return; }
    await KD.hapusDraf(x); const d = KD.data(p); d.daftar = d.daftar.filter((y) => y.id !== x.id); await U.simpanProyek(p, true);
    U.toast('Kado ditarik.', 'ok'); U.renderTetap();
  };
})(window);
