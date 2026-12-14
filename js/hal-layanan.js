/* ==========================================================================
   PUBLISHER STUDIO MRK: MENU LAYANAN PENERBITAN (Website → Layanan Penerbitan)
   Tambah, ubah, urutkan, dan hapus layanan; tombol Tampil/Sembunyi per layanan;
   promo awal (Program Perintis); pratinjau cepat laman <website>/layanan/.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const S = root.PBS; const U = root.PBU; const AKSI = root.PBAksi; const L = root.PBLayanan; const W = root.PBWeb;
  const esc = U.esc; const rp = (v) => PB.rupiah(v);
  const HLY = {}; root.PBHalLayanan = HLY;
  const ly = () => S.set.layanan;
  const buka = () => { S.tmp = S.tmp || {}; return S.tmp.ly_buka || (S.tmp.ly_buka = {}); };
  const simpanSemua = async () => { L.sinkronHarga(S.set); await U.simpanSet('layanan'); await U.simpanSet('harga'); };
  const saklar = (ikat, nilai, teksNyala, teksMati) => `<label class="saklar"><input type="checkbox" data-ikat="${ikat}" data-tipe="bool" data-render="1"${nilai ? ' checked' : ''}><i></i><span>${nilai ? teksNyala : teksMati}</span></label>`;

  HLY.panel = () => {
    const o = ly(); const t = L.tampil(S.set); const st = L.statusPromo(o.promo); const pr = S.set.profil; const dom = PB.domain(pr) && !/contoh\.id$/.test(PB.domain(pr)) ? PB.domain(pr) : '';
    const promoTeks = st.tampil ? `<span class="hijau">Tampil di website: hemat ${esc(st.persen)}%${st.kuota ? `, tersisa ${st.sisa} dari ${st.kuota} kuota` : ''}${st.akhir ? `, berakhir ${PB.tanggalID(o.promo.sampai)} (${st.hari <= 1 ? 'hari ini' : st.hari + ' hari lagi'})` : ''}.</span>` : `<span class="kuning">Tidak tampil: ${esc(st.alasan)}.</span>`;
    const ikutPromo = o.items.filter((x) => x.promo !== false && x.aktif && Number(x.harga) > 0);
    const daftar = o.items.map((it, i) => {
      const isbn = L.adaIsbn(L.teksItem(it)); const tampil = it.aktif && !isbn && String(it.nama || '').trim(); const terbuka = buka()[it.id];
      return `<div class="panel ly-kartu${tampil ? '' : ' ly-mati'}" data-ly="${esc(it.id)}">
        <div class="ly-kepala">${saklar(`set:layanan.items.${i}.aktif`, it.aktif, 'Tampil di website', 'Disembunyikan')}
          <div class="ly-judul"><b>${esc(it.nama || '(tanpa nama)')}</b>${it.unggulan ? ` <span class="badge b-proses">${esc(it.label || 'Unggulan')}</span>` : ''}<div class="kecil">${esc(L.namaLini(it.lini))} · mulai dari ${rp(it.harga)}${it.satuan ? ' / ' + esc(it.satuan) : ''}${st.tampil && it.promo !== false && Number(it.harga) > 0 ? ` · ${esc(o.promo.nama || 'promo')}: ${rp(L.hargaPromo(it.harga, o.promo))}` : ''}</div></div>
          <span class="ly-tombol"><button class="kecil" data-aksi="layanan-geser" data-i="${i}" data-arah="-1"${i ? '' : ' disabled'} title="Naikkan">↑</button><button class="kecil" data-aksi="layanan-geser" data-i="${i}" data-arah="1"${i < o.items.length - 1 ? '' : ' disabled'} title="Turunkan">↓</button><button class="kecil bahaya" data-aksi="layanan-hapus" data-i="${i}">Hapus</button></span></div>
        ${isbn ? '<p class="merah kecil"><b>Teks layanan ini menyebut ISBN, jadi tidak ditampilkan di website.</b> Peraturan Perpusnas 11/2025 Pasal 5 ayat (2) huruf a melarang website penerbit menawarkan jasa atau fasilitas pencantuman ISBN. Hapus kata itu dari nama, ringkasan, manfaat, atau alur.</p>' : ''}
        <details data-ly-buka="${esc(it.id)}"${terbuka ? ' open' : ''}><summary class="kecil"><b>Ubah isi layanan</b></summary>
          <div class="grid4">${U.f.teks('Nama layanan', `set:layanan.items.${i}.nama`, it.nama)}${U.f.angka('Harga mulai dari (Rp)', `set:layanan.items.${i}.harga`, it.harga)}${U.f.teks('Satuan', `set:layanan.items.${i}.satuan`, it.satuan, { ket: 'judul, bab, …' })}${U.f.pilih('Lini', `set:layanan.items.${i}.lini`, it.lini || '', [{ v: '', t: 'Umum' }, { v: 'novel', t: 'Novel' }, { v: 'akademik', t: 'Akademik' }])}</div>
          ${U.f.area('Ringkasan (satu atau dua kalimat)', `set:layanan.items.${i}.ringkas`, it.ringkas, { baris: 2 })}
          <div class="grid2">${U.f.area('Manfaat', `set:layanan.items.${i}.manfaat`, (it.manfaat || []).join('\n'), { tipeData: 'baris', baris: 5, ket: '3–5 poin singkat, satu per baris' })}${U.f.area('Detail dan alur kerja', `set:layanan.items.${i}.alur`, (it.alur || []).join('\n'), { tipeData: 'baris', baris: 5, ket: 'satu langkah per baris; tampil saat kartu dibuka' })}</div>
          <div class="grid3">${U.f.cek('Tandai sebagai unggulan', `set:layanan.items.${i}.unggulan`, it.unggulan, { render: true, ket: 'kartu berwarna navy dengan pita emas' })}${it.unggulan ? U.f.teks('Teks pita unggulan', `set:layanan.items.${i}.label`, it.label, { ket: 'mis. Rekomendasi, Favorit' }) : '<span></span>'}${U.f.cek(`Ikut ${esc(o.promo.nama || 'promo')}`, `set:layanan.items.${i}.promo`, it.promo !== false, { render: true })}</div>
          ${U.f.cek('Tampilkan tautan ke call for chapter yang sedang dibuka', `set:layanan.items.${i}.cfc`, !!it.cfc)}
          <p class="kecil">Tulisan {website} dan {merek} diganti otomatis dengan domain dan nama penerbit. Harga ini juga dipakai di Bisnis → Daftar harga untuk invoice.</p>
        </details></div>`;
    }).join('');
    return `<div class="panel sorot"><div class="ly-kepala">${saklar('set:layanan.tampil', o.tampil, 'Laman tampil di website', 'Laman dimatikan')}<div class="ly-judul"><h2 style="margin:0">Laman Layanan Penerbitan</h2><div class="kecil">${dom ? `Alamat: <code>${esc(dom)}/layanan/</code> · ` : ''}${t.items.length} dari ${o.items.length} layanan tampil${t.ditolak.length ? ` · <span class="merah">${t.ditolak.length} tidak bisa tampil</span>` : ''}</div></div></div>
        <p class="kecil">Laman ini hanya berisi informasi. Tombol <b>Hubungi Kami</b> di bawah setiap layanan membuka WhatsApp ${pr.wa || pr.telepon ? `(${esc(pr.wa || pr.telepon)})` : '<span class="kuning">(nomor WhatsApp belum diisi di Pengaturan → Profil)</span>'} dengan pesan yang sudah menyebut nama paketnya. Tidak ada keranjang, formulir bayar, atau nomor rekening di website. Jangan memakai kata ISBN di laman ini.</p>
        <div class="aksi"><button class="utama" data-aksi="layanan-pratinjau"${t.laman ? '' : ' disabled'}>Pratinjau laman</button>${root.PBHalWeb && root.PBHalWeb.adaToken() ? `<button class="emas" data-aksi="web-terbit">🚀 Terbitkan website${dom ? ' ke ' + esc(dom) : ''}</button>` : '<button data-aksi="nav" data-ke="#/website/ekspor">Simpan token GitHub dulu (tab Ekspor & unggah)</button>'}${dom && t.laman ? `<button class="kecil" data-aksi="salin-teks" data-teks="https://${esc(dom)}/layanan/">Salin tautan laman</button>` : ''}</div>
        <p class="kecil">Perubahan di sini baru terlihat di website setelah Anda menekan <b>Terbitkan website</b>. GitHub Pages biasanya memperbarui situs 1–3 menit setelahnya.</p></div>
      <div class="panel"><div class="ly-kepala">${saklar('set:layanan.promo.aktif', o.promo.aktif, 'Promo aktif', 'Promo mati')}<div class="ly-judul"><h2 style="margin:0">${esc(o.promo.nama || 'Promo')}</h2><div class="kecil">${promoTeks}</div></div></div>
        <div class="grid4">${U.f.teks('Nama promo', 'set:layanan.promo.nama', o.promo.nama)}${U.f.angka('Diskon (%)', 'set:layanan.promo.persen', o.promo.persen, { render: true })}${U.f.tanggal('Berlaku sampai', 'set:layanan.promo.sampai', o.promo.sampai, { render: true, ket: 'akhir hari, WITA' })}${U.f.pilih('Pembulatan harga promo', 'set:layanan.promo.bulat', String(o.promo.bulat || 0), [{ v: '0', t: 'Tidak dibulatkan' }, { v: '100', t: 'Ratusan, ke bawah' }, { v: '1000', t: 'Ribuan, ke bawah' }], { tipeData: 'angka' })}</div>
        <div class="grid4">${U.f.angka('Kuota penulis', 'set:layanan.promo.kuota', o.promo.kuota, { render: true, ket: 'kosong = tanpa batas' })}<div><label>Kuota terpakai</label><div class="baris" style="align-items:center"><button class="kecil" data-aksi="promo-kuota" data-d="-1">−1</button><b style="flex:0 0 auto;font-size:1.3rem;min-width:2ch;text-align:center">${Number(o.promo.terpakai) || 0}</b><button class="kecil" data-aksi="promo-kuota" data-d="1">+1</button></div></div><div style="grid-column:span 2">${U.f.teks('Kalimat promo di laman', 'set:layanan.promo.teks', o.promo.teks, { ket: '{persen} {kuota} {sisa} {sampai} {merek} diganti otomatis' })}</div></div>
        <p class="kecil">Tambah 1 pada <b>Kuota terpakai</b> setiap ada penulis yang membayar dengan harga promo, lalu terbitkan ulang website agar sisa kuota di laman ikut berubah. Promo hilang otomatis dari laman setelah tanggal berakhir (dicek di browser pengunjung), saat kuota penuh, atau saat dimatikan. Untuk invoice, isi kolom Diskon sebesar selisihnya.</p>
        ${ikutPromo.length ? `<table class="tabel"><tr><th>Layanan</th><th class="kanan">Harga biasa</th><th class="kanan">Harga promo</th><th class="kanan">Selisih (diskon invoice)</th></tr>${ikutPromo.map((x) => { const hp = L.hargaPromo(x.harga, o.promo); return `<tr><td>${esc(x.nama)}</td><td class="kanan">${rp(x.harga)}</td><td class="kanan"><b>${rp(hp)}</b></td><td class="kanan">${rp(Number(x.harga) - hp)}</td></tr>`; }).join('')}</table>` : ''}</div>
      <h2>Daftar layanan</h2><p class="kecil">Urutan di sini sama dengan urutan kartu di website. Layanan yang disembunyikan tetap tersimpan dan tetap bisa dipakai di invoice.</p>
      ${daftar}<div class="aksi"><button class="emas" data-aksi="layanan-tambah">+ Tambah layanan</button></div>
      <details class="panel"><summary><b>Teks laman</b></summary>
        ${U.f.area('Pengantar (di bawah judul)', 'set:layanan.pengantar', o.pengantar, { baris: 3 })}${U.f.area('Cara memulai (satu langkah per baris)', 'set:layanan.langkah', (o.langkah || []).join('\n'), { tipeData: 'baris', baris: 3 })}${U.f.area('Catatan kecil di bawah kartu', 'set:layanan.catatan', o.catatan, { baris: 2 })}
        <button class="kecil" data-aksi="layanan-teks-bawaan">Kembalikan teks bawaan</button></details>`;
  };

  // simpan keadaan buka/tutup kartu agar tidak menutup saat digambar ulang
  document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.dataset && d.dataset.lyBuka) buka()[d.dataset.lyBuka] = d.open; }, true);
  // ubahan nama/harga/satuan/lini ikut ke Daftar harga (invoice)
  document.addEventListener('change', async (e) => { const el = e.target; const k = el && el.dataset && el.dataset.ikat; if (!k || !/^set:layanan\.items\.\d+\.(nama|harga|satuan|lini)$/.test(k)) return; if (L.sinkronHarga(S.set)) await U.simpanSet('harga'); if (/\.(nama|harga)$/.test(k)) U.renderTetap(); });

  AKSI['layanan-tambah'] = async () => { const it = L.itemBaru({ aktif: false }); ly().items.push(it); buka()[it.id] = true; await simpanSemua(); U.toast('Layanan baru ditambahkan dalam keadaan disembunyikan. Isi datanya, lalu nyalakan "Tampil di website".', 'ok'); U.renderTetap(); };
  AKSI['layanan-geser'] = async (el) => { const a = ly().items; const i = +el.dataset.i; const j = i + Number(el.dataset.arah); if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; await U.simpanSet('layanan'); U.renderTetap(); };
  AKSI['layanan-hapus'] = async (el) => {
    const a = ly().items; const it = a[+el.dataset.i]; if (!it) return;
    if (!U.konfirmasi(`Hapus layanan "${it.nama}"? Baris harganya di Daftar harga ikut dihapus. Invoice yang sudah dibuat tidak berubah.\n\nBila hanya ingin menyembunyikannya dari website, matikan tombol "Tampil di website".`)) return;
    a.splice(+el.dataset.i, 1); const hg = S.set.harga; if (hg) hg.items = hg.items.filter((x) => x.id !== L.idHarga(it)); await U.simpanSet('layanan'); await U.simpanSet('harga'); U.toast('Layanan dihapus.', 'ok'); U.renderTetap();
  };
  AKSI['promo-kuota'] = async (el) => { const p = ly().promo; p.terpakai = Math.max(0, (Number(p.terpakai) || 0) + Number(el.dataset.d)); await U.simpanSet('layanan'); U.renderTetap(); };
  AKSI['layanan-teks-bawaan'] = async () => { if (!U.konfirmasi('Kembalikan pengantar, cara memulai, dan catatan ke teks bawaan? Daftar layanan dan promo tidak berubah.')) return; const b = L.siapkan(null); ['pengantar', 'langkah', 'catatan'].forEach((k) => { ly()[k] = b[k]; }); await U.simpanSet('layanan'); U.renderTetap(); };
  // pratinjau cepat: hanya laman layanan (tanpa membangun sampul dan halaman buku)
  AKSI['layanan-pratinjau'] = () => {
    const C = W.konteks(S); const cfc = S.proyek.filter(PB.cfcTerbuka); const html = W.halLayanan(C, cfc); if (!html) { U.toast('Laman belum bisa dibuat: nyalakan laman dan minimal satu layanan.', 'peringatan'); return; }
    const files = { 'layanan/index.html': { teks: html }, 'assets/gaya.css': { teks: W.css(C.tema) }, 'assets/situs.js': { teks: W.js() } }; if (C.profil.logo) files['assets/logo.png'] = { data: C.profil.logo };
    S.tmp = S.tmp || {}; S.tmp.web_hasil = { files };
    U.modal('Pratinjau laman Layanan Penerbitan', `<div class="baris" style="align-items:center"><button class="kecil" data-aksi="web-lebar" data-w="390">Ponsel</button><button class="kecil" data-aksi="web-lebar" data-w="100%">Desktop</button><span class="kecil">Tombol Hubungi Kami membuka WhatsApp di tab baru. Tautan ke halaman lain hanya ada di pratinjau website lengkap (tab Ekspor & unggah).</span></div><div style="display:flex;justify-content:center;background:#e9e6df;border-radius:8px;padding:8px;margin-top:8px"><iframe id="web-iframe" title="Pratinjau" style="width:100%;height:72vh;border:0;background:#fff;border-radius:6px"></iframe></div>`, { lebar: true });
    document.querySelector('#modal .modal').style.maxWidth = '1300px'; root.PBHalWeb.bukaHal('layanan/index.html');
  };
})(window);
