/* ==========================================================================
   PUBLISHER STUDIO MRK: HALAMAN WEBSITE, PROMOSI, CALL FOR CHAPTER,
   IMPOR GOOGLE FORM
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const S = root.PBS; const U = root.PBU; const HAL = root.PBHal; const AKSI = root.PBAksi; const UNGGAH = root.PBUnggah;
  const W = root.PBWeb; const PR = root.PBPromo; const SP = root.PBSampul; const esc = U.esc;
  const HW = {}; root.PBHalWeb = HW;
  const salinTombol = (teks, label) => `<button class="kecil" data-aksi="salin-teks" data-teks="${esc(teks)}">${label || 'Salin'}</button>`;
  if (!AKSI['salin-teks']) AKSI['salin-teks'] = (el) => U.salinTeks(el.dataset.teks);

  // ======================================================================
  // teks centang persetujuan dan ketentuan ringkas (Pengaturan → Teks dokumen), dipakai formulir call for chapter
  const teksForm = (k, pr) => PB.isi((S.set.teks_pola && S.set.teks_pola[k]) || (root.PB_DATA.TEKS_POLA || {})[k] || '', { penerbit: pr.merek || pr.nama_pt || 'penerbit', masa: S.set.masa_lisensi || 5 });
  // CSV (Google Form → Google Sheet → unduh .csv)
  // ======================================================================
  U.uraiCsv = (t) => {
    t = String(t || '').replace(/^﻿/, ''); const pertama = t.split('\n')[0] || ''; const pem = [',', ';', '\t'].map((s) => [s, pertama.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = []; let cur = ''; let q = false;
    for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === pem) { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((x) => x.trim())) rows.push(row.map((x) => x.trim())); row = []; } else cur += ch; }
    row.push(cur); if (row.some((x) => x.trim())) rows.push(row.map((x) => x.trim())); return rows;
  };
  const KOLOM = {
    naskah: root.PBFormulir.KOLOM_NASKAH, // v1.22: js/formulir.js
    cfc: [
      { k: 'waktu', n: 'Stempel waktu', re: /stempel|timestamp|waktu/i },
      { k: 'nama', n: 'Nama penulis utama', re: /nama/i, kecuali: /institusi|instansi|kampus|universitas|buku|judul|anggota|tim|lain|bank/i, wajib: 1 },
      { k: 'anggota', n: 'Penulis lain (opsional)', re: /anggota|tim|penulis lain|co-?author|penulis kedua/i },
      { k: 'afiliasi', n: 'Institusi/afiliasi', re: /institusi|afiliasi|instansi|universitas|kampus|asal/i },
      { k: 'email', n: 'Email', re: /e-?mail|surel/i },
      { k: 'wa', n: 'WhatsApp', re: /whats|\bwa\b|hp|telepon|ponsel|nomor/i },
      { k: 'subtema', n: 'Subtema', re: /subtema|sub-tema|topik|tema/i, kecuali: /judul/i },
      { k: 'judul', n: 'Judul bab (kosong = nama subtema/bab)', re: /judul\s*bab|judul\s*naskah|judul\s*tulisan|judul/i, kecuali: /buku/i },
      { k: 'abstrak', n: 'Abstrak', re: /abstrak|abstract|ringkasan/i },
      { k: 'berkas', n: 'Tautan berkas', re: /unggah|upload|berkas|file|naskah/i, kecuali: /judul/i }
    ]
  };
  const tebakKolom = (kepala, mode) => { const pakai = new Set(); const out = {}; KOLOM[mode].forEach((f) => { const i = kepala.findIndex((h, j) => !pakai.has(j) && f.re.test(h) && !(f.kecuali && f.kecuali.test(h))); if (i >= 0) { out[f.k] = i; pakai.add(i); } else out[f.k] = ''; }); return out; };
  // stempel waktu dinormalkan (angka-angkanya diurutkan) agar CSV Spreadsheet (format lokal) dan tarikan Apps Script dikenali sama
  const normWaktu = (w) => { const a = String(w || '').match(/\d+/g); return a ? a.map(Number).sort((x, y) => x - y).join('.') : ''; };
  const kunciBaris = (r, m) => [normWaktu(r[m.waktu]), r[m.email], r[m.judul], r[m.nama]].map((x) => String(x || '').trim().toLowerCase()).join('|');
  const normKunci = (k) => { const i = k.indexOf(':', k.indexOf(':') + 1); if (i < 0) return k; const rest = k.slice(i + 1).split('|'); rest[0] = normWaktu(rest[0]); return k.slice(0, i + 1) + rest.join('|'); };
  const setSudah = () => new Set((S.set.impor_form || []).map(normKunci));
  // pena: nama pena (lini fiksi) → nama penulis = nama pena, nama sesuai KTP = nama lengkap dari formulir
  const cariPenulis = (nama, data, pena) => {
    const u = U.uraiNama(nama); const email = String((data || {}).email || '').trim().toLowerCase(); const sama = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase() && !!String(a || '').trim();
    const up = pena ? U.uraiNama(pena) : null;
    return S.penulis.find((x) => (email && (x.email || '').toLowerCase() === email)) || S.penulis.find((x) => (up && sama(x.nama, up.nama)) || sama(x.nama, u.nama) || sama(x.nama_ktp, u.nama)) || null;
  };
  const cariAtauBuatPenulis = async (nama, data, pena) => {
    const u = U.uraiNama(nama); if (!u.nama) return null; data = data || {};
    let o = cariPenulis(nama, data, pena);
    if (!o) {
      const isi = { afiliasi: data.afiliasi || '', email: data.email || '', wa: data.wa || '', nidn: data.nidn || '' };
      o = pena ? PB.penulisBaru(Object.assign({ nama: U.uraiNama(pena).nama || pena, gelar_depan: '', gelar_belakang: '', nama_ktp: u.nama }, isi)) : PB.penulisBaru(Object.assign(u, isi)); S.penulis.push(o);
    } else { ['afiliasi', 'email', 'wa', 'nidn'].forEach((k) => { if (!o[k] && data[k]) o[k] = data[k]; }); if (!pena) { if (!o.gelar_depan && u.gelar_depan) o.gelar_depan = u.gelar_depan; if (!o.gelar_belakang && u.gelar_belakang) o.gelar_belakang = u.gelar_belakang; } else if (!o.nama_ktp && o.nama !== u.nama) o.nama_ktp = u.nama; }
    await U.simpan('penulis', o, true); return o;
  };
  HW.cariAtauBuatPenulis = cariAtauBuatPenulis; HW.tebakKolom = tebakKolom;
  const FM = root.PBFormulir;
  const namaBidang = (u) => (u.lini === 'novel' ? (D.GENRE_NOVEL.find((g) => g.id === u.genre) || {}).nama : (D.BIDANG.find((b) => b.id === u.bidang) || {}).nama) || '';
  // proyek yang dibuat dari baris formulir ini (kunci disimpan sejak v1.22; proyek lama dikenali dari stempel waktu, lalu judul)
  const proyekDariBaris = (kunci, u) => {
    let c = S.proyek.filter((p) => p.formulir && p.formulir.kunci && normKunci(p.formulir.kunci) === normKunci(kunci)); if (c.length === 1) return c[0];
    const w = normWaktu(u.waktu); if (w) { c = S.proyek.filter((p) => p.formulir && !p.formulir.kunci && normWaktu(p.formulir.waktu) === w); if (c.length === 1) return c[0]; if (c.length > 1) c = c.filter((p) => (p.judul || '').trim().toLowerCase() === u.judul.toLowerCase()); if (c.length === 1) return c[0]; }
    c = S.proyek.filter((p) => p.formulir && !p.formulir.kunci && (p.judul || '').trim().toLowerCase() === u.judul.toLowerCase()); return c.length === 1 ? c[0] : null;
  };
  const isiFormulir = (u, kunci) => ({ waktu: u.waktu, berkas: u.berkas, kunci, nama_pena: u.pena, halaman: u.halaman || '', bidang_teks: u.bidang_teks, genre_teks: u.genre_teks, pendamping: u.pendamping.slice(), isian: u.isian });
  // Lengkapi proyek lama dari barisnya: hanya mengisi yang kosong atau masih nilai bawaan impor lama; tidak mengubah suntingan.
  // rencana (tanpa efek) dipakai di pratinjau; lengkapiProyek menjalankannya.
  HW.rencanaLengkapi = (p, u) => {
    const kamus = U.kamus(); const r = { ubah: [] };
    const adaNama = (n) => { const un = U.uraiNama(n).nama.toLowerCase(); return (p.penulis || []).some((x) => { const o = kamus[x.penulis_id]; return o && [o.nama, o.nama_ktp].some((v) => String(v || '').trim().toLowerCase() === un); }); };
    r.pendamping = u.pendamping.filter((n) => !adaNama(n)); if (r.pendamping.length) r.ubah.push(`${r.pendamping.length} penulis pendamping (${r.pendamping.join('; ')})`);
    // impor sebelum v1.22 selalu memberi bidang "ekonomi" (akademik) atau genre "romansa" (fiksi)
    const lamaOtomatis = !(p.formulir || {}).bidang_dari;
    if (p.lini !== 'novel' && u.bidang && u.lini !== 'novel' && p.bidang !== u.bidang && p.bidang === 'ekonomi' && lamaOtomatis) { r.bidang = u.bidang; r.ubah.push(`bidang ilmu ${(D.BIDANG.find((b) => b.id === p.bidang) || {}).nama} → ${namaBidang(u)}`); }
    if (p.lini === 'novel' && u.genre && u.lini === 'novel' && p.genre !== u.genre && p.genre === 'romansa' && lamaOtomatis) { r.genre = u.genre; r.ubah.push(`genre ${(D.GENRE_NOVEL.find((g) => g.id === p.genre) || {}).nama} → ${namaBidang(u)}`); }
    if (!p.metadata.sinopsis && u.sinopsis) { r.sinopsis = 1; r.ubah.push('sinopsis'); }
    if (!p.metadata.pernyataan_ai_penulis && u.ai) { r.ai = 1; r.ubah.push('pernyataan AI penulis'); }
    if (!(p.formulir || {}).berkas && u.berkas) r.ubah.push('tautan berkas naskah di Google Drive');
    if (!(p.formulir || {}).isian && u.isian.length) r.ubah.push(`isian formulir lain (${u.isian.length} kolom)`);
    // NIDN penulis utama yang tersimpan mentah ("Nuptk : 326…") dirapikan bila belum disunting
    const utama = kamus[((p.penulis || []).find((x) => x.peran !== 'editor') || (p.penulis || [])[0] || {}).penulis_id];
    if (utama && u.data.nidn && (!utama.nidn || (utama.nidn === u.nidn_mentah && u.nidn_mentah !== u.data.nidn))) { r.utama = utama; r.ubah.push(`NIDN/NUPTK penulis utama ${u.data.nidn}`); }
    return r;
  };
  HW.lengkapiProyek = async (p, u, kunci) => {
    const r = HW.rencanaLengkapi(p, u); const peran = PB.bookChapter(p) ? 'editor' : (((p.penulis || []).find((x) => x.peran !== 'editor') || {}).peran || 'penulis');
    for (const n of r.pendamping) { const a = await cariAtauBuatPenulis(n, {}); if (a && !p.penulis.some((x) => x.penulis_id === a.id)) p.penulis.push({ penulis_id: a.id, peran, porsi: '' }); }
    if (r.bidang) p.bidang = r.bidang; if (r.genre) p.genre = r.genre; if (r.sinopsis) p.metadata.sinopsis = u.sinopsis; if (r.ai) p.metadata.pernyataan_ai_penulis = u.ai;
    if (r.utama) { r.utama.nidn = u.data.nidn; await U.simpan('penulis', r.utama, true); }
    const lama = p.formulir || {}; p.formulir = Object.assign(isiFormulir(u, kunci), { waktu: lama.waktu || u.waktu, berkas: lama.berkas || u.berkas, bidang_dari: 'formulir' });
    if (r.ubah.length) p.catatan.push({ tanggal: PB.hariIni(), teks: `Dilengkapi dari formulir: ${r.ubah.join('; ')}.` });
    await U.simpanProyek(p, true); return r.ubah;
  };
  // pasangan kolom dari pilihan di modal (atau tebakan)
  const petaDari = (d, mode) => { const m = {}; KOLOM[mode].forEach((k) => { m[k.k] = d[k.k] === '' || d[k.k] == null ? '' : +d[k.k]; }); return m; };
  const ringkasBaris = (u) => `<tr><td>${esc(u.judul)}</td><td>${esc(u.nama)}${u.pena ? `<div class="kecil">nama pena: ${esc(u.pena)}</div>` : ''}</td><td>${u.pendamping.length ? u.pendamping.map((n) => esc(n)).join('<br>') : '<span class="redup">—</span>'}</td><td>${esc(PB.jenis({ jenis: u.jenis }).nama)}<div class="kecil">${esc(namaBidang(u))}${u.bidang_cocok ? '' : (u.lini === 'novel' ? u.genre_teks : u.bidang_teks) ? ` <span class="kuning">("${esc(u.lini === 'novel' ? u.genre_teks : u.bidang_teks)}" tidak dikenali)</span>` : ' <span class="kuning">(ditebak dari judul)</span>'}</div></td></tr>`;
  HW.modalImpor = (mode, proyekId, rows) => {
    S.tmp = S.tmp || {}; S.tmp.impor = { mode, proyekId, rows }; const kepala = rows[0]; const m = tebakKolom(kepala, mode);
    const sudah = setSudah(); const kunciR = (r) => mode + ':' + (proyekId || '') + ':' + kunciBaris(r, m);
    const baruR = rows.slice(1).filter((r) => !sudah.has(kunciR(r))); const baru = baruR.length;
    const opsi = (sel) => `<option value="">—</option>` + kepala.map((x, i) => `<option value="${i}"${String(sel) === String(i) ? ' selected' : ''}>${esc(x.slice(0, 60))}</option>`).join('');
    let pratinjau = ''; S.tmp.impor_ada_lama = 0;
    if (mode === 'naskah') {
      const ub = baruR.map((r) => FM.uraiBaris(r, m, kepala)).filter((u) => u.nama && u.judul);
      if (ub.length) pratinjau += `<h3>Akan diimpor</h3><table class="tabel"><tr><th>Judul</th><th>Penulis</th><th>Penulis pendamping</th><th>Jenis · bidang/genre</th></tr>${ub.slice(0, 15).map(ringkasBaris).join('')}</table>${ub.length > 15 ? `<p class="kecil">… dan ${ub.length - 15} baris lain.</p>` : ''}`;
      // baris yang sudah pernah diimpor: tawarkan melengkapi proyeknya
      const lama = rows.slice(1).filter((r) => sudah.has(kunciR(r))).map((r) => { const u = FM.uraiBaris(r, m, kepala); return { u, p: proyekDariBaris(kunciR(r), u) }; }).filter((x) => x.p);
      S.tmp.impor_ada_lama = lama.length;
      if (lama.length) pratinjau += `<h3>Proyek yang sudah ada</h3><p class="kecil">Baris ini pernah diimpor sebelum dashboard membaca semua kolom formulir. Centang untuk melengkapi proyeknya: penulis pendamping ditambahkan dan bagian yang masih kosong (atau masih nilai bawaan impor lama) diisi. Yang sudah Anda sunting tidak diubah dan penulis tidak digandakan.</p>${lama.map(({ u, p }) => { const ub = HW.rencanaLengkapi(p, u).ubah; return ub.length ? `<label class="cek"><input type="checkbox" name="lengkapi" value="${esc(p.id)}" checked><span><b>${esc(p.judul)}</b><span class="kecil" style="display:block">Ditambahkan: ${esc(ub.join('; '))}.</span></span></label>` : `<p class="kecil"><b>${esc(p.judul)}</b>: sudah lengkap.</p>`; }).join('')}`;
    }
    U.modal(mode === 'cfc' ? 'Impor pendaftar call for chapter' : 'Impor kiriman naskah', `<p class="kecil">${rows.length - 1} baris di CSV, <b>${baru}</b> belum pernah diimpor. Periksa pasangan kolom di bawah (ditebak otomatis dari judul kolom formulir).</p>
      <form data-kirim="impor-jalan"><div class="grid2">${KOLOM[mode].map((f) => `<label>${esc(f.n)}${f.wajib ? ' *' : ''}<select name="${f.k}">${opsi(m[f.k])}</select></label>`).join('')}</div>
      <p class="kecil">${mode === 'cfc' ? 'Setiap baris menjadi satu bab berstatus "Abstrak masuk" dengan subtema yang dicocokkan dari namanya.' : 'Setiap baris menjadi satu proyek baru berstatus "Naskah masuk". Penulis dan penulis pendamping dicocokkan lewat email atau nama; yang belum ada dibuat otomatis. Kolom yang tidak dipasangkan (mis. Asal karya, Sumber pendanaan, Status penulisan) disimpan sebagai isian formulir di proyek.'} Baris yang sudah pernah diimpor dilewati.</p>
      ${pratinjau}
      <div class="aksi"><button class="utama" type="submit">${!baru && S.tmp.impor_ada_lama ? 'Lengkapi proyek yang dicentang' : `Impor ${baru} baris${S.tmp.impor_ada_lama ? ' dan lengkapi yang dicentang' : ''}`}</button></div></form>`, { lebar: true });
  };
  AKSI['impor-jalan'] = async (f) => {
    const d = U.dataForm(f); const { mode, proyekId, rows } = S.tmp.impor; const m = petaDari(d, mode); const kepala = rows[0];
    if (KOLOM[mode].some((k) => k.wajib && m[k.k] === '')) return U.toast('Kolom bertanda * wajib dipilih.', 'peringatan');
    const ambil = (r, k) => (m[k] === '' ? '' : String(r[m[k]] || '').trim()); const sudah = setSudah(); let n = 0, lewat = 0, lengkap = 0;
    const pilihLengkapi = new Set([].concat(d.lengkapi || []).filter((x) => typeof x === 'string'));
    const p = proyekId ? U.proyek(proyekId) : null;
    for (const r of rows.slice(1)) {
      const kunci = mode + ':' + (proyekId || '') + ':' + kunciBaris(r, m);
      if (sudah.has(kunci)) {
        if (mode === 'naskah' && pilihLengkapi.size) { const u = FM.uraiBaris(r, m, kepala); const pl = proyekDariBaris(kunci, u); if (pl && pilihLengkapi.has(pl.id)) { const ub = await HW.lengkapiProyek(pl, u, kunci); if (ub.length) lengkap++; } }
        lewat++; continue;
      }
      if (mode === 'naskah') {
        const u = FM.uraiBaris(r, m, kepala); if (!u.nama || !u.judul) continue;
        const o = await cariAtauBuatPenulis(u.nama, u.data, u.lini === 'novel' ? u.pena : ''); if (!o) continue;
        const pr = PB.proyekBaru({ judul: u.judul, jenis: u.jenis }); pr.metadata.sinopsis = u.sinopsis;
        if (u.lini === 'novel') pr.genre = u.genre; else pr.bidang = u.bidang;
        if (u.ai) pr.metadata.pernyataan_ai_penulis = u.ai;
        const peran = PB.bookChapter(pr) ? 'editor' : 'penulis'; pr.penulis = [{ penulis_id: o.id, peran, porsi: '' }];
        for (const nm of u.pendamping) { const a = await cariAtauBuatPenulis(nm, {}); if (a && !pr.penulis.some((x) => x.penulis_id === a.id)) pr.penulis.push({ penulis_id: a.id, peran, porsi: '' }); }
        pr.formulir = Object.assign(isiFormulir(u, kunci), { bidang_dari: 'formulir' }); PB.setTahap(pr, 'masuk', 'proses', 'Dari formulir. Unduh naskah dari Google Drive lalu unggah di tab Naskah.');
        pr.masuk = { status: 'masuk', tanggal: PB.hariIni(), catatan: '', riwayat: [{ status: 'masuk', tanggal: PB.hariIni() }] };
        const lyT = u.layanan.toLowerCase(); const lyIt = lyT && S.set.layanan ? S.set.layanan.items.find((x) => lyT.includes(x.nama.toLowerCase()) || x.nama.toLowerCase().includes(lyT)) : null; if (lyIt) pr.layanan = Object.assign({}, pr.layanan, { id: lyIt.id });
        pr.catatan.push({ tanggal: PB.hariIni(), teks: `Masuk lewat Google Form${u.waktu ? ' (' + u.waktu + ')' : ''}.${u.pendamping.length ? ' Penulis pendamping: ' + u.pendamping.join('; ') + '.' : ''}${u.berkas ? ' Berkas: ' + u.berkas : ''}` });
        S.proyek.push(pr); await U.simpanProyek(pr, true);
      } else if (p) {
        const data = { email: ambil(r, 'email'), wa: ambil(r, 'wa'), afiliasi: ambil(r, 'afiliasi'), nidn: ambil(r, 'nidn') }; const nama = ambil(r, 'nama'); const judul = ambil(r, 'judul') || ambil(r, 'subtema'); if (!nama || !judul) continue;
        const o = await cariAtauBuatPenulis(nama, data); if (!o) continue;
        const ids = [o.id]; for (const nm of ambil(r, 'anggota').split(/[;\n]|,(?=\s*(?:Dr|Prof|[A-Z][a-z]+\s+[A-Z]))/).map((x) => x.trim()).filter(Boolean)) { const a = await cariAtauBuatPenulis(nm, { afiliasi: data.afiliasi }); if (a && !ids.includes(a.id)) ids.push(a.id); }
        const sub = ambil(r, 'subtema').toLowerCase(); const st = (p.cfc.subtema || []).find((x) => sub && (x.nama.toLowerCase() === sub || sub.includes(x.nama.toLowerCase()) || x.nama.toLowerCase().includes(sub)));
        p.bab_penulis.push({ id: PB.id('bab'), judul, penulis_ids: ids, korespondensi_id: o.id, status: 'abstrak', naskah: null, subtema_id: st ? st.id : '', abstrak: ambil(r, 'abstrak'), berkas_link: ambil(r, 'berkas'), masuk: ambil(r, 'waktu') || PB.hariIni() });
      }
      sudah.add(kunci); n++;
    }
    if (p && mode === 'cfc') p.cfc.respon_terbaca = Math.max(Number(p.cfc.respon_terbaca) || 0, rows.length - 1); // dipakai Google Form otomatis
    if (p) await U.simpanProyek(p, true);
    S.set.impor_form = Array.from(sudah); await U.simpanSet('impor_form'); U.tutupModal();
    U.toast(`${n} baris diimpor${lengkap ? `, ${lengkap} proyek dilengkapi` : ''}${lewat - lengkap > 0 ? `, ${lewat - lengkap} dilewati (sudah pernah diimpor)` : ''}.`, n || lengkap ? 'ok' : 'peringatan'); U.renderTetap();
  };
  // ---------------- tarik jawaban Google Form otomatis (Apps Script, kunci rahasia) ----------------
  // Skrip ditempel di editor Apps Script milik Google Form (Ekstensi → Apps Script), di-deploy sebagai aplikasi web.
  // Skrip hanya menjawab permintaan yang membawa kunci; kunci disimpan terenkripsi dengan kata sandi dashboard.
  HW.skripTarik = (kunci) => `/**
 * Publisher Studio MRK: tarik jawaban formulir kirim naskah.
 * Tempel di Google Form → Ekstensi → Apps Script, lalu Deploy → Deployment baru →
 * jenis "Aplikasi web", Jalankan sebagai: Saya, Siapa yang memiliki akses: Siapa saja.
 * Salin URL aplikasi web ke dashboard. Tanpa kunci di bawah, skrip tidak memberi data apa pun.
 */
