/* ==========================================================================
   PUBLISHER STUDIO MRK: ALUR KERJA TERSTRUKTUR (naskah masuk → terbit)
   Setiap tahap punya tiga bagian yang sama:
   - butuh  : persyaratan spesifik; dicentang otomatis bila datanya ada, dan
              setiap kekurangan disebut eksplisit (apa, milik siapa) dengan
              tombol langsung ke tempat mengisinya.
   - hasil  : dokumen/berkas/pesan yang langsung bisa dibuat di tahap itu.
   - gerbang: syarat WAJIB sebelum tahap ditandai selesai. Hanya di titik yang
              berakibat hukum/keuangan: persetujuan penulis, pengajuan ISBN,
              terbit (dalam tenggat), dan pembayaran lunas.
   Juga: kunci data bibliografis (Perpusnas 11/2025 Pasal 22), titik akses
   ketersediaan buku (Pasal 5, 18, 19), kesiapan semua judul, tugas berikutnya.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const S = root.PBS; const U = root.PBU; const AKSI = root.PBAksi;
  const A = {}; const esc = U.esc;
  const nm = (o) => (o ? PB.namaLengkap(o) : '');
  const ke = (p, tab) => `#/proyek/${p.id}/${tab}`;
  const it = (id, teks, ok, o) => Object.assign({ id, teks, ok: !!ok, wajib: true }, o || {});

  // ---------------- data bibliografis terkunci (Pasal 22: dilarang mengubah data bibliografis setelah ISBN) ----------------
  A.snapBiblio = (p) => { const k = U.kamus(); const r = PB.penulisProyek(p, k); return { judul: (p.judul || '').trim(), subjudul: (p.subjudul || '').trim(), penulis: r.penulis.map(nm), editor: r.editor.map(nm) }; };
  A.kunciBiblio = (p) => { p.kunci_biblio = { tanggal: PB.hariIni(), data: A.snapBiblio(p) }; };
  A.cekBiblio = (p) => {
    const kb = p.kunci_biblio; if (!kb) return []; const a = kb.data; const b = A.snapBiblio(p); const out = [];
    if (a.judul !== b.judul) out.push(`judul berubah dari "${a.judul}" menjadi "${b.judul}"`);
    if (a.subjudul !== b.subjudul) out.push(`anak judul berubah dari "${a.subjudul || '-'}" menjadi "${b.subjudul || '-'}"`);
    if (a.penulis.join('|') !== b.penulis.join('|')) out.push(`nama/urutan penulis berubah dari "${a.penulis.join('; ')}" menjadi "${b.penulis.join('; ')}"`);
    if (a.editor.join('|') !== b.editor.join('|')) out.push(`editor berubah dari "${a.editor.join('; ') || '-'}" menjadi "${b.editor.join('; ') || '-'}"`);
    return out;
  };
  A.bannerBiblio = (p) => {
    const beda = A.cekBiblio(p); if (!beda.length) return '';
    const keras = !!(p.isbn && (p.isbn.diajukan || p.isbn.nomor));
    return `<div class="info ${keras ? 'merah' : 'kuning'}"><b>${keras ? 'Data bibliografis berubah setelah ISBN diajukan.' : 'Data bibliografis berubah setelah disetujui penulis.'}</b> ${beda.map(esc).join('; ')}. ${keras ? 'Perpusnas 11/2025 Pasal 22 melarang mengubah data bibliografis setelah ISBN diberikan; kembalikan seperti semula atau hubungi Perpusnas sebelum mengubah.' : 'Minta persetujuan ulang penulis atas data baru, lalu kunci ulang.'} <button class="kecil" data-aksi="biblio-kunci-ulang">Kunci ulang dengan data sekarang</button></div>`;
  };
  AKSI['biblio-kunci-ulang'] = async () => { const p = S.pk; if (p.isbn && (p.isbn.diajukan || p.isbn.nomor) && !U.konfirmasi('ISBN sudah diajukan/terbit. Data yang diajukan ke Perpusnas tidak ikut berubah. Tetap kunci ulang?')) return; A.kunciBiblio(p); await U.simpanProyek(p, true); U.renderTetap(); };

  // ---------------- titik akses ketersediaan buku ----------------
  A.akunGplay = () => (S.set.profil.gplay_status || 'belum');
  A.akses = (p) => {
    const md = p.metadata; const pr = S.set.profil; const gp = A.akunGplay() === 'disetujui';
    const jalur = [];
    if (md.url_gplay) jalur.push({ id: 'gplay', teks: 'Google Play Books (tautan terpasang)', ok: true });
    else if (gp && p.isbn && p.isbn.alur && p.isbn.alur.gplay_draf) jalur.push({ id: 'gplay', teks: 'Google Play Books (akun disetujui, entri buku sudah disiapkan; tayang 12–24 jam setelah diterbitkan)', ok: true });
    PB.platformJual(p).forEach((x) => jalur.push({ id: 'platform', teks: x.nama, ok: true }));
    if (md.akses_wa && (pr.wa || pr.telepon)) jalur.push({ id: 'wa', teks: 'Pemesanan via WhatsApp (transfer ke rekening PT, file dikirim)', ok: true });
    return { ok: jalur.length > 0, jalur, gp };
  };

  // ---------------- pembayaran ----------------
  A.bayar = (p) => (root.PBHalBisnis && root.PBHalBisnis.statusBayar ? root.PBHalBisnis.statusBayar(p) : { ok: true, teks: '-' });

  // ---------------- persyaratan per tahap ----------------
  const penulisUtama = (p) => { const k = U.kamus(); const r = PB.penulisProyek(p, k); return PB.bookChapter(p) ? (r.editor[0] || r.penulis[0]) : (r.penulis[0] || r.editor[0]); };
  const tombolPenulis = (o, label) => (o ? { aksi: 'penulis-ubah', data: { id: o.id }, label: label || 'Isi data penulis' } : null);
  const BUTUH = {
    masuk: (p) => {
      const o = penulisUtama(p); const out = [it('judul', 'Judul buku terisi', p.judul, { tab: 'ringkasan' })];
      out.push(it('penulis', PB.bookChapter(p) ? 'Editor buku dan penulis bab terdaftar' : 'Penulis terdaftar di proyek', PB.bookChapter(p) ? (p.penulis || []).length && (p.bab_penulis || []).length : (p.penulis || []).length, { tab: PB.bookChapter(p) ? 'naskah' : 'ringkasan' }));
      if (o) { const kurang = [['email', 'email'], ['wa', 'nomor WhatsApp']].filter(([k]) => !o[k]).map(([, t]) => t); out.push(it('kontak', kurang.length ? `Kontak ${nm(o)}: ${kurang.join(' dan ')} belum diisi` : `Kontak ${nm(o)} lengkap (email, WhatsApp)`, !kurang.length, { tombol: tombolPenulis(o) })); }
      if (p.keu.model !== 'kurasi') out.push(it('layanan', p.layanan && p.layanan.id ? `Layanan dipilih: ${((S.set.layanan || { items: [] }).items.find((x) => x.id === p.layanan.id) || {}).nama || p.layanan.id}${p.layanan.promo ? ` (promo ${p.layanan.promo_nama} ${p.layanan.promo_persen}%)` : ''}` : 'Layanan yang dipilih penulis belum diisi', p.layanan && p.layanan.id, { tab: 'ringkasan', wajib: p.keu.model !== 'gratis' }));
      out.push(it('naskah', PB.bookChapter(p) ? 'Naskah bab diunggah' : 'Naskah (.docx atau ZIP Novela) diunggah', PB.bookChapter(p) ? (p.bab_penulis || []).some((b) => b.naskah) : p.naskah, { tab: 'naskah' }));
      if (p.formulir && p.formulir.berkas && !p.naskah && !PB.bookChapter(p)) out.push(it('drive', 'Unduh naskah dari Google Drive (tautan formulir), lalu unggah di tab Naskah', false, { wajib: false, tautan: p.formulir.berkas }));
      return out;
    },
    template: (p) => {
      const m = p.naskah && p.naskah.model; const tm = (m && m.temuan) || []; const galat = tm.filter((t) => t.tingkat === 'galat'); const per = tm.filter((t) => t.tingkat === 'peringatan');
      if (PB.bookChapter(p)) return [it('bab', 'Setiap bab memakai template satu bab', (p.bab_penulis || []).filter((b) => b.naskah).length > 0, { tab: 'naskah' })];
      return [it('naskah', 'Naskah terbaca', m, { tab: 'naskah' }), it('galat', galat.length ? `Temuan template berat: ${galat.map((t) => t.pesan).join('; ')}` : 'Tidak ada temuan template berat', !galat.length, { tab: 'naskah' }), it('peringatan', per.length ? `${per.length} catatan template (peringatan) perlu dicek` : 'Tidak ada catatan template', !per.length, { wajib: false, tab: 'naskah' })];
    },
    penilaian: (p) => { const k = p.penilaian || {}; return [it('kriteria', 'Lembar penilaian kelayakan terisi', (k.kriteria || []).length || k.catatan, { tab: 'editorial', wajib: false }), it('keputusan', k.keputusan ? `Keputusan: ${({ terima: 'diterima', revisi_kecil: 'diterima dengan revisi kecil', revisi_besar: 'revisi besar', tolak: 'ditolak' })[k.keputusan] || k.keputusan}` : 'Keputusan penilaian belum diisi', ['terima', 'revisi_kecil'].includes(k.keputusan) || (p.masuk && p.masuk.status === 'diterima'), { tab: 'editorial' })]; },
    penyuntingan: (p) => { const rv = p.revisi || []; const akhir = rv[rv.length - 1]; return [it('telaah', (p.telaah || []).length ? `${p.telaah.length} telaah editor/reviewer tercatat` : 'Belum ada telaah editor/reviewer', (p.telaah || []).length || p.lini === 'novel', { tab: 'editorial', wajib: false }), it('revisi', !rv.length ? 'Tidak ada putaran revisi terbuka' : akhir.disetujui ? `Revisi putaran ${akhir.ke || rv.length} selesai` : `Revisi putaran ${akhir.ke || rv.length} belum selesai`, !akhir || !!akhir.disetujui, { tab: 'editorial' })]; },
    proofreading: (p) => { const h = p.periksa && p.periksa.hasil; return [it('periksa', h ? `Pemeriksaan otomatis dijalankan ${PB.tanggalID(p.periksa.tanggal)}` : 'Pemeriksaan bahasa, sitasi, tabel/gambar belum dijalankan', h, { tab: 'periksa' })]; },
    layout: (p) => { const L = p.layout || {}; return [it('pdf', L.halaman_total ? `PDF dibuat: ${L.halaman_total} halaman (${PB.tanggalID(L.tanggal)})` : 'PDF tata letak belum dibuat', L.halaman_total, { tab: 'layout' }), it('jenis', 'Jumlah halaman final tercatat untuk invoice', L.halaman_total, { tab: 'layout', wajib: false })]; },
    sampul: (p) => [it('sampul', 'Sampul depan final tersedia', p.sampul.jadi || p.sampul.gambar, { tab: 'sampul' })],
    persetujuan: (p) => {
      const sb = A.bayar(p); const ck = (S.set.checklist[p.lini === 'novel' ? 'novel' : 'akademik'] || []).filter((c) => !p.checklist[c.id]);
      return [it('setuju', p.persetujuan.tanggal ? `Penulis menyetujui PDF akhir (${PB.tanggalID(p.persetujuan.tanggal)})` : 'Persetujuan penulis atas PDF akhir belum dicatat', p.persetujuan.tanggal, { tab: 'editorial' }),
        it('checklist', ck.length ? `Checklist kebijakan belum lengkap (${ck.length})` : 'Checklist kebijakan lengkap', !ck.length, { tab: 'isbn', wajib: false }),
        it('lunas', `Pembayaran: ${sb.teks}`, sb.ok, { tab: 'keuangan' })];
    },
    isbn: (p) => {
      if (!p.isbn.pakai) return [it('tanpa', 'Tanpa ISBN (jalur rilis digital)', true, { wajib: false })];
      const HP = root.PBHalProyek; const out = [];
      if (HP && HP.cekIsbn) HP.cekIsbn(p).forEach((c, i) => out.push(it('cek' + i, c.teks, c.ok, { wajib: c.wajib, tab: 'isbn', tombol: c.tombol })));
      A.gerbangAjukan(p).forEach((g) => { if (!out.some((x) => x.teks === g.teks)) out.push(Object.assign({}, g, { tab: g.tab || 'isbn' })); });
      return out;
    },
    terbit: (p) => {
      const ak = A.akses(p); const md = p.metadata; const out = [it('tanggal', md.tanggal_terbit ? `Tanggal terbit ${PB.tanggalID(md.tanggal_terbit)}` : 'Tanggal terbit belum diisi', md.tanggal_terbit, { tab: 'isbn' }), it('harga', md.harga_jual ? `Harga jual ${PB.rupiah(md.harga_jual)}` : 'Harga jual belum diisi', md.harga_jual, { tab: 'isbn' }), it('akses', ak.ok ? `Titik akses: ${ak.jalur.map((j) => j.teks).join('; ')}` : 'Belum ada cara memperoleh buku: isi tautan Google Play atau platform lain, atau aktifkan pemesanan WhatsApp', ak.ok, { tab: 'isbn' }), it('web', 'Halaman buku tampil di website', p.web.tampil, { tab: 'isbn' })];
      if (p.isbn.pakai) { out.push(it('nomor', p.isbn.nomor ? `ISBN ${p.isbn.nomor}` : 'ISBN belum diterima', PB.isbnSah(p.isbn.nomor || ''), { tab: 'isbn' })); out.push(it('kolofon', 'ISBN dan KDT masuk balik judul, berkas final dibuat ulang', p.isbn.alur.kolofon, { tab: 'isbn' })); out.push(it('bukti', p.isbn.bukti_terbit ? `Bukti terbit diisi di Perpusnas ${PB.tanggalID(p.isbn.bukti_terbit)}` : 'Bukti terbit (penanda terbit + tautan akses) belum diisi di isbn.perpusnas.go.id', p.isbn.bukti_terbit, { tab: 'isbn' })); }
      const sb = A.bayar(p); out.push(it('lunas', `Pembayaran: ${sb.teks}`, sb.ok, { tab: 'keuangan' }));
      return out;
    },
    pascaterbit: (p) => { const out = []; if (p.isbn.pakai) out.push(it('serah', 'Serah simpan ke Perpusnas dan perpustakaan provinsi', p.isbn.serah_simpan || (p.serah_simpan && p.serah_simpan.tanggal), { tab: 'isbn' })); const g = (S.set.web && S.set.web.github) || {}; const w = g.terakhir && g.terakhir.tanggal ? g.terakhir.tanggal.slice(0, 10) : ''; out.push(it('web', w && p.metadata.tanggal_terbit && w >= p.metadata.tanggal_terbit ? 'Website diperbarui setelah terbit' : 'Website belum diperbarui sejak terbit', !!(w && p.metadata.tanggal_terbit && w >= p.metadata.tanggal_terbit), { tab: 'isbn' })); out.push(it('sertifikat', 'Sertifikat dan surat keterangan terbit dikirim ke penulis', p.pasca && p.pasca.sertifikat_dikirim, { wajib: false, tab: 'isbn' })); return out; }
  };
  A.butuh = (p, id) => (BUTUH[id] ? BUTUH[id](p).filter(Boolean) : []);

  // ---------------- yang dihasilkan otomatis di setiap tahap ----------------
  const HASIL = {
    masuk: (p) => [{ wa: 'diterima' }, { wa: 'form' }],
    penilaian: (p) => [{ dok: 'penilaian', label: 'Lembar penilaian kelayakan' }, { wa: 'penilaian' }],
    penyuntingan: (p) => [{ wa: 'revisi' }],
    proofreading: (p) => [{ dok: 'proofreading', label: 'Laporan proofreading' }],
    layout: (p) => [{ teks: 'Invoice dibuat otomatis dari layanan proyek saat tahap ini ditandai selesai (harga dari jumlah halaman naskah yang dikirim penulis).' }, { wa: 'invoice' }],
    persetujuan: (p) => (PB.bookChapter(p) ? (p.bab_penulis || []).filter((b) => !['ditolak', 'abstrak'].includes(b.status)).map((b) => ({ dok: 'perjanjianBersama', data: { bab: b.id }, label: 'Perjanjian dan Persetujuan Penerbitan bab ' + (b.judul || '').slice(0, 30) })) : [{ dok: 'perjanjianBersama', label: 'Perjanjian dan Persetujuan Penerbitan (ditandatangani penerbit dan semua penulis)' }]).concat([{ dok: 'kendali', label: 'Lembar kendali editorial (editor dan penerbit)' }, { wa: 'persetujuan' }, { wa: 'bayar' }]),
    isbn: (p) => (p.isbn.pakai ? [{ wa: 'spkk' }, { teks: 'SPKK versi penulis → SPKK final (blok penerbit ditempel) → satu PDF lampiran → e-meterai: di tab ISBN & Terbit, langkah "Berkas".' }, { wa: 'isbn_diajukan' }, { wa: 'isbn_terbit' }] : []),
    terbit: (p) => [{ teks: 'Halaman buku dengan tombol beli bertingkat (Google Play → toko langsung → WhatsApp) setelah "Perbarui website".' }, { wa: 'terbit' }],
    pascaterbit: (p) => [{ teks: 'Sertifikat penulis dan surat keterangan terbit (tab ISBN & Terbit → Pascaterbit).' }, { wa: 'sertifikat' }]
  };

  // ---------------- gerbang wajib ----------------
  A.gerbangAjukan = (p) => {
    const sb = A.bayar(p); const ak = A.akses(p); const lm = p.isbn.lampiran_meterai;
    return [
      it('g_setuju', 'Persetujuan penulis tercatat (data bibliografis dikunci)', p.persetujuan.tanggal && (p.tahapan.persetujuan || {}).status === 'selesai', { tab: 'editorial' }),
      it('g_lunas', `Pembayaran lunas: ${sb.teks}`, sb.ok, { tab: 'keuangan' }),
      it('g_spkk', p.isbn.spkk_final ? 'SPKK final (tanda tangan penulis + blok penerbit) sudah disusun' : p.isbn.spkk_ttd ? 'SPKK bertanda tangan penulis sudah diunggah, tetapi blok penerbit belum ditempel' : 'SPKK bertanda tangan penulis belum diunggah', p.isbn.spkk_final, { tab: 'isbn' }),
      it('g_lampiran', lm ? `PDF lampiran ber-e-meterai diunggah (${(lm.ukuran / 1048576).toFixed(2).replace('.', ',')} MB${lm.ukuran > 2 * 1048576 ? ', di atas 2 MB' : ''})` : 'PDF lampiran ber-e-meterai belum diunggah', lm && lm.ukuran <= 2 * 1048576, { tab: 'isbn' }),
      it('g_katalog', p.web.tampil && p.isbn.alur.katalog ? 'Halaman katalog buku tayang di website' : 'Halaman katalog buku belum ditandai tayang di website', p.web.tampil && p.isbn.alur.katalog, { tab: 'isbn' }),
      it('g_akses', ak.ok ? 'Titik akses ketersediaan siap' : `Titik akses belum ada (${ak.gp ? 'entri buku di Google Play belum disiapkan' : 'akun Google Play belum disetujui'}, tautan platform lain kosong). Tidak menghalangi pengajuan, tetapi wajib sebelum terbit: e-book harus terbit paling lambat 10 hari kerja setelah ISBN keluar`, ak.ok, { tab: 'isbn', wajib: false })
    ];
  };
  A.gerbangTahap = (p, id) => {
    if (id === 'persetujuan') return [it('g_setuju_tgl', 'Tanggal persetujuan penulis diisi (tab Editorial)', p.persetujuan.tanggal)];
    if (id === 'isbn' && p.isbn.pakai) return [it('g_isbn', 'Nomor ISBN yang sah sudah dicatat', PB.isbnSah(p.isbn.nomor || ''))];
    if (id === 'terbit') { const sb = A.bayar(p); const ak = A.akses(p); const g = [it('g_setuju', 'Persetujuan penulis tercatat', p.persetujuan.tanggal), it('g_lunas', `Pembayaran lunas: ${sb.teks}`, sb.ok), it('g_akses', 'Ada titik akses ketersediaan buku (Google Play, platform lain, atau WhatsApp)', ak.ok)]; if (p.isbn.pakai) g.push(it('g_bukti', 'Bukti terbit sudah diisi di isbn.perpusnas.go.id', p.isbn.bukti_terbit)); return g; }
    return [];
  };
  A.siapAjukan = (p) => A.gerbangAjukan(p).every((x) => x.ok || !x.wajib);

  // ---------------- tampilan ----------------
  const tombolItem = (p, x) => {
    if (x.tombol) return `<button class="kecil" data-aksi="${x.tombol.aksi}"${Object.entries(x.tombol.data || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}>${esc(x.tombol.label)}</button>`;
    if (x.tautan) return `<a class="kecil" href="${esc(x.tautan)}" target="_blank" rel="noopener">Buka</a>`;
    if (x.tab && !x.ok) return `<button class="kecil" data-aksi="nav" data-ke="${ke(p, x.tab)}">Buka</button>`;
    return '';
  };
  A.daftarHtml = (p, daftar) => `<ul class="ceklis">${daftar.map((x) => `<li class="${x.ok ? 'hijau' : x.wajib ? 'merah' : 'kuning'}">${x.ok ? '✓' : x.wajib ? '✗' : '!'} ${esc(x.teks)} ${x.ok ? '' : tombolItem(p, x)}</li>`).join('')}</ul>`;
  const hasilHtml = (p, id) => {
    const W = root.PBPesanWa; const h = (HASIL[id] ? HASIL[id](p) : []);
    if (!h.length) return '';
    return `<ul class="kecil">${h.map((x) => (x.dok ? `<li>${U.tombolFormat('dok', Object.assign({ jenis: x.dok }, x.data || {}), esc(x.label) + ':')}</li>` : x.wa && W ? `<li>Pesan WhatsApp <b>${esc(W.namaPesan(x.wa))}</b> <button class="kecil" data-aksi="wa-pesan" data-kode="${x.wa}">Lihat & kirim</button></li>` : x.teks ? `<li>${esc(x.teks)}</li>` : '')).join('')}</ul>`;
  };
  A.panelTahap = (p, id, opsi) => {
    opsi = opsi || {}; const t = D.TAHAPAN.find((x) => x.id === id); const b = A.butuh(p, id); const g = A.gerbangTahap(p, id); const kurang = b.filter((x) => !x.ok && x.wajib).length; const gk = g.filter((x) => !x.ok).length;
    return `<div class="panel tahap-panel ${kurang || gk ? 'peringatan' : ''}"><div class="baris" style="align-items:center"><h2 style="flex:1;margin:0">${opsi.judul || 'Tahap: ' + esc(t.nama)}</h2><span class="badge ${kurang ? 'b-peringatan' : 'b-selesai'}" style="flex:0 0 auto">${kurang ? `${kurang} dari ${b.filter((x) => x.wajib).length} belum lengkap` : 'lengkap'}</span></div>
      <h3>Yang dibutuhkan</h3>${b.length ? A.daftarHtml(p, b) : '<p class="kecil">Tidak ada persyaratan khusus.</p>'}
      ${hasilHtml(p, id) ? `<h3>Yang dihasilkan otomatis</h3>${hasilHtml(p, id)}` : ''}
      ${g.length ? `<h3>Gerbang wajib sebelum ditandai selesai</h3>${A.daftarHtml(p, g.map((x) => Object.assign({}, x, { wajib: true })))}` : ''}</div>`;
  };

  // ---------------- lintas proyek: kesiapan ISBN dan tugas berikutnya ----------------
  A.kesiapanIsbn = () => S.proyek.filter((p) => p.status === 'aktif' && p.isbn && p.isbn.pakai && !p.isbn.diajukan).map((p) => {
    const HP = root.PBHalProyek; const cek = HP && HP.cekIsbn ? HP.cekIsbn(p).filter((x) => !x.ok && x.wajib).map((x) => x.teks) : []; const g = A.gerbangAjukan(p).filter((x) => !x.ok && x.wajib).map((x) => x.teks);
    const kurang = cek.concat(g); return { p, kurang, warna: !kurang.length ? 'hijau' : kurang.length <= 3 ? 'kuning' : 'merah' };
  }).sort((a, b) => a.kurang.length - b.kurang.length);
  A.tugasBerikutnya = () => {
    const out = [];
    S.proyek.filter((p) => p.status === 'aktif').forEach((p) => {
      PB.tenggat(p, S.set).filter((x) => x.keras).forEach((x) => out.push({ p, prioritas: x.sisa <= 3 ? 0 : 1, teks: x.teks + (x.sisa < 0 ? ` Lewat ${-x.sisa} ${x.satuan}.` : ` Sisa ${x.sisa} ${x.satuan}.`), tab: 'isbn', merah: x.sisa <= 3 }));
      if (A.cekBiblio(p).length) out.push({ p, prioritas: 0, teks: 'Data bibliografis berubah setelah dikunci.', tab: 'ringkasan', merah: true });
      const t = PB.tahapAktif(p); if (!t) return;
      const kurang = A.butuh(p, t.id).filter((x) => !x.ok && x.wajib);
      if (kurang.length) out.push({ p, prioritas: 2, teks: `${t.nama}: ✗ ${kurang[0].teks}${kurang.length > 1 ? ` (+${kurang.length - 1} lagi)` : ''}`, tab: kurang[0].tab || 'ringkasan' });
      else out.push({ p, prioritas: 3, teks: `${t.nama}: persyaratan lengkap, tandai tahap selesai`, tab: 'ringkasan' });
    });
    return out.sort((a, b) => a.prioritas - b.prioritas);
  };
  A.panelBeranda = () => {
    const tugas = A.tugasBerikutnya(); const siap = A.kesiapanIsbn(); const gp = A.akunGplay();
    const lbl = { belum: 'belum dibuat', diperiksa: 'sedang diperiksa Google', disetujui: 'disetujui' };
    return `<div class="grid2"><div class="panel"><h2>Tugas berikutnya</h2>${tugas.length ? `<ul class="ceklis">${tugas.slice(0, 12).map((x) => `<li class="${x.merah ? 'merah' : ''}"><a href="${ke(x.p, x.tab)}"><b>${esc(x.p.judul || '(tanpa judul)')}</b></a>: ${esc(x.teks)}</li>`).join('')}</ul>` : '<p class="kosong">Tidak ada tugas terbuka.</p>'}</div>
      <div class="panel"><h2>Kesiapan pengajuan ISBN</h2><p class="kecil">Akun Google Play Books: <b class="${gp === 'disetujui' ? 'hijau' : 'kuning'}">${lbl[gp] || gp}</b> · <a href="#/pengaturan/profil">ubah</a>${gp !== 'disetujui' ? '. Sebelum akun disetujui, siapkan toko langsung atau pemesanan WhatsApp sebagai titik akses cadangan.' : ''}</p>
        ${siap.length ? `<table class="tabel kecil"><tr><th>Judul</th><th>Status</th><th>Yang kurang</th></tr>${siap.map((x) => `<tr class="klik" data-aksi="nav" data-ke="${ke(x.p, 'isbn')}"><td><b>${esc(x.p.judul)}</b></td><td><span class="lampu ${x.warna}"></span> ${x.warna === 'hijau' ? 'siap diajukan' : `${x.kurang.length} kurang`}</td><td>${x.kurang.slice(0, 3).map((k) => '✗ ' + esc(k)).join('<br>')}${x.kurang.length > 3 ? `<br>+${x.kurang.length - 3} lagi` : ''}</td></tr>`).join('')}</table>` : '<p class="kosong">Belum ada judul aktif yang akan diajukan ISBN.</p>'}</div></div>`;
  };
  root.PBAlur = A;
})(window);
