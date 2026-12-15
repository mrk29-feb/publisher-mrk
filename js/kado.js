/* ==========================================================================
   PUBLISHER STUDIO MRK: KOTAK KADO (inti)
   Kado novel bernama penerima, diterbitkan LARAYA dengan rasa byLia.
   - Sumber: novel yang tata letaknya sudah Selesai di dashboard (logo, kolofon).
   - Jenis: "cicip" (beberapa bab pilihan, sebelum rilis) atau "utuh" (novel lengkap, untuk teman dekat).
   - Isi kado dikunci dengan kode unik NAMA-XXXX (AES-GCM, kunci PBKDF2 dari kode) lalu dikirim ke repo
     website sebagai kado/k/<sidik>.bin (+ -pdf.bin, -epub.bin). Halaman pembuka: <website>/kado/.
   - Nama penerima tidak pernah tersimpan terbuka di repo.
   - Berkas terenkripsi draf disimpan di IndexedDB terpisah (publisher_kado); daftar kado ada di p.kado.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA;
  const K = {}; root.PBKado = K;
  const enc = new TextEncoder();
  const PREFIX = 'laraya-kado|';
  const ABJAD = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  K.IG_BYLIA = 'https://www.instagram.com/littlefindsbylia/';
  K.YT_BYLIA = 'https://www.youtube.com/@littlefindsbylia';
  K.normal = (k) => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

  /* ---------------- warna per genre (identitas byLia) ---------------- */
  K.WARNA = {
    romansa: { label: 'Romance', latar: '#FBEFEF', aksen: '#E07A5F', tinta: '#3D405B', lembut: '#81B29A', gelap: false },
    komedi_romantis: { label: 'Komedi romantis', latar: '#FFF4E8', aksen: '#F28C38', tinta: '#2E3A59', lembut: '#F7C548', gelap: false },
    misteri: { label: 'Misteri romantis', latar: '#1B1F3B', aksen: '#F2C14E', tinta: '#E8E9ED', lembut: '#5C6B73', gelap: true }
  };
  K.kunciWarna = (p) => { const g = p && p.genre; if (g === 'komedi_romantis') return 'komedi_romantis'; if (g === 'misteri' || g === 'thriller') return 'misteri'; return 'romansa'; };

  /* ---------------- penyimpanan berkas terenkripsi (draf) ---------------- */
  let dbP = null;
  const db = () => dbP || (dbP = new Promise((ok, no) => { const q = indexedDB.open('publisher_kado', 1); q.onupgradeneeded = () => q.result.createObjectStore('b'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
  K.idb = async (k, v, hapus) => { const d = await db(); return new Promise((ok, no) => { const s = d.transaction('b', v !== undefined || hapus ? 'readwrite' : 'readonly').objectStore('b'); const q = hapus ? s.delete(k) : v !== undefined ? s.put(v, k) : s.get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };

  /* ---------------- kripto ---------------- */
  K.sidik = async (kode) => { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(PREFIX + K.normal(kode)))); return Array.from(h.slice(0, 16)).map((b) => b.toString(16).padStart(2, '0')).join(''); };
  K.kunci = async (kode, u8) => {
    const garam = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12));
    const bahan = await crypto.subtle.importKey('raw', enc.encode(K.normal(kode)), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: garam, iterations: 60000, hash: 'SHA-256' }, bahan, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, u8));
    const out = new Uint8Array(28 + d.length); out.set(garam); out.set(iv, 16); out.set(d, 28); return out;
  };

  /* ---------------- alamat ---------------- */
  K.web = (set) => { const dom = PB.domain(set.profil); return dom && !/contoh\.id$/.test(dom) ? 'https://' + dom : 'https://larayabooks.com'; };
  K.halKado = (set) => K.web(set) + '/kado/';
  K.tautanKado = (set, kode) => K.halKado(set) + '?k=' + encodeURIComponent(kode);

  /* ---------------- kode unik ---------------- */
  K.kodeBaru = async (untuk, semua, set) => {
    const nm = String(untuk || '').normalize('NFD').replace(/[^A-Za-z ]/g, '').trim().split(/\s+/)[0].toUpperCase().slice(0, 8) || 'KADO';
    const ada = new Set((semua || []).map((x) => K.normal(x.kode)));
    for (let c = 0; c < 30; c++) {
      const r = crypto.getRandomValues(new Uint8Array(4)); const kode = nm + '-' + Array.from(r).map((b) => ABJAD[b % 32]).join('');
      if (ada.has(K.normal(kode))) continue;
      try { const h = await fetch(K.halKado(set) + 'k/' + await K.sidik(kode) + '.bin', { method: 'HEAD', cache: 'no-store' }); if (h.ok) continue; } catch (e) { /* luring: cukup cek daftar lokal */ }
      return kode;
    }
    throw new Error('Gagal membuat kode unik, coba lagi.');
  };

  /* ---------------- data kado di proyek ---------------- */
  K.data = (p) => { if (!p.kado) p.kado = { tanda: {}, url_karyakarsa: '', daftar: [] }; p.kado.tanda = p.kado.tanda || {}; p.kado.daftar = p.kado.daftar || []; return p.kado; };
  K.siap = (p) => p.lini === 'novel' && p.tahapan && p.tahapan.layout && p.tahapan.layout.status === 'selesai';
  K.semua = (S) => [].concat(...S.proyek.map((p) => (p.kado && p.kado.daftar ? p.kado.daftar.map((x) => Object.assign({ _p: p }, x)) : [])));

  // daftar bab dengan label "Bab N" (atau judulnya untuk prolog/epilog)
  K.daftarBab = (B) => { let n = 0; return B.bab.map((b, i) => { const no = b.tanpa_nomor ? null : ++n; return { i, no, label: no ? 'Bab ' + no : (b.judul || 'Bagian'), judul: b.judul || '' }; }); };
  K.teksRentang = (bab, a, z) => {
    const A = bab[a]; const Z = bab[z]; if (!A || !Z) return '';
    if (a === z) return A.label;
    if (A.no && Z.no) return `Bab ${A.no}–${Z.no}`;
    return `${A.label}–${Z.label}`;
  };

  /* ---------------- blok naskah → HTML pembaca ---------------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const runs = (rs) => (rs || []).map((r) => { if (r.fn) return ''; let s = esc(r.x).replace(/\n/g, '<br>'); if (r.b) s = `<b>${s}</b>`; if (r.i) s = `<i>${s}</i>`; if (r.sup) s = `<sup>${s}</sup>`; if (r.sub) s = `<sub>${s}</sub>`; return s; }).join('');
  const teksRuns = (rs) => (rs || []).filter((r) => !r.fn).map((r) => r.x || '').join('');
  async function gbr(src) { if (!src) return ''; try { const g = await root.PBTata.gambarSiap(src, 1200, 0.8); return g ? g.data : ''; } catch (e) { return ''; } }
  K.blokHtml = async (blok, gambar) => {
    let h = ''; let awal = true; let daftar = null;
    const tutup = () => { if (daftar) { h += `</${daftar}>`; daftar = null; } };
    for (const b of blok || []) {
      if (b.t !== 'li') tutup();
      if (['h2', 'h3', 'h4'].includes(b.t)) { h += `<h3>${runs(b.runs)}</h3>`; awal = true; }
      else if (['p', 'abstrak', 'katakunci', 'pustaka', 'caption'].includes(b.t)) { const kls = b.tengah ? 'tengah' : awal ? 'awal' : ''; h += `<p${kls ? ` class="${kls}"` : ''}>${runs(b.runs)}</p>`; awal = false; }
      else if (b.t === 'li') { const tipe = b.ordered ? 'ol' : 'ul'; if (daftar !== tipe) { tutup(); h += `<${tipe}>`; daftar = tipe; } h += `<li>${runs(b.runs)}</li>`; }
      else if (b.t === 'kutipan') { h += `<blockquote>${runs(b.runs)}</blockquote>`; awal = true; }
      else if (b.t === 'pemisah') { h += '<p class="pemisah">* * *</p>'; awal = true; }
      else if (b.t === 'gambar') { const g = gambar && gambar[b.rid]; const d = g ? await gbr(g.data) : ''; if (d) h += `<figure><img src="${d}" alt=""></figure>`; awal = true; }
      else if (b.t === 'karya') { const kartu = []; for (const x of b.daftar || []) { const g = x.rid && gambar && gambar[x.rid]; const d = g ? await gbr(g.data) : ''; kartu.push(`<div>${d ? `<img src="${d}" alt="${esc(x.judul)}">` : ''}<p><b>${esc(x.judul)}</b></p>${x.tagline ? `<p><i>${esc(x.tagline)}</i></p>` : ''}</div>`); } h += `<div class="karya-lain">${kartu.join('')}</div>`; awal = true; }
      else if (b.t === 'rumus') h += `<p class="tengah"><i>${esc(b.teks)}</i></p>`;
    }
    tutup(); return h;
  };

  /* ---------------- rekomendasi kutipan (tanpa bocoran) ---------------- */
  const BOCOR = /\b(mati|meninggal|wafat|tewas|bunuh|membunuh|pembunuh|terbunuh|pelaku|tersangka|ternyata|akhirnya|tamat|selamanya berpisah|cerai|hamil|kecelakaan|rahasianya adalah|pengkhianat|berkhianat|menikah dengan|jenazah|pemakaman|kuburan|darah)\b/i;
  const RASA = /\b(cinta|hati|rindu|pulang|senyum|tersenyum|hujan|janji|takut|rahasia|kopi|malam|pagi|bintang|bulan|peluk|tangan|mata|degup|jantung|diam|kenangan|harap|berharap|aneh|lucu|tertawa|bodoh|semoga|mungkin|kalau|seandainya|sepi|hangat|dingin|pelan|nyaman|pergi|tinggal)\b/gi;
  K.rekomendasiKutipan = (B, dari, sampai, tanda) => {
    const bab = K.daftarBab(B);
    // berhenti sebelum bab yang ditandai titik balik/akhir; untuk novel utuh pakai bagian awal saja (± 40%)
    let batas = sampai;
    const tandaPertama = bab.findIndex((x) => tanda && tanda[x.i]);
    if (tandaPertama >= 0) batas = Math.min(batas, tandaPertama - 1);
    if (dari === 0 && sampai === B.bab.length - 1) batas = Math.min(batas, Math.max(0, Math.floor(B.bab.length * 0.4)));
    if (batas < dari) batas = dari;
    const calon = [];
    for (let i = dari; i <= batas; i++) {
      const perBab = [];
      (B.bab[i].blok || []).forEach((b) => {
        if (b.t !== 'p' && b.t !== 'kutipan') return;
        const t = teksRuns(b.runs).replace(/\s+/g, ' ').trim(); if (!t) return;
        const kal = t.match(/[^.!?…]+[.!?…]+["”’]?|[^.!?…]+$/g) || [t];
        kal.forEach((k, j) => {
          let s = k.trim().replace(/^["“”'’\-–—\s]+|["“”'’\s]+$/g, '').trim();
          if (j + 1 < kal.length && s.length < 60) { const g = (s + ' ' + kal[j + 1].trim()).replace(/["“”]/g, '').trim(); if (g.length <= 150) s = g; }
          if (s.length < 35 || s.length > 150 || BOCOR.test(s) || /^\d/.test(s) || /[:;]$/.test(s)) return;
          let skor = 0; const rasa = (s.match(RASA) || []).length; skor += Math.min(3, rasa) * 2;
          if (/\b(aku|kamu|kau|kita)\b/i.test(s)) skor += 2;
          if (/[?!]$/.test(s) || /…$/.test(s)) skor += 1;
          if (s.length >= 50 && s.length <= 120) skor += 2;
          if (/\b(dia|ia)\b.*\b(dia|ia)\b/i.test(s)) skor -= 1;
          if (/[A-Z][a-z]+ [A-Z][a-z]+ [A-Z][a-z]+/.test(s)) skor -= 1;
          perBab.push({ teks: s.replace(/^[a-z]/, (c) => c.toUpperCase()), bab: bab[i].label, skor });
        });
      });
      perBab.sort((a, b) => b.skor - a.skor).slice(0, 3).forEach((x) => calon.push(x));
    }
    const lihat = new Set();
    return calon.sort((a, b) => b.skor - a.skor).filter((x) => { const k = x.teks.toLowerCase().slice(0, 40); if (lihat.has(k)) return false; lihat.add(k); return true; }).slice(0, 8);
  };

  /* ---------------- susun buku kado (dipotong + tanda) ---------------- */
  K.bukuKado = (B, o) => {
    const bab = K.daftarBab(B);
    const B2 = Object.assign({}, B);
    if (o.jenis === 'cicip') {
      B2.bab = B.bab.slice(o.dari, o.sampai + 1).map((b, k) => Object.assign({}, b, { no_tetap: bab[o.dari + k].no == null ? undefined : bab[o.dari + k].no }));
      const tetap = (B.belakang || []).filter((d) => d.jenis === 'tentang' || d.jenis === 'karya');
      const lanjut = [{ t: 'p', tengah: true, runs: [{ x: 'Terima kasih sudah membaca bocoran ini.' }] }, { t: 'p', tengah: true, runs: [{ x: o.lanjutTeks }] }];
      B2.belakang = [{ jenis: 'lanjut', judul: 'Bersambung…', blok: lanjut }].concat(tetap);
    }
    return B2;
  };

  /* ---------------- payload untuk halaman penerima ---------------- */
  K.payload = async (S, p, o, B) => {
    const set = S.set; const pr = set.profil || {}; const T = root.PBTata;
    const bab = K.daftarBab(B);
    const kw = o.warna || K.kunciWarna(p); const w = Object.assign({ kunci: kw }, K.WARNA[kw] || K.WARNA.romansa);
    const genre = (D.GENRE_NOVEL || []).find((g) => g.id === p.genre);
    const bagian = [];
    for (const d of B.depan || []) bagian.push({ jenis: 'depan', label: '', judul: d.jenis === 'persembahan' ? '' : d.judul, html: d.jenis === 'persembahan' ? `<div class="persembahan">${await K.blokHtml(d.blok, d.gambar)}</div>` : await K.blokHtml(d.blok, d.gambar) });
    const a = o.jenis === 'cicip' ? o.dari : 0; const z = o.jenis === 'cicip' ? o.sampai : B.bab.length - 1;
    for (let i = a; i <= z; i++) { const b = B.bab[i]; bagian.push({ jenis: 'bab', label: bab[i].no ? 'Bab ' + bab[i].no : '', judul: b.judul || bab[i].label, html: await K.blokHtml(b.blok, b.gambar) }); }
    const bel = o.jenis === 'cicip' ? (B.belakang || []).filter((d) => d.jenis === 'tentang' || d.jenis === 'karya') : (B.belakang || []);
    for (const d of bel) bagian.push({ jenis: 'belakang', label: '', judul: d.judul, html: await K.blokHtml(d.blok, d.gambar) });
    const sp = o.sampulDepan ? await root.PBU.gambarKecil(o.sampulDepan, 900, 0.85) : '';
    const logo = pr.logo ? await root.PBU.gambarKecil(pr.logo, 360) : '';
    return {
      v: 1, jenis: o.jenis, untuk: o.untuk, dari: o.pengirim || 'byLia', pesan: o.pesan || '', dibuat: PB.hariIni(),
      buku: { judul: B.judul, subjudul: B.subjudul || '', penulis: (B.penulis || []).map(PB.namaLengkap).join(', '), genre: p.genre || '', genre_label: genre ? genre.nama : '', sampul: sp, merek: pr.merek || 'LARAYA', logo, kolofon: T.kolofonTeks(B) },
      bagian,
      rentang: { dari: bab[a] ? (bab[a].no || bab[a].label) : '', sampai: bab[z] ? (bab[z].no || bab[z].label) : '', teks: K.teksRentang(bab, a, z), total: bab.filter((x) => x.no).length },
      kutipan: o.kutipan ? { teks: o.kutipan, bab: o.kutipanBab || '' } : null,
      lanjut: { karyakarsa: o.karyakarsa || '', gplay: o.gplay || '', catatan: o.catatanLanjut || '' },
      tautan: { ig: K.IG_BYLIA, yt: K.YT_BYLIA, web: K.web(set), ig_penerbit: pr.instagram || '' },
      berkas: null,
      warna: w
    };
  };

  /* ---------------- buat kado (draf) ---------------- */
  K.buat = async (S, p, o, lapor) => {
    const U = root.PBU; const T = root.PBTata; const L = lapor || (() => {});
    const data = K.data(p);
    if (!K.siap(p)) throw new Error('Tata letak novel ini belum berstatus Selesai.');
    const B = U.buku(p); if (!B.bab.length) throw new Error('Novel ini belum punya bab yang terbaca.');
    const kode = await K.kodeBaru(o.untuk, K.semua(S), S.set); const sid = await K.sidik(kode);
    L('Menyiapkan sampul…');
    const sp = await U.sampulData(p);
    o.sampulDepan = sp.depan;
    const merek = (S.set.profil && S.set.profil.merek) || 'LARAYA';
    o.lanjutTeks = o.karyakarsa || o.gplay ? 'Lanjutannya bisa dibaca di ' + [o.karyakarsa ? 'KaryaKarsa' : '', o.gplay ? 'Google Play Books' : ''].filter(Boolean).join(' dan ') + '.' : 'Lanjutannya segera rilis. Ikuti @littlefindsbylia supaya tidak ketinggalan.';
    L('Menyusun isi pembaca…');
    const isi = await K.payload(S, p, o, B);
    const B2 = K.bukuKado(B, o);
    const namaDasar = PB.namaBerkas(`${B.judul} - Kado untuk ${o.untuk}`);
    const berkas = {};
    if (o.epub) {
      L('Menyusun EPUB…');
      const e = await T.epub(B2, S.set, { sampulDepan: sp.depan, tanda: `Kado untuk ${o.untuk}` });
      await K.idb(sid + '-epub', await K.kunci(kode, new Uint8Array(await e.arrayBuffer())));
      berkas.epub = { jalur: `k/${sid}-epub.bin`, nama: namaDasar + '.epub' };
    }
    if (o.pdf) {
      L('Menyusun PDF (dua lintasan)…');
      const h = await T.pdf(B2, S.set, { sampulDepan: sp.depan, sampulBelakang: o.jenis === 'utuh' ? sp.belakang : '', belakang: o.jenis === 'utuh', tanda_pembeli: `Kado untuk ${o.untuk} · ${merek}`, tanda_air: `Kado untuk ${o.untuk}` });
      await K.idb(sid + '-pdf', await K.kunci(kode, new Uint8Array(await h.blob.arrayBuffer())));
      berkas.pdf = { jalur: `k/${sid}-pdf.bin`, nama: namaDasar + '.pdf' };
    }
    isi.berkas = Object.keys(berkas).length ? berkas : null;
    L('Mengunci kado…');
    await K.idb(sid, await K.kunci(kode, enc.encode(JSON.stringify(isi))));
    const entri = { id: PB.id('kado'), kode, sid, jenis: o.jenis, untuk: o.untuk, dari: o.pengirim || 'byLia', rentang: isi.rentang.teks, kutipan: o.kutipan || '', pdf: !!berkas.pdf, epub: !!berkas.epub, warna: isi.warna.kunci, status: 'draf', dibuat: new Date().toISOString(), dikirim: '' };
    data.daftar.unshift(entri);
    await U.simpanProyek(p, true);
    return entri;
  };
  K.jalurKado = (x) => ['kado/k/' + x.sid + '.bin'].concat(x.pdf ? ['kado/k/' + x.sid + '-pdf.bin'] : []).concat(x.epub ? ['kado/k/' + x.sid + '-epub.bin'] : []);
  K.hapusDraf = async (x) => { await K.idb(x.sid, undefined, true); await K.idb(x.sid + '-pdf', undefined, true); await K.idb(x.sid + '-epub', undefined, true); };

  /* ---------------- halaman kado untuk website ---------------- */
  const TEMPLATE = ['index.html', 'kado.css', 'kado.js', 'mp4-muxer.js', 'fix-webm-duration.js'];
  K.berkasSitus = async (set) => {
    const pr = set.profil || {}; const web = K.web(set);
    const dasar = PB.domain(pr) && !/contoh\.id$/.test(PB.domain(pr)) ? web + '/' : '../';
    const files = {};
    for (const n of TEMPLATE) {
      const r = await fetch('situs-kado/' + n + '?v=' + encodeURIComponent(D.VERSI), { cache: 'no-cache' });
      if (!r.ok) throw new Error('Templat halaman kado tidak terbaca: ' + n);
      let t = await r.text();
      if (n === 'index.html') {
        const situs = JSON.stringify({ merek: pr.merek || 'LARAYA', web, ig_penerbit: pr.instagram || '' }).replace(/</g, '\\u003c');
        t = t.replace('{ merek: "__MEREK__", web: "__WEB__", ig_penerbit: "__IG__" }', situs)
          .replace(/__MEREK__/g, esc(pr.merek || 'LARAYA')).replace(/__DASAR__/g, esc(dasar)).replace(/__VERSI__/g, esc(D.VERSI));
      }
      files['kado/' + n] = { teks: t };
    }
    return files;
  };

  /* ---------------- gambar undangan 1080×1350 + teks pesan ---------------- */
  const muat = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const bulat = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  K.undangan = async (S, p, x) => {
    const w = K.WARNA[x.warna] || K.WARNA.romansa; const W = 1080; const H = 1350;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    try { await Promise.all(['64px "DM Serif Display"', '600 60px "Dancing Script"', '700 30px "Source Sans 3"', 'italic 30px Lora'].map((f) => document.fonts.load(f))); } catch (e) { /* huruf cadangan */ }
    const teks = w.gelap ? '#F4F1EA' : w.tinta;
    const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, w.gelap ? '#2b3160' : '#ffffff'); lg.addColorStop(0.55, w.latar); lg.addColorStop(1, w.gelap ? '#0d0f22' : w.lembut);
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.18; g.fillStyle = w.aksen; g.beginPath(); g.arc(W * 0.95, 80, 240, 0, 7); g.fill(); g.beginPath(); g.arc(30, H - 120, 260, 0, 7); g.fill(); g.globalAlpha = 1;
    g.textAlign = 'center'; g.fillStyle = teks; g.strokeStyle = teks;
    g.lineWidth = 3; g.beginPath(); g.arc(W / 2, 110, 46, 0, 7); g.stroke(); g.lineWidth = 1.4; g.beginPath(); g.arc(W / 2, 110, 39, 0, 7); g.stroke();
    g.font = '38px "DM Serif Display", Georgia, serif'; g.fillText('bL', W / 2, 124);
    g.font = 'italic 34px Lora, Georgia, serif'; g.fillText('Ada kado novel untuk', W / 2, 230);
    g.font = '600 92px "Dancing Script", cursive'; g.fillStyle = w.aksen; g.fillText(x.untuk, W / 2, 330);
    // sampul
    const sp = await muat((await root.PBU.sampulData(p)).depan);
    const cw = 330; const ch = 528; const cx = 120; const cy = 400;
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 40; g.shadowOffsetY = 20; g.translate(cx + cw / 2, cy + ch / 2); g.rotate(-0.04);
    if (sp) g.drawImage(sp, -cw / 2, -ch / 2, cw, ch); else { g.fillStyle = w.aksen; g.fillRect(-cw / 2, -ch / 2, cw, ch); }
    g.restore();
    // label + QR
    const kanan = 520; g.textAlign = 'left'; g.fillStyle = teks;
    g.font = '700 26px "Source Sans 3", sans-serif'; g.fillText(x.jenis === 'cicip' ? 'BOCORAN SEBELUM RILIS' : 'EDISI KADO · NOVEL UTUH', kanan, 450);
    g.font = '52px "DM Serif Display", Georgia, serif';
    const kata = String(p.judul || '').split(/\s+/); let baris = ''; let y = 520; const maks = W - kanan - 70; const out = [];
    kata.forEach((k) => { const cb = baris ? baris + ' ' + k : k; if (g.measureText(cb).width > maks && baris) { out.push(baris); baris = k; } else baris = cb; }); if (baris) out.push(baris);
    out.slice(0, 3).forEach((b) => { g.fillText(b, kanan, y); y += 60; });
    if (x.jenis === 'cicip' && x.rentang) { g.font = 'italic 30px Lora, Georgia, serif'; g.fillText(x.rentang, kanan, y + 4); y += 44; }
    const qr = root.PBPromo && root.PBPromo.qr ? root.PBPromo.qr(K.tautanKado(S.set, x.kode), 7) : null;
    if (qr) { g.fillStyle = '#fff'; bulat(g, kanan - 10, y + 20, 260, 260, 18); g.fill(); g.drawImage(qr, kanan, y + 30, 240, 240); }
    // kode
    g.textAlign = 'center'; g.fillStyle = teks; g.font = '700 30px "Source Sans 3", sans-serif'; g.fillText('Buka di ' + K.halKado(S.set).replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, 1050);
    g.font = '700 30px "Source Sans 3", sans-serif'; const kodeT = 'Kode: ' + x.kode; const kw = g.measureText(kodeT).width + 70;
    g.fillStyle = w.aksen; bulat(g, W / 2 - kw / 2, 1085, kw, 74, 37); g.fill();
    g.fillStyle = luminans(w.aksen) > 0.45 ? '#1d1d28' : '#fff'; g.fillText(kodeT, W / 2, 1133);
    g.fillStyle = teks; g.font = 'italic 28px Lora, Georgia, serif'; g.fillText(/bylia/i.test(x.dari || 'byLia') ? `dari ${x.dari || 'byLia'}` : `dari ${x.dari} · byLia`, W / 2, 1230);
    g.font = '24px "Source Sans 3", sans-serif'; g.globalAlpha = 0.8; g.fillText(`Diterbitkan ${(S.set.profil && S.set.profil.merek) || 'LARAYA'} · @littlefindsbylia`, W / 2, 1290); g.globalAlpha = 1;
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  };
  function luminans(hex) { const m = String(hex || '').replace('#', ''); if (m.length !== 6) return 0.5; const v = [0, 2, 4].map((i) => parseInt(m.substr(i, 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4))); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  K.teksPesan = (S, p, x) => {
    const url = K.tautanKado(S.set, x.kode);
    const isi = x.jenis === 'cicip'
      ? `Hai ${x.untuk}! Aku punya kado kecil untukmu: bocoran novel "${p.judul}" (${x.rentang}) sebelum rilis. 🎁`
      : `Hai ${x.untuk}! Aku punya kado untukmu: novel "${p.judul}" versi utuh, khusus untukmu. 🎁`;
    return `${isi}\n\nBuka di sini: ${url}\nKode kadomu: ${x.kode}\n\nBisa dibaca langsung di HP atau laptop, ada pita pembatasnya juga. Selamat membaca! 💛\n\nKalau suka, bantu kenalkan ke temanmu lewat story IG atau status WA ya. Di halaman kadonya ada tombolnya. 🙏\n\n${x.dari || 'byLia'}`;
  };
})(window);
