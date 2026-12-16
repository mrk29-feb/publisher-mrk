/* ==========================================================================
   PUBLISHER STUDIO MRK: LAYANAN PENERBITAN
   Daftar layanan (tampil/sembunyi per layanan), promo awal (mis. Program
   Perintis), dan laman <website>/layanan/ yang dibangun web.js.
   - Laman hanya informasi: tombol "Hubungi Kami" membuka WhatsApp. Tidak ada
     keranjang, formulir bayar, atau nomor rekening.
   - Kata "ISBN" tidak boleh muncul di laman ini (Perpusnas 11/2025 Pasal 5
     ayat 2 huruf a). Layanan yang teksnya menyebut ISBN tidak ditampilkan.
   - Setiap layanan tertaut ke satu baris Daftar harga (invoice): harga sama.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const L = {};
  const h = PB.esc; const n = (v) => Math.max(0, Math.round(Number(v) || 0));

  // ---------------- data ----------------
  L.ANGKA = ['hal_min', 'hal_termasuk', 'tambah_harga', 'tambah_blok', 'hal_maks', 'per_buku', 'harga_pertama', 'bundel_harga'];
  L.itemBaru = (o) => Object.assign({ id: PB.id('ly'), kelompok: 'terbit', aktif: false, nama: 'Layanan baru', lini: '', harga: 0, satuan: 'judul', unggulan: false, label: '', promo: true, cfc: false,
    tambahan: false, hal_min: 0, hal_termasuk: 0, kata_termasuk: 'termasuk hingga', tambah_harga: 0, tambah_blok: 50, hal_maks: 0, per_buku: 0, harga_pertama: 0, ket_pertama: '', catatan_harga: '', bundel_harga: 0, bundel_dengan: '',
    ringkas: '', manfaat: [], alur: [] }, o || {});
  // v1 (1.11.0) → v2 (1.12.0): harga pasti dengan batas halaman, Antologi, kelompok Pengembangan Naskah,
  // tulisan Google Scholar tanpa janji "didaftarkan". Teks yang sudah diubah pengguna dibiarkan.
  const PENGANTAR_V1 = 'Pilih paket yang sesuai dengan naskah Anda. Harga yang tertera adalah harga mulai dari. Rincian akhir kami sampaikan lewat WhatsApp setelah kami melihat naskah Anda.';
  const RINGKAS_BC_V1 = 'Tulis satu bab dalam buku kolaboratif bertema. Setiap buku membuka 10 bab untuk dipilih para penulis.';
  const pindahV2 = (o, b) => {
    const bawaan = Object.fromEntries(b.items.map((x) => [x.id, x]));
    o.items = o.items.map((x) => {
      const d = bawaan[x.id]; if (!d) return x; const y = Object.assign({}, d, x);
      ['kelompok', 'kata_termasuk', 'ket_pertama', 'catatan_harga', 'bundel_dengan'].concat(L.ANGKA).forEach((k) => { if (x[k] == null && d[k] != null) y[k] = d[k]; });
      ['manfaat', 'alur'].forEach((k) => { if (/didaftarkan ke Google Scholar/i.test((x[k] || []).join(' '))) y[k] = d[k].slice(); });
      if (x.id === 'book_chapter') { if (x.ringkas === RINGKAS_BC_V1) y.ringkas = d.ringkas; y.manfaat = (y.manfaat || []).map((m) => (m === 'Cara mengutip per bab di halaman buku' ? 'Tombol Kutip bab ini di halaman buku' : m)); }
      return y;
    });
    const ada = new Set(o.items.map((x) => x.id)); b.items.forEach((d) => { if (!ada.has(d.id)) o.items.push(PB.salin(d)); });
    if (o.pengantar === PENGANTAR_V1) o.pengantar = b.pengantar;
    o.versi = 2; return o;
  };
  L.siapkan = (ly) => {
    const b = PB.salin(D.LAYANAN_BAWAAN);
    if (!ly || typeof ly !== 'object') return b;
    let o = Object.assign({}, b, ly); o.promo = Object.assign({}, b.promo, ly.promo || {});
    o.items = Array.isArray(ly.items) ? ly.items.map((x) => Object.assign({}, x)) : b.items;
    if (!Array.isArray(o.kelompok) || !o.kelompok.length) o.kelompok = b.kelompok;
    else b.kelompok.forEach((k) => { if (!o.kelompok.some((x) => x.id === k.id)) o.kelompok.push(k); });
    if (!(Number(ly.versi) >= 2)) o = pindahV2(o, b);
    // v3 (1.21.0): layanan tambahan Penyesuaian Naskah (bawaan tidak tampil)
    if (!(Number(o.versi) >= 3)) { const ada = new Set(o.items.map((x) => x.id)); b.items.filter((d) => d.tambahan && !ada.has(d.id)).forEach((d) => o.items.push(PB.salin(d))); o.versi = 3; }
    o.items = o.items.map((x) => { const y = {}; Object.keys(x).forEach((k) => { if (x[k] !== undefined) y[k] = x[k]; }); return L.itemBaru(y); });
    ['langkah'].forEach((k) => { if (!Array.isArray(o[k])) o[k] = b[k]; });
    return o;
  };
  L.idHarga = (it) => 'lw_' + it.id;
  // layanan tambahan (add-on) seperti Penyesuaian Naskah: tidak dipilih sebagai layanan utama proyek
  L.tambahanTemplate = (set) => ((set.layanan && set.layanan.items) || []).find((x) => x.id === 'penyesuaian_naskah') || null;

  // Baris Daftar harga (invoice) untuk satu layanan: harga utama, harga pertama (mis. bab 1),
  // biaya tambahan per kelipatan halaman, dan harga bundel.
  const BAGIAN = { '': 'harga', p: 'harga_pertama', t: 'tambah_harga', b: 'bundel_harga' };
  L.barisHarga = (it) => {
    const id = L.idHarga(it); const sat = it.satuan || 'judul'; const out = [{ id, bagian: '', nama: it.nama, harga: n(it.harga), satuan: sat }];
    if (n(it.harga_pertama)) out.push({ id: id + '_p', bagian: 'p', nama: `${it.nama}: ${it.ket_pertama || 'harga pertama'}`, harga: n(it.harga_pertama), satuan: sat });
    if (n(it.tambah_harga) && n(it.tambah_blok)) out.push({ id: id + '_t', bagian: 't', nama: `${it.nama}: tambahan ${n(it.tambah_blok)} halaman`, harga: n(it.tambah_harga), satuan: `${n(it.tambah_blok)} hlm` });
    if (n(it.bundel_harga)) out.push({ id: id + '_b', bagian: 'b', nama: `${it.nama} + ${it.bundel_dengan || 'paket lain'}`, harga: n(it.bundel_harga), satuan: sat });
    return out;
  };
  // Samakan Daftar harga (invoice) dengan layanan. Mengembalikan true bila Daftar harga berubah.
  L.sinkronHarga = (set) => {
    const ly = set.layanan; if (!ly) return false; const B = root.PBBisnis;
    if (!set.harga) set.harga = { items: PB.salin(D.HARGA_BAWAAN), riwayat: [] };
    const hg = set.harga; let ubah = false; const harus = new Set();
    ly.items.forEach((it) => L.barisHarga(it).forEach((e) => {
      harus.add(e.id); let x = hg.items.find((y) => y.id === e.id);
      if (!x) { x = { id: e.id, nama: e.nama, harga: e.harga, satuan: e.satuan, lini: it.lini || '', manual: true, layanan_id: it.id, bagian: e.bagian }; hg.items.push(x); (hg.riwayat = hg.riwayat || []).unshift({ tanggal: new Date().toISOString(), id: e.id, nama: e.nama, lama: 0, baru: e.harga, ket: 'dari Layanan Penerbitan' }); ubah = true; return; }
      if (n(x.harga) !== e.harga) { if (B) B.ubahHarga(hg, e.id, e.harga, 'dari Layanan Penerbitan'); else x.harga = e.harga; ubah = true; }
      const v = { nama: e.nama, satuan: e.satuan, lini: it.lini || '', bagian: e.bagian, layanan_id: it.id, manual: true };
      Object.keys(v).forEach((k) => { if (x[k] !== v[k]) { x[k] = v[k]; ubah = true; } });
    }));
    const sebelum = hg.items.length; hg.items = hg.items.filter((x) => !x.layanan_id || harus.has(x.id)); if (hg.items.length !== sebelum) ubah = true;
    return ubah;
  };
  // harga diubah dari Daftar harga → ikut ke layanan
  L.dariHarga = (set, idHarga) => {
    const x = set.harga && set.harga.items.find((y) => y.id === idHarga); if (!x || !x.layanan_id || !set.layanan) return false;
    const it = set.layanan.items.find((y) => y.id === x.layanan_id); const k = BAGIAN[x.bagian || '']; if (!it || !k || n(it[k]) === n(x.harga)) return false; it[k] = n(x.harga); return true;
  };

  // ---------------- aturan ISBN ----------------
  // cocok: ISBN, ber-ISBN, eISBN, I.S.B.N; tidak cocok: "berbasis BNSP"
  L.POLA_ISBN = /(?:^|[^a-z]|e)i\s*\.?\s*s\s*\.?\s*b\s*\.?\s*n/i;
  L.teksItem = (it) => [it.nama, it.label, it.ringkas, it.satuan, it.kata_termasuk, it.ket_pertama, it.catatan_harga, it.bundel_dengan].concat(it.manfaat || [], it.alur || []).join(' \n ');
  L.adaIsbn = (t) => L.POLA_ISBN.test(String(t || ''));

  // ---------------- promo ----------------
  // akhir promo: pukul 23.59.59 WITA pada tanggal "sampai"
  L.akhirPromo = (pr) => { const t = String((pr && pr.sampai) || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return null; const d = new Date(t + 'T23:59:59+08:00'); return isNaN(d) ? null : d; };
  L.statusPromo = (pr, kini) => {
    kini = kini || new Date(); pr = pr || {}; const kuota = n(pr.kuota); const terpakai = n(pr.terpakai); const sisa = kuota ? Math.max(0, kuota - terpakai) : null; const akhir = L.akhirPromo(pr);
    const hari = akhir ? Math.ceil((akhir - kini) / 86400000) : null;
    let alasan = '';
    if (!pr.aktif) alasan = 'dimatikan';
    else if (!(Number(pr.persen) > 0 && Number(pr.persen) < 100)) alasan = 'persen diskon belum diisi (1 sampai 99)';
    else if (akhir && kini > akhir) alasan = 'sudah melewati tanggal berakhir';
    else if (kuota && sisa <= 0) alasan = 'kuota sudah penuh';
    return { tampil: !alasan, alasan, kuota, terpakai, sisa, akhir, hari, persen: Number(pr.persen) || 0 };
  };
  L.hargaPromo = (harga, pr) => { const v = n(harga) * (100 - (Number(pr.persen) || 0)) / 100; const b = n(pr.bulat); return b > 0 ? Math.floor(v / b) * b : Math.round(v); };

  // ---------------- teks ----------------
  L.isi = (t, ctx) => String(t || '').replace(/\{(website|merek|persen|kuota|sisa|sampai)\}/g, (m, k) => (ctx[k] != null && ctx[k] !== '' ? String(ctx[k]) : m));
  L.ctx = (set, st) => { const pr = set.profil || {}; const p = (set.layanan && set.layanan.promo) || {}; st = st || L.statusPromo(p); return { website: PB.domain(pr) && !/contoh\.id$/.test(PB.domain(pr)) ? PB.domain(pr) : 'website kami', merek: pr.merek || 'kami', persen: Number(p.persen) || 0, kuota: n(p.kuota) || '', sisa: st.sisa == null ? '' : st.sisa, sampai: p.sampai ? PB.tanggalID(p.sampai) : '' }; };
  L.namaLini = (l) => (l === 'novel' ? 'Fiksi' : l === 'akademik' ? 'Akademik' : 'Umum');
  L.pesanWa = (it, merek, promo) => `Halo ${merek}, saya tertarik dengan layanan ${it.nama}${promo ? ` dan ingin ikut ${promo}` : ''}. Boleh saya tanya lebih lanjut?`;

  // layanan yang tampil di website + yang ditolak (dengan alasan)
  L.tampil = (set) => {
    const ly = set.layanan || {}; const ditolak = []; const items = [];
    (ly.items || []).forEach((it) => {
      if (!it.aktif) return;
      if (!String(it.nama || '').trim()) { ditolak.push({ nama: '(tanpa nama)', alasan: 'nama layanan kosong' }); return; }
      if (L.adaIsbn(L.teksItem(it))) { ditolak.push({ nama: it.nama, alasan: 'menyebut ISBN' }); return; }
      items.push(it);
    });
    return { items, ditolak, laman: !!ly.tampil && items.length > 0 };
  };

  // pemeriksaan sebelum unggah
  L.periksa = (set, kini) => {
    const w = []; const ly = set.layanan; if (!ly || !ly.tampil) return w; const t = L.tampil(set); const pr = set.profil || {};
    t.ditolak.forEach((x) => w.push(`Layanan "${x.nama}" tidak ditampilkan: ${x.alasan}${x.alasan === 'menyebut ISBN' ? ' (Perpusnas 11/2025 Pasal 5). Hapus kata itu di Website → Layanan Penerbitan.' : '.'}`));
    if (!t.items.length) w.push('Laman Layanan Penerbitan tidak dibuat karena belum ada layanan yang aktif.');
    if (t.items.length && !pr.wa && !pr.telepon) w.push('Nomor WhatsApp penerbit belum diisi, jadi tombol "Hubungi Kami" di laman Layanan Penerbitan mengarah ke halaman Kontak.');
    t.items.forEach((it) => { if (!n(it.harga)) w.push(`Layanan "${it.nama}" belum punya harga.`); });
    ['pengantar', 'catatan'].concat([]).forEach((k) => { if (L.adaIsbn(ly[k])) w.push(`Teks ${k} di laman Layanan Penerbitan menyebut ISBN dan tidak ditampilkan.`); });
    if ((ly.langkah || []).some(L.adaIsbn)) w.push('Langkah di laman Layanan Penerbitan menyebut ISBN; langkah itu tidak ditampilkan.');
    const st = L.statusPromo(ly.promo, kini); if (ly.promo && ly.promo.aktif && !st.tampil) w.push(`${ly.promo.nama || 'Promo'} tidak tampil: ${st.alasan}.`);
    (ly.kelompok || []).forEach((k) => { if (L.adaIsbn([k.nama, k.sub, k.ket].join(' '))) w.push(`Judul kelompok "${k.nama}" menyebut ISBN dan tidak ditampilkan.`); });
    if (ly.promo && st.tampil && L.adaIsbn([ly.promo.nama, ly.promo.teks].join(' '))) w.push('Teks promo menyebut ISBN; promo tidak ditampilkan.');
    return w;
  };

  // keterangan harga yang dibangun dari isian (dipakai di kartu website dan pratinjau dashboard)
  const ribu = (v) => n(v).toLocaleString('id-ID');
  L.ketHalaman = (it) => {
    const sat = it.satuan || 'judul'; const bag = [];
    if (n(it.hal_min)) bag.push(`minimal ${ribu(it.hal_min)} halaman`);
    if (n(it.hal_termasuk)) bag.push(`${String(it.kata_termasuk || 'termasuk hingga').trim()} ${ribu(it.hal_termasuk)} halaman`);
    if (n(it.tambah_harga) && n(it.tambah_blok)) bag.push(`+${PB.rupiah(it.tambah_harga)} per ${ribu(it.tambah_blok)} halaman berikutnya`);
    if (n(it.hal_maks)) bag.push(`maksimal ${ribu(it.hal_maks)} halaman per ${sat}`);
    if (n(it.per_buku)) bag.push(`${ribu(it.per_buku)} ${sat} per buku`);
    const t = bag.join(', '); return t ? t[0].toUpperCase() + t.slice(1) : '';
  };
  // harga bundel: hemat dihitung dari harga layanan pasangannya bila ada
  L.hemaBundel = (it, items) => { const p = (items || []).find((x) => x.nama === it.bundel_dengan); return p && n(it.bundel_harga) ? n(it.harga) + n(p.harga) - n(it.bundel_harga) : 0; };

  // ---------------- laman website ----------------
  const IKON_WA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 0a12 12 0 0 0-10.4 18L0 24l6.2-1.6A12 12 0 1 0 12 0zm0 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm5.4-7.3c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-1 1.2-.4.2-.7.1a8 8 0 0 1-4-3.5c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.8.4 3.5 3.5 0 0 0-1.1 2.6 6 6 0 0 0 1.3 3.2 13.8 13.8 0 0 0 5.3 4.7c2 .8 2.7.9 3.7.8.6-.1 1.8-.8 2.1-1.5s.3-1.3.2-1.5-.3-.2-.6-.3z"/></svg>';
  const CENTANG = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="var(--aksen)"/><path d="M5.6 10.4l2.9 2.8 5.9-6.1" fill="none" stroke="#1b1b1b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const rp = (v) => PB.rupiah(v);

  // isi <main> laman layanan. C: konteks website (web.js); cfc: proyek call for chapter yang dibuka
  L.halaman = (C, cfc, kini) => {
    const set = C.set; const ly = set.layanan; const pr = C.profil; const t = L.tampil(set); if (!t.laman) return null;
    const pm = ly.promo || {}; const st0 = L.statusPromo(pm, kini); const promoOk = st0.tampil && !L.adaIsbn([pm.nama, pm.teks].join(' '));
    const ctx = L.ctx(set, st0); const tx = (s) => L.isi(s, ctx); const nyata = (arr) => (arr || []).map(tx).filter((x) => x && !L.adaIsbn(x));
    const wa = (teks) => PB.waLink(pr.wa || pr.telepon, teks); const kontak = '../kontak/';
    const akhirIso = st0.akhir ? st0.akhir.toISOString() : '';
    const lini = [...new Set(t.items.map((x) => x.lini || 'umum'))].filter((l) => l !== 'umum');
    const satuKartu = (it) => {
      const ikut = promoOk && it.promo !== false && n(it.harga) > 0; const hp = ikut ? L.hargaPromo(it.harga, pm) : 0;
      const satuan = it.satuan ? `<small>/${h(it.satuan)}</small>` : '';
      const waBiasa = wa(L.pesanWa(it, pr.merek)); const waPromo = ikut ? wa(L.pesanWa(it, pr.merek, pm.nama || 'promo')) : '';
      const harga = ikut
        ? `<div class="lk-coret promo-saja"><s>${rp(it.harga)}</s><span class="hemat">Hemat ${h(st0.persen)}%</span></div><div class="lk-angka promo-saja">${rp(hp)}${satuan}</div><div class="lk-angka harga-normal">${rp(it.harga)}${satuan}</div>`
        : `<div class="lk-angka">${n(it.harga) ? rp(it.harga) + satuan : 'Hubungi kami'}</div>`;
      const ket = []; const kh = tx(L.ketHalaman(it)); if (kh && !L.adaIsbn(kh)) ket.push(h(kh) + '.');
      if (n(it.harga_pertama) && !L.adaIsbn(it.ket_pertama)) { const ikutP = ikut; ket.push(`${h(tx(it.ket_pertama) || 'Harga pertama')}: ${ikutP ? `<b class="promo-saja">${rp(L.hargaPromo(it.harga_pertama, pm))}</b> <s class="promo-saja">${rp(it.harga_pertama)}</s><b class="harga-normal">${rp(it.harga_pertama)}</b>` : `<b>${rp(it.harga_pertama)}</b>`}.`); }
      if (n(it.bundel_harga) && !L.adaIsbn(it.bundel_dengan)) { const hm = L.hemaBundel(it, t.items); ket.push(`Bersama ${h(tx(it.bundel_dengan) || 'paket lain')}: <b>${rp(it.bundel_harga)}</b>${hm > 0 ? `, hemat ${rp(hm)}` : ''}.`); }
      if (String(it.catatan_harga || '').trim() && !L.adaIsbn(it.catatan_harga)) ket.push(h(tx(it.catatan_harga)));
      const labelHarga = (it.satuan || 'judul') === 'judul' ? 'Harga paket' : `Harga per ${h(it.satuan)}`;
      const manfaat = nyata(it.manfaat).slice(0, 8); const alur = nyata(it.alur);
      const tautCfc = it.cfc && cfc && cfc.length ? `<a class="lk-tautan" href="../untuk-penulis/#call-for-chapter">${cfc.length === 1 ? 'Lihat buku yang sedang membuka bab' : `Lihat ${cfc.length} buku yang sedang membuka bab`} →</a>` : '';
      const href = (waPromo || waBiasa) || kontak;
      return `<article class="lk-kartu muncul${it.unggulan ? ' unggulan' : ''}" data-lini="${h(it.lini || 'umum')}">
${it.unggulan && String(it.label || '').trim() && !L.adaIsbn(it.label) ? `<span class="lk-pita">${h(tx(it.label))}</span>` : ''}<div class="lk-kepala"><span class="lencana ${it.lini === 'novel' ? 'novel' : it.lini === 'akademik' ? 'akademik' : 'lembut'}">${h(L.namaLini(it.lini))}</span><h3>${h(it.nama)}</h3>${it.ringkas ? `<p>${h(tx(it.ringkas))}</p>` : ''}</div>
<div class="lk-harga"><span class="lk-mulai">${labelHarga}</span>${harga}${ket.length ? `<ul class="lk-ket">${ket.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}</div>
${manfaat.length ? `<ul class="lk-manfaat">${manfaat.map((m) => `<li>${CENTANG}<span>${h(m)}</span></li>`).join('')}</ul>` : ''}
${alur.length ? `<details class="lk-detail"><summary>Lihat detail dan alur</summary><ol>${alur.map((a) => `<li>${h(a)}</li>`).join('')}</ol></details>` : ''}${tautCfc}
<a class="tombol lk-hubungi" href="${h(href)}"${href !== kontak ? ' target="_blank" rel="noopener"' : ''}${ikut && waBiasa ? ` data-wa-biasa="${h(waBiasa)}"` : ''}>${href !== kontak ? IKON_WA : ''}<span>Hubungi Kami</span></a>
</article>`;
    };
    const kel = (Array.isArray(ly.kelompok) && ly.kelompok.length ? ly.kelompok : [{ id: 'terbit', nama: '' }]);
    const idKel = new Set(kel.map((k) => k.id)); const kelDari = (it) => (idKel.has(it.kelompok) ? it.kelompok : kel[0].id);
    const isiKel = kel.map((k) => ({ k, items: t.items.filter((it) => kelDari(it) === k.id) })).filter((x) => x.items.length);
    const banyakKel = isiKel.length > 1;
    const kartu = isiKel.map(({ k, items }) => `${banyakKel && !L.adaIsbn([k.nama, k.sub, k.ket].join(' ')) ? `<div class="lk-kelompok muncul" id="${h(k.id)}"><h2>${h(tx(k.nama))}${k.sub ? ` <span>${h(tx(k.sub))}</span>` : ''}</h2>${k.ket ? `<p>${h(tx(k.ket))}</p>` : ''}</div>` : ''}<div class="lk-grid">${items.map(satuKartu).join('\n')}</div>`).join('\n');
    const persen = promoOk ? `<div class="lp-cakram"><b>${h(st0.persen)}%</b><span>hemat</span></div>` : '';
    const banner = promoOk ? `<section class="rapat lp-wadah" style="padding-bottom:0"><div class="wadah"><div class="lp-banner muncul promo-saja">${persen}<div class="lp-isi"><span class="label">${h(pm.nama || 'Promo')}</span><h2>${h(tx(pm.teks) || `Hemat ${st0.persen}% untuk penulis pertama`)}</h2>
<div class="lp-meta">${st0.kuota ? `<div class="lp-kuota"><div class="batang"><i style="width:${(st0.terpakai / st0.kuota * 100).toFixed(1)}%"></i></div><span>Tersisa <b>${h(st0.sisa)}</b> dari ${h(st0.kuota)} kuota</span></div>` : ''}${st0.akhir ? `<span class="lp-tanggal">Berlaku sampai ${h(PB.tanggalID(pm.sampai))}<span data-hitung="${h(akhirIso)}"></span></span>` : ''}</div></div></div></div></section>` : '';
    const filter = lini.length > 1 ? `<div class="filter lk-filter" role="group" aria-label="Saring layanan"><button type="button" class="aktif" data-lini-layanan="semua">Semua</button>${lini.map((l) => `<button type="button" data-lini-layanan="${h(l)}">${h(L.namaLini(l))}</button>`).join('')}</div>` : '';
    const langkah = (ly.langkah || []).map(tx).filter((x) => x && !L.adaIsbn(x));
    const waUmum = wa(`Halo ${pr.merek}, saya ingin bertanya tentang layanan penerbitan.`);
    const pengantar = L.adaIsbn(ly.pengantar) ? '' : tx(ly.pengantar);
    const pn = t.items.find((x) => x.id === 'penyesuaian_naskah');
    const catTemplate = pn ? `<p class="lk-template muncul">Harga paket berlaku untuk naskah yang disiapkan dengan <a href="../untuk-penulis/">template ${h(pr.merek || 'kami')}</a>. Naskah di luar template dikenai biaya tambahan ${h(pn.nama)}${n(pn.harga) ? ` sebesar <b>${rp(pn.harga)}</b>` : ''}.</p>` : ''; const catatan = L.adaIsbn(ly.catatan) ? '' : tx(ly.catatan);
    return `<div class="layanan${promoOk ? ' ada-promo' : ''}"${promoOk && akhirIso ? ` data-promo-sampai="${h(akhirIso)}"` : ''}>
<div class="halaman-kepala lk-kepala-hal"><span class="bulat" style="width:420px;height:420px;right:-120px;top:-180px;background:var(--aksen)"></span><div class="wadah"><span class="label">${h(pr.identitas || 'Layanan')}</span><h1>Layanan Penerbitan</h1>${pengantar ? `<p>${h(pengantar)}</p>` : ''}</div></div>
${banner}
<section class="rapat"><div class="wadah">${catTemplate}${filter}${kartu}${catatan ? `<p class="kecil redup lk-catatan">${h(catatan)}</p>` : ''}</div></section>
${langkah.length ? `<section class="rapat"><div class="wadah"><h2>Cara memulai</h2><div class="langkah">${langkah.map((x) => `<div class="muncul"><p style="margin:0;font-weight:600">${h(x)}</p></div>`).join('')}</div></div></section>` : ''}
<section class="rapat"><div class="wadah"><div class="pita-penulis muncul"><div><span class="label">Masih menimbang?</span><h2>Ceritakan naskah Anda, kami bantu memilih paketnya.</h2><p>Tanyakan dulu tanpa kewajiban apa pun.</p></div><div class="tombol-baris" style="justify-content:flex-start">${waUmum ? `<a class="tombol emas" href="${h(waUmum)}" target="_blank" rel="noopener">${IKON_WA}<span>Hubungi Kami</span></a>` : `<a class="tombol emas" href="${kontak}">Hubungi Kami</a>`}<a class="tombol putih-garis" href="../untuk-penulis/">Panduan untuk penulis</a></div></div></div></section>
</div>`;
  };

  L.css = () => `
.lk-kepala-hal{position:relative;overflow:hidden}.lk-filter{margin-bottom:26px}
.lk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:24px;align-items:stretch}
.lk-kartu{position:relative;display:flex;flex-direction:column;gap:16px;background:var(--kartu);border:1px solid var(--garis);border-radius:20px;padding:30px 26px 26px;box-shadow:0 2px 0 rgba(0,0,0,.02);transition:transform .25s,box-shadow .25s,border-color .25s}
.lk-kartu:hover{transform:translateY(-6px);box-shadow:0 22px 44px rgba(0,0,0,.12);border-color:color-mix(in srgb,var(--aksen) 60%,transparent)}
.lk-kartu.unggulan{background:linear-gradient(165deg,var(--utama),color-mix(in srgb,var(--utama) 62%,#000));color:#fff;border-color:transparent;box-shadow:0 18px 40px color-mix(in srgb,var(--utama) 35%,transparent)}
.lk-kartu.unggulan p,.lk-kartu.unggulan .lk-mulai,.lk-kartu.unggulan .lk-manfaat{color:rgba(255,255,255,.88)}.lk-kartu.unggulan h3{color:#fff}.lk-kartu.unggulan .lk-coret s{color:rgba(255,255,255,.6)}
.lk-pita{position:absolute;top:-13px;left:24px;background:var(--aksen);color:#1b1b1b;font:700 .72rem/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;padding:8px 14px;border-radius:99px;box-shadow:0 6px 14px rgba(0,0,0,.18)}
.lk-kepala h3{font-size:1.6rem;margin:12px 0 8px}.lk-kepala p{margin:0;font-size:.98rem;color:var(--redup)}
.lk-harga{border-top:1px dashed color-mix(in srgb,currentColor 22%,transparent);border-bottom:1px dashed color-mix(in srgb,currentColor 22%,transparent);padding:14px 0}
.lk-mulai{display:block;font-size:.8rem;letter-spacing:.08em;text-transform:uppercase;color:var(--redup);font-weight:700}
.lk-angka{font:400 2.3rem/1.1 var(--serif);color:var(--utama);margin-top:4px}.lk-kartu.unggulan .lk-angka{color:var(--aksen)}.lk-angka small{font:600 .95rem var(--sans);color:var(--redup);margin-left:4px}.lk-kartu.unggulan .lk-angka small{color:rgba(255,255,255,.7)}
.lk-coret{display:flex;align-items:center;gap:10px;margin-top:6px}.lk-coret s{color:var(--redup);font-size:1.05rem}.hemat{background:#c62828;color:#fff;font:700 .74rem/1 var(--sans);padding:6px 9px;border-radius:99px;letter-spacing:.03em}
.lk-manfaat{list-style:none;padding:0;margin:0;display:grid;gap:10px;font-size:.96rem}.lk-manfaat li{display:grid;grid-template-columns:18px 1fr;gap:10px;align-items:start}.lk-manfaat svg{margin-top:3px}
.lk-detail{border-radius:12px;background:color-mix(in srgb,currentColor 5%,transparent);padding:0 16px}.lk-detail summary{cursor:pointer;font-weight:700;padding:12px 0;list-style:none;display:flex;justify-content:space-between;align-items:center}.lk-detail summary::-webkit-details-marker{display:none}
.lk-detail summary::after{content:'+';font:400 1.4rem/1 var(--sans);transition:transform .2s}.lk-detail[open] summary::after{transform:rotate(45deg)}.lk-detail ol{margin:0 0 14px;padding-left:20px;font-size:.93rem}.lk-detail li{margin:6px 0}
.lk-tautan{font-weight:600;font-size:.93rem}.lk-kartu.unggulan .lk-tautan{color:var(--aksen)}
.lk-hubungi{margin-top:auto;justify-content:center;width:100%}.lk-kartu.unggulan .lk-hubungi{background:var(--aksen);border-color:var(--aksen);color:#1b1b1b}.lk-kartu.unggulan .lk-hubungi:hover{color:#1b1b1b}
.lk-catatan{margin-top:26px;max-width:52em}
.lk-template{margin:0 0 22px;padding:12px 16px;border-left:4px solid var(--aksen);background:rgba(0,0,0,.03);border-radius:6px;max-width:52em}.lk-template a{color:inherit;text-decoration:underline}
.lk-ket{list-style:none;padding:0;margin:10px 0 0;display:grid;gap:5px;font-size:.86rem;color:var(--redup)}.lk-ket li{padding-left:14px;position:relative}.lk-ket li::before{content:'';position:absolute;left:0;top:.55em;width:6px;height:6px;border-radius:50%;background:var(--aksen)}.lk-ket b{color:var(--utama)}.lk-ket s{opacity:.7}
.lk-kartu.unggulan .lk-ket{color:rgba(255,255,255,.82)}.lk-kartu.unggulan .lk-ket b{color:var(--aksen)}
.lk-kelompok{margin:10px 0 22px}.lk-kelompok+.lk-grid{margin-bottom:12px}.lk-grid+.lk-kelompok{margin-top:56px;padding-top:40px;border-top:1px solid var(--garis)}.lk-kelompok h2{margin:0 0 6px}.lk-kelompok h2 span{font:600 .8rem var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--redup);margin-left:6px;vertical-align:middle}.lk-kelompok p{margin:0;color:var(--redup);max-width:46em}
.lp-banner{display:grid;grid-template-columns:auto 1fr;gap:30px;align-items:center;background:linear-gradient(120deg,var(--utama),color-mix(in srgb,var(--utama) 55%,#000));color:#fff;border-radius:24px;padding:30px 36px;position:relative;overflow:hidden}
.lp-banner::after{content:'';position:absolute;right:-60px;top:-80px;width:280px;height:280px;border-radius:50%;background:var(--aksen);opacity:.14}
.lp-banner h2{color:#fff;font-size:clamp(1.3rem,2.4vw,1.9rem);margin-bottom:.5em}
.lp-cakram{width:124px;height:124px;border-radius:50%;background:var(--aksen);color:#1b1b1b;display:grid;place-items:center;align-content:center;text-align:center;box-shadow:0 0 0 8px rgba(255,255,255,.12);animation:lp-denyut 2.6s ease-in-out infinite}
.lp-cakram b{font:400 2.6rem/1 var(--serif)}.lp-cakram span{font:700 .72rem/1 var(--sans);letter-spacing:.14em;text-transform:uppercase}
@keyframes lp-denyut{0%,100%{box-shadow:0 0 0 8px rgba(255,255,255,.12)}50%{box-shadow:0 0 0 16px rgba(255,255,255,.04)}}
.lp-meta{display:flex;flex-wrap:wrap;gap:12px 28px;align-items:center;font-size:.95rem;color:rgba(255,255,255,.88)}.lp-kuota{min-width:220px;flex:1;max-width:340px}.lp-kuota .batang{background:rgba(255,255,255,.18);margin:0 0 6px}
.lp-tanggal [data-hitung]:not(:empty)::before{content:' · '}
.layanan:not(.promo-lewat) .harga-normal{display:none}.layanan.promo-lewat .promo-saja{display:none!important}.layanan.promo-lewat .lp-wadah{display:none}
@media(max-width:700px){.lp-banner{grid-template-columns:1fr;padding:26px 22px;gap:18px}.lp-cakram{width:96px;height:96px}.lp-cakram b{font-size:2rem}.lk-angka{font-size:2rem}}
@media (prefers-reduced-motion:reduce){.lp-cakram{animation:none}}
`;

  // skrip laman (ditempel ke situs.js): akhir promo berdasarkan jam pengunjung, hitung mundur, saring lini
  L.js = () => `(function(){
var ly=document.querySelector('.layanan');if(!ly)return;
var s=ly.getAttribute('data-promo-sampai');
if(s){var akhir=Date.parse(s);if(!isNaN(akhir)){var sisa=akhir-Date.now();
if(sisa<0){ly.classList.add('promo-lewat');ly.querySelectorAll('[data-wa-biasa]').forEach(function(a){a.href=a.getAttribute('data-wa-biasa');});}
else{var hr=Math.ceil(sisa/86400000);ly.querySelectorAll('[data-hitung]').forEach(function(el){el.textContent=hr<=1?'berakhir hari ini':hr+' hari lagi';});}}}
var bt=ly.querySelectorAll('[data-lini-layanan]');bt.forEach(function(b){b.addEventListener('click',function(){var f=b.getAttribute('data-lini-layanan');bt.forEach(function(x){x.classList.toggle('aktif',x===b);});ly.querySelectorAll('.lk-kartu').forEach(function(k){var l=k.getAttribute('data-lini');k.style.display=(f==='semua'||l===f||l==='umum')?'':'none';});ly.querySelectorAll('.lk-grid').forEach(function(g){var ada=[].some.call(g.querySelectorAll('.lk-kartu'),function(k){return k.style.display!=='none';});g.style.display=ada?'':'none';var kp=g.previousElementSibling;if(kp&&kp.classList.contains('lk-kelompok'))kp.style.display=ada?'':'none';});});});
})();`;

  root.PBLayanan = L;
})(typeof window !== 'undefined' ? window : globalThis);
