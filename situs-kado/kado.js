/* Kotak Kado LARAYA × byLia (halaman penerima, larayabooks.com/kado/).
   Isi kado dikunci dengan kode unik NAMA-XXXX dan disimpan terenkripsi di kado/k/<sidik>.bin.
   Kode tidak pernah dikirim ke server: halaman ini mengambil berkas terenkripsi lalu membukanya di perangkat.
   Posisi baca, pita pembatas, dan setelan baca disimpan di perangkat ini saja (localStorage). */
(function () {
  'use strict';
  const SITUS = window.KADO_SITUS || {};
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const app = $('#app');
  const laci = $('#laci');
  const PREFIX = 'laraya-kado|';
  const normal = (k) => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const ambil = (k, b) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? b : v; } catch (e) { return b; } };
  const taruh = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* mode privat */ } };
  const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));

  let KODE = '', SID = '', K = null, ST = null, BAG = [];

  /* ---------------- kripto ---------------- */
  async function sidik(kode) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(PREFIX + normal(kode))));
    return Array.from(h.slice(0, 16)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async function bukaKunci(kode, u8) {
    const garam = u8.slice(0, 16), iv = u8.slice(16, 28), isi = u8.slice(28);
    const bahan = await crypto.subtle.importKey('raw', enc.encode(normal(kode)), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: garam, iterations: 60000, hash: 'SHA-256' }, bahan, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, isi));
  }
  async function ambilBerkas(jalur) {
    const r = await fetch(jalur, { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status === 404 ? 'tidak-ada' : 'jaringan');
    return new Uint8Array(await r.arrayBuffer());
  }

  /* ---------------- bantuan tampilan ---------------- */
  function toast(t) {
    const el = $('#toast'); el.textContent = t; el.hidden = false;
    clearTimeout(toast.w); toast.w = setTimeout(() => { el.hidden = true; }, 2600);
  }
  function luminans(hex) {
    const m = String(hex || '').replace('#', '');
    if (m.length !== 6) return 0.5;
    const c = [0, 2, 4].map((i) => parseInt(m.substr(i, 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function pasangWarna() {
    const w = K.warna || {};
    const r = document.documentElement.style;
    if (w.latar) r.setProperty('--latar', w.latar);
    if (w.aksen) r.setProperty('--aksen', w.aksen);
    if (w.tinta) r.setProperty('--tinta', w.tinta);
    if (w.lembut) r.setProperty('--lembut', w.lembut);
    r.setProperty('--teksaksen', luminans(w.aksen) > 0.45 ? '#1d1d28' : '#ffffff');
    document.body.classList.toggle('gelap', !!w.gelap);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta && w.latar) meta.content = w.latar;
  }
  const MONOGRAM = '<svg class="monogram" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="30" cy="30" r="24" fill="none" stroke="currentColor" stroke-width=".8"/><text x="30" y="37" text-anchor="middle" font-family="DM Serif Display, Georgia, serif" font-size="21" fill="currentColor">bL</text></svg>';
  const HIAS = '<svg class="hias" viewBox="0 0 120 14" aria-hidden="true"><line x1="4" y1="7" x2="50" y2="7" stroke="currentColor" stroke-opacity=".4"/><path d="M60 1 L66 7 L60 13 L54 7 Z" fill="var(--aksen)"/><line x1="70" y1="7" x2="116" y2="7" stroke="currentColor" stroke-opacity=".4"/></svg>';
  const IKON = {
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    yt: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="4" fill="#FF0033"/><path d="M10 9l5 3-5 3z" fill="#fff"/></svg>',
    web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
    pita: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 3h10v18l-5-4-5 4z"/></svg>',
    pitaIsi: '<svg viewBox="0 0 24 24" fill="var(--aksen)" stroke="var(--aksen)" stroke-width="2" stroke-linejoin="round"><path d="M7 3h10v18l-5-4-5 4z"/></svg>',
    aa: '<svg viewBox="0 0 24 24" fill="currentColor"><text x="1" y="18" font-family="Georgia,serif" font-size="13">A</text><text x="10" y="18" font-family="Georgia,serif" font-size="18">A</text></svg>',
    rumah: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>'
  };
  function ikutiHtml() {
    const t = K.tautan || {};
    const a = [];
    if (t.ig) a.push(`<a href="${esc(t.ig)}" target="_blank" rel="noopener">${IKON.ig}<span>Instagram</span></a>`);
    if (t.yt) a.push(`<a href="${esc(t.yt)}" target="_blank" rel="noopener">${IKON.yt}<span>YouTube</span></a>`);
    if (t.web) a.push(`<a href="${esc(t.web)}" target="_blank" rel="noopener">${IKON.web}<span>${esc(t.web.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span></a>`);
    if (!a.length) return '';
    return `<section class="ikuti"><h3>Ikuti byLia</h3><div class="ikon">${a.join('')}</div><p class="merek-kecil">@littlefindsbylia</p></section>`;
  }
  function konfeti(jumlah) {
    const w = K && K.warna ? K.warna : {};
    const warna = [w.aksen || '#E07A5F', w.lembut || '#81B29A', '#F6E27A', '#ffffff', w.tinta || '#3D405B'];
    for (let i = 0; i < (jumlah || 70); i++) {
      const el = document.createElement('i'); el.className = 'konfeti';
      const sudut = Math.random() * Math.PI * 2, jarak = 160 + Math.random() * 320;
      el.style.setProperty('--x', Math.cos(sudut) * jarak + 'px');
      el.style.setProperty('--y', Math.sin(sudut) * jarak - 120 + 'px');
      el.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      el.style.background = warna[i % warna.length];
      el.style.animationDelay = (Math.random() * 0.15) + 's';
      if (i % 3 === 0) el.style.borderRadius = '50%';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1900);
    }
  }
  function bukaLaci(judul, isi) {
    laci.innerHTML = `<div class="isi-laci" role="dialog" aria-label="${esc(judul)}"><h2>${esc(judul)}<button class="tutup-laci" aria-label="Tutup">×</button></h2>${isi}</div>`;
    laci.hidden = false;
    $('.tutup-laci', laci).onclick = tutupLaci;
    laci.onclick = (e) => { if (e.target === laci) tutupLaci(); };
    return $('.isi-laci', laci);
  }
  function tutupLaci() { laci.hidden = true; laci.innerHTML = ''; if (tutupLaci.lalu) { const f = tutupLaci.lalu; tutupLaci.lalu = null; f(); } }
  const isCicip = () => K.jenis === 'cicip';
  const rentangTeks = () => (K.rentang && K.rentang.teks) || `Bab ${K.rentang.dari}–${K.rentang.sampai}`;
  const labelKado = () => (isCicip() ? `Bocoran sebelum rilis · ${rentangTeks()}` : 'Edisi kado · novel utuh');

  /* ---------------- status per perangkat ---------------- */
  function muatStatus() { ST = ambil('laraya-kado:' + SID, null) || { dibuka: false, posisi: null, pita: [], setelan: { ukuran: 18, tema: 'kertas', huruf: 'serif' } }; ST.pita = ST.pita || []; ST.setelan = ST.setelan || { ukuran: 18, tema: 'kertas', huruf: 'serif' }; }
  const simpanStatus = () => taruh('laraya-kado:' + SID, ST);

  /* ---------------- gerbang kode ---------------- */
  function gerbang(pesanGalat, nilai) {
    document.body.className = '';
    app.innerHTML = `<div class="layar"><div class="gerbang">
      ${MONOGRAM}
      <h1>Ada kado untukmu</h1>
      <p>Masukkan kode kado yang kamu terima dari byLia. Kode ini hanya untukmu, jadi simpan baik-baik, ya.</p>
      <form id="fKode" autocomplete="off">
        <input id="iKode" inputmode="text" autocapitalize="characters" spellcheck="false" placeholder="NAMA-XXXX" value="${esc(nilai || '')}" aria-label="Kode kado">
        <div class="galat" id="gKode">${esc(pesanGalat || '')}</div>
        <button class="tombol" type="submit">Buka kado 🎁</button>
      </form>
      <p class="merek-kecil">Kotak Kado · ${esc(SITUS.merek || 'LARAYA')} × byLia</p>
    </div></div>`;
    $('#fKode').onsubmit = (e) => { e.preventDefault(); coba($('#iKode').value); };
  }
  async function coba(kode) {
    if (normal(kode).length < 5) { gerbang('Kodenya belum lengkap. Contoh: ALYA-7KQ2', kode); return; }
    app.innerHTML = '<div class="layar tengah"><p class="memuat">Membuka kunci kado…</p></div>';
    try {
      const sid = await sidik(kode);
      const isi = await ambilBerkas('k/' + sid + '.bin');
      const data = JSON.parse(dec.decode(await bukaKunci(kode, isi)));
      KODE = normal(kode); SID = sid; K = data;
      taruh('laraya-kado:kode-terakhir', kode.trim().toUpperCase());
      try { const u = new URL(location.href); u.searchParams.set('k', kode.trim().toUpperCase()); history.replaceState(null, '', u.toString()); } catch (e) { /* biarkan */ }
      siapkan();
    } catch (e) {
      const m = e && e.message === 'tidak-ada' ? 'Kode tidak ditemukan. Periksa lagi hurufnya, atau tunggu beberapa menit bila kado baru saja dikirim.' : e && e.message === 'jaringan' ? 'Koneksi bermasalah. Coba lagi sebentar lagi.' : 'Kode tidak cocok. Periksa lagi hurufnya, ya.';
      gerbang(m, kode);
    }
  }
  function siapkan() {
    muatStatus();
    pasangWarna();
    document.title = `${K.buku.judul} · Kado untuk ${K.untuk}`;
    BAG = susunBagian();
    if (ST.dibuka) beranda(false); else kotak();
  }

  /* ---------------- 1. kotak berpita ---------------- */
  function kotak() {
    document.body.className = K.warna && K.warna.gelap ? 'gelap' : '';
    const emas = !isCicip();
    const kilau = Array.from({ length: 7 }, (_, i) => `<i class="kilau" style="left:${8 + ((i * 37) % 84)}%;top:${10 + ((i * 53) % 70)}%;animation-delay:${(i * 0.45).toFixed(2)}s"></i>`).join('');
    app.innerHTML = `<div class="layar tengah"><div class="panggung">${kilau}
      <p class="atas">Ada kado untuk</p>
      <h1 class="nama">${esc(K.untuk)}</h1>
      <p class="dari">dari ${esc(K.dari || 'byLia')}${/bylia/i.test(K.dari || 'byLia') ? '' : ' · byLia'}</p>
      <button class="kotak${emas ? ' emas' : ''}" id="bKotak" aria-label="Buka kado">
        <span class="sinar"></span>
        <span class="badan"><span class="pita-v"></span></span>
        <span class="tutup"><span class="pita-h"></span><span class="simpul"><i></i><i></i><b></b></span></span>
      </button>
      <p class="ketuk">Ketuk kotaknya untuk membuka</p>
    </div></div>`;
    $('#bKotak').onclick = async function () {
      if (this.classList.contains('terbuka')) return;
      this.classList.add('terbuka');
      if (navigator.vibrate) { try { navigator.vibrate([20, 40, 30]); } catch (e) { /* tidak apa */ } }
      await tunggu(450); konfeti(80);
      await tunggu(1100);
      surat();
    };
  }

  /* ---------------- 2. surat dari Lia ---------------- */
  function surat() {
    const baris = String(K.pesan || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
    let jeda = 0.5;
    const ps = baris.map((b) => { const h = `<p style="animation-delay:${jeda.toFixed(2)}s">${esc(b)}</p>`; jeda += 0.55; return h; }).join('');
    app.innerHTML = `<div class="layar tengah"><article class="surat">
      <div class="untuk">Untuk ${esc(K.untuk)},</div>
      ${ps}
      <div class="ttd" style="animation-delay:${(jeda + 0.1).toFixed(2)}s">Peluk hangat,<br>${esc(K.dari || 'byLia')}</div>
      <div class="aksi" style="animation-delay:${(jeda + 0.6).toFixed(2)}s"><button class="tombol${isCicip() ? '' : ' emas'}" id="bSampul">Lihat kadonya ✨</button></div>
    </article></div>`;
    $('#bSampul').onclick = () => { ST.dibuka = true; simpanStatus(); beranda(true); };
  }

  /* ---------------- 3. sampul + beranda kado ---------------- */
  function namaBagian(i) { const b = BAG[i]; return b ? (b.label ? b.label + (b.judul ? ': ' + b.judul : '') : b.judul) : ''; }
  function beranda(pertama) {
    document.body.className = K.warna && K.warna.gelap ? 'gelap' : '';
    window.scrollTo(0, 0);
    const b = K.buku;
    const emas = !isCicip();
    const lanjut = ST.posisi && BAG[ST.posisi.b] ? ST.posisi.b : null;
    const unduh = [];
    if (K.berkas && K.berkas.epub) unduh.push('<button class="tombol garis kecil" data-unduh="epub">⬇ EPUB</button>');
    if (K.berkas && K.berkas.pdf) unduh.push('<button class="tombol garis kecil" data-unduh="pdf">⬇ PDF</button>');
    const pitaNo = ST.pita.length ? `<button class="tombol garis kecil" id="bPitaB">🎀 Pita saya (${ST.pita.length})</button>` : '';
    app.innerHTML = `<div class="layar"><div class="tampil-sampul">
      <p class="atas merek-kecil" style="margin:0 0 4px">Kado untuk ${esc(K.untuk)}</p>
      <div class="bingkai" id="bingkai">
        ${b.sampul ? `<img src="${b.sampul}" alt="Sampul ${esc(b.judul)}">` : `<div style="width:100%;height:100%;display:grid;place-items:center;background:var(--aksen);color:var(--teksaksen);font-family:var(--judul);font-size:1.6rem;padding:20px;border-radius:6px">${esc(b.judul)}</div>`}
        <span class="potong"><span class="selempang${emas ? ' emas' : ''}">${emas ? 'Edisi kado' : 'Bocoran'}</span></span>
      </div>
      <h1 class="muncul-pelan" style="animation-delay:${pertama ? 2.2 : 0.2}s">${esc(b.judul)}</h1>
      <p class="oleh muncul-pelan" style="animation-delay:${pertama ? 2.4 : 0.3}s">${b.subjudul ? esc(b.subjudul) + ' · ' : ''}oleh ${esc(b.penulis || 'Lia')}</p>
      <div class="muncul-pelan" style="animation-delay:${pertama ? 2.6 : 0.4}s">
        <span class="label-kado${emas ? ' emas' : ''}">${esc(labelKado())}</span>
        <div class="tumpuk">
          ${lanjut != null ? `<button class="tombol" id="bLanjut">📖 Lanjutkan dari ${esc(BAG[lanjut].label || BAG[lanjut].judul)}</button><button class="tautan" id="bAwal">Baca dari awal</button>` : '<button class="tombol" id="bAwal">📖 Mulai membaca</button>'}
          <div class="baris-tombol bagikan"><button class="tombol garis" id="bStoryIg">📸 Bagikan ke Story IG</button><button class="tombol garis" id="bStoryWa">💬 Bagikan ke Status WA</button></div>
        </div>
        <div class="baris-tombol">${unduh.join('')}${pitaNo}</div>
        ${unduh.length ? '<p class="merek-kecil" style="font-size:.8rem">EPUB enak dibuka di aplikasi baca (Google Play Books, Apple Books). PDF bisa dibuka di mana saja.</p>' : ''}
        <div class="penerbit">${b.logo ? `<img src="${b.logo}" alt="${esc(b.merek || 'LARAYA')}">` : ''}<span>Diterbitkan ${esc(b.merek || SITUS.merek || 'LARAYA')}</span></div>
        ${ikutiHtml()}
        <p style="margin-top:22px"><button class="tautan" id="bUlang">🎁 Buka kotaknya lagi</button> · <button class="tautan" id="bGanti">Kode lain</button></p>
      </div>
    </div></div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => $('#bingkai').classList.add('muncul')));
    if (pertama) setTimeout(() => konfeti(40), 2300);
    if ($('#bLanjut')) $('#bLanjut').onclick = () => baca(ST.posisi.b, ST.posisi.p);
    $('#bAwal').onclick = () => baca(awalBaca(), 0);
    $('#bStoryIg').onclick = () => studioStory('ig'); $('#bStoryWa').onclick = () => studioStory('wa');
    if ($('#bPitaB')) $('#bPitaB').onclick = () => panelPita(true);
    $('#bUlang').onclick = () => kotak();
    $('#bGanti').onclick = () => { try { localStorage.removeItem('laraya-kado:kode-terakhir'); history.replaceState(null, '', location.pathname); } catch (e) { /* biarkan */ } gerbang(''); };
    app.querySelectorAll('[data-unduh]').forEach((el) => { el.onclick = () => unduhBerkas(el.dataset.unduh, el); });
  }
  function awalBaca() { return 0; }

  async function unduhBerkas(jenis, tombol) {
    const f = K.berkas && K.berkas[jenis]; if (!f) return;
    const asal = tombol.textContent; tombol.disabled = true; tombol.textContent = 'Menyiapkan…';
    try {
      const isi = await bukaKunci(KODE, await ambilBerkas(f.jalur));
      const blob = new Blob([isi], { type: jenis === 'pdf' ? 'application/pdf' : 'application/epub+zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = f.nama || ('kado.' + jenis);
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast(jenis === 'pdf' ? 'PDF tersimpan di unduhan.' : 'EPUB tersimpan. Buka dengan aplikasi baca.');
    } catch (e) { toast('Berkas belum bisa diunduh. Coba lagi sebentar lagi.'); }
    tombol.disabled = false; tombol.textContent = asal;
  }

  /* ---------------- 4. pembaca ---------------- */
  function susunBagian() {
    const b = K.buku;
    const judul = { jenis: 'judul', judul: b.judul, label: 'Halaman judul', html: `<div class="halaman-judul"><h1>${esc(b.judul)}</h1>${b.subjudul ? `<p><i>${esc(b.subjudul)}</i></p>` : ''}${HIAS}<p>${esc(b.penulis || '')}</p>${b.logo ? `<img src="${b.logo}" alt="${esc(b.merek || '')}">` : `<p style="margin-top:28px;letter-spacing:.2em">${esc(b.merek || 'LARAYA')}</p>`}<p class="tanda-kado">Kado untuk ${esc(K.untuk)}</p><p style="font-size:.85em;opacity:.7">${esc(labelKado())}</p></div>` };
    const kol = { jenis: 'kolofon', judul: 'Hak cipta', label: '', html: `<div class="hakcipta">${(b.kolofon || []).map((x) => `<p>${esc(x)}</p>`).join('')}<p>Edisi kado untuk ${esc(K.untuk)}. Mohon tidak disebarluaskan.</p></div>` };
    return [judul, kol].concat(K.bagian || []);
  }
  let IDX = 0, simpanTunda = null;
  function terapkanSetelan() {
    const s = ST.setelan;
    document.body.classList.remove('t-sepia', 't-malam', 'gelap');
    if (s.tema === 'sepia') document.body.classList.add('t-sepia');
    if (s.tema === 'malam') document.body.classList.add('t-malam');
    const r = document.documentElement.style;
    r.setProperty('--ukuranbaca', (s.ukuran || 18) + 'px');
    r.setProperty('--hurufbaca', s.huruf === 'sans' ? 'var(--sans)' : 'var(--serif)');
  }
  function baca(i, p) {
    IDX = Math.max(0, Math.min(i || 0, BAG.length));
    document.body.className = 'baca';
    terapkanSetelan();
    const akhir = IDX >= BAG.length;
    const b = akhir ? null : BAG[IDX];
    let isi;
    if (akhir) isi = halamanAkhir();
    else if (b.jenis === 'bab') isi = `<div class="label-bab">${esc((b.label || '').toUpperCase())}</div>${b.judul ? `<h1>${esc(b.judul)}</h1>` : ''}${HIAS}${b.html}`;
    else if (b.jenis === 'judul' || b.jenis === 'kolofon') isi = b.html;
    else isi = `${b.judul ? `<h1>${esc(b.judul)}</h1>${HIAS}` : ''}${b.html}`;
    const nPita = ST.pita.length;
    app.innerHTML = `<header class="bilah">
        <button id="rRumah" aria-label="Kembali ke kado">${IKON.rumah}</button>
        <button id="rIsi" aria-label="Daftar isi">${IKON.menu}</button>
        <div class="judul-bilah">${esc(akhir ? K.buku.judul : namaBagian(IDX))}</div>
        <button id="rAa" aria-label="Setelan baca">${IKON.aa}</button>
        <button id="rPita" aria-label="Pasang pita pembatas">${IKON.pita}${nPita ? `<span class="jumlah">${nPita}</span>` : ''}</button>
      </header>
      <div class="kemajuan"><i id="kemajuan"></i></div>
      <article class="teks" id="teks">${isi}</article>
      <nav class="navbab">${akhir ? '' : `<button class="tombol lanjut" id="rLanjut">${IDX + 1 >= BAG.length ? (isCicip() ? 'Selesai, lalu…' : 'Selesai') : 'Lanjut: ' + esc(BAG[IDX + 1].label || BAG[IDX + 1].judul || 'berikutnya')} →</button>`}
        <div class="kecil-nav">${IDX > 0 ? '<button class="tautan" id="rMundur">← Sebelumnya</button>' : '<span></span>'}<button class="tautan" id="rTandai">🎀 Tandai di sini</button></div>
        <p class="merek-kecil" style="font-size:.78rem;margin-top:10px">Kado untuk ${esc(K.untuk)} · ${esc(K.buku.merek || 'LARAYA')}</p>
      </nav>`;
    const teks = $('#teks');
    Array.from(teks.querySelectorAll('p, h3, blockquote, figure, li, .pemisah')).forEach((el, n) => { el.dataset.i = n; });
    gambarPita();
    $('#rRumah').onclick = () => { simpanPosisi(); beranda(false); };
    $('#rIsi').onclick = daftarIsi;
    $('#rAa').onclick = setelanBaca;
    $('#rPita').onclick = () => panelPita(false);
    $('#rTandai').onclick = () => togglePita(elemenAtas());
    if ($('#rLanjut')) $('#rLanjut').onclick = () => baca(IDX + 1, 0);
    if ($('#rMundur')) $('#rMundur').onclick = () => baca(IDX - 1, 0);
    teks.ondblclick = (e) => { const el = e.target.closest('[data-i]'); if (el) togglePita(el); };
    if (akhir) siapkanAkhir();
    // pulihkan posisi
    const target = p ? teks.querySelector(`[data-i="${p}"]`) : null;
    if (target) { requestAnimationFrame(() => { const y = target.getBoundingClientRect().top + window.scrollY - 90; window.scrollTo(0, Math.max(0, y)); }); }
    else window.scrollTo(0, 0);
    perbaruiKemajuan();
    if (!akhir) { ST.posisi = { b: IDX, p: p || 0 }; simpanStatus(); }
  }
  function elemenAtas() {
    const els = Array.from(document.querySelectorAll('#teks [data-i]'));
    for (const el of els) { const r = el.getBoundingClientRect(); if (r.bottom > 80) return el; }
    return els[0] || null;
  }
  function simpanPosisi() {
    if (!document.body.classList.contains('baca') || IDX >= BAG.length) return;
    const el = elemenAtas();
    ST.posisi = { b: IDX, p: el ? +el.dataset.i : 0, waktu: Date.now() };
    simpanStatus();
  }
  function perbaruiKemajuan() {
    const bar = $('#kemajuan'); if (!bar) return;
    const h = document.documentElement.scrollHeight - innerHeight;
    const f = h > 0 ? Math.min(1, scrollY / h) : 1;
    bar.style.width = (Math.min(1, (IDX + f) / BAG.length) * 100).toFixed(1) + '%';
  }
  window.addEventListener('scroll', () => {
    if (!document.body.classList.contains('baca')) return;
    perbaruiKemajuan();
    clearTimeout(simpanTunda); simpanTunda = setTimeout(simpanPosisi, 400);
  }, { passive: true });
  window.addEventListener('pagehide', simpanPosisi);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') simpanPosisi(); });

  /* pita pembatas */
  const WARNA_PITA = () => [K.warna.aksen || '#E07A5F', K.warna.lembut || '#81B29A', '#C9A227', '#B5838D', '#5C6B73'];
  function gambarPita() {
    document.querySelectorAll('#teks .berpita').forEach((el) => { el.classList.remove('berpita'); el.style.removeProperty('--warnapita'); });
    document.querySelectorAll('#teks .penanda-pita').forEach((el) => el.remove());
    ST.pita.filter((x) => x.b === IDX).forEach((x) => {
      const el = document.querySelector(`#teks [data-i="${x.p}"]`); if (!el) return;
      el.classList.add('berpita'); el.style.setProperty('--warnapita', x.warna);
      const m = document.createElement('span'); m.className = 'penanda-pita'; m.setAttribute('aria-hidden', 'true'); el.appendChild(m);
    });
    const btn = $('#rPita');
    if (btn) btn.innerHTML = (ST.pita.some((x) => x.b === IDX) ? IKON.pitaIsi : IKON.pita) + (ST.pita.length ? `<span class="jumlah">${ST.pita.length}</span>` : '');
  }
  function togglePita(el) {
    if (!el || IDX >= BAG.length) return;
    const p = +el.dataset.i;
    const ada = ST.pita.findIndex((x) => x.b === IDX && x.p === p);
    if (ada >= 0) { ST.pita.splice(ada, 1); toast('Pita dilepas.'); }
    else {
      const w = WARNA_PITA();
      ST.pita.push({ id: Date.now().toString(36), b: IDX, p, warna: w[ST.pita.length % w.length], cuplik: (el.textContent || '').trim().slice(0, 90), label: BAG[IDX].label || BAG[IDX].judul || '', waktu: Date.now() });
      toast('🎀 Pita terpasang. Lihat semua pita di ikon pita.');
    }
    simpanStatus(); gambarPita();
  }
  function panelPita(dariBeranda) {
    const daftar = ST.pita.slice().sort((a, c) => a.b - c.b || a.p - c.p);
    const isi = bukaLaci('Pita pembatas', `
      ${!dariBeranda && IDX < BAG.length ? '<p><button class="tombol kecil" id="pPasang">🎀 Pasang pita di bagian yang sedang dibaca</button></p>' : ''}
      ${daftar.length ? `<ul class="pita-daftar">${daftar.map((x) => `<li><span class="bentuk" style="background:${esc(x.warna)}"></span><button class="isi-pita" data-lompat="${esc(x.id)}"><b>${esc(x.label)}</b><span>“${esc(x.cuplik)}…”</span></button><button class="hapus" data-hapus="${esc(x.id)}" aria-label="Lepas pita">×</button></li>`).join('')}</ul>` : '<p class="kosong-pita">Belum ada pita. Ketuk “Tandai di sini” atau ketuk dua kali paragraf favoritmu untuk memasang pita.</p>'}
      <p class="merek-kecil" style="font-size:.8rem;margin-top:14px">Posisi baca dan pita tersimpan di perangkat ini. Halaman terakhir yang kamu baca otomatis diingat.</p>`);
    if ($('#pPasang', isi)) $('#pPasang', isi).onclick = () => { tutupLaci(); togglePita(elemenAtas()); };
    isi.querySelectorAll('[data-lompat]').forEach((el) => { el.onclick = () => { const x = ST.pita.find((y) => y.id === el.dataset.lompat); tutupLaci(); if (x) baca(x.b, x.p); }; });
    isi.querySelectorAll('[data-hapus]').forEach((el) => { el.onclick = () => { ST.pita = ST.pita.filter((y) => y.id !== el.dataset.hapus); simpanStatus(); gambarPita(); el.closest('li').remove(); if (dariBeranda && !ST.pita.length) { tutupLaci(); beranda(false); } }; });
  }
  function daftarIsi() {
    const isi = bukaLaci('Daftar isi', `<ul class="daftar-isi">${BAG.map((b, i) => {
      const np = ST.pita.filter((x) => x.b === i).length;
      return `<li><button data-ke="${i}" class="${i === IDX ? 'aktif' : ''}"><span class="lbl">${esc(b.jenis === 'bab' ? (b.label || '').replace(/^Bab\s*/i, 'BAB ') : '')}</span><span>${esc(b.jenis === 'bab' ? (b.judul || b.label) : b.judul || b.label)}</span>${np ? `<span class="tanda">🎀 ${np}</span>` : ''}${ST.posisi && ST.posisi.b === i && i !== IDX ? '<span class="tanda">terakhir dibaca</span>' : ''}</button></li>`;
    }).join('')}<li><button data-ke="${BAG.length}"><span class="lbl"></span><span>${isCicip() ? 'Setelah bab terakhir' : 'Penutup'}</span></button></li></ul>`);
    isi.querySelectorAll('[data-ke]').forEach((el) => { el.onclick = () => { tutupLaci(); baca(+el.dataset.ke, 0); }; });
  }
  function setelanBaca() {
    const s = ST.setelan;
    const tombol = (grup, nilai, teks) => `<button data-g="${grup}" data-v="${nilai}" class="${String(s[grup]) === String(nilai) ? 'aktif' : ''}">${teks}</button>`;
    const isi = bukaLaci('Setelan baca', `<div class="setelan-baca">
      <div class="grup"><span>UKURAN HURUF</span><div class="pilihan">${tombol('ukuran', 16, 'Kecil')}${tombol('ukuran', 18, 'Sedang')}${tombol('ukuran', 20, 'Besar')}${tombol('ukuran', 23, 'Sangat besar')}</div></div>
      <div class="grup"><span>WARNA HALAMAN</span><div class="pilihan">${tombol('tema', 'kertas', '☀️ Kertas')}${tombol('tema', 'sepia', '📜 Sepia')}${tombol('tema', 'malam', '🌙 Malam')}</div></div>
      <div class="grup"><span>JENIS HURUF</span><div class="pilihan">${tombol('huruf', 'serif', '<span style="font-family:var(--serif)">Serif</span>')}${tombol('huruf', 'sans', '<span style="font-family:var(--sans)">Sans</span>')}</div></div>
    </div>`);
    isi.querySelectorAll('[data-g]').forEach((el) => {
      el.onclick = () => {
        const g = el.dataset.g; s[g] = g === 'ukuran' ? +el.dataset.v : el.dataset.v; simpanStatus(); terapkanSetelan();
        isi.querySelectorAll(`[data-g="${g}"]`).forEach((x) => x.classList.toggle('aktif', x === el));
      };
    });
  }
  function halamanAkhir() {
    const l = K.lanjut || {};
    if (isCicip()) {
      const tb = [];
      if (l.karyakarsa) tb.push(`<a class="tombol" href="${esc(l.karyakarsa)}" target="_blank" rel="noopener">Lanjut baca di KaryaKarsa</a>`);
      if (l.gplay) tb.push(`<a class="tombol${tb.length ? ' garis' : ''}" href="${esc(l.gplay)}" target="_blank" rel="noopener">Google Play Books</a>`);
      return `<div class="akhir">${HIAS}<h2>Bersambung…</h2>
        <p>Kamu sudah membaca ${esc(rentangTeks())}${K.rentang.total ? ` dari ${esc(K.rentang.total)} bab` : ''} sebelum novel ini rilis.</p>
        <p>${tb.length ? 'Kalau penasaran, lanjutannya bisa dibaca di sini:' : 'Lanjutannya segera rilis. Ikuti byLia supaya kamu jadi yang pertama tahu, ya.'}</p>
        ${l.catatan ? `<p><i>${esc(l.catatan)}</i></p>` : ''}
        <div class="tumpuk">${tb.join('')}</div><div class="baris-tombol bagikan"><button class="tombol garis" id="aStoryIg">📸 Bagikan ke Story IG</button><button class="tombol garis" id="aStoryWa">💬 Bagikan ke Status WA</button></div>
        ${ikutiHtml()}</div>`;
    }
    return `<div class="akhir">${HIAS}<h2>Tamat</h2>
      <p>Terima kasih sudah membaca <i>${esc(K.buku.judul)}</i> sampai akhir, ${esc(K.untuk)}.</p>
      <p>Cerita ini kado khusus untukmu. Kalau berkenan, ceritakan kesanmu ke byLia, ya.</p>
      <div class="baris-tombol bagikan"><button class="tombol emas" id="aStoryIg">📸 Bagikan ke Story IG</button><button class="tombol emas" id="aStoryWa">💬 Bagikan ke Status WA</button></div>
      ${ikutiHtml()}</div>`;
  }
  function siapkanAkhir() { const i = $('#aStoryIg'), w = $('#aStoryWa'); if (i) i.onclick = () => studioStory('ig'); if (w) w.onclick = () => studioStory('wa'); konfeti(30); }

  /* ---------------- 5. story 1080×1920 + video ±6 detik ---------------- */
  let gbSampul = null, gbLogo = null;
  const muatGambar = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  async function siapkanAset() {
    if (!gbSampul) gbSampul = await muatGambar(K.buku.sampul);
    if (!gbLogo) gbLogo = await muatGambar(K.buku.logo);
    try { await Promise.all(['64px "DM Serif Display"', 'italic 40px Lora', '600 60px "Dancing Script"', '700 30px "Source Sans 3"'].map((f) => document.fonts.load(f))); } catch (e) { /* pakai huruf cadangan */ }
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const jepit = (t) => Math.max(0, Math.min(1, t));
  const mulus = (t) => { t = jepit(t); return t * t * (3 - 2 * t); };
  const pegas = (t) => { t = jepit(t); return 1 - Math.pow(1 - t, 3); };
  function bungkus(ctx, teks, maks) {
    const kata = String(teks).split(/\s+/); const baris = []; let b = '';
    kata.forEach((k) => { const c = b ? b + ' ' + k : k; if (ctx.measureText(c).width > maks && b) { baris.push(b); b = k; } else b = c; });
    if (b) baris.push(b); return baris;
  }
  function kotakBulat(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function gambarStory(ctx, t, o) {
    const W = 1080, H = 1920, w = K.warna || {};
    const aksen = w.aksen || '#E07A5F', latar = w.latar || '#FBEFEF', tinta = w.tinta || '#3D405B', lembut = w.lembut || '#81B29A';
    const gelap = !!w.gelap, emas = !isCicip();
    const teksU = gelap ? '#F4F1EA' : tinta;
    // latar
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, gelap ? '#2b3160' : '#ffffff'); g.addColorStop(0.45, latar); g.addColorStop(1, gelap ? '#0d0f22' : lembut);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = gelap ? 0.25 : 0.18; ctx.fillStyle = aksen;
    ctx.beginPath(); ctx.arc(W * 0.92, H * 0.12, 260, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W * 0.05, H * 0.78, 300, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // kilau
    for (let i = 0; i < 26; i++) {
      const x = (i * 397) % W, y = (i * 613) % H, f = 0.5 + 0.5 * Math.sin(t * 3 + i);
      ctx.globalAlpha = 0.25 + 0.55 * f; ctx.fillStyle = emas ? '#F6E27A' : '#ffffff';
      const s = 4 + (i % 4) * 3; ctx.fillRect(x - s, y - 1.5, s * 2, 3); ctx.fillRect(x - 1.5, y - s, 3, s * 2);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    // kepala
    const aJudul = mulus(t / 0.6);
    ctx.globalAlpha = aJudul;
    ctx.strokeStyle = teksU; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, 150, 54, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(W / 2, 150, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = teksU; ctx.font = '44px "DM Serif Display", Georgia, serif'; ctx.fillText('bL', W / 2, 166);
    ctx.font = '78px "DM Serif Display", Georgia, serif';
    ctx.fillText('Aku dapat kado', W / 2, 300); ctx.fillText('dari byLia', W / 2, 386);
    let y0 = 420;
    if (o.nama && K.untuk) { ctx.font = '600 56px "Dancing Script", cursive'; ctx.fillStyle = aksen; ctx.fillText('untuk ' + K.untuk, W / 2, 474); y0 = 500; }
    ctx.globalAlpha = 1;
    // label jenis kado
    const aLabel = mulus((t - 2.2) / 0.6);
    if (aLabel > 0) {
      ctx.globalAlpha = aLabel;
      const lbl = emas ? 'EDISI KADO · NOVEL UTUH' : 'BOCORAN SEBELUM RILIS';
      ctx.font = '700 34px "Source Sans 3", sans-serif';
      const lw = ctx.measureText(lbl).width + 80, ly = y0 + 24;
      if (emas) {
        const ge = ctx.createLinearGradient(W / 2 - lw / 2, 0, W / 2 + lw / 2, 0);
        ge.addColorStop(0, '#8C6A12'); ge.addColorStop(0.3, '#C9A227'); ge.addColorStop(0.5, '#F6E27A'); ge.addColorStop(0.7, '#C9A227'); ge.addColorStop(1, '#8C6A12');
        ctx.fillStyle = ge;
        ctx.beginPath(); ctx.moveTo(W / 2 - lw / 2 - 30, ly); ctx.lineTo(W / 2 + lw / 2 + 30, ly); ctx.lineTo(W / 2 + lw / 2 + 6, ly + 34); ctx.lineTo(W / 2 + lw / 2 + 30, ly + 68); ctx.lineTo(W / 2 - lw / 2 - 30, ly + 68); ctx.lineTo(W / 2 - lw / 2 - 6, ly + 34); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#3a2a00';
      } else { ctx.fillStyle = aksen; kotakBulat(ctx, W / 2 - lw / 2, ly, lw, 68, 34); ctx.fill(); ctx.fillStyle = luminans(aksen) > 0.45 ? '#1d1d28' : '#ffffff'; }
      ctx.fillText(lbl, W / 2, ly + 46);
      ctx.globalAlpha = 1;
    }
    // area sampul & kotak
    const cw = 430, ch = 688, cx = W / 2, cy = y0 + 120 + ch / 2;
    const naik = pegas((t - 1.15) / 1.3);
    const aKotak = 1 - mulus((t - 1.9) / 0.6);
    // sampul keluar dari kotak
    if (t > 1.1) {
      const sk = lerp(0.35, 1, naik), yy = lerp(cy + 330, cy, naik);
      ctx.save(); ctx.translate(cx, yy); ctx.rotate(lerp(0, -0.045, naik)); ctx.scale(sk, sk);
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 26;
      if (gbSampul) { ctx.drawImage(gbSampul, -cw / 2, -ch / 2, cw, ch); }
      else { ctx.fillStyle = aksen; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#fff'; ctx.font = '56px "DM Serif Display", serif'; bungkus(ctx, K.buku.judul, cw - 60).forEach((b, i) => ctx.fillText(b, 0, -40 + i * 64)); }
      ctx.shadowColor = 'transparent';
      if (emas && naik > 0.9) { // pita emas di sudut
        ctx.globalAlpha = mulus((t - 2.4) / 0.4);
        const ge = ctx.createLinearGradient(-cw / 2, 0, cw / 2, 0); ge.addColorStop(0, '#C9A227'); ge.addColorStop(0.5, '#F6E27A'); ge.addColorStop(1, '#8C6A12');
        ctx.save(); ctx.translate(cw / 2 - 70, -ch / 2 + 70); ctx.rotate(Math.PI / 4); ctx.fillStyle = ge; ctx.fillRect(-150, -24, 300, 48); ctx.fillStyle = '#3a2a00'; ctx.font = '700 22px "Source Sans 3", sans-serif'; ctx.fillText('EDISI KADO', 0, 8); ctx.restore();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    // kotak kado
    if (aKotak > 0) {
      const bw = 420, bh = 300, bx = cx - bw / 2, by = cy + 120 + (1 - aKotak) * 160;
      ctx.globalAlpha = aKotak;
      const goyang = t < 0.9 ? Math.sin(t * 22) * 0.04 * (1 - t / 0.9) : 0;
      ctx.save(); ctx.translate(cx, by + bh); ctx.rotate(goyang); ctx.translate(-cx, -(by + bh));
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20;
      ctx.fillStyle = aksen; kotakBulat(ctx, bx, by, bw, bh, 22); ctx.fill(); ctx.shadowColor = 'transparent';
      const pita1 = emas ? '#F6E27A' : lembut, pita2 = emas ? '#C9A227' : lembut;
      ctx.fillStyle = pita2; ctx.fillRect(cx - 34, by, 68, bh);
      // tutup
      const buka = pegas((t - 0.75) / 0.7);
      ctx.save(); ctx.translate(bx + bw * 0.2, by); ctx.rotate(lerp(0, -0.9, buka)); ctx.translate(lerp(0, 160, buka), lerp(0, -260, buka));
      ctx.globalAlpha = aKotak * (1 - buka * 0.9);
      ctx.fillStyle = aksen; kotakBulat(ctx, -bw * 0.2 - 22, -90, bw + 44, 96, 18); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; kotakBulat(ctx, -bw * 0.2 - 22, -90, bw + 44, 30, 14); ctx.fill();
      ctx.fillStyle = pita2; ctx.fillRect(bw * 0.3 - 34, -90, 68, 96);
      ctx.strokeStyle = pita2; ctx.lineWidth = 22; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(bw * 0.3 - 60, -128, 62, 38, -0.4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(bw * 0.3 + 60, -128, 62, 38, 0.4, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = pita1; kotakBulat(ctx, bw * 0.3 - 26, -152, 52, 48, 14); ctx.fill();
      ctx.restore();
      ctx.restore();
      ctx.globalAlpha = 1;
      // cahaya
      if (t > 0.8 && t < 2.2) { const a = Math.sin(jepit((t - 0.8) / 1.4) * Math.PI); const rg = ctx.createRadialGradient(cx, by, 10, cx, by, 520); rg.addColorStop(0, `rgba(255,244,200,${0.85 * a})`); rg.addColorStop(1, 'rgba(255,244,200,0)'); ctx.fillStyle = rg; ctx.fillRect(0, by - 520, W, 1040); }
    }
    // judul buku + kutipan
    let y = cy + ch / 2 + 90;
    const aTeks = mulus((t - 2.7) / 0.7);
    if (aTeks > 0) {
      ctx.globalAlpha = aTeks; ctx.fillStyle = teksU;
      ctx.font = '60px "DM Serif Display", Georgia, serif';
      const bj = bungkus(ctx, K.buku.judul, W - 160).slice(0, 2); bj.forEach((b, i) => ctx.fillText(b, W / 2, y + i * 66)); y += bj.length * 66;
      ctx.font = 'italic 36px Lora, Georgia, serif'; ctx.globalAlpha = aTeks * 0.85;
      ctx.fillText(emas ? 'oleh ' + (K.buku.penulis || 'Lia') : `${rentangTeks()} · lanjutannya segera`, W / 2, y + 8);
      ctx.globalAlpha = 1; y += 40;
    } else y += 106;
    const q = K.kutipan && K.kutipan.teks;
    const aQ = mulus((t - 3.4) / 0.8);
    if (q && aQ > 0) {
      ctx.font = 'italic 40px Lora, Georgia, serif';
      const bq = bungkus(ctx, '“' + q + '”', W - 260).slice(0, 4);
      const qh = bq.length * 54 + 70, qy = y + 24 + (1 - aQ) * 30;
      ctx.globalAlpha = aQ;
      ctx.fillStyle = gelap ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.72)';
      kotakBulat(ctx, 90, qy, W - 180, qh, 30); ctx.fill();
      ctx.fillStyle = aksen; ctx.fillRect(90, qy + 24, 8, qh - 48);
      ctx.fillStyle = teksU; ctx.font = 'italic 40px Lora, Georgia, serif';
      bq.forEach((b, i) => ctx.fillText(b, W / 2, qy + 58 + i * 54));
      ctx.globalAlpha = 1;
    }
    // kaki
    const aKaki = mulus((t - 4) / 0.8);
    ctx.globalAlpha = aKaki; ctx.fillStyle = teksU;
    const yk = o.ruangStiker ? 1870 : 1770;
    ctx.font = '700 32px "Source Sans 3", sans-serif'; ctx.fillText('@littlefindsbylia', W / 2, yk - 52);
    ctx.font = '30px "Source Sans 3", sans-serif'; ctx.globalAlpha = aKaki * 0.85;
    const web = (K.tautan && K.tautan.web ? K.tautan.web : 'larayabooks.com').replace(/^https?:\/\//, '').replace(/\/$/, '');
    ctx.fillText(`Diterbitkan ${K.buku.merek || 'LARAYA'} · ${web}`, W / 2, yk);
    ctx.globalAlpha = 1;
  }
  function teksCaption(tujuan) {
    const j = K.buku.judul;
    const web = (K.tautan && K.tautan.web ? K.tautan.web : 'https://larayabooks.com').replace(/\/$/, '').replace(/^https?:\/\//, '');
    const merek = (K.buku.merek || 'LARAYA').replace(/\s+/g, '');
    if (tujuan === 'wa') {
      if (isCicip()) return `Dapat kado bocoran novel "${j}" dari byLia 🎁 ${rentangTeks()} sebelum rilis!${K.kutipan && K.kutipan.teks ? `\n\n“${K.kutipan.teks}”` : ''}\n\nPenasaran juga? Cek ${web} ✨ (IG: @littlefindsbylia)`;
      return `Dapat kado novel utuh "${j}" dari byLia 🎁✨${K.kutipan && K.kutipan.teks ? `\n\n“${K.kutipan.teks}”` : ''}\n\nKenalan sama byLia di ${web} 💛 (IG: @littlefindsbylia)`;
    }
    if (isCicip()) return `Dapat kado bocoran novel "${j}" dari @littlefindsbylia 🎁 ${rentangTeks()} sebelum rilis! ${K.kutipan && K.kutipan.teks ? `\n\n“${K.kutipan.teks}”\n\n` : '\n\n'}Penasaran lanjutannya? Cek ${web} ✨\n\n#byLia #${merek} #novelindonesia`;
    return `Dapat kado novel utuh "${j}" dari @littlefindsbylia 🎁✨ Edisi kado, khusus untukku.${K.kutipan && K.kutipan.teks ? `\n\n“${K.kutipan.teks}”` : ''}\n\nKenalan sama byLia di ${web} 💛\n\n#byLia #${merek} #novelindonesia`;
  }
  async function studioStory(tujuan) {
    const wa = tujuan === 'wa';
    const isi = bukaLaci(wa ? 'Bagikan ke Status WA' : 'Bagikan ke Story IG', `<div class="studio-story">
      <canvas id="sKanvas" width="1080" height="1920" aria-label="Pratinjau story"></canvas>
      <div>
        <label><input type="checkbox" id="sNama"> Tampilkan namaku</label>
        <label><input type="checkbox" id="sRuang" checked> Sisakan ruang untuk stiker tautan</label>
        <div class="baris-tombol" style="justify-content:flex-start">
          <button class="tombol kecil" id="sGambar">🖼 Simpan gambar</button>
          <button class="tombol kecil garis" id="sVideo">🎬 Buat video 7 detik</button>
        </div>
        <div class="status" id="sStatus"></div>
        <label style="display:block;font-weight:700;font-size:.8rem;letter-spacing:.06em;opacity:.7;margin-top:8px">CAPTION</label>
        <textarea id="sCaption" readonly>${esc(teksCaption(tujuan))}</textarea>
        <button class="tombol kecil garis" id="sSalin">📋 Salin caption</button>
        ${wa ? `<p class="tip">💡 Ketuk <b>Simpan gambar</b> atau <b>Buat video</b>, pilih <b>WhatsApp</b>, lalu <b>Status saya</b>. Salin caption di atas dan tempel sebagai keterangan, supaya temanmu tahu harus ke mana.</p>` : `<p class="tip">💡 Ketuk <b>Simpan gambar</b> atau <b>Buat video</b>, pilih <b>Instagram</b>, lalu <b>Story</b>. <b>Tag @littlefindsbylia</b> supaya byLia bisa membagikan ulang, dan tambahkan <b>stiker Tautan</b> ke <b>larayabooks.com</b> di ruang kosong bagian bawah.</p>`}
      </div></div>`);
    const kv = $('#sKanvas', isi), ctx = kv.getContext('2d');
    const opsi = () => ({ nama: $('#sNama', isi).checked, ruangStiker: $('#sRuang', isi).checked });
    const status = (t) => { $('#sStatus', isi).textContent = t; };
    status('Menyiapkan…');
    await siapkanAset();
    const gambarDiam = () => { ctx.clearRect(0, 0, 1080, 1920); gambarStory(ctx, 6.5, opsi()); };
    let animasi = true, mulai = performance.now();
    const putar = (now) => {
      if (!animasi || laci.hidden) return;
      const t = ((now - mulai) / 1000) % 8; gambarStory(ctx, Math.min(t, 6.5), opsi());
      requestAnimationFrame(putar);
    };
    requestAnimationFrame(putar); status('');
    tutupLaci.lalu = () => { animasi = false; };
    $('#sNama', isi).onchange = $('#sRuang', isi).onchange = () => { mulai = performance.now(); };
    $('#sSalin', isi).onclick = async () => { try { await navigator.clipboard.writeText($('#sCaption', isi).value); toast('Caption tersalin.'); } catch (e) { $('#sCaption', isi).select(); document.execCommand('copy'); toast('Caption tersalin.'); } };
    const namaFile = (ext) => `kado-${String(K.buku.judul).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.${ext}`;
    async function bagikan(blob, nama) {
      const f = new File([blob], nama, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        try { await navigator.share({ files: [f], text: $('#sCaption', isi).value }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast('Tersimpan. Unggah ke story dari galeri, ya.');
    }
    $('#sGambar', isi).onclick = async () => {
      animasi = false; gambarDiam();
      kv.toBlob(async (b) => { if (b) await bagikan(b, namaFile('png')); animasi = true; mulai = performance.now(); requestAnimationFrame(putar); }, 'image/png');
    };
    // Video 7 detik. Utama: setiap bingkai digambar lalu dikodekan (WebCodecs) ke MP4 utuh berdurasi pasti,
    // sehingga Instagram/WhatsApp membaca 7 detik penuh. Cadangan: MediaRecorder tanpa potongan + perbaikan durasi WebM.
    const DETIK = 7, FPS = 30;
    async function videoWebCodecs(o, lapor) {
      if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined' || !window.Mp4Muxer) return null;
      const dasar = { width: 1080, height: 1920, bitrate: 6000000, framerate: FPS };
      let cfg = null;
      for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.640032', 'avc1.42e032']) {
        try { const c = Object.assign({ codec, avc: { format: 'avc' } }, dasar); const r = await VideoEncoder.isConfigSupported(c); if (r && r.supported) { cfg = c; break; } } catch (e) { /* coba berikutnya */ }
      }
      if (!cfg) return null;
      const target = new Mp4Muxer.ArrayBufferTarget();
      const muxer = new Mp4Muxer.Muxer({ target, video: { codec: 'avc', width: 1080, height: 1920, frameRate: FPS }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
      let galat = null;
      const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { galat = e; } });
      enc.configure(cfg);
      const total = DETIK * FPS;
      for (let i = 0; i < total; i++) {
        if (galat) throw galat;
        gambarStory(ctx, Math.min(i / FPS, 6.5), o);
        const fr = new VideoFrame(kv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
        enc.encode(fr, { keyFrame: i % FPS === 0 }); fr.close();
        while (enc.encodeQueueSize > 4) await new Promise((ok) => setTimeout(ok, 5));
        if (i % 15 === 0) { lapor(Math.round(i / total * 100)); await new Promise((ok) => setTimeout(ok, 0)); }
      }
      await enc.flush(); enc.close(); if (galat) throw galat;
      muxer.finalize();
      return { blob: new Blob([target.buffer], { type: 'video/mp4' }), ext: 'mp4' };
    }
    async function videoRekam(o) {
      if (!kv.captureStream || typeof MediaRecorder === 'undefined') return null;
      const tipe = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m));
      if (!tipe) return null;
      const aliran = kv.captureStream(FPS);
      const rek = new MediaRecorder(aliran, { mimeType: tipe, videoBitsPerSecond: 6000000 });
      const potong = []; rek.ondataavailable = (e) => { if (e.data && e.data.size) potong.push(e.data); };
      const selesai = new Promise((ok) => { rek.onstop = ok; });
      gambarStory(ctx, 0, o);
      rek.start(); // tanpa potongan waktu: satu berkas utuh saat berhenti
      const awal = performance.now();
      await new Promise((ok) => { const f = (now) => { const t = (now - awal) / 1000; gambarStory(ctx, Math.min(t, 6.5), o); if (t < DETIK) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
      const lama = performance.now() - awal;
      rek.stop(); await selesai; aliran.getTracks().forEach((x) => x.stop());
      let blob = new Blob(potong, { type: tipe.split(';')[0] });
      const webm = tipe.indexOf('webm') >= 0;
      if (webm && window.ysFixWebmDuration) { try { blob = await ysFixWebmDuration(blob, lama, { logger: false }); } catch (e) { /* biarkan apa adanya */ } }
      return { blob, ext: webm ? 'webm' : 'mp4' };
    }
    $('#sVideo', isi).onclick = async () => {
      const btn = $('#sVideo', isi);
      if (btn.dataset.siap) { const v = btn._video; await bagikan(v.blob, namaFile(v.ext)); return; }
      animasi = false; btn.disabled = true;
      const o = opsi(); let v = null;
      try {
        status('🎬 Membuat video… 0%');
        v = await videoWebCodecs(o, (n) => status(`🎬 Membuat video… ${n}%`));
      } catch (e) { console.warn('WebCodecs gagal, pakai perekam', e); v = null; }
      if (!v) {
        status('🎬 Merekam video… tunggu 7 detik.');
        try { v = await videoRekam(o); } catch (e) { console.warn(e); v = null; }
      }
      btn.disabled = false; animasi = true; mulai = performance.now(); requestAnimationFrame(putar);
      if (!v) { status('Perangkat ini belum bisa membuat video. Pakai "Simpan gambar" saja, ya.'); return; }
      // izin berbagi di ponsel hanya berlaku sesaat setelah ketukan, jadi video yang sudah jadi dibagikan lewat ketukan baru
      const f = new File([v.blob], namaFile(v.ext), { type: v.blob.type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        btn._video = v; btn.dataset.siap = '1'; btn.textContent = '📤 Bagikan video';
        status(v.ext === 'mp4' ? 'Video 7 detik siap. Ketuk "Bagikan video".' : 'Video siap (format WebM). Ketuk "Bagikan video". Bila galeri tidak bisa membukanya, pakai gambar saja.');
      } else {
        status(v.ext === 'mp4' ? 'Video 7 detik siap.' : 'Video siap (format WebM). Bila galeri tidak bisa membukanya, pakai gambar saja.');
        await bagikan(v.blob, namaFile(v.ext));
      }
    };
    // ganti pilihan → video lama tidak berlaku
    const videoUlang = () => { const btn = $('#sVideo', isi); delete btn.dataset.siap; btn._video = null; btn.textContent = '🎬 Buat video 7 detik'; };
    $('#sNama', isi).addEventListener('change', videoUlang); $('#sRuang', isi).addEventListener('change', videoUlang);
  }

  /* ---------------- mulai ---------------- */
  if (!window.crypto || !crypto.subtle) { gerbang('Peramban ini terlalu lama untuk membuka kado. Coba buka di Chrome atau Safari terbaru.'); return; }
  const dariUrl = new URLSearchParams(location.search).get('k');
  const terakhir = ambil('laraya-kado:kode-terakhir', '');
  if (dariUrl) coba(dariUrl); else if (terakhir) coba(terakhir); else gerbang('');
})();
