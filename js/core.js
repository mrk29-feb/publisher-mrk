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
  // Hari kerja: Senin-Jumat (hari libur nasional tidak dihitung otomatis)
  PB.tambahHariKerja = (t, n) => { const d = new Date(PB.keTanggal(t)); let sisa = n; while (sisa > 0) { d.setDate(d.getDate() + 1); const h = d.getDay(); if (h !== 0 && h !== 6) sisa--; } return PB.iso(d); };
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
      metadata: { sinopsis: '', kata_kunci: [], bisac: '', harga_jual: 0, tanggal_terbit: '', url_gplay: '', url_web: '', edisi: 'Edisi pertama', pernyataan_ai: '', penyunting: '', penata_letak: '', desain_sampul: '', anggota_ikapi: '' },
      isbn: { pakai: true, nomor: '', tanggal_isbn: '', kdt: '', kdt_gambar: '', diajukan: '' },
      persetujuan: { tanggal: '', catatan: '' }, checklist: {},
      hki: { pilih: false, status: 'belum', nomor: '', tanggal: '' },
      serah_simpan: { tanggal: '' },
      keu: { model: 'berbayar', royalti_persen: null, harga_khusus: {} },
      promosi: { kutipan: [], poin: [], cfc: {} },
      catatan: []
    }, o || {});
    const j = D.JENIS_BUKU[p.jenis]; if (j) p.lini = j.lini;
    if (p.lini === 'novel') p.isbn.pakai = false;
    return p;
  };
  PB.migrasi = (p) => { const b = PB.proyekBaru({}); for (const k of Object.keys(b)) if (p[k] === undefined) p[k] = b[k]; D.TAHAPAN.forEach((t) => { if (!p.tahapan[t.id]) p.tahapan[t.id] = { status: 'belum', tanggal: '', catatan: '' }; }); for (const k of Object.keys(b.metadata)) if (p.metadata[k] === undefined) p.metadata[k] = b.metadata[k]; return p; };
  PB.jenis = (p) => D.JENIS_BUKU[p.jenis] || { nama: p.jenis, lini: p.lini };
  PB.bookChapter = (p) => p.jenis === 'book_chapter';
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
  PB.bylineSampul = (p, kamus) => { const r = PB.penulisProyek(p, kamus); if (PB.bookChapter(p)) return r.editor.length ? 'Editor: ' + r.editor.map(PB.namaLengkap).join(', ') : ''; return r.penulis.map(PB.namaLengkap).join(', '); };

  // ---------------- tenggat & pengingat ----------------
  PB.tenggat = (p, set) => {
    const out = []; const T = Object.assign({}, D.TENGGAT, (set && set.tenggat) || {});
    if (p.isbn && p.isbn.tanggal_isbn && !p.metadata.tanggal_terbit) {
      const batas = PB.tambahHariKerja(p.isbn.tanggal_isbn, T.terbit_setelah_isbn_hari_kerja);
      out.push({ jenis: 'terbit', teks: `Terbitkan sebelum ${PB.tanggalID(batas)} (${T.terbit_setelah_isbn_hari_kerja} hari kerja setelah ISBN keluar).`, batas, sisa: PB.selisihHari(PB.hariIni(), batas) });
    }
    if (p.metadata.tanggal_terbit && p.isbn && p.isbn.nomor && !(p.serah_simpan && p.serah_simpan.tanggal)) {
      const batas = PB.tambahHari(p.metadata.tanggal_terbit, T.serah_simpan_hari);
      out.push({ jenis: 'serah_simpan', teks: `Serah simpan ke Perpusnas dan perpustakaan provinsi sebelum ${PB.tanggalID(batas)}.`, batas, sisa: PB.selisihHari(PB.hariIni(), batas) });
    }
    return out;
  };

  // ---------------- penomoran dokumen ----------------
  // Format bawaan: {kode}/{nomor}/{penerbit}/{bulan_romawi}/{tahun}, contoh: INV/007/PNB/XII/2026
  PB.FORMAT_NOMOR = '{kode}/{nomor}/{singkatan}/{bulan_romawi}/{tahun}';
  PB.KODE_DOK = { invoice: 'INV', penawaran: 'PNW', kuitansi: 'KW', perjanjian: 'PJ', isbn: 'ISBN', keterangan: 'SKT', kuasa: 'SK', royalti: 'RYL', umum: 'S' };
  PB.nomorBerikut = (setNomor, jenis, profil, tanggal) => {
    const d = PB.keTanggal(tanggal) || new Date(); const th = d.getFullYear();
    const kunci = `${jenis}_${th}`; const n = ((setNomor && setNomor[kunci]) || 0) + 1;
    const nomor = PB.isi((profil && profil.format_nomor) || PB.FORMAT_NOMOR, { kode: PB.KODE_DOK[jenis] || 'S', nomor: String(n).padStart(3, '0'), singkatan: (profil && profil.singkatan) || 'PNB', bulan_romawi: PB.romawi(d.getMonth() + 1).toUpperCase(), bulan: String(d.getMonth() + 1).padStart(2, '0'), tahun: th });
    return { nomor, kunci, n };
  };

  // ---------------- profil penerbit ----------------
  PB.profilBawaan = () => ({ nama_pt: 'PT Contoh Penerbit', merek: 'Penerbit Contoh', singkatan: 'PNB', direktur: 'Nama Direktur', jabatan: 'Direktur', alamat: 'Jl. Contoh No. 1', kota: 'Samarinda', provinsi: 'Kalimantan Timur', kode_pos: '', telepon: '', email: 'redaksi@contoh.id', website: 'www.contoh.id', nib: '', npwp: '', rekening: { bank: '', nomor: '', atas_nama: '' }, logo: '', logo_putih: '', stempel: '', ttd: '', ikapi: '', format_nomor: PB.FORMAT_NOMOR, data_contoh: true });

  root.PB = PB;
})(typeof window !== 'undefined' ? window : globalThis);
