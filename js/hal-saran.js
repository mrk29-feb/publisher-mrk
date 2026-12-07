/* ==========================================================================
   PUBLISHER STUDIO MRK: TOMBOL SARAN (sinopsis, artwork, promosi)
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const S = root.PBS; const U = root.PBU; const AKSI = root.PBAksi; const R = root.PBSaran; const esc = U.esc;
  const HS = {}; root.PBHalSaran = HS;
  const konteks = (p) => R.konteks(p, S.set, U.kamus());
  const tanpaNaskah = '<p class="peringatan">Naskah belum diunggah, jadi saran belum bisa dibuat dari isi buku. Unggah naskah di tab Naskah terlebih dahulu.</p>';

  // tombol yang disisipkan di tab
  HS.tombol = (jenis) => `<div class="aksi"><button class="kecil" data-aksi="saran-${jenis}">Saran dari naskah</button><button class="kecil" data-aksi="saran-gemini" data-jenis="${jenis}">Prompt Gemini</button></div>`;

  // ---------- sinopsis ----------
  AKSI['saran-sinopsis'] = () => {
    const p = S.pk; const K = konteks(p); const d = R.sinopsis(K); S.tmp = S.tmp || {}; S.tmp.draf_sinopsis = d;
    U.modal('Draf sinopsis dari naskah', K.ada_naskah ? `<p class="kecil">Disusun otomatis dari judul bab, kata pengantar, dan awal bab pertama (tanpa AI). Sunting sebelum dipakai.</p><textarea id="draf-sinopsis" rows="9">${esc(d)}</textarea><p class="kecil">Kata kunci terdeteksi: ${esc(K.kata_kunci.slice(0, 8).join(', '))}</p><div class="aksi"><button class="utama" data-aksi="saran-sinopsis-pakai">Pakai sebagai sinopsis</button><button data-aksi="saran-gemini" data-jenis="sinopsis">Lebih baik dengan Gemini →</button></div>` : tanpaNaskah, { lebar: true });
  };
  AKSI['saran-sinopsis-pakai'] = async () => { const t = (document.getElementById('draf-sinopsis') || document.getElementById('hasil-gemini') || {}).value || ''; if (!t.trim()) return U.toast('Teks kosong.', 'peringatan'); if (S.pk.metadata.sinopsis && !U.konfirmasi('Ganti sinopsis yang sudah ada?')) return; S.pk.metadata.sinopsis = t.trim(); await U.simpanProyek(S.pk, true); U.tutupModal(); U.toast('Sinopsis disimpan. Sampul belakang ikut memakai sinopsis ini bila teks belakang kosong.', 'ok'); U.renderTetap(); };

  // ---------- artwork ----------
  AKSI['saran-artwork'] = () => {
    const p = S.pk; const K = konteks(p); const lini = U.lini(p.lini); const k = R.artwork(K, lini); S.tmp = S.tmp || {}; S.tmp.konsep = k;
    U.modal('Saran konsep artwork', `${K.ada_naskah ? '' : tanpaNaskah}<p class="kecil">Berdasarkan ${esc(k[0].dasar)}. Pilih satu untuk mengisi kolom prompt dan palet, lalu klik "Buat prompt".</p>
      <div class="grid3">${k.map((x, i) => `<div class="panel"><h3>${esc(x.nama)}</h3><p>${esc(x.motif || x.adegan)}</p>${x.suasana ? `<p class="kecil">Suasana: ${esc(x.suasana)}</p>` : ''}${x.gaya ? `<p class="kecil">Gaya: ${esc(x.gaya)}</p>` : ''}<div class="baris" style="gap:4px">${x.palet.map((w) => `<span title="${w}" style="display:inline-block;width:34px;height:34px;border-radius:6px;background:${w};border:1px solid #0002"></span>`).join('')}</div><p class="kecil">${esc(x.warna)}</p><button class="utama kecil" data-aksi="saran-artwork-pakai" data-i="${i}">Pakai konsep ini</button></div>`).join('')}</div>
      <div class="aksi"><button data-aksi="saran-gemini" data-jenis="artwork">Minta konsep dari Gemini →</button></div>`, { lebar: true });
  };
  AKSI['saran-artwork-pakai'] = async (el) => {
    const p = S.pk; const x = S.tmp.konsep[+el.dataset.i]; const po = p.sampul.prompt_opsi || (p.sampul.prompt_opsi = {});
    if (x.adegan) { po.adegan = x.adegan; po.suasana = x.suasana; } else { po.motif_kustom = x.motif; if (x.gaya) po.gaya_art = x.gaya; }
    p.sampul.palet = x.palet.slice(); p.sampul.palet_nama = x.warna; p.sampul.palet_ke = 0; await U.simpanProyek(p, true); U.tutupModal(); U.toast('Konsep dan palet dipasang. Klik "Buat prompt".', 'ok'); U.renderTetap();
  };

  // ---------- promosi ----------
  AKSI['saran-promosi'] = () => {
    const p = S.pk; const K = konteks(p); const kut = R.kutipan(K); const poin = R.poin(K); S.tmp = S.tmp || {}; S.tmp.saran_promo = { kut, poin };
    U.modal('Saran materi promosi dari naskah', !K.ada_naskah ? tanpaNaskah : `<p class="kecil">Dipilih otomatis dari naskah (tanpa AI). Centang yang ingin dipakai.</p>
      <h3>Kandidat kutipan</h3>${kut.length ? kut.map((t, i) => `<label class="cek" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-saran-kut="${i}"${i < 2 ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('') : '<p class="kosong">Tidak ada kalimat yang cocok.</p>'}
      ${!K.novel ? `<h3>Kandidat poin "untuk siapa buku ini"</h3>${poin.map((t, i) => `<label class="cek" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-saran-poin="${i}"${i < 3 ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('') || '<p class="kosong">-</p>'}` : ''}
      <p class="kecil">Tagar yang disarankan: ${esc(K.kata_kunci.slice(0, 6).map((k) => '#' + k.replace(/\s+/g, '')).join(' '))}</p>
      <div class="aksi"><button class="utama" data-aksi="saran-promosi-pakai">Tambahkan yang dicentang</button><button data-aksi="saran-gemini" data-jenis="promosi">Lebih baik dengan Gemini →</button></div>`, { lebar: true });
  };
  AKSI['saran-promosi-pakai'] = async () => {
    const p = S.pk; const s = S.tmp.saran_promo; const kut = [...document.querySelectorAll('[data-saran-kut]:checked')].map((e) => s.kut[+e.dataset.saranKut]); const poin = [...document.querySelectorAll('[data-saran-poin]:checked')].map((e) => s.poin[+e.dataset.saranPoin]);
    const lama = String(p.promosi.kutipan_teks || '').trim(); p.promosi.kutipan_teks = [lama, ...kut].filter(Boolean).join('\n\n');
    p.promosi.poin = (p.promosi.poin || []).concat(poin.filter((x) => !(p.promosi.poin || []).includes(x)));
    await U.simpanProyek(p, true); U.tutupModal(); U.toast(`${kut.length} kutipan dan ${poin.length} poin ditambahkan.`, 'ok'); U.renderTetap();
  };

  // ---------- prompt Gemini ----------
  AKSI['saran-gemini'] = (el) => {
    const p = S.pk; const jenis = el.dataset.jenis; const K = konteks(p); const pr = R.prompt(jenis, K);
    const judul = { sinopsis: 'sinopsis', artwork: 'konsep artwork', promosi: 'materi promosi' }[jenis];
    U.modal(`Prompt Gemini: ${judul}`, `<p class="kecil">Salin prompt ini ke Gemini. Prompt sudah memuat daftar bab, kata kunci, dan cuplikan naskah${K.ada_naskah ? '' : ' (naskah belum diunggah, jadi konteksnya terbatas)'}.</p><pre style="max-height:300px;overflow:auto">${esc(pr)}</pre><div class="aksi"><button class="utama" data-aksi="salin-teks" data-teks="${esc(pr)}">Salin prompt</button><a class="tombol" href="https://gemini.google.com/app" target="_blank" rel="noopener">Buka Gemini</a></div>
      ${jenis === 'sinopsis' ? `<h3>Tempel hasil pilihan Anda</h3><textarea id="hasil-gemini" rows="7" placeholder="Tempel satu versi sinopsis dari Gemini di sini"></textarea><div class="aksi"><button class="utama" data-aksi="saran-sinopsis-pakai">Simpan sebagai sinopsis</button></div>` : jenis === 'artwork' ? '<p class="kecil">Setelah memilih konsep dari Gemini, tulis motifnya di kolom "Motif tulis sendiri" (atau "Adegan/simbol utama" untuk novel) dan atur palet, lalu klik "Buat prompt".</p>' : '<p class="kecil">Tempel kutipan dan poin pilihan Anda ke kolom di tab Promosi.</p>'}`, { lebar: true });
  };
  if (!AKSI['salin-teks']) AKSI['salin-teks'] = (el) => U.salinTeks(el.dataset.teks);
})(window);