const KUNCI = '${kunci}';

function doGet(e) {
  if (!e || !e.parameter || e.parameter.kunci !== KUNCI) return keluar_({ galat: 'kunci tidak cocok' });
  const form = FormApp.getActiveForm();
  const lewati = [FormApp.ItemType.SECTION_HEADER, FormApp.ItemType.PAGE_BREAK, FormApp.ItemType.IMAGE, FormApp.ItemType.VIDEO];
  const butir = form.getItems().filter(function (i) { return lewati.indexOf(i.getType()) < 0; });
  const pakaiEmail = form.collectsEmail();
  const kepala = ['Timestamp'].concat(pakaiEmail ? ['Email Address'] : []).concat(butir.map(function (i) { return i.getTitle(); }));
  const zona = Session.getScriptTimeZone();
  const baris = form.getResponses().map(function (r) {
    const peta = {};
    r.getItemResponses().forEach(function (ir) {
      var v = ir.getResponse();
      if (ir.getItem().getType() === FormApp.ItemType.FILE_UPLOAD) v = [].concat(v).map(function (id) { return 'https://drive.google.com/open?id=' + id; }).join(', ');
      else if (Array.isArray(v)) v = v.join(', ');
      peta[ir.getItem().getId()] = String(v);
    });
    return [Utilities.formatDate(r.getTimestamp(), zona, 'dd/MM/yyyy HH:mm:ss')].concat(pakaiEmail ? [r.getRespondentEmail() || ''] : []).concat(butir.map(function (i) { return peta[i.getId()] || ''; }));
  });
  return keluar_({ kepala: kepala, baris: baris, judul: form.getTitle() });
}

