/* ==========================================================================
   PUBLISHER STUDIO MRK: KERANGKA ANTARMUKA
   Status aplikasi, rute (hash), pengikatan formulir, modal, toast, unduhan.
   Halaman didaftarkan di PBHal; aksi tombol di PBAksi; unggahan di PBUnggah.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const Store = root.PBStore;
  const S = { proyek: [], penulis: [], keu: [], hki: [], set: {}, rute: { hal: 'beranda' } };
  const U = {}; const HAL = {}; const AKSI = {}; const UNGGAH = {};
  root.PBS = S; root.PBU = U; root.PBHal = HAL; root.PBAksi = AKSI; root.PBUnggah = UNGGAH;

  U.esc = PB.esc;
  const KUNCI_SET = ['profil', 'lini', 'harga', 'pajak', 'royalti', 'perjanjian', 'teks_pola', 'checklist', 'kamus', 'nomor', 'tenggat', 'cadangan_terakhir', 'masa_lisensi', 'web', 'kabar', 'impor_form', 'layanan', 'flyer'];
  U.muat = async () => {
    await Store.buka();
    S.proyek = (await Store.semua('proyek')).map(PB.migrasi);
    S.penulis = await Store.semua('penulis'); S.keu = await Store.semua('keu'); S.hki = await Store.semua('hki');
    // v1.15: tanda tangan penulis tidak lagi disimpan (penulis menandatangani SPKK sendiri) → hapus yang pernah diunggah
    for (const o of S.penulis) if (o.ttd) { delete o.ttd; await Store.simpanItem('penulis', o); }
    for (const k of KUNCI_SET) S.set[k] = await Store.ambil(k, null);
    if (!S.set.profil) S.set.profil = PB.profilBawaan(); else S.set.profil = Object.assign(PB.profilBawaan(), S.set.profil);
    if (!S.set.lini) S.set.lini = PB.salin(D.LINI_BAWAAN);
    // v1.6: ukuran huruf dasar 10 pt untuk isi, bagian depan, dan daftar isi
    if (S.set.lini.some((l) => !l._v16)) { S.set.lini.forEach((l) => { if (!l._v16 && Number(l.ukuran_isi) === 10.5) l.ukuran_isi = 10; l._v16 = true; }); await Store.simpan('lini', S.set.lini); }
    if (!S.set.harga) S.set.harga = { items: PB.salin(D.HARGA_BAWAAN), riwayat: [] };
    D.HARGA_BAWAAN.forEach((h) => { if (!S.set.harga.items.some((x) => x.id === h.id)) S.set.harga.items.push(PB.salin(h)); });
    S.set.harga.items.forEach((x) => { if (D.NAMA_HARGA_LAMA[x.id] && x.nama === D.NAMA_HARGA_LAMA[x.id]) x.nama = D.HARGA_BAWAAN.find((h) => h.id === x.id).nama; });
    S.set.web = Object.assign(PB.salin(D.WEB_BAWAAN), { tema: 'klasik', warna: null }, S.set.web || {});
    if (S.set.web.tentang === D.TENTANG_LAMA) S.set.web.tentang = D.WEB_BAWAAN.tentang;
    // v1.4: jawaban FAQ Google Scholar bawaan diperbarui; penamaan "Google Play Books" diseragamkan di teks milik pengguna
    (S.set.web.faq || []).forEach((f) => { if (Array.isArray(f) && f[1] === D.FAQ_SCHOLAR_LAMA) f[1] = D.WEB_BAWAAN.faq.find((x) => /Scholar/.test(x[0]))[1]; });
    const gpBooks = (v) => (typeof v === 'string' ? v.replace(/Google Play Buku/g, 'Google Play Books').replace(/Google Play Book(?!s)/g, 'Google Play Books') : Array.isArray(v) ? v.map(gpBooks) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, gpBooks(x)])) : v);
    S.set.web = gpBooks(S.set.web); if (typeof S.set.perjanjian === 'string') S.set.perjanjian = gpBooks(S.set.perjanjian); if (S.set.teks_pola) S.set.teks_pola = gpBooks(S.set.teks_pola);
    S.set.web.template_drive = Object.assign({ akademik: '', book_chapter: '', novel: '', folder: '' }, S.set.web.template_drive || {});
    S.set.kabar = S.set.kabar || []; S.set.impor_form = S.set.impor_form || [];
    // v1.14: Flyer (dua flyer layanan Akademik & Fiksi sebagai isi awal)
    if (root.PBFlyer && root.PBFlyer.siapkan(S.set)) await Store.simpan('flyer', S.set.flyer);
    // v1.11: Layanan Penerbitan (laman harga di website), tiap layanan tertaut ke satu baris Daftar harga
    if (root.PBLayanan) { const lama = JSON.stringify(S.set.layanan || null); S.set.layanan = root.PBLayanan.siapkan(S.set.layanan); if (JSON.stringify(S.set.layanan) !== lama) await Store.simpan('layanan', S.set.layanan); if (root.PBLayanan.sinkronHarga(S.set)) await Store.simpan('harga', S.set.harga); }
    S.set.pajak = Object.assign({}, D.PAJAK_BAWAAN, S.set.pajak || {}); S.set.royalti = Object.assign({}, D.ROYALTI_BAWAAN, S.set.royalti || {});
    if (!S.set.checklist) S.set.checklist = PB.salin(D.CHECKLIST);
    // v1.17: teks bawaan checklist perjanjian mengikuti dokumen gabungan (teks yang sudah diubah sendiri tidak disentuh)
    Object.values(S.set.checklist).forEach((d) => (d || []).forEach((x) => { if (x.id === 'perjanjian' && x.teks === 'Perjanjian penerbitan sudah ditandatangani kedua pihak.') x.teks = 'Perjanjian dan Persetujuan Penerbitan sudah ditandatangani penerbit dan semua penulis.'; }));
    S.set.kamus = S.set.kamus || []; S.set.nomor = S.set.nomor || {}; S.set.tenggat = Object.assign({}, D.TENGGAT, S.set.tenggat || {}); S.set.masa_lisensi = S.set.masa_lisensi || 5;
    S.set.teks_pola = Object.assign({}, D.TEKS_POLA, S.set.teks_pola || {});
  };
  U.simpanSet = async (k) => { await Store.simpan(k, S.set[k]); };
  const tunda = {};
  U.simpan = (kol, o, segera) => { const k = kol + o.id; clearTimeout(tunda[k]); const jalan = () => Store.simpanItem(kol, o).catch((e) => U.toast('Gagal menyimpan: ' + e.message, 'galat')); if (segera) return jalan(); tunda[k] = setTimeout(jalan, 350); return Promise.resolve(); };
  // v1.19: begitu ISBN siap diajukan/diajukan, alamat halaman buku disimpan (dikunci) sebelum proyek disimpan
  U.simpanProyek = (p, segera) => { if (PB.slugTerkunci(p)) PB.kunciSlug(p); return U.simpan('proyek', p, segera); };
  U.kamus = () => Object.fromEntries(S.penulis.map((x) => [x.id, x]));
  U.proyek = (id) => S.proyek.find((x) => x.id === id);
  U.ctx = (p) => ({ lini: root.PBTata.lini(p, S.set), profil: S.set.profil, kamus: U.kamus(), set: S.set });
  U.lini = (id) => S.set.lini.find((l) => l.id === id) || S.set.lini[0];
  U.nomor = async (jenis, tanggal) => { const r = PB.nomorBerikut(S.set.nomor, jenis, S.set.profil, tanggal); S.set.nomor[r.kunci] = r.n; await U.simpanSet('nomor'); return r.nomor; };

  // ---------------- tampilan umum ----------------
  U.toast = (t, jenis) => { const el = document.createElement('div'); el.className = 'toast ' + (jenis || ''); el.textContent = t; document.getElementById('toasts').appendChild(el); setTimeout(() => el.classList.add('hilang'), jenis === 'galat' ? 6500 : 3500); setTimeout(() => el.remove(), jenis === 'galat' ? 7200 : 4200); };
  U.sibuk = async (teks, fn) => { const el = document.createElement('div'); el.className = 'memuat'; el.textContent = teks || 'Memproses…'; document.body.appendChild(el); await new Promise((r) => setTimeout(r, 30)); try { return await fn(); } catch (e) { console.error(e); U.toast((e && e.message) || String(e), 'galat'); return null; } finally { el.remove(); } };
  U.unduh = (blob, nama) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); };
  U.buka = (blob) => { const url = URL.createObjectURL(blob); const w = window.open(url, '_blank'); if (!w) U.toast('Peramban memblokir jendela baru. Izinkan pop-up, atau gunakan tombol Unduh.', 'peringatan'); setTimeout(() => URL.revokeObjectURL(url), 120000); };
  U.salinTeks = async (t) => { try { await navigator.clipboard.writeText(t); U.toast('Disalin.', 'ok'); } catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); U.toast('Disalin.', 'ok'); } };
  U.bacaBerkasData = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
  U.bacaTeks = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f); });
  // foto tanda tangan di kertas: latar terang dibuat transparan, tinta digelapkan, lalu dipotong rapat
  U.hapusLatar = (dataUrl, maks) => new Promise((res) => { const i = new Image(); i.onload = () => {
    const s = Math.min(1, (maks || 900) / Math.max(i.width, i.height)); const w = Math.max(1, Math.round(i.width * s)), h = Math.max(1, Math.round(i.height * s)); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(i, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h); const t = d.data; let sum = 0; for (let k = 0; k < t.length; k += 4) sum += (t[k] + t[k + 1] + t[k + 2]) / 3; const latar = sum / (t.length / 4); const ambang = Math.min(200, latar - 40);
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let k = 0, n = 0; k < t.length; k += 4, n++) { const l = (t[k] + t[k + 1] + t[k + 2]) / 3; const a = t[k + 3] / 255; const op = a * Math.max(0, Math.min(1, (ambang + 30 - l) / 60)); if (op > 0.05) { const px = n % w, py = (n / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; } t[k] = Math.round(t[k] * 0.55); t[k + 1] = Math.round(t[k + 1] * 0.55); t[k + 2] = Math.round(t[k + 2] * 0.55); t[k + 3] = Math.round(op * 255); }
    x.putImageData(d, 0, 0); if (x1 <= x0 || y1 <= y0) return res(c.toDataURL('image/png')); const m = 6; const o = document.createElement('canvas'); o.width = x1 - x0 + 2 * m; o.height = y1 - y0 + 2 * m; o.getContext('2d').drawImage(c, x0 - m, y0 - m, o.width, o.height, 0, 0, o.width, o.height); res(o.toDataURL('image/png'));
  }; i.onerror = () => res(dataUrl); i.src = dataUrl; });
  U.gambarKecil = (dataUrl, maks, kualitas) => new Promise((res) => { const i = new Image(); i.onload = () => { const svg = /^data:image\/svg/.test(dataUrl); const iw = i.width || 1000, ih = i.height || 1000; const s = svg ? maks / Math.max(iw, ih) : Math.min(1, maks / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = Math.round((i.width || 1000) * s); c.height = Math.round((i.height || 1000) * s); const ctx = c.getContext('2d'); ctx.drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL((svg || /png/.test(dataUrl.slice(0, 30))) && !kualitas ? 'image/png' : 'image/jpeg', kualitas || 0.9)); }; i.onerror = () => res(dataUrl); i.src = dataUrl; });

  U.modal = (judul, isi, opsi) => {
    U.tutupModal(); const el = document.createElement('div'); el.className = 'modal-latar'; el.id = 'modal';
    el.innerHTML = `<div class="modal ${opsi && opsi.lebar ? 'lebar' : ''}"><div class="modal-kepala"><h2>${U.esc(judul)}</h2><button class="kecil" data-aksi="tutup-modal">Tutup</button></div><div id="modal-isi">${isi}</div></div>`;
    el.addEventListener('mousedown', (e) => { if (e.target === el) U.tutupModal(); }); document.body.appendChild(el);
    const f = el.querySelector('input,select,textarea'); if (f) f.focus();
  };
  U.tutupModal = () => { const m = document.getElementById('modal'); if (m) m.remove(); };
  AKSI['tutup-modal'] = () => U.tutupModal();
  U.konfirmasi = (t) => window.confirm(t);

  // ---------------- elemen formulir terikat ----------------
  // data-ikat="pp:metadata.sinopsis" (proyek aktif) | "set:profil.merek" | "pn:<id>:nama" | "pr:<id proyek>:promosi.label"
  U.padaUbah = U.padaUbah || [];
  const ambilJalur = (o, jalur) => jalur.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  const aturJalur = (o, jalur, v) => { const k = jalur.split('.'); let a = o; for (let i = 0; i < k.length - 1; i++) { if (a[k[i]] == null || typeof a[k[i]] !== 'object') a[k[i]] = {}; a = a[k[i]]; } a[k[k.length - 1]] = v; };
  U.ambilJalur = ambilJalur; U.aturJalur = aturJalur;
  const atr = (o) => Object.entries(o || {}).map(([k, v]) => (v === true ? ` ${k}` : v === false || v == null ? '' : ` ${k}="${U.esc(v)}"`)).join('');
  U.f = {
    teks: (label, ikat, nilai, o) => `<label>${label}${o && o.ket ? ` <span class="kecil">${o.ket}</span>` : ''}<input type="${(o && o.tipe) || 'text'}" data-ikat="${ikat}" value="${U.esc(nilai == null ? '' : nilai)}"${atr(o && o.atr)}${o && o.tipeData ? ` data-tipe="${o.tipeData}"` : ''}${o && o.render ? ' data-render="1"' : ''}></label>`,
    angka: (label, ikat, nilai, o) => U.f.teks(label, ikat, nilai, Object.assign({ tipe: 'number', tipeData: 'angka' }, o || {})),
    tanggal: (label, ikat, nilai, o) => U.f.teks(label, ikat, nilai, Object.assign({ tipe: 'date' }, o || {})),
    area: (label, ikat, nilai, o) => `<label>${label}${o && o.ket ? ` <span class="kecil">${o.ket}</span>` : ''}<textarea data-ikat="${ikat}" rows="${(o && o.baris) || 4}"${o && o.tipeData ? ` data-tipe="${o.tipeData}"` : ''}${o && o.kode ? ' class="kode"' : ''}${o && o.render ? ' data-render="1"' : ''}>${U.esc(nilai == null ? '' : nilai)}</textarea></label>`,
    pilih: (label, ikat, nilai, opsi, o) => `<label>${label}${o && o.ket ? ` <span class="kecil">${o.ket}</span>` : ''}<select data-ikat="${ikat}"${o && o.render !== false ? ' data-render="1"' : ''}${o && o.tipeData ? ` data-tipe="${o.tipeData}"` : ''}>${opsi.map((x) => `<option value="${U.esc(x.v)}"${String(x.v) === String(nilai) ? ' selected' : ''}>${U.esc(x.t)}</option>`).join('')}</select></label>`,
    cek: (label, ikat, nilai, o) => `<label class="cek"><input type="checkbox" data-ikat="${ikat}" data-tipe="bool"${nilai ? ' checked' : ''}${o && o.render ? ' data-render="1"' : ''}><span>${label}${o && o.ket ? `<br><span class="kecil">${o.ket}</span>` : ''}</span></label>`,
    warna: (label, ikat, nilai) => `<label>${label}<input type="color" data-ikat="${ikat}" value="${U.esc(nilai || '#000000')}" data-render="1"></label>`
  };
  const targetIkat = (spek) => {
    const [jenis, a, b] = spek.split(':');
    if (jenis === 'pp') return { obj: S.pk, jalur: a, simpan: () => U.simpanProyek(S.pk) };
    if (jenis === 'set') { const k = a.split('.')[0]; return { obj: S.set, jalur: a, simpan: () => U.simpanSet(k) }; }
    if (jenis === 'pr') { const o = S.proyek.find((x) => x.id === a); return { obj: o, jalur: b, simpan: () => U.simpanProyek(o) }; }
    if (jenis === 'pn') { const o = S.penulis.find((x) => x.id === a); return { obj: o, jalur: b, simpan: () => U.simpan('penulis', o) }; }
    if (jenis === 'keu') { const o = S.keu.find((x) => x.id === a); return { obj: o, jalur: b, simpan: () => U.simpan('keu', o) }; }
    if (jenis === 'hki') { const t = root.PBHki && root.PBHki.target(a); return t ? { obj: t.obj, jalur: b, simpan: t.simpan } : null; }
    if (jenis === 'tmp') return { obj: S.tmp || (S.tmp = {}), jalur: a, simpan: () => {} };
    return null;
  };
  const nilaiDari = (el) => {
    const t = el.dataset.tipe;
    if (t === 'bool') return el.checked;
    if (t === 'angka') return el.value === '' ? '' : Number(el.value);
    if (t === 'daftar') return el.value.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
    if (t === 'baris') return el.value.split('\n').map((x) => x.trim()).filter(Boolean);
    return el.value;
  };
  const tanganiUbah = async (e) => {
    const el = e.target;
    if (el.matches('input[type=file][data-unggah]')) { const fn = UNGGAH[el.dataset.unggah]; const f = el.files && el.files[0]; if (fn && f) await fn(f, el); el.value = ''; return; }
    if (!el.dataset || !el.dataset.ikat) return;
    const t = targetIkat(el.dataset.ikat); if (!t || !t.obj) return;
    const lama = ambilJalur(t.obj, t.jalur); const baru = nilaiDari(el);
    aturJalur(t.obj, t.jalur, baru); await t.simpan();
    if (S.set.profil && el.dataset.ikat.startsWith('set:profil.') && S.set.profil.data_contoh && !el.dataset.ikat.endsWith('data_contoh')) { S.set.profil.data_contoh = false; U.simpanSet('profil'); }
    // pendengar perubahan kolom (mis. tautan Google Play → tanya tanggal tayang dan perbarui website otomatis)
    for (const f of U.padaUbah) { try { await f(el.dataset.ikat, lama, baru); } catch (err) { console.error(err); } }
    if (el.dataset.render || e.type === 'change' && el.dataset.renderUbah) U.render();
  };

  // ---------------- rute & navigasi ----------------
  U.NAV = [['beranda', 'Beranda'], ['proyek', 'Proyek'], ['penulis', 'Penulis'], ['bisnis', 'Bisnis'], ['hki', 'HKI'], ['laporan', 'Laporan'], ['website', 'Website'], ['promosi', 'Promosi'], ['flyer', 'Flyer'], ['kado', 'Kotak Kado'], ['pengaturan', 'Pengaturan'], ['cadangan', 'Cadangan'], ['panduan', 'Panduan']];
  U.ke = (hash) => { if (location.hash === hash) U.render(); else location.hash = hash; };
  const bacaRute = () => { const h = (location.hash || '#/beranda').replace(/^#\/?/, '').split('/'); S.rute = { hal: h[0] || 'beranda', id: h[1] ? decodeURIComponent(h[1]) : '', tab: h[2] || '' }; };
  U.render = async () => {
    bacaRute(); const main = document.getElementById('main');
    document.getElementById('nav').innerHTML = U.NAV.map(([k, n]) => `<button class="navbtn${S.rute.hal === k ? ' aktif' : ''}" data-aksi="nav" data-ke="#/${k}">${n}</button>`).join('') + (root.PB_GERBANG_KELUAR ? '<button class="navbtn" data-aksi="kunci" title="Kunci dashboard">Kunci</button>' : '');
    const lg = document.getElementById('logo-kecil'); if (lg) lg.innerHTML = (S.set.profil.ikon || S.set.profil.logo) ? `<img src="${S.set.profil.ikon || S.set.profil.logo}" alt="">` : 'P';
    const fn = HAL[S.rute.hal] || HAL.beranda;
    const y = window.scrollY; const fokus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.ikat : null;
    try { const html = await fn(S.rute); main.innerHTML = html; if (HAL[S.rute.hal + '_setelah']) await HAL[S.rute.hal + '_setelah'](S.rute); } catch (e) { console.error(e); main.innerHTML = `<div class="panel bahaya"><h2>Terjadi kesalahan</h2><pre>${U.esc(e && e.stack || e)}</pre></div>`; }
    if (U._jagaGulir) { window.scrollTo(0, y); U._jagaGulir = false; }
    if (fokus) { const f = main.querySelector(`[data-ikat="${CSS.escape(fokus)}"]`); if (f && f.type !== 'checkbox') f.focus(); }
  };
  U.renderTetap = () => { U._jagaGulir = true; return U.render(); };
  AKSI.nav = (el) => U.ke(el.dataset.ke);
  AKSI.kunci = () => { if (U.konfirmasi('Kunci dashboard? Kata sandi diminta lagi saat dibuka.')) root.PB_GERBANG_KELUAR(); };

  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-aksi]'); if (!el) return;
    const fn = AKSI[el.dataset.aksi]; if (!fn) return; e.preventDefault();
    try { await fn(el, e); } catch (err) { console.error(err); U.toast(err.message || String(err), 'galat'); }
  });
  document.addEventListener('change', tanganiUbah);
  document.addEventListener('input', (e) => { const el = e.target; if (el.dataset && el.dataset.ikat && (el.tagName === 'TEXTAREA' || ['text', 'number', 'email', 'url', 'tel'].includes(el.type)) && !el.dataset.render) { const t = targetIkat(el.dataset.ikat); if (t && t.obj) { aturJalur(t.obj, t.jalur, nilaiDari(el)); t.simpan(); } } });
  document.addEventListener('submit', async (e) => { const f = e.target.closest('form[data-kirim]'); if (!f) return; e.preventDefault(); const fn = AKSI[f.dataset.kirim]; if (fn) { try { await fn(f, e); } catch (err) { console.error(err); U.toast(err.message || String(err), 'galat'); } } });
  U.dataForm = (f) => { const o = {}; new FormData(f).forEach((v, k) => { if (o[k] !== undefined) { if (!Array.isArray(o[k])) o[k] = [o[k]]; o[k].push(v); } else o[k] = v; }); f.querySelectorAll('input[type=checkbox][name]').forEach((c) => { if (!c.value || c.value === 'on') o[c.name] = c.checked; }); return o; };

  // ---------------- komponen kecil ----------------
  U.badgeTahap = (st) => `<span class="badge b-${st || 'belum'}">${D.STATUS_TAHAP[st || 'belum']}</span>`;
  U.opsiPenulis = (terpilih, kosong) => (kosong ? `<option value="">${kosong}</option>` : '') + S.penulis.slice().sort((a, b) => a.nama.localeCompare(b.nama)).map((o) => `<option value="${o.id}"${(Array.isArray(terpilih) ? terpilih.includes(o.id) : terpilih === o.id) ? ' selected' : ''}>${U.esc(PB.namaLengkap(o))}</option>`).join('');
  U.opsiProyek = (terpilih, kosong) => (kosong ? `<option value="">${kosong}</option>` : '') + S.proyek.slice().sort((a, b) => (b.dibuat || '').localeCompare(a.dibuat || '')).map((p) => `<option value="${p.id}"${terpilih === p.id ? ' selected' : ''}>${U.esc(p.judul || '(tanpa judul)')}</option>`).join('');
  U.tombolFormat = (aksi, data, label) => { const d = Object.entries(data || {}).map(([k, v]) => ` data-${k}="${U.esc(v)}"`).join(''); return `<span class="baris" style="display:inline-flex;gap:4px;flex:0 0 auto">${label ? `<span style="flex:0 0 auto;min-width:0">${label}</span>` : ''}${['dok', 'dok-penerbit', 'inv-unduh'].includes(aksi) ? `<button class="kecil" data-aksi="${aksi}"${d} data-format="pratinjau" title="Pratinjau & atur tanda tangan/stempel">👁</button>` : ''}<button class="kecil" data-aksi="${aksi}"${d} data-format="pdf">PDF</button><button class="kecil" data-aksi="${aksi}"${d} data-format="docx">DOCX</button></span>`; };
  U.batang = (nilai, maks, kelas) => `<div class="batang ${kelas || ''}"><i style="width:${Math.max(0, Math.min(100, maks ? nilai / maks * 100 : 0)).toFixed(1)}%"></i></div>`;

  // ---------------- mulai ----------------
  U.mulai = async () => {
    await (root.PB_GERBANG || Promise.resolve(true));
    await U.muat();
    document.getElementById('versi-app').textContent = ' · v' + D.VERSI;
    window.addEventListener('hashchange', () => U.render());
    await U.render();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(U.mulai, 0)); else setTimeout(U.mulai, 0);
})(window);
