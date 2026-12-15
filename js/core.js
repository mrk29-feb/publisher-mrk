/* ==========================================================================
   PUBLISHER STUDIO MRK: INTI (utilitas, model proyek, tenggat, penomoran)
   ========================================================================== */
(function (root) {
  'use strict';
  const D = root.PB_DATA;
  const PB = {};

  // ---------------- utilitas umum ----------------
  PB.id = (awalan) => (awalan || 'x') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  PB.salin = (o) => JSON.parse(JSON.stringify(o));
  PB.esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  PB.angka = (v) => { const n = Number(String(v == null ? '' : v).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  PB.rupiah = (n, tanpaRp) => { const v = Math.round(Number(n) || 0); const s = Math.abs(v).toLocaleString('id-ID'); return (v < 0 ? '-' : '') + (tanpaRp ? '' : 'Rp') + s; };
  PB.persen = (n) => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('id-ID') + '%';
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  PB.BULAN = BULAN;
  PB.keTanggal = (t) => { if (!t) return null; if (t instanceof Date) return t; const s = String(t); const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T00:00:00') : new Date(s); return isNaN(d) ? null : d; };
  PB.iso = (t) => { const d = PB.keTanggal(t) || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  PB.hariIni = () => PB.iso(new Date());
  PB.tanggalID = (t) => { const d = PB.keTanggal(t); return d ? `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}` : '-'; };
  PB.bulanID = (ym) => { const [y, m] = String(ym).split('-').map(Number); return m ? `${BULAN[m - 1]} ${y}` : String(y); };
  PB.HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  PB.tambahHari = (t, n) => { const d = new Date(PB.keTanggal(t)); d.setDate(d.getDate() + n); return PB.iso(d); };
  // Hari kerja: Senin-Jumat, di luar hari libur nasional dan cuti bersama (Pengaturan → Tenggat)
  PB.libur = () => { const t = root.PBS && root.PBS.set && root.PBS.set.tenggat; return new Set((t && Array.isArray(t.libur) ? t.libur : (D.TENGGAT && D.TENGGAT.libur)) || []); };
  PB.hariKerja = (t, libur) => { const d = PB.keTanggal(t); const h = d.getDay(); return h !== 0 && h !== 6 && !(libur || PB.libur()).has(PB.iso(d)); };
  PB.tambahHariKerja = (t, n) => { const lb = PB.libur(); const d = new Date(PB.keTanggal(t)); let sisa = n; while (sisa > 0) { d.setDate(d.getDate() + 1); if (PB.hariKerja(d, lb)) sisa--; } return PB.iso(d); };
  // sisa hari kerja dari hari ini sampai batas (batas ikut dihitung); negatif bila lewat
  PB.sisaHariKerja = (batas, dari) => { const lb = PB.libur(); const a = PB.iso(dari || new Date()); const b = PB.iso(batas); if (a === b) return 0; const maju = a < b; const d = new Date(PB.keTanggal(a)); let n = 0; let jaga = 0; while (PB.iso(d) !== b && jaga++ < 4000) { d.setDate(d.getDate() + (maju ? 1 : -1)); if (PB.hariKerja(d, lb)) n += maju ? 1 : -1; } return n; };
  PB.selisihHari = (a, b) => Math.round((PB.keTanggal(b) - PB.keTanggal(a)) / 86400000);
  PB.dalamPeriode = (tgl, dari, sampai) => { const t = PB.iso(tgl); return (!dari || t >= dari) && (!sampai || t <= sampai); };
  PB.romawi = (n) => { const m = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]; let s = ''; let x = Math.max(0, n | 0); for (const [v, r] of m) while (x >= v) { s += r; x -= v; } return s; };
  PB.jumlahKata = (t) => (String(t || '').match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length;
  PB.namaBerkas = (s) => String(s || 'berkas').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'berkas';
  PB.isi = (tpl, data) => String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => (data && data[k] != null && data[k] !== '' ? String(data[k]) : m));

  // Terbilang (untuk kuitansi)
  PB.terbilang = (n) => {
    n = Math.floor(Math.abs(Number(n) || 0));
    const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    const f = (x) => {
      if (x < 12) return s[x];
      if (x < 20) return f(x - 10) + ' belas';
      if (x < 100) return f(Math.floor(x / 10)) + ' puluh' + (x % 10 ? ' ' + f(x % 10) : '');
      if (x < 200) return 'seratus' + (x - 100 ? ' ' + f(x - 100) : '');
      if (x < 1000) return f(Math.floor(x / 100)) + ' ratus' + (x % 100 ? ' ' + f(x % 100) : '');
      if (x < 2000) return 'seribu' + (x - 1000 ? ' ' + f(x - 1000) : '');
      if (x < 1e6) return f(Math.floor(x / 1000)) + ' ribu' + (x % 1000 ? ' ' + f(x % 1000) : '');
      if (x < 1e9) return f(Math.floor(x / 1e6)) + ' juta' + (x % 1e6 ? ' ' + f(x % 1e6) : '');
      if (x < 1e12) return f(Math.floor(x / 1e9)) + ' miliar' + (x % 1e9 ? ' ' + f(x % 1e9) : '');
      return f(Math.floor(x / 1e12)) + ' triliun' + (x % 1e12 ? ' ' + f(x % 1e12) : '');
    };
    const t = n === 0 ? 'nol' : f(n).replace(/\s+/g, ' ').trim();
    return t.charAt(0).toUpperCase() + t.slice(1) + ' rupiah';
  };

  // ---------------- ISBN ----------------
  PB.isbnDigit = (s) => String(s || '').replace(/[^0-9Xx]/g, '').toUpperCase();
  PB.isbnSah = (s) => {
    const d = PB.isbnDigit(s);
    if (d.length === 13 && /^\d{13}$/.test(d)) { let t = 0; for (let i = 0; i < 12; i++) t += (+d[i]) * (i % 2 ? 3 : 1); return (10 - (t % 10)) % 10 === +d[12]; }
    if (d.length === 10) { let t = 0; for (let i = 0; i < 10; i++) t += (d[i] === 'X' ? 10 : +d[i]) * (10 - i); return t % 11 === 0; }
    return false;
  };

  // ---------------- penulis ----------------
  PB.namaLengkap = (p) => { if (!p) return ''; const n = [p.gelar_depan, p.nama].filter(Boolean).join(' ').trim(); return p.gelar_belakang ? `${n}, ${p.gelar_belakang}` : n; };
  PB.penulisBaru = (o) => Object.assign({ id: PB.id('pn'), nama: '', gelar_depan: '', gelar_belakang: '', afiliasi: '', nidn: '', email: '', wa: '', alamat: '', npwp: '', jenis_wp: 'op', rekening: { bank: '', nomor: '', atas_nama: '' }, bio: '', dibuat: new Date().toISOString() }, o || {});

  // ---------------- proyek ----------------
  PB.tahapAwal = () => { const t = {}; D.TAHAPAN.forEach((x) => { t[x.id] = { status: 'belum', tanggal: '', catatan: '' }; }); return t; };
  PB.proyekBaru = (o) => {
    const p = Object.assign({
      id: PB.id('bk'), judul: '', subjudul: '', lini: 'akademik', jenis: 'buku_referensi', bidang: 'ekonomi', genre: 'romansa', bahasa: 'id',
      status: 'aktif', dibuat: new Date().toISOString(),
      penulis: [], // [{ penulis_id, peran: 'penulis'|'editor', porsi }]
      bab_penulis: [], // book chapter: [{ id, judul, penulis_ids, korespondensi_id, status, naskah }]
      naskah: null, // { nama_file, diunggah, model }
      versi_naskah: [],
      tahapan: PB.tahapAwal(),
      penilaian: { kriteria: [], keputusan: '', catatan: '', penilai: '', tanggal: '' },
      telaah: [], periksa: { abaikan: [], kamus: [], hasil: null, tanggal: '' },
      layout: { halaman_total: 0, halaman_inti: 0, halaman_romawi: 0, posisi_bab: {}, tanggal: '' },
      sampul: { gaya: '', teks: {}, gambar: '', prompt: '', prompt_opsi: {}, belakang: {}, riwayat_prompt: [] },
      metadata: { sinopsis: '', kata_kunci: [], bisac: '', harga_jual: 0, tanggal_terbit: '', url_gplay: '', url_toko: '', platform: [], akses_wa: false, url_web: '', harga_langsung: 0, edisi: 'Edisi pertama', pernyataan_ai: '', penyunting: '', penata_letak: '', desain_sampul: '', anggota_ikapi: '' },
      isbn: { pakai: true, nomor: '', tanggal_isbn: '', kdt: '', kdt_gambar: '', diajukan: '', alur: {}, perbaikan: [] },
      masuk: null, // antrean naskah masuk: { status, tanggal, catatan, riwayat[] } (null = sudah diterima / proyek lama)
      revisi: [], // putaran revisi: [{ id, ke, tanggal, catatan_editor, dikirim, disetujui, catatan_penulis, final }]
      persetujuan: { tanggal: '', catatan: '' }, checklist: {},
      hki: { pilih: false, status: 'belum', nomor: '', tanggal: '' },
      serah_simpan: { tanggal: '' },
      keu: { model: 'berbayar', royalti_persen: null, harga_khusus: {}, alasan_gratis: 'promosi', alasan_gratis_lain: '' },
      // opsi dokumen: meterai pada perjanjian (bawaan mati), surat keterangan terbit per penulis (bawaan: satu surat untuk semua)
      dok_opsi: { meterai: false, keterangan_per_penulis: false },
      layanan: { id: '', promo: false, promo_nama: '', promo_persen: 0, promo_tanggal: '' }, // layanan yang dipilih penulis (Website → Layanan) dan promo yang dikunci
      promosi: { kutipan: [], poin: [], cfc: {} },
      web: { tampil: false, slug: '' },
      // call for chapter (book chapter): subtema = slot dengan kuota
      cfc: { buka: false, model: 'terbuka', tema: '', deskripsi: '', subtema: [], ketentuan: '', panjang: '4.000–7.000 kata per bab', sitasi: 'APA edisi ke-7', bahasa: 'Indonesia', jadwal: { abstrak: '', pengumuman: '', naskah: '', terbit: '' }, form_url: '', kontak: '' },
      catatan: []
    }, o || {});
    const j = D.JENIS_BUKU[p.jenis]; if (j) p.lini = j.lini;
    if (p.lini === 'novel') p.isbn.pakai = false;
    return p;
  };
  PB.migrasi = (p) => {
    const b = PB.proyekBaru({}); for (const k of Object.keys(b)) if (p[k] === undefined) p[k] = b[k];
    D.TAHAPAN.forEach((t) => { if (!p.tahapan[t.id]) p.tahapan[t.id] = { status: 'belum', tanggal: '', catatan: '' }; });
    for (const k of Object.keys(b.metadata)) if (p.metadata[k] === undefined) p.metadata[k] = b.metadata[k];
    for (const k of Object.keys(b.cfc)) if (p.cfc[k] === undefined) p.cfc[k] = b.cfc[k];
    p.cfc.jadwal = Object.assign({}, b.cfc.jadwal, p.cfc.jadwal || {});
    // data call for chapter versi 1.0 (di p.promosi.cfc) dipindah ke p.cfc
    const lama = (p.promosi && p.promosi.cfc) || {};
    if (!p.cfc._migrasi && (lama.tema || (lama.subtopik || []).length)) { if (!p.cfc.tema && lama.tema && lama.tema !== p.judul) p.cfc.tema = lama.tema; if (!p.cfc.subtema.length) p.cfc.subtema = (lama.subtopik || []).map((n) => ({ id: PB.id('st'), nama: n, kuota: 3, deskripsi: '' })); if (!p.cfc.kontak && lama.kontak) p.cfc.kontak = lama.kontak; if (!p.cfc.ketentuan && lama.tenggat) p.cfc.ketentuan = 'Batas naskah: ' + lama.tenggat; }
    p.cfc._migrasi = true;
    (p.bab_penulis || []).forEach((x) => { if (x.subtema_id === undefined) x.subtema_id = ''; if (x.abstrak === undefined) x.abstrak = ''; });
    // v1.8: alur ISBN bertahap, berkas SPKK bertanda tangan penulis, putaran revisi, antrean naskah masuk
    p.isbn = Object.assign({}, b.isbn, p.isbn || {}); p.isbn.alur = p.isbn.alur || {}; p.isbn.perbaikan = p.isbn.perbaikan || [];
    p.revisi = p.revisi || []; if (p.masuk === undefined) p.masuk = null;
    // v1.16: tautan toko langsung → daftar platform
    if (!Array.isArray(p.metadata.platform)) p.metadata.platform = []; if (p.metadata.url_toko && !p.metadata.platform.length) { p.metadata.platform.push({ nama: 'Toko langsung', url: p.metadata.url_toko }); p.metadata.url_toko = ''; }
    // v1.19: proyek yang ISBN-nya sudah siap diajukan/diajukan: alamat halaman buku disimpan agar tidak ikut berubah bila judul diubah
    if (PB.slugTerkunci(p)) PB.kunciSlug(p);
    return p;
  };
  PB.jenis = (p) => D.JENIS_BUKU[p.jenis] || { nama: p.jenis, lini: p.lini };
  PB.bookChapter = (p) => p.jenis === 'book_chapter';
  // v1.19: antologi (lini fiksi, banyak penulis). Perpusnas: karya bunga rampai dan antologi → SPKK ditandatangani editor
  PB.antologi = (p) => p.jenis === 'antologi';
  PB.karyaEditor = (p) => PB.bookChapter(p) || PB.antologi(p);
  // v1.19: KDT diminta di formulir ISBN: bawaan Ya untuk lini akademik, Tidak untuk novel; bisa diubah per proyek (p.isbn.kdt_minta 'ya'/'tidak')
  PB.mintaKdt = (p) => { const m = p && p.isbn && p.isbn.kdt_minta; return m === 'ya' ? true : m === 'tidak' ? false : !!p && p.lini !== 'novel'; };
  PB.setTahap = (p, id, status, catatan) => { const t = p.tahapan[id] || (p.tahapan[id] = {}); t.status = status; t.tanggal = PB.hariIni(); if (catatan != null) t.catatan = catatan; };
  PB.tahapAktif = (p) => { const t = D.TAHAPAN.find((x) => !['selesai', 'lewati'].includes((p.tahapan[x.id] || {}).status)); return t || null; };
  PB.kemajuan = (p) => { const n = D.TAHAPAN.filter((x) => ['selesai', 'lewati'].includes((p.tahapan[x.id] || {}).status)).length; return Math.round((n / D.TAHAPAN.length) * 100); };

  // Penulis proyek (untuk sampul, halaman judul, invoice). Book chapter: editor + semua penulis bab.
  PB.penulisProyek = (p, kamus) => {
    const ambil = (id) => kamus[id];
    if (PB.bookChapter(p)) {
      const editor = (p.penulis || []).filter((x) => x.peran === 'editor').map((x) => ambil(x.penulis_id)).filter(Boolean);
      const ids = []; (p.bab_penulis || []).forEach((b) => (b.penulis_ids || []).forEach((id) => { if (!ids.includes(id)) ids.push(id); }));
      return { editor, penulis: ids.map(ambil).filter(Boolean) };
    }
    return { editor: (p.penulis || []).filter((x) => x.peran === 'editor').map((x) => ambil(x.penulis_id)).filter(Boolean), penulis: (p.penulis || []).filter((x) => x.peran !== 'editor').map((x) => ambil(x.penulis_id)).filter(Boolean) };
  };
  // Nama untuk sampul sebagai daftar (agar tidak terpotong di tengah nama)
  // mode nama sampul: 'semua' (bawaan; book chapter = semua kontributor), 'editor' (book chapter), 'dkk' (nama pertama, dkk.)
  PB.namaSampul = (p, kamus, mode) => {
    const r = PB.penulisProyek(p, kamus); const bc = PB.bookChapter(p); mode = mode || 'semua';
    if (bc && (mode === 'editor' || !r.penulis.length)) return { awalan: r.editor.length ? 'Editor' : '', nama: r.editor.map(PB.namaLengkap) };
    const nama = (bc ? r.penulis : r.penulis).map((o) => (bc ? o.nama : PB.namaLengkap(o)));
    if (mode === 'dkk' && nama.length > 1) return { awalan: '', nama: [nama[0] + ', dkk.'] };
    return { awalan: '', nama };
  };
  PB.bylineSampul = (p, kamus) => { const r = PB.penulisProyek(p, kamus); if (PB.bookChapter(p)) return r.editor.length ? 'Editor: ' + r.editor.map(PB.namaLengkap).join(', ') : ''; return r.penulis.map(PB.namaLengkap).join(', '); };

  // ---------------- tenggat & pengingat ----------------
  PB.tenggat = (p, set) => {
    const out = []; const T = Object.assign({}, D.TENGGAT, (set && set.tenggat) || {});
    // Perpusnas 11/2025 Pasal 18 & 25: karya rekam (e-book) terbit dan bukti terbit diisi paling lambat 10 hari kerja setelah ISBN; lewat = layanan ISBN dibekukan
    if (p.isbn && p.isbn.pakai !== false && p.isbn.tanggal_isbn && !p.isbn.bukti_terbit) {
      const batas = PB.tambahHariKerja(p.isbn.tanggal_isbn, T.terbit_setelah_isbn_hari_kerja);
      out.push({ jenis: 'terbit', keras: true, teks: `Terbit dan isi bukti terbit di Perpusnas paling lambat ${PB.tanggalID(batas)} (${T.terbit_setelah_isbn_hari_kerja} hari kerja setelah ISBN keluar). Lewat tenggat, layanan ISBN penerbit dibekukan.`, batas, sisa: PB.sisaHariKerja(batas), satuan: 'hari kerja' });
    }
    if (p.isbn && p.isbn.tanggal_isbn && PB.mintaKdt(p) && !p.isbn.kdt && !p.isbn.kdt_gambar) {
      const batas = PB.tambahHariKerja(p.isbn.tanggal_isbn, 3);
      out.push({ jenis: 'kdt', teks: `KDT belum diterima. Bila belum ada sampai ${PB.tanggalID(batas)} (3 hari kerja setelah ISBN keluar), konfirmasi ke isbn@mail.perpusnas.go.id.`, batas, sisa: PB.selisihHari(PB.hariIni(), batas) });
    }
    if (p.metadata.tanggal_terbit && p.isbn && p.isbn.nomor && !(p.serah_simpan && p.serah_simpan.tanggal) && !p.isbn.serah_simpan) {
      const batas = PB.tambahHari(p.metadata.tanggal_terbit, T.serah_simpan_hari);
      out.push({ jenis: 'serah_simpan', teks: `Serah simpan ke Perpusnas dan perpustakaan provinsi sebelum ${PB.tanggalID(batas)}.`, batas, sisa: PB.selisihHari(PB.hariIni(), batas) });
    }
    if (PB.cfcTerbuka(p) && p.cfc.jadwal && p.cfc.jadwal.abstrak) { const batas = p.cfc.jadwal.abstrak; out.push({ jenis: 'cfc', teks: `Batas abstrak call for chapter ${PB.tanggalID(batas)}${PB.selisihHari(PB.hariIni(), batas) < 0 ? '. Tutup call for chapter atau perpanjang jadwalnya.' : '.'}`, batas, sisa: PB.selisihHari(PB.hariIni(), batas) }); }
    return out;
  };

  // ---------------- penomoran dokumen ----------------
  // Format bawaan: {kode}/{nomor}/{penerbit}/{bulan_romawi}/{tahun}, contoh: INV/007/PNB/XII/2026
  PB.FORMAT_NOMOR = '{kode}/{nomor}/{singkatan}/{bulan_romawi}/{tahun}';
  // antrean naskah masuk (sebelum kontrak dan invoice)
  PB.STATUS_MASUK = [{ id: 'masuk', nama: 'Naskah diterima, belum dinilai' }, { id: 'penilaian', nama: 'Penilaian mandiri' }, { id: 'revisi', nama: 'Diminta revisi' }, { id: 'diterima', nama: 'Diterima untuk diterbitkan' }, { id: 'ditolak', nama: 'Ditolak' }];
  PB.namaStatusMasuk = (id) => (PB.STATUS_MASUK.find((x) => x.id === id) || { nama: id || '-' }).nama;
  PB.antreMasuk = (p) => !!(p.masuk && !['diterima', 'ditolak'].includes(p.masuk.status));
  PB.KODE_DOK = { invoice: 'INV', sertifikat: 'SRT', hki: 'HKI', penawaran: 'PNW', kuitansi: 'KW', perjanjian: 'PJ', isbn: 'ISBN', keterangan: 'SKT', kuasa: 'SP', royalti: 'RYL', jual: 'JL', umum: 'S' };
  PB.nomorBerikut = (setNomor, jenis, profil, tanggal) => {
    const d = PB.keTanggal(tanggal) || new Date(); const th = d.getFullYear();
    const kunci = `${jenis}_${th}`; const n = ((setNomor && setNomor[kunci]) || 0) + 1;
    const nomor = PB.isi((profil && profil.format_nomor) || PB.FORMAT_NOMOR, { kode: PB.KODE_DOK[jenis] || 'S', nomor: String(n).padStart(3, '0'), singkatan: (profil && profil.singkatan) || 'PNB', bulan_romawi: PB.romawi(d.getMonth() + 1).toUpperCase(), bulan: String(d.getMonth() + 1).padStart(2, '0'), tahun: th });
    return { nomor, kunci, n };
  };

  // ---------------- profil penerbit ----------------
  PB.profilBawaan = () => ({ nama_pt: 'PT Contoh Penerbit', merek: 'Penerbit Contoh', singkatan: 'PNB', direktur: 'Nama Direktur', jabatan: 'Direktur', alamat: 'Jl. Contoh No. 1', kota: 'Samarinda', provinsi: 'Kalimantan Timur', kode_pos: '', telepon: '', wa: '', email: 'redaksi@contoh.id', email_naskah: '', website: 'www.contoh.id', instagram: '', nib: '', sertifikat_pt: '', npwp: '', rekening: { bank: '', nomor: '', atas_nama: '' }, logo: '', logo_putih: '', ikon: '', identitas: '', tagline: '', stempel: '', ttd: '', ikapi: '', dewan_redaksi: '', form_naskah: '', format_nomor: PB.FORMAT_NOMOR, data_contoh: true });

  // ---------------- tautan & website ----------------
  // Nomor WA "0812-..." atau "+62 812..." → 62812...
  PB.nomorWa = (n) => { let d = String(n || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '62' + d.slice(1); else if (d.startsWith('8')) d = '62' + d; return d; };
  PB.waLink = (n, teks) => { const d = PB.nomorWa(n); return d ? `https://wa.me/${d}${teks ? '?text=' + encodeURIComponent(teks) : ''}` : ''; };
  // alamat halaman: maksimal 60 karakter, dipotong di batas kata (tidak di tengah kata)
  PB.slug = (t) => { const x = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); if (x.length <= 60) return x || 'buku'; const k = x.slice(0, 61).lastIndexOf('-'); return x.slice(0, k > 20 ? k : 60) || 'buku'; };
  PB.slugBuku = (p) => (p.web && p.web.slug) || PB.slug(p.judul);
  // v1.19: alamat halaman buku dikunci setelah ISBN siap diajukan/diajukan (Perpusnas mencatat tautan katalog yang permanen).
  // Saat dikunci, slug disimpan di p.web.slug sehingga perubahan judul tidak mengubah alamat.
  PB.slugTerkunci = (p) => !!(p && p.isbn && p.isbn.pakai && (p.isbn.siap_ajukan || p.isbn.diajukan || p.isbn.nomor));
  PB.kunciSlug = (p) => { if (!p) return ''; p.web = p.web || { tampil: false, slug: '' }; if (!p.web.slug) p.web.slug = PB.slug(p.judul); return p.web.slug; };
  PB.domain = (profil) => String((profil && profil.website) || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  PB.urlDasar = (profil) => { const d = PB.domain(profil); return d ? `https://${d}/` : ''; };
  PB.urlBuku = (p, profil) => (p.metadata && p.metadata.url_web) || (PB.urlDasar(profil) ? `${PB.urlDasar(profil)}buku/${PB.slugBuku(p)}/` : '');
  PB.urlCfc = (p, profil) => (PB.urlDasar(profil) ? `${PB.urlDasar(profil)}call-for-chapter/${PB.slugBuku(p)}/` : '');
  // Status tampil di website: terbit (tanggal terbit sudah lewat) atau segera terbit
  PB.sudahTerbit = (p) => !!(p.metadata && p.metadata.tanggal_terbit && p.metadata.tanggal_terbit <= PB.hariIni());
  // Tanggal pengajuan ISBN (p.isbn.tanggal_pengajuan): kosong = hari ini. Hanya berlaku bila buku memakai ISBN.
  // Dipakai surat permohonan ISBN, SPKK, PDF lampiran, dan nomor suratnya; dokumen lain tetap memakai tanggal sebenarnya.
  PB.tanggalPengajuanIsbn = (p) => { const t = p && p.isbn && p.isbn.pakai ? String(p.isbn.tanggal_pengajuan || '') : ''; return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : ''; };
  PB.tanggalDokIsbn = (p) => PB.tanggalPengajuanIsbn(p) || PB.hariIni();
  // Tahun di buku (hak cipta, edisi, kota-tahun): tanggal terbit → tanggal pengajuan ISBN → hari ini
  PB.tahunBuku = (p) => ((p && p.metadata && p.metadata.tanggal_terbit) || PB.tanggalPengajuanIsbn(p) || PB.hariIni()).slice(0, 4);
  PB.diWebsite = (p) => !!(p.web && p.web.tampil) && !['ditolak', 'arsip'].includes(p.status);
  // tautan platform penjualan selain Google Play (Mayar, KaryaKarsa, Lynk, Gumroad, ...): [{ nama, url }]; url_toko lama ikut terbaca
  PB.platformJual = (p) => { const md = (p && p.metadata) || {}; const out = (Array.isArray(md.platform) ? md.platform : []).filter((x) => x && String(x.url || '').trim()).map((x) => ({ nama: String(x.nama || '').trim() || 'Toko langsung', url: String(x.url).trim() })); if (md.url_toko && !out.some((x) => x.url === md.url_toko)) out.push({ nama: 'Toko langsung', url: md.url_toko }); return out; };
  PB.hargaLangsung = (p) => Number(p.metadata.harga_langsung) || Number(p.metadata.harga_jual) || 0;

  // ---------------- call for chapter ----------------
  PB.cfcSlot = (p) => {
    const aktif = (p.bab_penulis || []).filter((b) => b.status !== 'ditolak');
    const sub = ((p.cfc && p.cfc.subtema) || []).map((s) => { const terisi = aktif.filter((b) => b.subtema_id === s.id).length; const kuota = Math.max(0, Number(s.kuota) || 0); return Object.assign({}, s, { kuota, terisi, sisa: Math.max(0, kuota - terisi) }); });
    const kuota = sub.reduce((a, s) => a + s.kuota, 0); const terisi = sub.reduce((a, s) => a + Math.min(s.terisi, s.kuota), 0);
    return { subtema: sub, kuota, terisi, sisa: Math.max(0, kuota - terisi), tanpa_subtema: aktif.filter((b) => !b.subtema_id || !sub.some((s) => s.id === b.subtema_id)).length };
  };
  PB.cfcTerbuka = (p) => PB.bookChapter(p) && !!(p.cfc && p.cfc.buka) && !['ditolak', 'arsip'].includes(p.status);

  root.PB = PB;
})(typeof window !== 'undefined' ? window : globalThis);