function keluar_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
`;
  const kunciAcak = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return Array.from(a).map((x) => x.toString(16).padStart(2, '0')).join(''); };
  AKSI['tarik-skrip'] = async () => {
    const web = S.set.web; web.tarik = web.tarik || {}; let kunci = '';
    const sandi = await mintaSandi(); if (web.tarik.kunci && !U.konfirmasi('Buat kunci baru? Skrip lama di Google Form harus diganti dengan skrip baru.')) { kunci = await root.PBGitHub.dekripsi(web.tarik.kunci, sandi); }
    else { kunci = kunciAcak(); web.tarik.kunci = await root.PBGitHub.enkripsi(kunci, sandi); web.tarik.dibuat = PB.hariIni(); await U.simpanSet('web'); }
    U.modal('Skrip Apps Script: tarik jawaban formulir', `<ol class="kecil"><li>Buka Google Form kirim naskah (akun Google penerbit) → menu ⋮ → <b>Apps Script</b>.</li><li>Hapus isi editor, tempel skrip di bawah, simpan.</li><li><b>Deploy → Deployment baru</b> → jenis <b>Aplikasi web</b>; Jalankan sebagai: <b>Saya</b>; Siapa yang memiliki akses: <b>Siapa saja</b>. Izinkan akses saat diminta.</li><li>Salin <b>URL aplikasi web</b> (berakhiran /exec) ke kolom di Website → Formulir.</li></ol>
      <textarea class="kode" rows="14" style="width:100%" id="skrip-tarik">${esc(HW.skripTarik(kunci))}</textarea><div class="aksi"><button class="utama" data-aksi="salin-skrip-tarik">Salin skrip</button></div><p class="kecil">Skrip memuat kunci rahasia: jangan dibagikan. Tanpa kunci, URL aplikasi web tidak memberi data apa pun.</p>`, { lebar: true });
    U.renderTetap();
  };
  // tutorial pemasangan skrip tarik jawaban (tampil di Website → Formulir dan di Panduan)
  HW.tutorialTarik = () => `<ol class="panduan kecil">
    <li><b>Buat skrip di dashboard.</b> Website → Formulir → <b>1. Buat skrip + kunci rahasia</b> → <b>Salin skrip</b>. Skrip memuat kunci rahasia; jangan dibagikan.</li>
    <li><b>Buka Apps Script dari Google Form-nya</b> (bukan dari Spreadsheet jawaban). Masuk dengan akun Google penerbit, buka formulir kirim naskah dalam mode edit → ikon titik tiga ⋮ di kanan atas → <b>Apps Script</b>. Tab baru terbuka berisi editor dengan berkas <code>Code.gs</code>.</li>
    <li><b>Tempel skrip.</b> Hapus semua isi <code>Code.gs</code>, tempel skrip dari dashboard, tekan ikon simpan (💾) atau Ctrl/⌘+S. Nama proyek boleh dibiarkan atau diganti, mis. "Tarik jawaban LARAYA".</li>
    <li><b>Deploy sebagai aplikasi web.</b> Tombol biru <b>Deploy</b> → <b>New deployment</b> (Deployment baru) → ikon roda gigi di "Select type" → <b>Web app</b>. Isi: Description bebas; <b>Execute as: Me</b> (akun penerbit); <b>Who has access: Anyone</b> (Siapa saja). Tekan <b>Deploy</b>.</li>
    <li><b>Izinkan akses.</b> Google meminta izin: <b>Authorize access</b> → pilih akun penerbit. Bila muncul layar "Google hasn't verified this app", itu wajar untuk skrip milik sendiri: klik <b>Advanced</b> → <b>Go to … (unsafe)</b> → <b>Allow</b>. Skrip hanya membaca jawaban formulir ini.</li>
    <li><b>Salin URL aplikasi web.</b> Setelah deploy, salin <b>Web app URL</b> (berakhiran <code>/exec</code>), tempel di kolom <b>2. URL aplikasi web</b> di Website → Formulir.</li>
    <li><b>Tarik jawaban.</b> Tekan <b>⟳ Tarik jawaban baru</b>. Periksa pasangan kolom (ditebak otomatis), lalu <b>Impor</b>. Jawaban yang sudah pernah diimpor (lewat CSV maupun tarikan sebelumnya) dilewati; sisanya menjadi proyek di antrean naskah masuk.</li>
    <li><b>Berkas naskah</b> dari pertanyaan unggah file tetap di Google Drive penerbit: buka proyeknya → tab Naskah → <b>Buka berkas di Google Drive</b>, unduh, lalu unggah .docx-nya.</li>
    <li><b>Bila ada masalah:</b> "kunci tidak cocok" → tempel ulang skrip terbaru dari dashboard lalu <b>Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy</b> (URL tetap sama); "tidak bisa menghubungi" → pastikan Who has access = Anyone dan URL berakhiran /exec; mengubah skrip selalu perlu deploy versi baru. Untuk mengganti kunci (mis. skrip sempat terbagikan): buat skrip baru di dashboard, tempel, deploy versi baru.</li></ol>`;
  AKSI['salin-skrip-tarik'] = () => U.salinTeks(document.getElementById('skrip-tarik').value);
  HW.tarikJawaban = async (url, kunci) => {
    const u = url + (url.includes('?') ? '&' : '?') + 'kunci=' + encodeURIComponent(kunci);
    let r; try { r = await fetch(u, { redirect: 'follow' }); } catch (e) { throw new Error('Tidak bisa menghubungi aplikasi web Apps Script. Periksa URL dan akses "Siapa saja".'); }
    const j = await r.json().catch(() => null); if (!j) throw new Error('Jawaban Apps Script tidak terbaca. Pastikan skrip sudah di-deploy sebagai Aplikasi web.'); if (j.galat) throw new Error('Apps Script menolak: ' + j.galat + '. Tempel ulang skrip dari dashboard.');
    return [j.kepala].concat(j.baris || []);
  };
  AKSI['tarik-jawaban'] = async () => {
    const t = (S.set.web || {}).tarik || {}; if (!t.url || !t.kunci) return U.toast('Isi URL aplikasi web dan buat skrip dulu.', 'peringatan');
    const sandi = await mintaSandi(); const rows = await U.sibuk('Menarik jawaban formulir…', async () => HW.tarikJawaban(t.url, await root.PBGitHub.dekripsi(t.kunci, sandi))); if (!rows) return;
    S.set.web.tarik.terakhir = new Date().toISOString(); await U.simpanSet('web');
    if (rows.length < 2) return U.toast('Belum ada jawaban di formulir.', 'peringatan'); HW.modalImpor('naskah', '', rows);
  };
  UNGGAH['impor-naskah'] = async (f) => { const rows = U.uraiCsv(await U.bacaTeks(f)); if (rows.length < 2) return U.toast('CSV kosong.', 'peringatan'); HW.modalImpor('naskah', '', rows); };
  UNGGAH['impor-cfc'] = async (f) => { const rows = U.uraiCsv(await U.bacaTeks(f)); if (rows.length < 2) return U.toast('CSV kosong.', 'peringatan'); HW.modalImpor('cfc', S.pk.id, rows); };

  // ======================================================================
  // CALL FOR CHAPTER (panel di tab Naskah proyek book chapter)
  // ======================================================================
  HW.STATUS_BAB = { abstrak: 'Abstrak masuk', abstrak_ok: 'Abstrak diterima', masuk: 'Naskah masuk', telaah: 'Ditelaah', revisi: 'Revisi', diterima: 'Diterima', ditolak: 'Ditolak' };
  HW.panelCfc = (p) => {
    const c = p.cfc; const sl = PB.cfcSlot(p); const url = PB.urlCfc(p, S.set.profil);
    return `<div class="panel ${c.buka ? 'sorot' : ''}"><div class="baris" style="align-items:center"><h2 style="flex:1">Call for chapter</h2>${U.f.cek('<b>Dibuka</b> (tampil di website & promosi)', 'pp:cfc.buka', c.buka, { render: true })}</div>
      <div class="grid2"><div>${U.f.teks('Tema buku (kosong = judul proyek)', 'pp:cfc.tema', c.tema)}${U.f.area('Deskripsi singkat (2–3 kalimat)', 'pp:cfc.deskripsi', c.deskripsi, { baris: 3 })}
        ${U.f.pilih('Model', 'pp:cfc.model', c.model, [{ v: 'terbuka', t: 'Subtema terbuka (penulis mengusulkan judul bab)' }, { v: 'tertutup', t: 'Bab tertutup (judul bab sudah ditentukan, kuota 1)' }])}
        <div class="grid3">${U.f.teks('Panjang naskah', 'pp:cfc.panjang', c.panjang)}${U.f.teks('Gaya sitasi', 'pp:cfc.sitasi', c.sitasi)}${U.f.teks('Bahasa', 'pp:cfc.bahasa', c.bahasa)}</div>
        ${U.f.area('Ketentuan tambahan (opsional)', 'pp:cfc.ketentuan', c.ketentuan, { baris: 2 })}</div>
      <div><h3>Jadwal</h3><div class="grid2">${U.f.tanggal('Batas abstrak', 'pp:cfc.jadwal.abstrak', c.jadwal.abstrak, { render: true })}${U.f.tanggal('Pengumuman abstrak', 'pp:cfc.jadwal.pengumuman', c.jadwal.pengumuman)}${U.f.tanggal('Batas naskah lengkap', 'pp:cfc.jadwal.naskah', c.jadwal.naskah)}${U.f.tanggal('Perkiraan terbit', 'pp:cfc.jadwal.terbit', c.jadwal.terbit)}</div>
        ${HW.infoTenggat(p, sl)}
        ${U.f.teks('Tautan Google Form khusus judul ini', 'pp:cfc.form_url', c.form_url, { ket: 'dibuat otomatis lewat tombol "Buat Google Form" di bawah' })}
        <div class="aksi"><button class="kecil" data-aksi="cfc-form">📝 Buat Google Form</button><button class="kecil" data-aksi="cfc-kerangka">✨ Rancang kerangka bab (Gemini)</button></div>
        <p class="kecil">Halaman di website: ${url ? `<code>${esc(url)}</code>` : '<span class="kuning">isi domain di Pengaturan → Profil</span>'}</p></div></div>
      <h3>${c.model === 'tertutup' ? 'Judul bab yang ditawarkan' : 'Subtema & kuota'} <span class="kecil">· ${sl.terisi} dari ${sl.kuota} slot terisi${sl.tanpa_subtema ? ` · ${sl.tanpa_subtema} bab tanpa subtema` : ''}</span></h3>
      <table class="tabel"><tr><th>${c.model === 'tertutup' ? 'Judul bab' : 'Subtema'}</th><th>Keterangan singkat</th><th>Kuota</th><th>Diambil oleh</th><th></th></tr>${sl.subtema.map((s, i) => `<tr><td><input data-ikat="pp:cfc.subtema.${i}.nama" value="${esc(s.nama)}"></td><td><input data-ikat="pp:cfc.subtema.${i}.deskripsi" value="${esc(s.deskripsi || '')}"></td><td><input type="number" min="0" style="max-width:80px" data-ikat="pp:cfc.subtema.${i}.kuota" data-tipe="angka" data-render="1" value="${esc(s.kuota)}"></td><td>${HW.pengambil(p, s)}${s.sisa ? `<button class="kecil" data-aksi="cfc-tetapkan" data-id="${s.id}">+ Tetapkan penulis</button>` : ' <span class="badge b-lunas">penuh</span>'}</td><td><button class="kecil bahaya" data-aksi="cfc-hapus-sub" data-i="${i}">×</button></td></tr>`).join('') || '<tr><td colspan="5" class="kosong">Belum ada subtema.</td></tr>'}</table>
      <div class="aksi"><button class="kecil" data-aksi="cfc-tambah-sub">+ ${c.model === 'tertutup' ? 'Judul bab' : 'Subtema'}</button><label class="kecil" style="flex:0 0 auto">Impor pendaftar (CSV Google Form)<input type="file" accept=".csv,.txt" data-unggah="impor-cfc"></label><button class="kecil" data-aksi="nav" data-ke="#/proyek/${p.id}/promosi">Materi promosi call for chapter →</button></div></div>`;
  };
  // siapa yang mengambil setiap bab/subtema, dengan statusnya
  HW.pengambil = (p, s) => { const k = U.kamus(); const bab = (p.bab_penulis || []).filter((b) => b.subtema_id === s.id && b.status !== 'ditolak'); return bab.map((b) => `<div class="kecil">${esc((b.penulis_ids || []).map((id) => (k[id] ? k[id].nama : '?')).join(', ') || '(tanpa nama)')} <span class="badge">${esc(HW.STATUS_BAB[b.status] || b.status)}</span></div>`).join(''); };
  AKSI['cfc-tetapkan'] = (el) => {
    const s = S.pk.cfc.subtema.find((x) => x.id === el.dataset.id); if (!s) return;
    U.modal('Tetapkan penulis untuk bab', `<form data-kirim="cfc-tetapkan-simpan"><input type="hidden" name="sid" value="${esc(s.id)}"><p><b>${esc(s.nama || '(tanpa nama)')}</b></p>
      <label>Penulis (Ctrl/⌘ untuk memilih lebih dari satu)<select name="penulis" multiple size="8" required>${U.opsiPenulis([])}</select></label>
      <label>Judul bab<input name="judul" value="${esc(S.pk.cfc.model === 'tertutup' ? s.nama : '')}" placeholder="judul tulisan"></label>
      <label>Status<select name="status">${Object.entries(HW.STATUS_BAB).filter(([v]) => v !== 'ditolak').map(([v, t]) => `<option value="${v}"${v === 'abstrak_ok' ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <p class="kecil">Penulis yang belum ada bisa ditambahkan dulu di menu Penulis.</p><div class="aksi"><button class="utama" type="submit">Simpan</button></div></form>`);
  };
  AKSI['cfc-tetapkan-simpan'] = async (f) => {
    const d = U.dataForm(f); const ids = [].concat(d.penulis || []).filter(Boolean); if (!ids.length) return U.toast('Pilih minimal satu penulis.', 'peringatan'); const s = S.pk.cfc.subtema.find((x) => x.id === d.sid);
    S.pk.bab_penulis.push({ id: PB.id('bab'), judul: (d.judul || '').trim() || (s ? s.nama : ''), penulis_ids: ids, korespondensi_id: ids[0], status: d.status || 'abstrak_ok', naskah: null, subtema_id: d.sid, abstrak: '', masuk: PB.hariIni() });
    await U.simpanProyek(S.pk, true); U.tutupModal(); U.toast('Bab ditetapkan. Terbitkan website agar formulir dan halaman call for chapter ikut diperbarui.', 'ok'); U.renderTetap();
  };
  // ---------------- tenggat & perpanjangan ----------------
  HW.infoTenggat = (p, sl) => {
    const c = p.cfc; const pj = c.perpanjangan || []; const n = c.jadwal.abstrak ? PB.selisihHari(PB.hariIni(), c.jadwal.abstrak) : null;
    const saran = n != null && n <= 7 && sl.kuota && sl.sisa / sl.kuota >= 0.3;
    return `<div class="${saran || (n != null && n < 0 && sl.sisa) ? 'info kuning' : 'kecil'}" style="margin:6px 0">${pj.length ? `Diperpanjang ${pj.length}× (semula ${PB.tanggalID(pj[0].dari)}). ` : ''}${n == null ? '' : n < 0 ? `Batas abstrak sudah lewat ${-n} hari${sl.sisa ? `; ${sl.sisa} slot masih kosong` : ''}. ` : saran ? `Batas abstrak ${n === 0 ? 'hari ini' : n + ' hari lagi'}, ${sl.sisa} dari ${sl.kuota} slot masih kosong. Pertimbangkan perpanjangan. ` : ''}${c.jadwal.abstrak ? '<button class="kecil" data-aksi="cfc-perpanjang">⏳ Perpanjang batas abstrak</button>' : ''}</div>`;
  };
  AKSI['cfc-perpanjang'] = () => {
    const c = S.pk.cfc; const usul = PB.iso(new Date(Math.max(PB.keTanggal(c.jadwal.abstrak), PB.keTanggal(PB.hariIni())) + 14 * 86400000));
    U.modal('Perpanjang batas abstrak', `<form data-kirim="cfc-perpanjang-simpan"><p>Batas sekarang: <b>${PB.tanggalID(c.jadwal.abstrak)}</b></p><label>Batas baru<input type="date" name="ke" value="${usul}" required></label>
      ${U.f.cek('Geser juga jadwal berikutnya (pengumuman, naskah lengkap, perkiraan terbit) sejumlah hari yang sama', 'tmp:geser_jadwal', true)}
      <p class="kecil">Setelah disimpan, tekan <b>Terbitkan ke website</b>. Halaman call for chapter menampilkan "Diperpanjang hingga …", poster tenggat ikut berubah, dan Google Form yang sudah tertutup otomatis dibuka lagi dalam satu jam.</p>
      <div class="aksi"><button class="utama" type="submit">Perpanjang</button></div></form>`);
  };
  AKSI['cfc-perpanjang-simpan'] = async (f) => {
    const c = S.pk.cfc; const ke = U.dataForm(f).ke; if (!ke || ke <= c.jadwal.abstrak) return U.toast('Tanggal baru harus setelah batas sekarang.', 'peringatan');
    const hari = PB.selisihHari(c.jadwal.abstrak, ke); (c.perpanjangan = c.perpanjangan || []).push({ dari: c.jadwal.abstrak, ke, dicatat: PB.hariIni() }); c.jadwal.abstrak = ke;
    if (!(S.tmp && S.tmp.geser_jadwal === false)) ['pengumuman', 'naskah', 'terbit'].forEach((k) => { if (c.jadwal[k]) c.jadwal[k] = PB.iso(new Date(PB.keTanggal(c.jadwal[k]).getTime() + hari * 86400000)); });
    await U.simpanProyek(S.pk, true); U.tutupModal(); U.toast(`Batas abstrak diperpanjang ${hari} hari, menjadi ${PB.tanggalID(ke)}.`, 'ok'); U.renderTetap();
  };
  // ---------------- rancang kerangka bab lewat Gemini ----------------
  HW.promptKerangka = (p, o) => {
    const bid = D.BIDANG.find((b) => b.id === p.bidang); const tema = p.cfc.tema || p.judul;
    return [`Anda editor buku akademik bunga rampai (book chapter) di Indonesia.`, `Rancang kerangka buku berjudul "${tema}"${bid ? ` di bidang ${bid.nama}` : ''}.`, o.sasaran ? `Pembaca sasaran: ${o.sasaran}.` : 'Pembaca sasaran: dosen, mahasiswa, dan praktisi.', o.catatan ? `Catatan: ${o.catatan}.` : '',
      `Buat tepat ${o.jumlah} judul bab yang berurutan logis (dari konsep dasar ke penerapan dan isu terkini), tidak tumpang tindih, dan masing-masing cukup untuk ditulis satu penulis sepanjang 4.000–7.000 kata.`,
      'Gunakan bahasa Indonesia baku. Judul bab tanpa nomor, maksimal 12 kata.', '', 'Jawab HANYA dalam format berikut, tanpa teks lain:', 'DESKRIPSI: <2–3 kalimat tentang buku ini untuk calon penulis>', 'Judul bab pertama || deskripsi singkat 1–2 kalimat tentang cakupan bab', 'Judul bab kedua || deskripsi singkat', '(dan seterusnya, satu bab per baris)'].filter((x) => x !== null).join('\n');
  };
  AKSI['cfc-kerangka'] = () => {
    const p = S.pk; const o = (S.tmp && S.tmp.kerangka) || { jumlah: 12, sasaran: '', catatan: '' };
    U.modal('Rancang kerangka bab dengan Gemini', `<p class="kecil">1) Atur isian, 2) salin prompt ke Gemini, 3) tempel jawaban Gemini di kotak bawah, lalu klik Pakai.</p>
      <div class="grid3">${U.f.angka('Jumlah bab', 'tmp:kerangka.jumlah', o.jumlah)}${U.f.teks('Pembaca sasaran', 'tmp:kerangka.sasaran', o.sasaran)}${U.f.teks('Catatan (opsional)', 'tmp:kerangka.catatan', o.catatan, { atr: { placeholder: 'mis. fokus Kalimantan Timur' } })}</div>
      <div class="aksi"><button class="kecil" data-aksi="cfc-kerangka-prompt">Susun prompt</button></div><div id="kerangka-prompt"></div>
      <form data-kirim="cfc-kerangka-pakai"><label>Jawaban Gemini<textarea name="hasil" rows="8" placeholder="DESKRIPSI: …&#10;Judul bab || deskripsi"></textarea></label>
      <label class="cek"><input type="checkbox" name="ganti" checked><span>Ganti daftar bab yang ada (bab yang sudah diambil penulis tetap dipertahankan)</span></label>
      <div class="aksi"><button class="utama" type="submit">Pakai</button></div></form>`, { lebar: true });
    AKSI['cfc-kerangka-prompt']();
  };
  AKSI['cfc-kerangka-prompt'] = () => { const o = Object.assign({ jumlah: 12 }, (S.tmp && S.tmp.kerangka) || {}); o.jumlah = Math.max(3, Math.min(30, Number(o.jumlah) || 12)); const t = HW.promptKerangka(S.pk, o); const el = document.getElementById('kerangka-prompt'); if (el) el.innerHTML = `<pre style="max-height:200px;overflow:auto">${esc(t)}</pre>${salinTombol(t)}`; };
  HW.uraiKerangka = (teks) => {
    const out = { deskripsi: '', bab: [] };
    String(teks || '').split(/\r?\n/).map((x) => x.replace(/\*\*/g, '').replace(/^\s*[-*•]\s*|^\s*\d+[.)]\s*/, '').trim()).filter(Boolean).forEach((x) => {
      const d = x.match(/^deskripsi\s*:\s*(.+)$/i); if (d) { out.deskripsi = d[1].trim(); return; }
      const m = x.split(/\s*(?:\|\||\|)\s*/); if (m.length >= 2 && m[0]) out.bab.push({ nama: m[0].replace(/^bab\s+\d+\s*[:.\-–]\s*/i, '').trim(), deskripsi: m.slice(1).join(' ').trim() });
    });
    return out;
  };
  AKSI['cfc-kerangka-pakai'] = async (f) => {
    const d = U.dataForm(f); const k = HW.uraiKerangka(d.hasil); if (!k.bab.length) return U.toast('Tidak ada baris "Judul || deskripsi" yang terbaca.', 'peringatan');
    const c = S.pk.cfc; const dipakai = new Set(S.pk.bab_penulis.filter((b) => b.status !== 'ditolak').map((b) => b.subtema_id));
    if (d.ganti) c.subtema = c.subtema.filter((s) => dipakai.has(s.id));
    k.bab.forEach((b) => c.subtema.push({ id: PB.id('st'), nama: b.nama, deskripsi: b.deskripsi, kuota: c.model === 'tertutup' ? 1 : 2 }));
    if (k.deskripsi && !c.deskripsi) c.deskripsi = k.deskripsi;
    await U.simpanProyek(S.pk, true); U.tutupModal(); U.toast(`${k.bab.length} bab ditambahkan.`, 'ok'); U.renderTetap();
  };
  // ---------------- Cari ide buku bunga rampai (sebelum proyek dibuat) ----------------
  const ARAH_BR = ['isu kebijakan dan regulasi terkini', 'konteks lokal Kalimantan Timur dan IKN', 'tren dan teknologi terbaru', 'praktik terbaik dan studi kasus', 'bahan ajar untuk mata kuliah'];
  HW.promptIdeBr = (o) => {
    const bid = D.BIDANG.find((b) => b.id === o.bidang);
    return [`Anda editor senior penerbit buku akademik di Indonesia yang merancang buku bunga rampai (book chapter) untuk ditulis bersama oleh dosen dari berbagai kampus.`,
      `Bidang: ${bid ? bid.nama : o.bidang}.${o.tema ? ` Tema yang diminati: ${o.tema}.` : ''}`, `Pembaca sasaran: ${o.sasaran || 'dosen, mahasiswa, dan praktisi'}.`, (o.arah || []).length ? `Arah buku: ${o.arah.join('; ')}.` : '',
      `Usulkan 3 alternatif buku yang berbeda sudut pandangnya. Setiap buku: judul yang menarik dan jelas (boleh dengan subjudul setelah titik dua), deskripsi 2–3 kalimat untuk calon penulis, lalu tepat ${o.jumlah} judul bab yang berurutan logis, tidak tumpang tindih, masing-masing cukup untuk ditulis satu penulis sepanjang 4.000–7.000 kata.`,
      'Gunakan bahasa Indonesia baku. Judul bab tanpa nomor, maksimal 12 kata. Hindari judul yang terlalu umum.', '', 'Jawab HANYA dalam format berikut, tanpa teks lain:', 'IDE 1: <judul buku>', 'DESKRIPSI: <2–3 kalimat>', 'Judul bab || deskripsi singkat 1–2 kalimat', '(satu bab per baris)', '', 'IDE 2: <judul buku>', 'DESKRIPSI: …', 'Judul bab || …', '', 'IDE 3: <judul buku>', 'DESKRIPSI: …', 'Judul bab || …'].filter((x) => x !== '' || true).join('\n').replace(/\n{3,}/g, '\n\n');
  };
  HW.uraiIdeBr = (teks) => String(teks || '').split(/^\s*\**\s*IDE\s*\d+\s*\**\s*[:.\-–]\s*/im).slice(1).map((blok) => { const baris = blok.split(/\r?\n/); const judul = baris[0].replace(/\*\*/g, '').trim(); const k = HW.uraiKerangka(baris.slice(1).join('\n')); return { judul, deskripsi: k.deskripsi, bab: k.bab }; }).filter((x) => x.judul && x.bab.length);
  AKSI['ide-br'] = () => {
    const o = Object.assign({ bidang: 'ekonomi', tema: '', sasaran: '', jumlah: 12, arah: [] }, (S.tmp && S.tmp.ide_br) || {}); S.tmp = S.tmp || {}; S.tmp.ide_br = o;
    U.modal('Cari ide buku bunga rampai', `<p class="kecil">1) Isi bidang dan tema, 2) salin prompt ke Gemini, 3) tempel jawabannya, 4) pilih satu ide untuk dijadikan proyek book chapter lengkap dengan daftar bab yang ditawarkan.</p>
      <div class="grid3">${U.f.pilih('Bidang', 'tmp:ide_br.bidang', o.bidang, D.BIDANG.map((b) => ({ v: b.id, t: b.nama })), { render: false })}${U.f.teks('Tema (opsional)', 'tmp:ide_br.tema', o.tema, { atr: { placeholder: 'mis. ekonomi hijau' } })}${U.f.angka('Jumlah bab', 'tmp:ide_br.jumlah', o.jumlah)}</div>
      ${U.f.teks('Pembaca sasaran', 'tmp:ide_br.sasaran', o.sasaran, { atr: { placeholder: 'dosen, mahasiswa, dan praktisi' } })}
      <div class="baris">${ARAH_BR.map((a) => `<label class="cek" style="flex:0 0 auto"><input type="checkbox" data-arah-br value="${esc(a)}"${o.arah.includes(a) ? ' checked' : ''}><span class="kecil">${esc(a)}</span></label>`).join('')}</div>
      <div class="aksi"><button class="kecil" data-aksi="ide-br-prompt">Susun prompt</button></div><div id="ide-br-prompt"></div>
      <label>Jawaban Gemini<textarea id="ide-br-hasil" rows="7" placeholder="IDE 1: …&#10;DESKRIPSI: …&#10;Judul bab || deskripsi"></textarea></label><div class="aksi"><button class="utama" data-aksi="ide-br-baca">Baca ide</button></div><div id="ide-br-pilihan"></div>`, { lebar: true });
    AKSI['ide-br-prompt']();
  };
  AKSI['ide-br-prompt'] = () => { const o = S.tmp.ide_br; o.arah = [...document.querySelectorAll('[data-arah-br]:checked')].map((x) => x.value); o.jumlah = Math.max(3, Math.min(30, Number(o.jumlah) || 12)); const t = HW.promptIdeBr(o); const el = document.getElementById('ide-br-prompt'); if (el) el.innerHTML = `<pre style="max-height:180px;overflow:auto">${esc(t)}</pre>${salinTombol(t)}`; };
  AKSI['ide-br-baca'] = () => {
    const ide = HW.uraiIdeBr(document.getElementById('ide-br-hasil').value); S.tmp.ide_br_hasil = ide; const el = document.getElementById('ide-br-pilihan');
    el.innerHTML = ide.length ? ide.map((x, i) => `<div class="panel"><h3>${esc(x.judul)}</h3><p class="kecil">${esc(x.deskripsi)}</p><ol class="kecil">${x.bab.map((b) => `<li><b>${esc(b.nama)}</b>${b.deskripsi ? ' — ' + esc(b.deskripsi) : ''}</li>`).join('')}</ol><button class="utama" data-aksi="ide-br-pakai" data-i="${i}">Buat proyek dari ide ini</button></div>`).join('') : '<p class="kuning">Tidak ada ide yang terbaca. Pastikan jawabannya memakai format "IDE 1:" dan baris "Judul bab || deskripsi".</p>';
  };
  AKSI['ide-br-pakai'] = async (el) => {
    const x = (S.tmp.ide_br_hasil || [])[+el.dataset.i]; if (!x) return; const [judul, ...sub] = x.judul.split(/\s*:\s*/);
    const p = PB.proyekBaru({ judul: judul.trim(), subjudul: sub.join(': ').trim(), jenis: 'book_chapter' }); p.bidang = S.tmp.ide_br.bidang || p.bidang;
    p.cfc.tema = x.judul; p.cfc.deskripsi = x.deskripsi; p.cfc.model = 'tertutup'; p.cfc.subtema = x.bab.map((b) => ({ id: PB.id('st'), nama: b.nama, deskripsi: b.deskripsi, kuota: 1 }));
    PB.setTahap(p, 'masuk', 'proses'); S.proyek.push(p); await U.simpanProyek(p, true); U.tutupModal(); U.toast(`Proyek book chapter dibuat dengan ${x.bab.length} bab. Tambahkan editor, atur jadwal, lalu buka call for chapter.`, 'ok'); U.ke(`#/proyek/${p.id}/naskah`);
  };
  // ---------------- Google Form otomatis (Apps Script) ----------------
  AKSI['cfc-form'] = () => {
    const p = S.pk; const url = PB.urlCfc(p, S.set.profil); if (!p.cfc.subtema.length) return U.toast('Isi dulu daftar bab/subtema.', 'peringatan');
    const kode = HW.skripForm(p, S.set.profil);
    U.modal('Buat Google Form otomatis', `<ol class="kecil"><li>Buka <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com → Proyek baru</a> (masuk dengan akun Google penerbit).</li><li>Hapus isi bawaan, tempel skrip di bawah, lalu simpan (Ctrl+S).</li><li>Pilih fungsi <b>buatFormulir</b> di bilah atas, klik <b>Jalankan</b>. Saat diminta izin: <i>Tinjau izin → pilih akun → Lanjutan → Buka proyek (tidak aman) → Izinkan</i>. Peringatan ini wajar untuk skrip buatan sendiri.</li><li>Buka <b>Log eksekusi</b>, salin <b>Tautan formulir</b>, lalu tempel di kolom "Tautan Google Form" di dashboard.</li><li>Tekan <b>Terbitkan ke website</b>. Selanjutnya formulir berjalan sendiri.</li></ol>
      <div class="info kecil">Otomatis: bab hilang dari pilihan begitu ada pendaftar (siapa cepat dia dapat); setiap jam formulir membaca status bab dari ${url ? `<code>${esc(url)}slot.json</code>` : 'website'} sehingga bab yang Anda tolak di dashboard muncul lagi; formulir tertutup sendiri bila batas abstrak lewat atau semua bab terisi, dan terbuka lagi bila batas diperpanjang. Jawaban tersimpan di Google Sheets; unduh sebagai CSV lalu gunakan "Impor pendaftar".</div>
      <pre style="max-height:260px;overflow:auto">${esc(kode)}</pre><div class="aksi">${salinTombol(kode)}</div>`, { lebar: true });
  };
  HW.skripForm = (p, pr) => {
    const c = p.cfc; const tema = c.tema || p.judul; const url = PB.urlCfc(p, pr); let zona = 'Asia/Makassar'; try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone || zona; } catch (e) { /* abaikan */ }
    const konfig = { judul: tema, penerbit: pr.merek || '', deskripsi: c.deskripsi || '', model: c.model, bab: c.subtema.map((s) => ({ nama: s.nama, kuota: Number(s.kuota) || 1, deskripsi: s.deskripsi || '' })), batas: c.jadwal.abstrak || '', slotUrl: url ? url + 'slot.json' : '', halaman: url || '', panjang: c.panjang || '', sitasi: c.sitasi || '', zona, centang: teksForm('centang_form', pr), ketentuan: teksForm('ketentuan_umum', pr) };
    return `/**
 * Formulir call for chapter "${tema.replace(/\*\//g, '')}"
 * Dibuat oleh Publisher Studio MRK pada ${PB.tanggalID(PB.hariIni())}.
 * Jalankan fungsi buatFormulir() SEKALI. Setelah itu formulir memperbarui dirinya sendiri.
 */
const KONFIG = ${JSON.stringify(konfig, null, 2)};
const JUDUL_PILIHAN = KONFIG.model === 'tertutup' ? 'Subtema (bab yang dipilih)' : 'Subtema yang dipilih';
const PROP = PropertiesService.getScriptProperties();

function buatFormulir() {
  const form = FormApp.create('Call for Chapter: ' + KONFIG.judul);
  form.setDescription(['Buku bunga rampai terbitan ' + KONFIG.penerbit + '.', KONFIG.deskripsi, KONFIG.batas ? 'Batas pengiriman abstrak: ' + tanggalID_(KONFIG.batas) + '.' : '', KONFIG.panjang ? 'Panjang naskah: ' + KONFIG.panjang + '. Sitasi: ' + KONFIG.sitasi + '.' : '', KONFIG.halaman ? 'Informasi lengkap: ' + KONFIG.halaman : ''].filter(String).join('\\n\\n'));
  form.setConfirmationMessage('Terima kasih. Abstrak Anda kami terima dan akan ditinjau. Kabar selanjutnya dikirim melalui email/WhatsApp.');
  form.setAllowResponseEdits(false); form.setLimitOneResponsePerUser(false);
  form.addTextItem().setTitle('Nama penulis utama (lengkap dengan gelar)').setRequired(true);
  form.addTextItem().setTitle('Penulis lain (opsional, pisahkan dengan titik koma)');
  form.addTextItem().setTitle('Institusi/afiliasi').setRequired(true);
  form.addTextItem().setTitle('Email').setRequired(true).setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
  form.addTextItem().setTitle('Nomor WhatsApp').setRequired(true);
  form.addListItem().setTitle(JUDUL_PILIHAN).setRequired(true).setChoiceValues(['(memuat…)']);
  form.addTextItem().setTitle(KONFIG.model === 'tertutup' ? 'Judul tulisan (opsional, kosongkan bila sama dengan bab)' : 'Judul bab yang diusulkan').setRequired(KONFIG.model !== 'tertutup');
  form.addParagraphTextItem().setTitle('Abstrak (150–250 kata)').setRequired(true);
  form.addCheckboxItem().setTitle('Persetujuan').setHelpText(KONFIG.ketentuan || '').setChoiceValues([KONFIG.centang || 'Saya menyetujui ketentuan penerbitan.']).setRequired(true);
  const ss = SpreadsheetApp.create('Jawaban: Call for Chapter ' + KONFIG.judul);
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  PROP.setProperty('FORM_ID', form.getId());
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('saatDikirim').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('sinkron').timeBased().everyHours(1).create();
  sinkron();
  Logger.log('Tautan formulir: ' + form.getPublishedUrl());
  Logger.log('Tautan edit: ' + form.getEditUrl());
  Logger.log('Spreadsheet jawaban: ' + ss.getUrl());
}

// dipanggil otomatis setiap ada kiriman: bab yang baru diambil langsung hilang dari pilihan
function saatDikirim() { perbarui_(bacaStatus_(false)); }
// dipanggil otomatis setiap jam: membaca status bab dari website (hasil tombol "Terbitkan" di dashboard)
function sinkron() { perbarui_(bacaStatus_(true)); }

function bacaStatus_(ambilBaru) {
  let s = null;
  if (ambilBaru && KONFIG.slotUrl) {
    try { const r = UrlFetchApp.fetch(KONFIG.slotUrl + '?t=' + Date.now(), { muteHttpExceptions: true }); if (r.getResponseCode() === 200) { s = JSON.parse(r.getContentText()); PROP.setProperty('STATUS', JSON.stringify(s)); } } catch (e) { Logger.log('Gagal membaca status: ' + e); }
  }
  if (!s) { const t = PROP.getProperty('STATUS'); if (t) s = JSON.parse(t); }
  return s || { batas: KONFIG.batas, buka: true, respon_terbaca: 0, bab: KONFIG.bab.map(function (b) { return { nama: b.nama, kuota: b.kuota, terisi: 0 }; }) };
}

function perbarui_(s) {
  const form = FormApp.openById(PROP.getProperty('FORM_ID'));
  // kiriman yang belum diimpor ke dashboard ikut dihitung sebagai bab terisi
  const tunda = {}; form.getResponses().slice(s.respon_terbaca || 0).forEach(function (r) { r.getItemResponses().forEach(function (ir) { if (ir.getItem().getTitle() === JUDUL_PILIHAN) { const v = String(ir.getResponse()); tunda[v] = (tunda[v] || 0) + 1; } }); });
  const tersedia = s.bab.filter(function (b) { return (b.terisi || 0) + (tunda[b.nama] || 0) < (b.kuota || 1); }).map(function (b) { return b.nama; });
  const hariIni = Utilities.formatDate(new Date(), KONFIG.zona, 'yyyy-MM-dd'); const batas = s.batas || KONFIG.batas;
  const lewat = batas && hariIni > batas; const buka = s.buka !== false && !lewat && tersedia.length > 0;
  const item = form.getItems(FormApp.ItemType.LIST).filter(function (i) { return i.getTitle() === JUDUL_PILIHAN; })[0];
  if (item && tersedia.length) item.asListItem().setChoiceValues(tersedia);
  if (batas) form.setDescription(form.getDescription().replace(/Batas pengiriman abstrak: [^\\n]*/, 'Batas pengiriman abstrak: ' + tanggalID_(batas) + (s.diperpanjang ? ' (diperpanjang)' : '') + '.'));
  form.setAcceptingResponses(buka);
  if (!buka) form.setCustomClosedFormMessage(lewat ? 'Terima kasih atas minat Anda. Batas pengiriman abstrak sudah lewat.' + (KONFIG.halaman ? ' Pantau informasi terbaru di ' + KONFIG.halaman : '') : 'Terima kasih atas minat Anda. Semua bab sudah memiliki penulis.' + (KONFIG.halaman ? ' Pantau call for chapter berikutnya di ' + KONFIG.halaman : ''));
}

function tanggalID_(iso) { const b = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']; const p = String(iso).split('-'); return +p[2] + ' ' + b[+p[1] - 1] + ' ' + p[0]; }
`;
  };
  AKSI['cfc-tambah-sub'] = async () => { S.pk.cfc.subtema.push({ id: PB.id('st'), nama: '', kuota: S.pk.cfc.model === 'tertutup' ? 1 : 3, deskripsi: '' }); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  AKSI['cfc-hapus-sub'] = async (el) => { const s = S.pk.cfc.subtema[+el.dataset.i]; if (S.pk.bab_penulis.some((b) => b.subtema_id === s.id) && !U.konfirmasi('Subtema ini sudah dipakai bab. Tetap hapus?')) return; S.pk.cfc.subtema.splice(+el.dataset.i, 1); await U.simpanProyek(S.pk, true); U.renderTetap(); };
  // catat tanggal dibuka (untuk kabar otomatis di website)
  document.addEventListener('change', (e) => { const el = e.target; if (el.dataset && el.dataset.ikat === 'pp:cfc.buka' && S.pk && el.checked && !S.pk.cfc.tanggal_buka) { S.pk.cfc.tanggal_buka = PB.hariIni(); U.simpanProyek(S.pk); } }, true);
  AKSI['bab-abstrak'] = (el) => { const b = S.pk.bab_penulis[+el.dataset.i]; const k = U.kamus(); const st = (S.pk.cfc.subtema || []).find((x) => x.id === b.subtema_id); U.modal(b.judul || 'Abstrak', `<p class="kecil">${esc((b.penulis_ids || []).map((id) => PB.namaLengkap(k[id])).join(', '))}${st ? ' · subtema ' + esc(st.nama) : ''}${b.masuk ? ' · masuk ' + esc(b.masuk) : ''}</p><div class="naskah"><p>${esc(b.abstrak || '(abstrak kosong)')}</p></div>${b.berkas_link ? `<p><a href="${esc(b.berkas_link)}" target="_blank" rel="noopener">Buka berkas di Google Drive</a></p>` : ''}<div class="aksi"><button class="utama" data-aksi="bab-status" data-i="${el.dataset.i}" data-status="abstrak_ok">Terima abstrak</button><button class="bahaya" data-aksi="bab-status" data-i="${el.dataset.i}" data-status="ditolak">Tolak</button><button data-aksi="bab-pesan" data-i="${el.dataset.i}">Pesan WA ke penulis</button></div>`, { lebar: true }); };
  AKSI['bab-status'] = async (el) => { S.pk.bab_penulis[+el.dataset.i].status = el.dataset.status; await U.simpanProyek(S.pk, true); U.tutupModal(); U.toast(`Status bab: ${HW.STATUS_BAB[el.dataset.status]}.`, 'ok'); U.renderTetap(); };
  AKSI['bab-pesan'] = (el) => {
    const p = S.pk; const b = p.bab_penulis[+el.dataset.i]; const o = U.kamus()[b.korespondensi_id || (b.penulis_ids || [])[0]] || {}; const tema = p.cfc.tema || p.judul; const pr = S.set.profil;
    const t = { abstrak: `Yth. ${PB.namaLengkap(o)}, terima kasih telah mengirim abstrak "${b.judul}" untuk buku "${tema}". Abstrak sedang kami tinjau dan hasilnya kami kabarkan${p.cfc.jadwal.pengumuman ? ' paling lambat ' + PB.tanggalID(p.cfc.jadwal.pengumuman) : ''}. Salam, ${pr.merek}.`, abstrak_ok: `Yth. ${PB.namaLengkap(o)}, selamat, abstrak "${b.judul}" diterima untuk buku "${tema}". Silakan menulis naskah lengkap dengan template bab book chapter${PB.urlDasar(pr) ? ' (' + PB.urlDasar(pr) + 'untuk-penulis/)' : ''} dan mengirimkannya${p.cfc.jadwal.naskah ? ' paling lambat ' + PB.tanggalID(p.cfc.jadwal.naskah) : ''}. Salam, ${pr.merek}.`, ditolak: `Yth. ${PB.namaLengkap(o)}, terima kasih atas abstrak "${b.judul}". Mohon maaf, abstrak ini belum dapat kami terima untuk buku "${tema}". Kami tunggu karya Anda pada kesempatan berikutnya. Salam, ${pr.merek}.` }[b.status] || `Yth. ${PB.namaLengkap(o)}, terkait bab "${b.judul}" untuk buku "${tema}": `;
    const wa = PB.waLink(o.wa, t); U.modal('Pesan ke penulis', `<pre>${esc(t)}</pre><div class="aksi">${salinTombol(t)}${wa ? `<a class="tombol" href="${esc(wa)}" target="_blank" rel="noopener">Buka WhatsApp</a>` : '<span class="kecil">Nomor WA penulis belum ada.</span>'}</div>`);
  };

  // ======================================================================
  // PROMOSI DI PROYEK (menggantikan tab Promosi versi 1.0)
  // ======================================================================
  const UK = Object.keys(D.PROMO_UKURAN);
  HW.tabPromosi = (p) => {
    const pr = p.promosi; const bc = PB.bookChapter(p); const t = S.tmp || {};
    const ukPilih = t.promo_uk || 'feed'; const cfcSeri = t.cfc_seri || 'buka';
    const url = PB.urlBuku(p, S.set.profil) || p.metadata.url_gplay;
    return `<div class="grid2"><div class="panel"><h2>Isi materi buku</h2>${root.PBHalSaran.tombol('promosi')}
      ${U.f.pilih('Label buku', 'pp:promosi.label', pr.label || 'OTOMATIS', HW.opsiLabel(p), { ket: 'dipakai di kartu Sudah terbit dan di Promosi → Promosi buku berlabel' })}${pr.label === 'KUSTOM' ? `<div class="grid2">${U.f.teks('Teks label kustom', 'pp:promosi.label_kustom', pr.label_kustom || '', { atr: { maxlength: 24 } })}${U.f.warna('Warna label', 'pp:promosi.label_warna', pr.label_warna || PR.temaWeb(S.set).aksen)}</div>` : ''}
      ${U.f.area('Kutipan dari buku (satu kutipan per paragraf; kosongkan baris di antaranya)', 'pp:promosi.kutipan_teks', pr.kutipan_teks || '', { baris: 4, ket: 'kutipan pertama dipakai di kartu; semuanya bergantian di beranda website' })}
      ${U.f.area('Poin "untuk siapa buku ini" (satu per baris, untuk buku akademik)', 'pp:promosi.poin', (pr.poin || []).join('\n'), { tipeData: 'baris', baris: 4 })}
      <p class="kecil">Kode QR mengarah ke ${url ? `<code>${esc(url)}</code>` : '<span class="kuning">halaman buku (isi domain di Profil) atau tautan Google Play</span>'}.</p></div>
      <div class="panel"><h2>Caption</h2>${HW.panelCaption('buku')}</div></div>
      <div class="panel sorot"><div class="baris" style="align-items:center"><h2 style="flex:1">Materi buku</h2>${U.f.pilih('Pratinjau ukuran', 'tmp:promo_uk', ukPilih, UK.map((k) => ({ v: k, t: D.PROMO_UKURAN[k].nama })))}<button class="utama" data-aksi="promo-buat" data-seri="buku">Buat pratinjau</button><button class="emas" data-aksi="promo-zip" data-seri="buku">⬇ Paket lengkap (ZIP, 3 ukuran)</button></div>
      <p class="kecil">Isi paket: segera terbit (selama buku belum tayang di Google Play; dengan hitung mundur bila tanggal terbit di masa depan), sudah terbit, isi (kutipan/poin), carousel 5 slide (feed), dan mockup, dalam ukuran feed 4:5, story/status 9:16, dan grup WA 1:1, ditambah caption.txt.</p><div class="galeri" id="galeri-buku"></div></div>
      ${bc ? `<div class="panel"><div class="baris" style="align-items:center"><h2 style="flex:1">Seri call for chapter</h2>${U.f.pilih('Materi', 'tmp:cfc_seri', cfcSeri, Object.entries(PR.CFC).map(([k, v]) => ({ v: k, t: v.nama })).concat([{ v: 'carousel', t: 'Carousel subtema (feed)' }]))}<button class="utama" data-aksi="promo-buat" data-seri="cfc">Buat pratinjau</button><button class="emas" data-aksi="promo-zip" data-seri="cfc">⬇ Materi ini (ZIP, 3 ukuran)</button></div>
        <p class="kecil">Urutan yang disarankan: <b>Pembukaan</b> → <b>Subtema yang masih terbuka</b> (pertengahan) → <b>Sisa slot</b> dan <b>Tenggat H-7/H-1</b> → <b>Pengumuman kontributor</b> → <b>Sudah terbit</b>. Angka slot dan hari diambil otomatis dari data proyek.${p.cfc.buka ? '' : ' <span class="kuning">Call for chapter belum ditandai "Dibuka" di tab Naskah.</span>'}</p>
        <div class="grid2"><div class="galeri" id="galeri-cfc"></div><div>${HW.panelCaption('cfc')}</div></div></div>` : ''}`;
  };
  HW.opsiLabel = (p) => [{ v: 'OTOMATIS', t: `Otomatis (${PR.labelOtomatis(p)})` }].concat((D.LABEL_PROMO || []).map((x) => ({ v: x.v, t: x.v })), [{ v: 'KUSTOM', t: 'Kustom…' }, { v: 'TANPA', t: 'Tanpa label' }]);
  HW.panelCaption = (seri) => `<div id="caption-${seri}"><p class="kosong">Klik "Buat pratinjau".</p></div>`;
  const tampilCaption = (seri, cap) => { const el = document.getElementById('caption-' + seri); if (!el) return; el.innerHTML = [['Instagram', cap.ig], ['WhatsApp (grup/pribadi)', cap.wa], cap.status ? ['Status WA / story', cap.status] : null].filter(Boolean).map(([j, t]) => `<h3>${j}</h3><pre>${esc(t)}</pre>${salinTombol(t)}`).join(''); };
  const ctxPromo = async (p) => { const c = U.ctx(p); const sp = await U.sampulData(p); return { c, sampul: sp.depan }; };
  const materiBuku = async (p, ukuran) => {
    const { c, sampul } = await ctxPromo(p); const d = await PR.dataBuku(p, c, sampul); const out = [];
    for (const uk of ukuran) { let n = 1; for (const [k, v] of Object.entries(PR.BUKU)) { if (k === 'segera' && PB.sudahTerbit(p) && p.metadata.url_gplay) continue; out.push({ nama: `${uk}/${String(n++).padStart(2, '0')}-${k}.jpg`, c: await v.buat(d, uk), uk }); } }
    if (ukuran.includes('feed')) { (PR.carouselBuku(d)).forEach((cv, i) => out.push({ nama: `feed/carousel-${i + 1}.jpg`, c: cv, uk: 'feed' })); out.push({ nama: 'feed/mockup.jpg', c: await SP.mockup(p, c, sampul), uk: 'feed' }); }
    return { out, cap: PR.captionBuku(d) };
  };
  const materiCfc = async (p, seri, ukuran) => {
    const { c, sampul } = await ctxPromo(p); const d = await PR.dataCfc(p, c, sampul); const out = [];
    if (seri === 'carousel') PR.carouselCfc(d).forEach((cv, i) => out.push({ nama: `feed/cfc-subtema-${i + 1}.jpg`, c: cv, uk: 'feed' }));
    else for (const uk of ukuran) out.push({ nama: `${uk}/cfc-${seri}.jpg`, c: await PR.CFC[seri].buat(d, uk), uk });
    return { out, cap: PR.captionCfc(d, seri === 'carousel' ? 'buka' : seri) };
  };
  const gambarGaleri = (id, out) => { const g = document.getElementById(id); if (g) g.innerHTML = out.map((x) => `<figure><img src="${SP.keData(x.c, 'image/jpeg', 0.8)}" alt=""><figcaption>${esc(x.nama)}</figcaption></figure>`).join('') || '<p class="kosong">Tidak ada materi.</p>'; };
  AKSI['promo-buat'] = async (el) => { const p = S.pk; const uk = (S.tmp && S.tmp.promo_uk) || 'feed'; S.tmp = S.tmp || {};
    if (el.dataset.seri === 'buku') { const r = await U.sibuk('Membuat materi…', () => materiBuku(p, [uk])); if (!r) return; S.tmp.promo_siap = { id: p.id, seri: 'buku', uk }; gambarGaleri('galeri-buku', r.out); tampilCaption('buku', r.cap); }
    else { const seri = S.tmp.cfc_seri || 'buka'; const r = await U.sibuk('Membuat materi…', () => materiCfc(p, seri, [uk])); if (!r) return; gambarGaleri('galeri-cfc', r.out); tampilCaption('cfc', r.cap); } };
  AKSI['promo-zip'] = async (el) => { const p = S.pk; const nama = PB.namaBerkas(p.judul);
    const b = await U.sibuk('Membuat paket promosi (3 ukuran)…', async () => { if (el.dataset.seri === 'buku') { const r = await materiBuku(p, UK); return PR.zip(r.out, PR.teksCaption(p.judul, r.cap)); } const seri = (S.tmp && S.tmp.cfc_seri) || 'buka'; const r = await materiCfc(p, seri, UK); return PR.zip(r.out, PR.teksCaption(`Call for chapter: ${p.cfc.tema || p.judul} (${seri})`, r.cap)); });
    if (b) U.unduh(b, `${nama} - promosi ${el.dataset.seri === 'buku' ? 'buku' : 'cfc ' + ((S.tmp && S.tmp.cfc_seri) || 'buka')}.zip`); };

  // ======================================================================
  // HALAMAN PROMOSI (undangan penulis + daftar buku)
  // ======================================================================
  HAL.promosi = async () => {
    S.pk = null; const t = S.tmp || {}; const lini = t.undangan_lini || 'akademik'; const pr = S.set.profil;
    const diWeb = S.proyek.filter(PB.diWebsite); const cfc = S.proyek.filter(PB.cfcTerbuka);
    return `<h1>Promosi</h1>${HW.panelEtalase()}<div class="panel sorot"><div class="baris" style="align-items:center"><h2 style="flex:1">Undangan untuk penulis</h2>${U.f.pilih('Lini', 'tmp:undangan_lini', lini, [{ v: 'akademik', t: 'Akademik (dosen & peneliti)' }, { v: 'novel', t: 'Novel' }])}<button class="utama" data-aksi="undangan-buat">Buat pratinjau</button><button class="emas" data-aksi="undangan-zip">⬇ Paket (ZIP, 3 ukuran + caption)</button></div>
      <p class="kecil">Untuk feed IG, story/status WA, dan grup WA. Kode QR mengarah ke ${PB.urlDasar(pr) ? `<code>${esc(PB.urlDasar(pr))}untuk-penulis/</code>` : pr.form_naskah ? 'formulir naskah' : '<span class="kuning">halaman Untuk Penulis (isi domain di Profil)</span>'}. Tidak memuat harga jasa; rincian dikirim pribadi lewat PDF Rincian Layanan (Bisnis → Daftar harga).</p>
      <div class="grid2"><div class="galeri" id="galeri-undangan"><p class="kosong">Klik "Buat pratinjau".</p></div><div>${HW.panelCaption('undangan')}</div></div></div>
      <div class="grid2"><div class="panel"><h2>Promosi per buku</h2><p class="kecil">Materi setiap buku dibuat di tab Promosi proyeknya.</p><ul>${diWeb.map((p) => `<li><a href="#/proyek/${p.id}/promosi">${esc(p.judul)}</a> <span class="kecil">${PB.sudahTerbit(p) ? 'terbit' : 'segera terbit'}</span></li>`).join('') || '<li class="kosong">Belum ada buku yang tampil di website.</li>'}</ul></div>
      <div class="panel"><h2>Call for chapter terbuka</h2><ul>${cfc.map((p) => { const sl = PB.cfcSlot(p); return `<li><a href="#/proyek/${p.id}/promosi">${esc(p.cfc.tema || p.judul)}</a> <span class="kecil">${sl.sisa}/${sl.kuota} slot${p.cfc.jadwal.abstrak ? ' · abstrak ' + PB.tanggalID(p.cfc.jadwal.abstrak) : ''}</span></li>`; }).join('') || '<li class="kosong">Tidak ada.</li>'}</ul></div></div>`;
  };
  // ---------------- promosi buku berlabel (etalase) ----------------
  const bukuEtalase = () => S.proyek.filter((p) => !['ditolak', 'arsip'].includes(p.status)).sort((a, b) => (PB.diWebsite(b) - PB.diWebsite(a)) || String(a.judul || '').localeCompare(String(b.judul || ''), 'id'));
  const pilihanEtalase = () => { const t = (S.tmp && S.tmp.etalase) || {}; return bukuEtalase().filter((p) => t[p.id]); };
  HW.panelEtalase = () => {
    const t = S.tmp || {}; const daftar = bukuEtalase(); const pilih = t.etalase || {}; const uk = t.etalase_uk || 'feed';
    const baris = daftar.map((p) => { const pr = p.promosi || {}; const st = PB.sudahTerbit(p) ? `<span class="badge b-selesai">Terbit</span>` : p.metadata.tanggal_terbit ? `<span class="badge b-peringatan">Terbit ${esc(PB.tanggalID(p.metadata.tanggal_terbit))}</span>` : '<span class="badge b-peringatan">Belum terbit</span>';
      const kustom = pr.label === 'KUSTOM' ? `<div class="baris" style="margin-top:4px">${U.f.teks('Teks', `pr:${p.id}:promosi.label_kustom`, pr.label_kustom || '', { atr: { maxlength: 24, placeholder: 'mis. EDISI SPESIAL' } })}${U.f.warna('Warna', `pr:${p.id}:promosi.label_warna`, pr.label_warna || PR.temaWeb(S.set).aksen)}</div>` : '';
      return `<tr><td><input type="checkbox" data-ikat="tmp:etalase.${p.id}" data-tipe="bool"${pilih[p.id] ? ' checked' : ''}></td><td><a href="#/proyek/${p.id}/promosi">${esc(p.judul || '(tanpa judul)')}</a><div class="kecil">${esc(PB.jenis(p).nama)}${PB.diWebsite(p) ? '' : ' · <span class="kuning">belum tampil di website</span>'}</div></td><td>${st}</td><td><select data-ikat="pr:${p.id}:promosi.label" data-render="1">${HW.opsiLabel(p).map((x) => `<option value="${esc(x.v)}"${x.v === (pr.label || 'OTOMATIS') ? ' selected' : ''}>${esc(x.t)}</option>`).join('')}</select>${kustom}</td></tr>`; }).join('');
    return `<div class="panel sorot"><div class="baris" style="align-items:center"><h2 style="flex:1">Promosi buku berlabel</h2><button class="kecil" data-aksi="etalase-pilih-web">Pilih semua yang tampil di website</button><button class="kecil" data-aksi="etalase-kosongkan">Kosongkan pilihan</button></div>
      <p class="kecil">Centang buku yang dipromosikan dan pilih labelnya. Label tampil sebagai pita di pojok kiri atas sampul dan mockup. <b>Otomatis</b> mengikuti status: Segera terbit sebelum tanggal terbit, Baru terbit sampai 30 hari setelahnya, lalu Terbit. Label yang sama dipakai di tab Promosi tiap proyek.</p>
      <table class="tabel"><tr><th>Pilih</th><th>Buku</th><th>Status</th><th>Label</th></tr>${baris || '<tr><td colspan="4" class="kosong">Belum ada proyek.</td></tr>'}</table>
      <div class="baris" style="align-items:end;margin-top:10px">${U.f.pilih('Pratinjau ukuran', 'tmp:etalase_uk', uk, UK.map((k) => ({ v: k, t: D.PROMO_UKURAN[k].nama })), { render: false })}${U.f.teks('Judul rak (bila 2 buku atau lebih)', 'tmp:etalase_judul', t.etalase_judul || '', { atr: { placeholder: 'Buku pilihan untukmu' } })}<button class="utama" data-aksi="etalase-buat">Buat pratinjau</button><button class="emas" data-aksi="etalase-zip">⬇ Paket (ZIP, 3 ukuran + caption)</button></div>
      <p class="kecil">Untuk setiap buku: kartu bersampul berlabel (feed 4:5, story 9:16, grup WA 1:1), mockup ponsel, dan sampul berlabel. Bila memilih 2 buku atau lebih, ada juga gambar rak (maks. 6 buku) dengan kode QR ke katalog.</p>
      <div class="grid2"><div class="galeri" id="galeri-etalase"><p class="kosong">Klik "Buat pratinjau".</p></div><div>${HW.panelCaption('etalase')}</div></div></div>`;
  };
  AKSI['etalase-pilih-web'] = () => { S.tmp = S.tmp || {}; S.tmp.etalase = Object.assign({}, S.tmp.etalase); bukuEtalase().filter(PB.diWebsite).forEach((p) => { S.tmp.etalase[p.id] = true; }); U.render(); };
  AKSI['etalase-kosongkan'] = () => { S.tmp = S.tmp || {}; S.tmp.etalase = {}; U.render(); };
  const materiEtalase = async (ukuran) => {
    await SP.siapkanFont(); const pilih = pilihanEtalase(); if (!pilih.length) throw new Error('Centang minimal satu buku.');
    const out = []; const caps = []; const rak = [];
    for (const p of pilih) {
      const c = U.ctx(p); const sampul = SP.keData(await SP.depanAkhir(p, c, 1600), 'image/jpeg', 0.92); const d = await PR.dataBuku(p, c, sampul);
      d.label = PR.labelBuku(p); d.warnaLabel = PR.warnaLabel(p, S.set); const nama = PB.namaBerkas(p.judul || 'buku');
      for (const uk of ukuran) out.push({ nama: `${nama}/${uk}.jpg`, c: PR.kartuLabel(d, uk), uk });
      out.push({ nama: `${nama}/mockup.jpg`, c: await PR.mockupBerlabel(p, c, sampul, d.label, d.warnaLabel) });
      const sb = PR.sampulBerlabel(d.sampul, d.label, d.warnaLabel); if (sb) out.push({ nama: `${nama}/sampul-berlabel.jpg`, c: sb });
      caps.push({ judul: p.judul, cap: PR.captionLabel(d) }); rak.push({ img: d.sampul, label: d.label, warna: d.warnaLabel, judul: p.judul, byline: d.byline, url: d.url });
    }
    let capRak = null; const judulRak = (S.tmp && S.tmp.etalase_judul) || '';
    if (pilih.length > 1) { const dp = await PR.dataPenerbit(S.set); for (const uk of ukuran) out.unshift({ nama: `rak/${uk}.jpg`, c: PR.rakLabel(dp, rak, uk, judulRak), uk }); capRak = PR.captionRak(dp, rak, judulRak); if (pilih.length > 6) U.toast('Gambar rak memuat 6 buku pertama; semua buku tetap ada di caption dan folder masing-masing.', 'peringatan'); }
    return { out, caps, capRak, judulRak };
  };
  AKSI['etalase-buat'] = async () => { const uk = (S.tmp && S.tmp.etalase_uk) || 'feed'; const r = await U.sibuk('Membuat materi…', () => materiEtalase([uk])); if (!r) return; gambarGaleri('galeri-etalase', r.out); tampilCaption('etalase', r.capRak || r.caps[0].cap); };
  AKSI['etalase-zip'] = async () => {
    const b = await U.sibuk('Membuat paket promosi berlabel…', async () => { const r = await materiEtalase(UK); const teks = (r.capRak ? [PR.teksCaption(`Rak: ${r.judulRak || 'Buku pilihan untukmu'}`, r.capRak)] : []).concat(r.caps.map((x) => PR.teksCaption(x.judul, x.cap))).join('\n\n');
      return PR.zip(r.out, teks, 'Setiap folder buku: feed.jpg (feed IG 4:5), story.jpg (story IG / status WA 9:16), wa.jpg (grup WA 1:1), mockup.jpg, dan sampul-berlabel.jpg.\nFolder rak/ (bila ada): beberapa buku dalam satu gambar dengan kode QR ke katalog.\nCaption semua materi ada di caption.txt.\n'); });
    if (b) U.unduh(b, `Promosi buku berlabel ${PB.hariIni()}.zip`); };
  const materiUndangan = async (lini, ukuran) => { const d = await PR.dataPenerbit(S.set); const out = []; for (const uk of ukuran) out.push({ nama: `${uk}/undangan-${lini}.jpg`, c: PR.undangan(d, lini, uk), uk }); return { out, cap: PR.captionUndangan(d, lini) }; };
  AKSI['undangan-buat'] = async () => { const lini = (S.tmp && S.tmp.undangan_lini) || 'akademik'; const r = await U.sibuk('Membuat materi…', async () => { await SP.siapkanFont(); return materiUndangan(lini, UK); }); if (!r) return; gambarGaleri('galeri-undangan', r.out); tampilCaption('undangan', r.cap); };
  AKSI['undangan-zip'] = async () => { const lini = (S.tmp && S.tmp.undangan_lini) || 'akademik'; const b = await U.sibuk('Membuat paket…', async () => { await SP.siapkanFont(); const r = await materiUndangan(lini, UK); return PR.zip(r.out, PR.teksCaption(`Undangan penulis (${lini})`, r.cap)); }); if (b) U.unduh(b, `Undangan penulis ${lini}.zip`); };

  // ======================================================================
  // HALAMAN WEBSITE
  // ======================================================================
  const TAB_W = [['ekspor', 'Ekspor & unggah'], ['buku', 'Buku di website'], ['layanan', 'Layanan Penerbitan'], ['konten', 'Konten'], ['kabar', 'Kabar'], ['tampilan', 'Tampilan'], ['formulir', 'Formulir naskah']];
  const opsiWeb = (cuplikan) => ({
    sampul: async (p) => (p.sampul.jadi || p.sampul.gambar || p.sampul.mini ? (await U.sampulData(p)).depan : ''),
    cuplikan: cuplikan ? async (p) => { if (!(p.naskah || (p.bab_penulis || []).some((b) => b.naskah))) return null; const h = await U.buatPdf(p, { sampul: true, belakang: false, cuplikan: true, maks_px_gambar: 1400, kualitas_gambar: 0.75 }); return h.blob; } : null,
    template: async (j) => root.PBDocx.buatTemplate(j, { lini: U.lini(root.PBDocx.TEMPLATE[j].lini) }),
    progres: (t) => { const el = document.querySelector('.memuat'); if (el) el.textContent = t; }
  });
  HAL.website = async (r) => {
    S.pk = null; const tab = r.id || 'ekspor'; const pr = S.set.profil; const web = S.set.web; let isi = '';
    const diWeb = S.proyek.filter(PB.diWebsite); const cfc = S.proyek.filter(PB.cfcTerbuka);
    if (tab === 'ekspor') {
      const cek = W.periksa({ profil: pr, web: S.set.web }, diWeb.map((p) => ({ p, judul: p.judul, adaSampul: !!(p.sampul.jadi || p.sampul.mini || p.sampul.gambar), segera: !PB.sudahTerbit(p) })), cfc).concat(root.PBLayanan ? root.PBLayanan.periksa(S.set) : []);
      isi = `<div class="grid2"><div class="panel sorot"><h2>Bangun website</h2><dl class="dl"><dt>Domain</dt><dd>${PB.domain(pr) && !/contoh\.id$/.test(PB.domain(pr)) ? esc(PB.domain(pr)) : '<span class="kuning">belum diisi (Profil → Website)</span>'}</dd><dt>Buku tampil</dt><dd>${diWeb.filter(PB.sudahTerbit).length} terbit · ${diWeb.filter((p) => !PB.sudahTerbit(p)).length} segera terbit</dd><dt>Call for chapter</dt><dd>${cfc.length} dibuka</dd><dt>Kabar manual</dt><dd>${(S.set.kabar || []).length}</dd></dl>
        ${U.f.cek('Sertakan cuplikan PDF tiap buku terbit (lebih lama, untuk Google Scholar)', 'tmp:web_cuplikan', S.tmp && S.tmp.web_cuplikan != null ? S.tmp.web_cuplikan : true)}
        <div class="aksi"><button class="utama" data-aksi="web-pratinjau">Pratinjau website</button><button class="emas" data-aksi="web-zip">⬇ Ekspor ZIP untuk diunggah</button></div>
        <p class="kecil">ZIP hanya berisi konten publik: sampul, sinopsis, cuplikan, profil penerbit, dan template naskah. Naskah lengkap, data penulis selain nama/afiliasi/biodata, dan keuangan tidak ikut.</p></div>
        <div class="panel ${cek.length ? 'peringatan' : ''}"><h2>Pemeriksaan sebelum unggah</h2>${cek.length ? `<ul>${cek.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="hijau">Siap diunggah.</p>'}
        <p class="kecil">Syarat akun ISBN (Perpusnas 11/2025 Pasal 5): website aktif & rutin diperbarui, memakai domain sendiri, memuat identitas penerbit, menjadi katalog buku terbit, menautkan judul yang sedang diajukan ISBN (label "Segera terbit"), menyediakan akses distribusi, dan <b>tidak mempromosikan jasa penerbitan yang menawarkan ISBN</b>.</p></div></div>
        ${HW.panelGitHub()}
        <details class="panel"><summary><b>Cara unggah manual lewat ZIP (cadangan)</b></summary><pre>${esc(W.petunjuk(pr))}</pre></details>`;
    } else if (tab === 'buku') {
      const daftar = S.proyek.filter((p) => !['ditolak', 'arsip'].includes(p.status)).sort((a, b) => (b.diubah || '').localeCompare(a.diubah || ''));
      isi = `<p class="kecil">Centang buku yang tampil di website. Buku tanpa tanggal terbit (atau tanggalnya di masa depan) tampil dengan label "Segera terbit". Saat paket ISBN diunduh, buku otomatis dicentang karena halaman katalognya wajib ada saat pengajuan.</p><table class="tabel"><tr><th>Tampil</th><th>Buku</th><th>Status</th><th>Alamat halaman</th><th>Kelengkapan</th></tr>${daftar.map((p) => `<tr><td><input type="checkbox" data-web-tampil="${p.id}"${p.web.tampil ? ' checked' : ''}></td><td><a href="#/proyek/${p.id}/isbn">${esc(p.judul || '(tanpa judul)')}</a><div class="kecil">${esc(PB.jenis(p).nama)}</div></td><td>${PB.sudahTerbit(p) ? '<span class="badge b-selesai">Terbit</span>' : '<span class="badge b-peringatan">Segera terbit</span>'}</td><td class="kecil"><code>buku/${esc(PB.slugBuku(p))}/</code></td><td class="kecil">${[p.sampul.jadi || p.sampul.mini ? '' : 'sampul', p.metadata.sinopsis ? '' : 'sinopsis', PB.sudahTerbit(p) && !p.metadata.url_gplay ? 'tautan Google Play' : '', PB.sudahTerbit(p) && !p.metadata.harga_jual ? 'harga' : ''].filter(Boolean).map((x) => `<span class="kuning">${x}</span>`).join(', ') || '<span class="hijau">lengkap</span>'}</td></tr>`).join('') || '<tr><td colspan="5" class="kosong">Belum ada proyek.</td></tr>'}</table>`;
    } else if (tab === 'layanan') {
      isi = root.PBHalLayanan ? root.PBHalLayanan.panel() : '<p>Modul layanan belum dimuat. Muat ulang dashboard.</p>';
    } else if (tab === 'konten') {
      isi = `<p class="kecil">Teks website. Tulis **tebal** dengan dua bintang. Harga jasa cukup diatur di tab Layanan Penerbitan, dan jangan menulis kalimat yang menawarkan ISBN.</p><div class="grid2"><div>
        ${S.set.profil.tagline ? `<p class="kecil"><b>Slogan beranda:</b> ${esc(S.set.profil.tagline)} <span class="redup">(dari Pengaturan → Profil → Tagline)</span></p>` : U.f.teks('Slogan (judul beranda)', 'set:web.tagline', web.tagline, { ket: 'isi Tagline di Profil agar dipakai di semua tempat' })}${U.f.area('Misi (di bawah slogan)', 'set:web.misi', web.misi, { baris: 3 })}${U.f.area('Tentang kami', 'set:web.tentang', web.tentang, { baris: 5 })}
        ${U.f.area('Lini akademik (panel beranda)', 'set:web.lini_akademik', web.lini_akademik, { baris: 2 })}${U.f.area('Lini novel (panel beranda)', 'set:web.lini_novel', web.lini_novel, { baris: 2 })}
        ${U.f.area('Tiga langkah terbit (satu per baris)', 'set:web.langkah', (web.langkah || []).join('\n'), { tipeData: 'baris', baris: 3 })}
        ${U.f.area('Manfaat lini akademik (untuk undangan, satu per baris)', 'set:web.manfaat_akademik', (web.manfaat_akademik || []).join('\n'), { tipeData: 'baris', baris: 3 })}${U.f.area('Manfaat lini novel (satu per baris)', 'set:web.manfaat_novel', (web.manfaat_novel || []).join('\n'), { tipeData: 'baris', baris: 3 })}</div><div>
        ${U.f.area('Skema penerbitan (tanpa angka)', 'set:web.skema', web.skema, { baris: 5 })}${U.f.area('Ketentuan naskah (satu per baris)', 'set:web.standar', (web.standar || []).join('\n'), { tipeData: 'baris', baris: 5 })}
        ${U.f.area('Kebijakan editorial & etika publikasi', 'set:web.kebijakan', web.kebijakan, { baris: 12 })}
        <label>Pertanyaan umum <span class="kecil">satu per baris: pertanyaan | jawaban</span><textarea data-faq="1" rows="6">${esc((web.faq || []).map(([q, a]) => `${q} | ${a}`).join('\n'))}</textarea></label>
        <button class="kecil" data-aksi="web-reset-konten">Kembalikan semua teks bawaan</button></div></div>
        <div class="panel"><h2>Template naskah di Google Drive</h2><p class="kecil">Unduh template dari dashboard, unggah ke Google Drive akun penerbit, klik Bagikan → "Siapa saja yang memiliki link" sebagai Pelihat, lalu tempel tautannya di sini. Tombol di website langsung mengunduh berkas .docx asli (fitur otomatis Word tetap utuh). Pastikan berkas di Drive tetap berformat Word (ikon "W"), bukan dikonversi ke Google Dokumen. Bila kosong, template disertakan sebagai berkas di website.</p>
        ${[['akademik', 'Buku akademik'], ['book_chapter', 'Bab book chapter'], ['novel', 'Novel']].map(([k, n]) => `<div class="baris" style="align-items:flex-end">${U.f.teks('Tautan Drive: ' + n, 'set:web.template_drive.' + k, (web.template_drive || {})[k] || '')}<button class="kecil" data-aksi="unduh-template" data-jenis="${k}">Unduh template</button></div>`).join('')}${U.f.teks('Tautan folder semua template (opsional)', 'set:web.template_drive.folder', (web.template_drive || {}).folder || '', { ket: 'menampilkan tombol "Lihat semua template" di website' })}</div>`;
    } else if (tab === 'kabar') {
      const otomatis = W.kabar(S, diWeb.map((p) => ({ p, judul: p.judul, slug: PB.slugBuku(p), segera: !PB.sudahTerbit(p) })), cfc).filter((k) => k.otomatis);
      isi = `<p class="kecil">Kabar membuat website terlihat rutin diperbarui. Buku terbit dan call for chapter yang dibuka otomatis menjadi kabar; tambahkan kabar lain di sini (misalnya peluncuran, kerja sama, pelatihan menulis).</p>
        <form data-kirim="kabar-simpan" class="baris"><label>Tanggal<input type="date" name="tanggal" value="${PB.hariIni()}" required></label><label>Judul<input name="judul" required></label><label>Isi singkat<input name="isi"></label><label>Tautan (opsional)<input name="tautan" placeholder="https://… atau katalog/"></label><button class="utama" type="submit">Tambah</button></form>
        <table class="tabel"><tr><th>Tanggal</th><th>Judul</th><th>Isi</th><th></th></tr>${(S.set.kabar || []).slice().sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '')).map((k) => `<tr><td>${PB.tanggalID(k.tanggal)}</td><td>${esc(k.judul)}</td><td class="kecil">${esc(k.isi || '')}</td><td><button class="kecil bahaya" data-aksi="kabar-hapus" data-id="${k.id}">×</button></td></tr>`).join('') || '<tr><td colspan="4" class="kosong">Belum ada kabar manual.</td></tr>'}</table>
        <h3>Kabar otomatis</h3><ul class="kecil">${otomatis.map((k) => `<li>${PB.tanggalID(k.tanggal)} · ${esc(k.judul)}</li>`).join('') || '<li class="kosong">Belum ada.</li>'}</ul>`;
    } else if (tab === 'tampilan') {
      const t = W.tema(S.set);
      isi = `<div class="grid2"><div>${U.f.pilih('Preset warna', 'set:web.tema', web.tema || 'klasik', Object.entries(D.TEMA_WEB).map(([k, v]) => ({ v: k, t: v.nama })))}
        <div class="baris">${['utama', 'aksen', 'akademik', 'novel', 'latar'].map((k) => `<label style="flex:0 0 auto">${{ utama: 'Utama', aksen: 'Aksen', akademik: 'Lini akademik', novel: 'Lini novel', latar: 'Latar' }[k]}<input type="color" data-ikat="set:web.warna.${k}" data-render="1" value="${esc(t[k])}"></label>`).join('')}</div>
        <button class="kecil" data-aksi="web-reset-warna">Kembali ke preset</button><p class="kecil">Begitu logo jadi, sesuaikan warna utama dan aksen dengan logo; seluruh website dan materi undangan ikut berubah.</p>
        ${U.f.angka('Tampilkan angka statistik di beranda bila judul terbit mencapai', 'set:web.ambang_statistik', web.ambang_statistik)}${U.f.teks('Instagram (tanpa @)', 'set:web.instagram', web.instagram || pr.instagram || '')}</div>
        <div><h3>Contoh</h3><div style="background:${esc(t.latar)};border-radius:12px;padding:20px;border:1px solid #ddd"><div style="font:400 28px 'DM Serif Display',serif;color:${esc(t.tinta)}">${esc(S.set.profil.tagline || web.tagline)}</div><p style="color:#555">${esc(web.misi)}</p><span style="display:inline-block;background:${esc(t.utama)};color:#fff;padding:10px 18px;border-radius:99px;font-weight:600">Jelajahi katalog</span> <span style="display:inline-block;background:${esc(t.aksen)};padding:10px 18px;border-radius:99px;font-weight:600">Kirim naskah</span>
        <div class="grid2" style="margin-top:16px"><div style="background:${esc(t.akademik)};color:#fff;border-radius:10px;padding:18px;font:400 22px 'DM Serif Display',serif">Akademik</div><div style="background:${esc(t.novel)};color:#fff;border-radius:10px;padding:18px;font:400 22px 'DM Serif Display',serif">Novel</div></div></div></div></div>`;
    } else if (tab === 'formulir') {
      isi = `<div class="grid2"><div class="panel"><h2>Formulir kirim naskah</h2>${U.f.teks('Tautan Google Form kirim naskah', 'set:profil.form_naskah', pr.form_naskah)}<p class="kecil">Tampil sebagai tombol "Kirim naskah" di website, di undangan penulis, dan di pesan Rincian Layanan.</p>
        <h3>Pertanyaan yang disarankan</h3><ol class="kecil"><li>Nama lengkap dengan gelar</li><li>Institusi/afiliasi</li><li>Email</li><li>Nomor WhatsApp</li><li>NIDN/NIP/NUPTK (opsional)</li><li>Penulis pendamping (bila ada; satu nama per baris, dengan gelar)</li><li>Jenis naskah (Buku ajar / Buku referensi / Monograf / Book chapter / Novel / Antologi)</li><li>Bidang ilmu (akademik) atau Genre (fiksi)</li><li>Nama pena (fiksi, bila ada)</li><li>Judul naskah</li><li>Sinopsis atau ringkasan</li><li>Unggah naskah (.docx saja)</li><li>Centang: pernyataan keaslian karya</li><li>Centang: menyetujui kebijakan editorial</li></ol>
        <p class="kecil">Pertanyaan unggah file mewajibkan pengirim masuk akun Google, dan berkas tersimpan di Google Drive pemilik formulir. Buat formulir dari akun Google penerbit.</p>
        <h3>Impor jawaban</h3><p class="kecil">Google Form → Jawaban → Tautkan ke Spreadsheet → File → Download → .csv, lalu unggah di sini. Baris yang sudah diimpor dilewati.</p><label>CSV jawaban formulir naskah<input type="file" accept=".csv,.txt" data-unggah="impor-naskah"></label>
        <h3>Tarik jawaban otomatis (Apps Script)</h3><p class="kecil">Tanpa unduh-unggah CSV: sekali pasang skrip kecil di Google Form, lalu cukup tekan "Tarik jawaban baru". Formulirnya tidak diubah.</p>
        <div class="aksi"><button class="kecil" data-aksi="tarik-skrip">${(S.set.web.tarik || {}).kunci ? 'Lihat/buat ulang skrip' : '1. Buat skrip + kunci rahasia'}</button></div>
        <details${(S.set.web.tarik || {}).url ? '' : ' open'}><summary class="kecil"><b>Tutorial pemasangan skrip (sekali, ±5 menit)</b></summary>${HW.tutorialTarik()}</details>
        ${U.f.teks('2. URL aplikasi web (berakhiran /exec)', 'set:web.tarik.url', (S.set.web.tarik || {}).url || '', { render: true })}
        <div class="aksi"><button class="utama" data-aksi="tarik-jawaban"${(S.set.web.tarik || {}).url && (S.set.web.tarik || {}).kunci ? '' : ' disabled'}>⟳ Tarik jawaban baru</button>${(S.set.web.tarik || {}).terakhir ? ` <span class="kecil">terakhir ${PB.tanggalID((S.set.web.tarik || {}).terakhir)}</span>` : ''}</div><p class="kecil">${(S.set.impor_form || []).filter((x) => x.startsWith('naskah:')).length} baris pernah diimpor.</p></div>
        <div class="panel"><h2>Formulir call for chapter</h2><p class="kecil">Satu Google Form untuk setiap judul book chapter. Tautannya diisi di tab Naskah proyek (panel Call for chapter), dan jawabannya diimpor di sana.</p><h3>Pertanyaan yang disarankan</h3><ol class="kecil"><li>Judul buku (isi otomatis lewat "Dapatkan link isian otomatis")</li><li>Nama penulis utama dengan gelar</li><li>Penulis lain (pisahkan dengan titik koma)</li><li>Institusi/afiliasi</li><li>Email</li><li>Nomor WhatsApp</li><li>Subtema (pilihan ganda, sama persis dengan subtema di dashboard)</li><li>Judul bab</li><li>Abstrak (150–250 kata)</li></ol></div></div>`;
    }
    return `<h1>Website</h1><div class="tabs">${TAB_W.map(([k, n]) => `<button class="tab${tab === k ? ' aktif' : ''}" data-aksi="nav" data-ke="#/website/${k}">${n}</button>`).join('')}</div><div class="panel">${isi}</div>`;
  };
  document.addEventListener('change', async (e) => {
    const el = e.target; if (!el.dataset) return;
    if (el.dataset.webTampil) { const p = U.proyek(el.dataset.webTampil); p.web.tampil = el.checked; await U.simpanProyek(p, true); U.toast(el.checked ? 'Tampil di website.' : 'Disembunyikan dari website.', 'ok'); }
    if (el.dataset.faq) { S.set.web.faq = el.value.split('\n').map((x) => x.split('|').map((y) => y.trim())).filter((x) => x[0]).map((x) => [x[0], x.slice(1).join(' | ')]); await U.simpanSet('web'); }
  });
  AKSI['web-reset-konten'] = async () => { if (!U.konfirmasi('Kembalikan semua teks website ke bawaan?')) return; const { tema, warna, instagram } = S.set.web; S.set.web = Object.assign(PB.salin(D.WEB_BAWAAN), { tema, warna, instagram }); await U.simpanSet('web'); U.renderTetap(); };
  AKSI['web-reset-warna'] = async () => { S.set.web.warna = null; await U.simpanSet('web'); U.renderTetap(); };
  AKSI['kabar-simpan'] = async (f) => { const d = U.dataForm(f); S.set.kabar.push({ id: PB.id('kb'), tanggal: d.tanggal, judul: d.judul.trim(), isi: (d.isi || '').trim(), tautan: (d.tautan || '').trim() }); await U.simpanSet('kabar'); U.renderTetap(); };
  AKSI['kabar-hapus'] = async (el) => { S.set.kabar = S.set.kabar.filter((k) => k.id !== el.dataset.id); await U.simpanSet('kabar'); U.renderTetap(); };
  const pakaiCuplikan = () => !(S.tmp && S.tmp.web_cuplikan === false);
  // ---------------- Terbitkan langsung ke GitHub ----------------
  const GH = root.PBGitHub; const REPO_BAWAAN = 'laraya-mrk/laraya-mrk.github.io';
  const ghSet = () => { const w = S.set.web; if (!w.github) w.github = { repo: REPO_BAWAAN, cabang: 'main' }; return w.github; };
  const tgl = (d) => (d ? new Date(d + (d.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
  HW.panelGitHub = () => {
    const g = ghSet(); const sisa = GH.sisaHari(g.kedaluwarsa); const t = g.terakhir;
    const status = !g.token ? '<span class="kuning">Token belum disimpan.</span>'
      : sisa != null && sisa < 0 ? `<span class="merah">Token kedaluwarsa sejak ${tgl(g.kedaluwarsa)}. Buat token baru lalu simpan di sini.</span>`
        : sisa != null && sisa <= 14 ? `<span class="kuning">Token tersimpan (terenkripsi), berakhir ${tgl(g.kedaluwarsa)}: tinggal ${sisa} hari. Siapkan token pengganti.</span>`
          : `<span class="hijau">Token tersimpan (terenkripsi)${g.kedaluwarsa ? `, berlaku sampai ${tgl(g.kedaluwarsa)}` : ''}.</span>`;
    return `<div class="panel" id="panel-github"><h2>Terbitkan langsung ke ${esc(PB.domain(pr0()) || 'website')}</h2>
      <p class="kecil">Dashboard membangun website, membandingkannya dengan isi repo GitHub, lalu mengirim hanya berkas yang berubah dan menghapus berkas lama dalam <b>satu commit</b>. Sebelum dikirim, ringkasan perubahan ditampilkan untuk dikonfirmasi.</p>
      <div class="grid2"><div>${U.f.teks('Repo website (pemilik/nama-repo)', 'set:web.github.repo', g.repo, { atr: { placeholder: REPO_BAWAAN } })}</div><div>${U.f.teks('Cabang', 'set:web.github.cabang', g.cabang || 'main')}</div></div>
      <p>${status}${t ? `<br><span class="kecil">Terakhir terbit: ${tgl(t.tanggal.slice(0, 10))}, ${esc(t.ringkas || '')} · <a href="${esc(t.url)}" target="_blank" rel="noopener">lihat commit</a></span>` : ''}</p>
      <form data-kirim="gh-token-simpan" class="baris" autocomplete="off"><label style="flex:2">Token GitHub (fine-grained)<input type="password" name="token" autocomplete="new-password" placeholder="github_pat_…" required></label><label>Berlaku sampai<input type="date" name="kedaluwarsa" value="${esc(g.kedaluwarsa || '')}"></label><button type="submit">${g.token ? 'Ganti token' : 'Simpan token'}</button>${g.token ? '<button type="button" class="kecil" data-aksi="gh-token-hapus">Hapus token</button>' : ''}</form>
      <div class="aksi"><button class="emas" data-aksi="web-terbit"${g.token ? '' : ' disabled'}>🚀 Terbitkan ke ${esc(PB.domain(pr0()) || 'website')}</button></div>
      <details><summary class="kecil">Cara membuat token (sekali, berlaku setahun)</summary><ol class="kecil"><li>Masuk GitHub sebagai pemilik repo website → foto profil → <b>Settings</b> → <b>Developer settings</b> → <b>Personal access tokens</b> → <b>Fine-grained tokens</b> → <b>Generate new token</b>.</li><li>Nama: <i>Dashboard ${esc(pr0().merek || 'penerbit')}</i>; Expiration: 1 tahun (catat tanggalnya di kolom "Berlaku sampai").</li><li>Resource owner: akun pemilik repo; Repository access: <b>Only select repositories</b> → pilih repo website saja.</li><li>Permissions → Repository permissions → <b>Contents: Read and write</b> (Metadata: Read-only ikut otomatis). Izin lain biarkan "No access".</li><li>Generate, salin token, tempel di kolom di atas, klik Simpan token. Token hanya tersimpan di browser ini, terenkripsi dengan kata sandi dashboard; jangan dikirim ke siapa pun.</li></ol></details></div>`;
  };
  const pr0 = () => S.set.profil || {};
  let tungguSandi = null;
  // o.batalNull (pembaruan otomatis): bila jendela sandi ditutup tanpa diisi, kembalikan null agar alur tidak menggantung
  const mintaSandi = (o) => {
    const ada = (root.PB_SANDI && root.PB_SANDI()) || (S.tmp && S.tmp.gh_sandi); if (ada) return Promise.resolve(ada);
    if (o && o.batalNull) setTimeout(function jaga() { if (!tungguSandi) return; if (document.querySelector('form[data-kirim="gh-sandi"]')) { setTimeout(jaga, 500); return; } const t = tungguSandi; tungguSandi = null; t(null); }, 500);
    return new Promise((ok) => { tungguSandi = ok; U.modal('Kata sandi untuk token', `<form data-kirim="gh-sandi"><p class="kecil">Token GitHub dikunci dengan kata sandi. Masukkan kata sandi dashboard (atau frasa sandi yang dipakai saat menyimpan token).</p><label>Kata sandi<input type="password" name="sandi" required autocomplete="current-password"></label><div class="aksi"><button class="utama" type="submit">Lanjut</button></div></form>`); });
  };
  AKSI['gh-sandi'] = (f) => { const s = U.dataForm(f).sandi; S.tmp = S.tmp || {}; S.tmp.gh_sandi = s; U.tutupModal(); if (tungguSandi) { const t = tungguSandi; tungguSandi = null; t(s); } };
  AKSI['gh-token-simpan'] = async (f) => {
    const d = U.dataForm(f); const token = (d.token || '').trim(); if (!/^(github_pat_|ghp_|gho_)[A-Za-z0-9_]{20,}$/.test(token)) { U.toast('Format token tidak dikenali. Token fine-grained diawali "github_pat_".', 'galat'); return; }
    if (/^ghp_/.test(token)) U.toast('Ini token klasik. Lebih aman memakai token fine-grained yang dibatasi ke repo website saja.', 'peringatan');
    const sandi = await mintaSandi(); const g = ghSet(); g.token = await GH.enkripsi(token, sandi); g.kedaluwarsa = d.kedaluwarsa || ''; g.disimpan = new Date().toISOString();
    await U.simpanSet('web'); U.toast('Token disimpan terenkripsi di browser ini.', 'ok'); U.renderTetap();
  };
  AKSI['gh-token-hapus'] = async () => { if (!U.konfirmasi('Hapus token GitHub dari dashboard ini?')) return; const g = ghSet(); delete g.token; delete g.kedaluwarsa; await U.simpanSet('web'); U.renderTetap(); };
  // dipakai menu lain (Kotak Kado) yang mengirim berkas ke repo website yang sama
  HW.ambilToken = async () => {
    const g = ghSet(); if (!g.token) { U.toast('Simpan token GitHub dulu di menu Website → Ekspor.', 'peringatan'); return null; }
    const sisa = GH.sisaHari(g.kedaluwarsa); if (sisa != null && sisa < 0) { U.toast('Token sudah kedaluwarsa. Buat token baru lalu simpan di menu Website.', 'galat'); return null; }
    const sandi = await mintaSandi();
    try { return { token: await GH.dekripsi(g.token, sandi), repo: g.repo || REPO_BAWAAN, cabang: g.cabang || 'main' }; } catch (e) { if (S.tmp) S.tmp.gh_sandi = null; U.toast(e.message, 'galat'); return null; }
  };
  HW.adaToken = () => !!ghSet().token;
  const daftarRingkas = (arr, f) => (arr.length ? `<ul class="kecil" style="max-height:160px;overflow:auto">${arr.slice(0, 200).map((x) => `<li>${esc(f(x))}</li>`).join('')}${arr.length > 200 ? `<li>… dan ${arr.length - 200} lagi</li>` : ''}</ul>` : '');
  const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  AKSI['web-terbit'] = async () => {
    const g = ghSet(); if (!g.token) { U.toast('Simpan token GitHub dulu.', 'peringatan'); return; }
    const sisa = GH.sisaHari(g.kedaluwarsa); if (sisa != null && sisa < 0) { U.toast('Token sudah kedaluwarsa. Buat token baru lalu simpan.', 'galat'); return; }
    const sandi = await mintaSandi(); let token;
    try { token = await GH.dekripsi(g.token, sandi); } catch (e) { if (S.tmp) S.tmp.gh_sandi = null; U.toast(e.message, 'galat'); return; }
    const hasil = await U.sibuk('Membangun website…', () => W.bangun(S, opsiWeb(pakaiCuplikan()))); if (!hasil) return;
    const r = await U.sibuk('Membandingkan dengan repo…', () => GH.rencana({ repo: g.repo || REPO_BAWAAN, cabang: g.cabang || 'main', token, files: hasil.files, progres: (t) => { const el = document.querySelector('.memuat'); if (el) el.textContent = t; } })); if (!r) return;
    if (r.kosong) { U.toast(`Website sudah sama persis dengan yang terbit (${r.sama} berkas). Tidak ada yang perlu dikirim.`, 'ok'); return; }
    const ukuran = r.ubah.concat(r.baru).reduce((a, x) => a + x.ukuran, 0);
    S.tmp = S.tmp || {}; S.tmp.gh_rencana = { r, token, buku: hasil.buku.length, peringatan: hasil.peringatan.length };
    U.modal('Terbitkan perubahan website', `<p><b>${r.baru.length}</b> berkas baru · <b>${r.ubah.length}</b> diperbarui · <b>${r.hapus.length}</b> dihapus · ${r.sama} tidak berubah. Ukuran kiriman ${kb(ukuran)}.</p>
      ${hasil.peringatan.length ? `<p class="kuning kecil">Ada ${hasil.peringatan.length} catatan pemeriksaan (lihat panel "Pemeriksaan sebelum unggah"). Tetap bisa diterbitkan.</p>` : ''}
      ${r.terpotong ? '<p class="kuning kecil">Repo terlalu besar untuk dibaca utuh, jadi berkas lama tidak dihapus kali ini.</p>' : ''}
      ${r.baru.length ? '<h3>Baru</h3>' + daftarRingkas(r.baru, (x) => x.path) : ''}${r.ubah.length ? '<h3>Diperbarui</h3>' + daftarRingkas(r.ubah, (x) => x.path) : ''}${r.hapus.length ? '<h3>Dihapus (tidak lagi dibuat dashboard)</h3>' + daftarRingkas(r.hapus, (x) => x) : ''}
      <p class="kecil">Berkas CNAME, README, .nojekyll, dan berkas verifikasi Google tidak pernah dihapus. GitHub Pages biasanya memperbarui situs 1–3 menit setelah commit.</p>
      <div class="aksi"><button class="emas" data-aksi="web-terbit-jalan">Terbitkan sekarang</button><button data-aksi="tutup-modal">Batal</button></div>`, { lebar: true });
  };
  AKSI['web-terbit-jalan'] = async () => {
    const x = S.tmp && S.tmp.gh_rencana; if (!x) return; U.tutupModal();
    const pesan = GH.pesanKomit(x.r, x.buku);
    const k = await U.sibuk('Mengunggah…', () => GH.jalankan(x.r, { token: x.token, pesan, progres: (t) => { const el = document.querySelector('.memuat'); if (el) el.textContent = t; } })); S.tmp.gh_rencana = null; if (!k) return;
    const g = ghSet(); g.terakhir = { tanggal: new Date().toISOString(), url: k.url, sha: k.sha, ringkas: pesan.split('\n')[0].replace(/^Pembaruan website [\d-]+: /, '') }; await U.simpanSet('web');
    U.toast('Website diterbitkan. Perubahan tampil di situs dalam 1–3 menit.', 'ok'); U.renderTetap();
  };
  // ---------------- pembaruan website otomatis ----------------
  // Dipanggil saat proyek ditandai "Siap diajukan", nomor ISBN diisi/diubah, atau tautan Google Play diisi.
  // Memakai token yang sama dengan tombol "Perbarui website", tanpa jendela konfirmasi. Berkas lama di repo
  // tidak dihapus dalam mode otomatis (penghapusan tetap lewat tombol). Gagal tidak menghalangi penyimpanan:
  // hanya muncul catatan bahwa website belum diperbarui. Panggilan yang datang saat pembaruan masih berjalan
  // digabung menjadi satu pembaruan susulan, jadi tidak terkirim dua kali berturut-turut.
  let otoJalan = null; let otoAntre = null;
  const otoSekali = async (alasan) => {
    const belum = (why) => { U.toast(`Website belum diperbarui${alasan ? ' (' + alasan + ')' : ''}: ${why} Tekan "Perbarui website" bila perlu.`, 'peringatan'); return false; };
    const g = ghSet(); if (!g.token) return belum('token GitHub belum disimpan di menu Website → Ekspor.');
    const sisa = GH.sisaHari(g.kedaluwarsa); if (sisa != null && sisa < 0) return belum('token GitHub sudah kedaluwarsa.');
    const sandi = await mintaSandi({ batalNull: true }); if (!sandi) return belum('kata sandi token tidak diisi.');
    let token; try { token = await GH.dekripsi(g.token, sandi); } catch (e) { if (S.tmp) S.tmp.gh_sandi = null; return belum('kata sandi token tidak cocok.'); }
    const hasil = await U.sibuk('Memperbarui website…', () => W.bangun(S, opsiWeb(pakaiCuplikan()))); if (!hasil) return belum('website tidak bisa dibangun.');
    const progres = (t) => { const el = document.querySelector('.memuat'); if (el) el.textContent = t; };
    const r = await U.sibuk('Membandingkan dengan repo…', () => GH.rencana({ repo: g.repo || REPO_BAWAAN, cabang: g.cabang || 'main', token, files: hasil.files, progres })); if (!r) return belum('repo website tidak bisa dibaca.');
    const lama = r.hapus.length; const rk = Object.assign({}, r, { hapus: [] }); rk.kosong = !rk.ubah.length && !rk.baru.length;
    if (rk.kosong) { U.toast('Website sudah sesuai data terbaru, tidak ada yang perlu dikirim.', 'ok'); return true; }
    const pesan = GH.pesanKomit(rk, hasil.buku.length);
    const k = await U.sibuk('Mengunggah perubahan website…', () => GH.jalankan(rk, { token, pesan, progres })); if (!k) return belum('pengiriman ke GitHub gagal.');
    g.terakhir = { tanggal: new Date().toISOString(), url: k.url, sha: k.sha, ringkas: pesan.split('\n')[0].replace(/^Pembaruan website [\d-]+: /, '') }; await U.simpanSet('web');
    U.toast(`Website diperbarui otomatis${alasan ? ' (' + alasan + ')' : ''}. Perubahan tampil di situs dalam 1–3 menit.${lama ? ` ${lama} berkas lama tidak dihapus; tekan "Perbarui website" untuk merapikannya.` : ''}`, 'ok');
    U.renderTetap(); return true;
  };
  HW.terbitOtomatis = (alasan) => {
    if (otoJalan) { otoAntre = alasan || otoAntre || ''; return otoJalan; }
    otoJalan = (async () => {
      let ok = false; let a = alasan;
      try { for (;;) { ok = await otoSekali(a); if (otoAntre == null) break; a = otoAntre; otoAntre = null; } } catch (e) { console.error(e); U.toast('Website belum diperbarui: ' + (e.message || e) + ' Tekan "Perbarui website" bila perlu.', 'peringatan'); ok = false; } finally { otoJalan = null; otoAntre = null; }
      return ok;
    })();
    return otoJalan;
  };
  AKSI['web-zip'] = async () => {
    const hasil = await U.sibuk('Membangun website…', () => W.bangun(S, opsiWeb(pakaiCuplikan()))); if (!hasil) return;
    const b = await U.sibuk('Membuat ZIP…', () => W.zip(hasil)); if (b) { U.unduh(b, `website-${PB.slug(S.set.profil.merek)}-${PB.hariIni()}.zip`); U.toast(`Website dibuat: ${Object.keys(hasil.files).length} berkas, ${hasil.buku.length} buku.${hasil.peringatan.length ? ' Ada ' + hasil.peringatan.length + ' catatan pemeriksaan.' : ''}`, hasil.peringatan.length ? 'peringatan' : 'ok'); }
  };
  AKSI['web-pratinjau'] = async () => {
    const hasil = await U.sibuk('Membangun pratinjau…', () => W.bangun(S, opsiWeb(false))); if (!hasil) return; S.tmp = S.tmp || {}; S.tmp.web_hasil = hasil;
    const hal = Object.keys(hasil.files).filter((x) => x.endsWith('.html')).sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));
    U.modal('Pratinjau website', `<div class="baris" style="align-items:center"><select id="web-hal" style="max-width:420px">${hal.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select><button class="kecil" data-aksi="web-lebar" data-w="390">Ponsel</button><button class="kecil" data-aksi="web-lebar" data-w="100%">Desktop</button><span class="kecil">Klik tautan di dalam pratinjau untuk berpindah halaman.</span></div><div style="display:flex;justify-content:center;background:#e9e6df;border-radius:8px;padding:8px;margin-top:8px"><iframe id="web-iframe" title="Pratinjau" style="width:100%;height:72vh;border:0;background:#fff;border-radius:6px"></iframe></div>`, { lebar: true });
    document.querySelector('#modal .modal').style.maxWidth = '1300px'; HW.bukaHal('index.html');
    document.getElementById('web-hal').addEventListener('change', (e) => HW.bukaHal(e.target.value));
  };
  HW.bukaHal = (path) => { const f = document.getElementById('web-iframe'); const hs = S.tmp && S.tmp.web_hasil; if (!f || !hs) return; if (!hs.files[path]) { U.toast('Halaman tidak ada di pratinjau: ' + path, 'peringatan'); return; } f.srcdoc = W.pratinjau(hs, path); f.dataset.path = path; const sel = document.getElementById('web-hal'); if (sel) sel.value = path; };
  AKSI['web-lebar'] = (el) => { const f = document.getElementById('web-iframe'); if (f) f.style.width = el.dataset.w === '100%' ? '100%' : el.dataset.w + 'px'; };
  window.addEventListener('message', (e) => { const d = e.data; if (!d || !d.pratinjau) return; const r = W.urai(d.dari, d.pratinjau); if (!r) return; if (/\.(pdf|docx|jpg|png)$/i.test(r.path)) { U.toast('Berkas unduhan tidak dibuka di pratinjau: ' + r.path); return; } HW.bukaHal(r.path); });
})(window);
