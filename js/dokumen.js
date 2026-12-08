/* ==========================================================================
   PUBLISHER STUDIO MRK: DOKUMEN ADMINISTRASI (PDF dan .docx dari satu model)
   Surat permohonan ISBN, pernyataan keaslian, perjanjian penerbitan, surat
   keterangan terbit, lembar penilaian & telaah, laporan proofreading,
   persetujuan akhir, surat kuasa & pernyataan HKI, invoice, penawaran,
   kuitansi, laporan royalti.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const T = root.PBTata;
  const Dk = {};

  // ---------------- render PDF ----------------
  const kop = async (profil) => {
    const lengkap = profil.logo ? await T.gambarSiap(profil.logo, 900) : null; const logo = lengkap || (profil.ikon ? await T.gambarSiap(profil.ikon, 400) : null);
    const teks = [lengkap ? { text: '' } : { text: profil.merek || '', fontSize: 15, bold: true, font: 'SourceSans' }, { text: profil.nama_pt || '', fontSize: 9.5, font: 'SourceSans' }, { text: [profil.alamat, profil.kota, profil.provinsi, profil.kode_pos].filter(Boolean).join(', '), fontSize: 8.5, font: 'SourceSans', color: '#333' }, { text: [profil.telepon ? 'Telp. ' + profil.telepon : '', profil.email, profil.website].filter(Boolean).join(' · '), fontSize: 8.5, font: 'SourceSans', color: '#333' }];
    // logo lengkap (memuat nama): logo di kiri, identitas badan usaha rata kanan; ikon/tanpa logo: susunan lama
    return [{ columns: lengkap ? [{ image: lengkap.data, fit: [190, 42], width: 200 }, { stack: teks, alignment: 'right', margin: [0, 2, 0, 0] }] : logo ? [{ image: logo.data, fit: [70, 52], width: 78 }, { stack: teks, margin: [8, 2, 0, 0] }] : [{ stack: teks, alignment: 'center' }] }, { canvas: [{ type: 'line', x1: 0, y1: 6, x2: 483, y2: 6, lineWidth: 1.6 }, { type: 'line', x1: 0, y1: 9, x2: 483, y2: 9, lineWidth: 0.5 }], margin: [0, 0, 0, 14] }];
  };
  const ttdPdf = async (kolom) => {
    const sel = []; for (const k of kolom) {
      if (!k.nama && !k.jabatan && !k.materai) { sel.push({ text: '' }); continue; }
      const st = [{ text: k.atas || ' ', margin: [0, 0, 0, 2] }, { text: k.jabatan || ' ', margin: [0, 0, 0, 4] }];
      if (k.materai) st.push({ table: { widths: [64], body: [[{ text: 'Meterai\n10.000', fontSize: 7, alignment: 'center', color: '#888', margin: [0, 10, 0, 10] }]] }, layout: { hLineStyle: () => ({ dash: { length: 2 } }), vLineStyle: () => ({ dash: { length: 2 } }), hLineColor: () => '#999', vLineColor: () => '#999' }, margin: [0, 0, 0, 4] });
      else if (k.ttd || k.stempel) { const im = []; if (k.ttd) { const g = await T.gambarSiap(k.ttd, 500); if (g) im.push({ image: g.data, fit: [110, 46] }); } if (k.stempel) { const g = await T.gambarSiap(k.stempel, 500); if (g) im.push({ image: g.data, fit: [62, 62], absolutePosition: undefined, margin: [-40, -8, 0, 0] }); } st.push(im.length ? { columns: im.map((x) => Object.assign({ width: 'auto' }, x)), margin: [0, 0, 0, 2] } : { text: '\n\n\n' }); }
      else st.push({ text: '\n\n\n' });
      st.push({ text: k.nama || '(...........................)', bold: true, decoration: 'underline' }); if (k.ket) st.push({ text: k.ket, fontSize: 8.5 });
      sel.push({ stack: st, alignment: 'center' });
    }
    return { columns: sel, margin: [0, 18, 0, 0] };
  };
  Dk.pdf = async (dok, profil) => {
    const pm = await T.muatPdfMake(); const isi = dok.kop !== false ? await kop(profil) : [];
    for (const b of dok.blok) {
      if (b.t === 'judul') isi.push({ text: b.teks, bold: true, fontSize: 12.5, alignment: 'center', font: 'SourceSans', margin: [0, b.sebelum || 0, 0, 2], decoration: b.garis ? 'underline' : undefined });
      else if (b.t === 'nomor') isi.push({ text: b.teks, alignment: 'center', fontSize: 9.5, margin: [0, 0, 0, 12] });
      else if (b.t === 'p') isi.push({ text: (b.runs || PB.markup(b.teks)).map((r) => ({ text: r.x, bold: !!r.b || !!b.tebal, italics: !!r.i || !!b.miring })), alignment: b.rata === 'tengah' ? 'center' : b.rata === 'kanan' ? 'right' : b.rata === 'kiri' ? 'left' : 'justify', fontSize: b.ukuran || 10.5, margin: [b.indent ? b.indent * 28 : 0, b.sebelum || 0, 0, b.sesudah != null ? b.sesudah : 6], pageBreak: b.halaman_baru ? 'before' : undefined });
      else if (b.t === 'spasi') isi.push({ text: ' ', fontSize: 6 * (b.n || 1) });
      else if (b.t === 'garis') isi.push({ canvas: [{ type: 'line', x1: 0, y1: 2, x2: 483, y2: 2, lineWidth: 0.5, lineColor: '#999' }], margin: [0, 4, 0, 8] });
      else if (b.t === 'daftar') isi.push({ [b.bernomor ? 'ol' : 'ul']: b.item.map((x) => ({ text: x, margin: [0, 0, 0, 3] })), margin: [12, 0, 0, 8], fontSize: b.ukuran || 10.5 });
      else if (b.t === 'tabel') {
        const kol = b.baris[0].length; const widths = b.lebar ? b.lebar.map((x) => (x === 'auto' ? 'auto' : `${Math.round(x * 100)}%`)) : Array(kol).fill('*');
        isi.push({ table: { headerRows: b.kepala ? 1 : 0, widths, body: b.baris.map((r, ri) => r.map((c) => { const s = typeof c === 'object' && c !== null ? c : { teks: c }; return { text: String(s.teks == null ? '' : s.teks), bold: s.tebal || (ri === 0 && b.kepala), alignment: s.rata === 'kanan' ? 'right' : s.rata === 'tengah' || (ri === 0 && b.kepala) ? 'center' : 'left', fillColor: ri === 0 && b.kepala && !b.tanpa_garis ? '#eef1f5' : undefined, colSpan: s.colspan }; })) }, layout: b.tanpa_garis ? 'noBorders' : { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => '#777', vLineColor: () => '#aaa', paddingTop: () => 3, paddingBottom: () => 3 }, fontSize: b.ukuran || 9.5, margin: [0, 2, 0, 10] });
      } else if (b.t === 'ttd') isi.push(await ttdPdf(b.kolom));
      else if (b.t === 'kotak') isi.push({ table: { widths: ['*'], body: [[{ text: b.teks, fontSize: b.ukuran || 9, margin: [6, 4, 6, 4] }]] }, layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6 }, margin: [0, 4, 0, 10] });
    }
    const dd = { pageSize: 'A4', pageMargins: [56, 46, 56, 56], defaultStyle: { font: 'SourceSerif', fontSize: 10.5, lineHeight: 1.3 }, info: { title: dok.judul_berkas || dok.judul || 'Dokumen', creator: profil.merek || 'Publisher Studio MRK' }, content: isi, footer: (c, n) => (n > 1 ? { text: `${c}/${n}`, alignment: 'right', fontSize: 8, color: '#888', margin: [0, 20, 56, 0] } : null) };
    if (dok.watermark) dd.watermark = { text: dok.watermark, opacity: 0.12, bold: true };
    return T.keBlob(pm, dd);
  };

  // ---------------- render DOCX ----------------
  Dk.docx = async (dok, profil) => {
    const blok = [];
    if (dok.kop !== false) {
      const ukuranGbr = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res([i.width || 1, i.height || 1]); i.onerror = () => res([1, 1]); i.src = src; });
      const lengkap = profil.logo && /^data:image\/(png|jpe?g)/.test(profil.logo) ? profil.logo : '';
      const ikon = !lengkap && profil.ikon && /^data:image\/(png|jpe?g)/.test(profil.ikon) ? profil.ikon : '';
      const teks = [lengkap ? null : { x: (profil.merek || '') + '\n', b: 1, sz: 14 }, { x: (profil.nama_pt || '') + '\n', sz: 10, b: lengkap ? 1 : 0 }, { x: [profil.alamat, profil.kota, profil.provinsi].filter(Boolean).join(', ') + '\n', sz: 9 }, { x: [profil.telepon ? 'Telp. ' + profil.telepon : '', profil.email, profil.website].filter(Boolean).join(' · '), sz: 9 }].filter(Boolean);
      if (lengkap) { const [w, h] = await ukuranGbr(lengkap); const lb = Math.min(6.5, 1.5 * w / h); blok.push({ t: 'gambar', data: lengkap, lebar_cm: lb, tinggi_cm: lb * h / w, rata: 'kiri' }); }
      else if (ikon) { const [w, h] = await ukuranGbr(ikon); const tg = 1.6; blok.push({ t: 'tabel', tanpa_garis: true, lebar: [0.18, 0.82], baris: [[{ gambar: ikon, lebar_cm: tg * w / h, tinggi_cm: tg }, { teks: '' }]] }); }
      blok.push({ t: 'p', runs: teks, rata: (lengkap || ikon) ? 'kiri' : 'tengah', sesudah: 0 }); blok.push({ t: 'garis' });
    }
    for (const b of dok.blok) {
      if (b.t === 'judul') blok.push({ t: 'p', teks: b.teks, rata: 'tengah', tebal: true, ukuran: 13, sebelum: b.sebelum || 0, sesudah: 2 });
      else if (b.t === 'nomor') blok.push({ t: 'p', teks: b.teks, rata: 'tengah', ukuran: 10, sesudah: 12 });
      else if (b.t === 'p') blok.push({ t: 'p', runs: b.runs || PB.markup(b.teks), rata: b.rata || 'rata', tebal: b.tebal, miring: b.miring, ukuran: b.ukuran, indent: b.indent ? b.indent * 0.5 : 0, sebelum: b.sebelum, sesudah: b.sesudah, halaman_baru: b.halaman_baru });
      else if (b.t === 'spasi') blok.push({ t: 'p', teks: '' });
      else if (b.t === 'garis') blok.push({ t: 'garis' });
      else if (b.t === 'daftar') b.item.forEach((x, i) => blok.push({ t: 'p', teks: (b.bernomor ? `${i + 1}. ` : '• ') + x, indent: 0.6, rata: 'kiri', ukuran: b.ukuran }));
      else if (b.t === 'tabel') blok.push({ t: 'tabel', baris: b.baris.map((r) => r.map((c) => (typeof c === 'object' && c !== null ? c : { teks: String(c == null ? '' : c) }))), lebar: b.lebar && b.lebar.every((x) => typeof x === 'number') ? b.lebar : null, kepala: b.kepala, tanpa_garis: b.tanpa_garis, ukuran: b.ukuran || 10 });
      else if (b.t === 'kotak') blok.push({ t: 'tabel', baris: [[{ teks: b.teks }]], lebar: [1], ukuran: b.ukuran || 9 });
      else if (b.t === 'ttd') blok.push({ t: 'tabel', tanpa_garis: true, lebar: b.kolom.map(() => 1 / b.kolom.length), baris: [b.kolom.map((k) => (!k.nama && !k.jabatan && !k.materai ? { teks: '' } : { teks: `${k.atas || ''}\n${k.jabatan || ''}\n${k.materai ? '[Meterai 10.000]' : ''}\n\n\n${k.nama || '(...........................)'}${k.ket ? '\n' + k.ket : ''}`, rata: 'tengah' }))] });
    }
    return root.PBDocx.buat({ judul: dok.judul_berkas || dok.judul, font: 'Times New Roman', ukuran: 11.5, margin_cm: [2, 2.2, 2, 2.2], blok });
  };
  PB.markup = (t) => root.PBDocx.markupKeRuns(t);

  // ---------------- data bantu ----------------
  const ttdPenerbit = (profil, tanggal, pakaiGambar) => ({ atas: `${profil.kota || ''}, ${PB.tanggalID(tanggal || PB.hariIni())}`, jabatan: `${profil.jabatan || 'Direktur'} ${profil.merek || ''}`.trim(), nama: profil.direktur, ttd: pakaiGambar ? profil.ttd : '', stempel: pakaiGambar ? profil.stempel : '' });
  const judulLengkap = (p) => p.judul + (p.subjudul ? ': ' + p.subjudul : '');
  const identitas = (o) => [['Nama', PB.namaLengkap(o)], ['Institusi/afiliasi', o.afiliasi || '-'], ['Alamat', o.alamat || '-'], ['Email/WA', [o.email, o.wa].filter(Boolean).join(' / ') || '-']];
  const tabelId = (baris) => ({ t: 'tabel', tanpa_garis: true, lebar: [0.3, 0.7], baris: baris.map(([k, v]) => [k, ': ' + v]) });

  // 1. Surat permohonan ISBN & KDT
  Dk.suratIsbn = (p, c) => {
    const { profil, kamus, nomor } = c; const orang = PB.penulisProyek(p, kamus); const pen = PB.bookChapter(p) ? 'Editor: ' + orang.editor.map(PB.namaLengkap).join(', ') : orang.penulis.map(PB.namaLengkap).join(', ');
    return { judul: 'Surat Permohonan ISBN', judul_berkas: `Permohonan ISBN - ${p.judul}`, blok: [
      { t: 'tabel', tanpa_garis: true, lebar: [0.18, 0.82], baris: [['Nomor', ': ' + nomor], ['Lampiran', ': 1 (satu) berkas'], ['Perihal', ': Permohonan ISBN, Barcode, dan KDT']] },
      { t: 'p', teks: 'Kepada Yth.\nKepala Perpustakaan Nasional Republik Indonesia\nc.q. Kelompok Kerja ISBN/KDT\ndi Jakarta', rata: 'kiri', sebelum: 6 },
      { t: 'p', teks: 'Dengan hormat,', sebelum: 6 },
      { t: 'p', teks: `Bersama ini ${profil.merek} (${profil.nama_pt}) mengajukan permohonan ISBN, barcode, dan Katalog Dalam Terbitan (KDT) untuk terbitan berikut:` },
      { t: 'tabel', kepala: true, lebar: [0.06, 0.44, 0.3, 0.2], baris: [['No.', 'Judul', 'Penulis/Editor', 'Jenis terbitan'], ['1', judulLengkap(p), pen, 'Buku elektronik (PDF' + (T.lini(p, c.set).epub ? '/EPUB' : '') + ')']] },
      { t: 'p', teks: 'Sebagai kelengkapan, kami lampirkan halaman judul, halaman hak cipta, kata pengantar, daftar isi, naskah akhir, dan surat pernyataan keaslian karya. Terbitan ini ditujukan untuk umum dan akan tersedia di Google Play Books serta laman katalog penerbit.' },
      { t: 'p', teks: 'Demikian permohonan ini kami sampaikan. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.' },
      { t: 'ttd', kolom: [{ atas: ' ' }, ttdPenerbit(profil, c.tanggal, c.pakai_ttd)] }
    ] };
  };
  // 2. Pernyataan keaslian karya
  // Surat pernyataan menjadi anggota ISBN Perpusnas (pendaftaran akun penerbit, Perpusnas 11/2025 Pasal 7).
  // Format resmi ada di Lampiran I; teks ini disusun mengikuti kewajiban dalam peraturan dan perlu dicocokkan dengan format terbaru di situs ISBN.
  Dk.keanggotaanIsbn = (c) => {
    const pr = c.profil; const alamat = [pr.alamat, pr.kota, pr.provinsi, pr.kode_pos].filter(Boolean).join(', ');
    return { judul: 'Surat Pernyataan Keanggotaan ISBN', judul_berkas: `Surat Pernyataan Keanggotaan ISBN - ${pr.nama_pt || pr.merek}`, kop: true, blok: [
      { t: 'judul', teks: 'SURAT PERNYATAAN', garis: true, sebelum: 4 }, { t: 'p', teks: 'Menjadi Anggota Layanan ISBN Perpustakaan Nasional Republik Indonesia', rata: 'tengah' }, { t: 'spasi' },
      { t: 'p', teks: 'Yang bertanda tangan di bawah ini:' },
      tabelId([['Nama', pr.direktur || '-'], ['Jabatan', pr.jabatan || 'Direktur'], ['Nama penerbit', `${pr.nama_pt || '-'}${pr.merek ? ` (merek: ${pr.merek})` : ''}`], ['Alamat', alamat || '-'], ['NIB', pr.nib || '-'], ['Situs web resmi', pr.website ? 'https://' + PB.domain(pr) : '-'], ['Email / telepon', [pr.email, pr.wa || pr.telepon].filter(Boolean).join(' / ') || '-']]),
      { t: 'p', teks: 'dengan ini menyatakan bersedia menjadi anggota layanan ISBN Perpustakaan Nasional Republik Indonesia dan sanggup:' },
      { t: 'daftar', bernomor: true, item: [
        'menggunakan ISBN hanya untuk karya terbitan sendiri yang disebarluaskan kepada publik, serta tidak memperjualbelikan, memindahtangankan, atau menyalahgunakan ISBN;',
        'menerbitkan karya dalam jangka waktu yang ditetapkan setelah ISBN diterima, lalu mengisi bukti terbit beserta tautan ketersediaan karya yang permanen dan dapat diakses publik;',
        'tidak mengubah data bibliografis karya yang telah memperoleh ISBN;',
        'melaksanakan serah simpan karya cetak dan karya rekam kepada Perpustakaan Nasional dan perpustakaan provinsi sesuai ketentuan peraturan perundang-undangan;',
        'mengelola situs web resmi yang aktif, diperbarui secara berkala, memuat identitas penerbit dan katalog terbitan, serta tidak mempromosikan layanan penerbitan yang menawarkan pencantuman ISBN;',
        'menerima sanksi sesuai Peraturan Perpustakaan Nasional tentang Layanan ISBN apabila tidak memenuhi kewajiban tersebut.'] },
      { t: 'p', teks: 'Demikian surat pernyataan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.' },
      { t: 'ttd', kolom: [{ atas: ' ' }, { atas: `${pr.kota || ''}, ${PB.tanggalID(c.tanggal)}`, jabatan: `${pr.jabatan || 'Direktur'} ${pr.nama_pt || ''}`.trim(), nama: pr.direktur || '....................', materai: true, ttd: c.pakai_ttd ? pr.ttd : '', stempel: c.pakai_ttd ? pr.stempel : '' }] }
    ] };
  };
  Dk.keaslian = (p, c, o) => {
    const ai = (p.metadata.pernyataan_ai_penulis || 'tidak ada / sebutkan bila ada');
    return { judul: 'Surat Pernyataan Keaslian Karya', judul_berkas: `Pernyataan Keaslian - ${o.nama} - ${p.judul}`, kop: false, blok: [
      { t: 'judul', teks: 'SURAT PERNYATAAN KEASLIAN KARYA', garis: true, sebelum: 10 }, { t: 'spasi' },
      { t: 'p', teks: 'Yang bertanda tangan di bawah ini:' }, tabelId(identitas(o)),
      { t: 'p', teks: PB.isi(c.set.teks_pola && c.set.teks_pola.keaslian || D.TEKS_POLA.keaslian, { judul: judulLengkap(p), ai, penerbit: c.profil.merek }) },
      { t: 'p', teks: 'Demikian surat pernyataan ini saya buat dengan sebenarnya, dalam keadaan sadar dan tanpa paksaan dari pihak mana pun.' },
      { t: 'ttd', kolom: [{ atas: ' ' }, { atas: `${c.profil.kota || ''}, ${PB.tanggalID(c.tanggal)}`, jabatan: 'Yang menyatakan,', nama: PB.namaLengkap(o), materai: true }] }
    ] };
  };
  // 3. Perjanjian penerbitan
  Dk.perjanjian = (p, c, o) => {
    const { profil, set, nomor } = c; const royalti = p.keu.royalti_persen != null ? p.keu.royalti_persen : (p.keu.model === 'kurasi' ? (set.royalti || D.ROYALTI_BAWAAN).kurasi_persen : (set.royalti || D.ROYALTI_BAWAAN).berbayar_persen);
    const tgl = PB.keTanggal(c.tanggal); const data = { nomor, penerbit: profil.merek, pt: profil.nama_pt, direktur: profil.direktur, alamat_penerbit: [profil.alamat, profil.kota].filter(Boolean).join(', '), penulis: PB.namaLengkap(o), alamat_penulis: o.alamat || '....................', judul: judulLengkap(p), jenis: PB.jenis(p).nama, masa: set.masa_lisensi || 5, royalti, tanggal: `${PB.HARI[tgl.getDay()]}, ${PB.tanggalID(tgl)}`, kota: profil.kota, harga: c.harga ? PB.rupiah(c.harga) + ' sesuai invoice' : (p.keu.model === 'kurasi' ? 'Rp0 (tanpa biaya, model kurasi)' : 'sebagaimana tercantum dalam invoice yang diterbitkan PENERBIT') };
    const teks = PB.isi(set.perjanjian || D.PERJANJIAN, data).split('\n');
    const blok = []; teks.forEach((ln, i) => { const s = ln.trim(); if (i === 0) blok.push({ t: 'judul', teks: s, sebelum: 4 }); else if (/^Nomor:/.test(s)) blok.push({ t: 'nomor', teks: s }); else if (/^Pasal \d+/.test(s)) blok.push({ t: 'p', teks: s, tebal: true, rata: 'tengah', sebelum: 6, sesudah: 2 }); else if (s) blok.push({ t: 'p', teks: s }); });
    blok.push({ t: 'ttd', kolom: [{ atas: 'PENERBIT', jabatan: `${profil.jabatan || 'Direktur'} ${profil.nama_pt || ''}`, nama: profil.direktur, ttd: c.pakai_ttd ? profil.ttd : '', stempel: c.pakai_ttd ? profil.stempel : '' }, { atas: 'PENULIS', jabatan: ' ', nama: PB.namaLengkap(o), materai: true }] });
    return { judul: 'Perjanjian Penerbitan', judul_berkas: `Perjanjian Penerbitan - ${o.nama} - ${p.judul}`, blok };
  };
  // 4. Surat keterangan terbit / diterima (LoA)
  Dk.keteranganTerbit = (p, c, o) => {
    const { profil, nomor, kamus } = c; const terbit = !!p.metadata.tanggal_terbit; const bab = o.bab;
    const baris = [['Judul buku', judulLengkap(p)], ['Jenis', PB.jenis(p).nama]];
    if (bab) { baris.push(['Judul bab', bab.judul]); baris.push(['Penulis bab', (bab.penulis_ids || []).map((id) => PB.namaLengkap(kamus[id])).join(', ')]); if (o.rentang) baris.push(['Halaman', `${o.rentang.dari}–${o.rentang.sampai}`]); }
    else baris.push(['Penulis', PB.namaLengkap(o.penulis)]);
    const ed = PB.penulisProyek(p, kamus).editor; if (ed.length) baris.push(['Editor', ed.map(PB.namaLengkap).join(', ')]);
    if (p.isbn && p.isbn.nomor) baris.push(['ISBN', p.isbn.nomor + ' (PDF)']); else if (p.isbn && p.isbn.pakai) baris.push(['ISBN', 'dalam proses pengajuan ke Perpustakaan Nasional RI']);
    if (p.layout && p.layout.halaman_total) baris.push(['Jumlah halaman', `${PB.romawi(p.layout.halaman_romawi)} + ${p.layout.halaman_arab || p.layout.halaman_inti} halaman`]);
    baris.push(['Penerbit', `${profil.merek} (${profil.nama_pt})`]); baris.push(['Format', 'Buku elektronik, ' + (p.metadata.url_gplay ? 'tersedia di Google Play Books' : 'didistribusikan melalui Google Play Books')]);
    if (terbit) baris.push(['Tanggal terbit', PB.tanggalID(p.metadata.tanggal_terbit)]);
    return { judul: 'Surat Keterangan', judul_berkas: `Surat Keterangan ${terbit ? 'Terbit' : 'Penerimaan Naskah'} - ${bab ? bab.judul : p.judul}`, blok: [
      { t: 'judul', teks: terbit ? 'SURAT KETERANGAN TERBIT' : 'SURAT KETERANGAN PENERIMAAN NASKAH', garis: true }, { t: 'nomor', teks: 'Nomor: ' + nomor },
      { t: 'p', teks: PB.isi(c.set.teks_pola && c.set.teks_pola.keterangan_terbit || D.TEKS_POLA.keterangan_terbit, { penerbit: `${profil.merek} (${profil.nama_pt})`, status_terbit: terbit ? 'telah diterbitkan' : 'sedang dalam proses penerbitan setelah melalui penilaian dan penyuntingan' }) },
      { t: 'tabel', tanpa_garis: true, lebar: [0.3, 0.7], baris: baris.map(([k, v]) => [k, ': ' + v]) },
      { t: 'p', teks: 'Naskah telah melalui proses editorial penerbit (penilaian kelayakan, penyuntingan, dan pemeriksaan akhir). Surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.' },
      { t: 'ttd', kolom: [{ atas: ' ' }, ttdPenerbit(profil, c.tanggal, c.pakai_ttd)] }
    ] };
  };
  // 5. Lembar penilaian naskah
  Dk.KRITERIA_PENILAIAN = { akademik: ['Kesesuaian isi dengan bidang ilmu penulis', 'Kebaruan dan kontribusi keilmuan', 'Kedalaman pembahasan dan ketepatan konsep', 'Kekuatan rujukan (mutakhir, relevan, kredibel)', 'Sistematika dan keterpaduan antarbab', 'Kebahasaan (ejaan, istilah, keterbacaan)', 'Kelengkapan unsur buku (pengantar, pustaka, tabel/gambar)'], novel: ['Daya tarik premis dan pembuka', 'Alur dan konflik', 'Penokohan', 'Gaya bahasa dan dialog', 'Kesesuaian dengan batas konten penerbit', 'Potensi pasar'] };
  Dk.penilaian = (p, c) => {
    const pn = p.penilaian || {}; const krit = pn.kriteria && pn.kriteria.length ? pn.kriteria : (Dk.KRITERIA_PENILAIAN[p.lini === 'novel' ? 'novel' : 'akademik']).map((n) => ({ nama: n, skor: '' }));
    const total = krit.reduce((s, k) => s + (Number(k.skor) || 0), 0); const ada = krit.some((k) => k.skor !== '' && k.skor != null);
    return { judul: 'Lembar Penilaian Naskah', judul_berkas: `Lembar Penilaian - ${p.judul}`, blok: [
      { t: 'judul', teks: 'LEMBAR PENILAIAN KELAYAKAN NASKAH' }, { t: 'spasi' },
      tabelId([['Judul naskah', judulLengkap(p)], ['Jenis', PB.jenis(p).nama], ['Penilai', pn.penilai || '...'], ['Tanggal', pn.tanggal ? PB.tanggalID(pn.tanggal) : '...']]),
      { t: 'tabel', kepala: true, lebar: [0.08, 0.72, 0.2], baris: [['No.', 'Aspek penilaian', 'Skor (1-5)'], ...krit.map((k, i) => [String(i + 1), k.nama, k.skor === '' || k.skor == null ? '' : String(k.skor)]), ['', { teks: 'Jumlah', tebal: true, rata: 'kanan' }, ada ? String(total) + ' / ' + krit.length * 5 : '']] },
      { t: 'p', teks: '**Keputusan:** ' + ({ terima: 'Diterima', revisi_kecil: 'Diterima dengan revisi kecil', revisi_besar: 'Revisi besar, dinilai ulang', tolak: 'Ditolak' }[pn.keputusan] || '[  ] Diterima   [  ] Revisi kecil   [  ] Revisi besar   [  ] Ditolak') },
      { t: 'p', teks: '**Catatan penilai:**' }, { t: 'kotak', teks: pn.catatan || '\n\n\n', ukuran: 10 },
      { t: 'ttd', kolom: [{ atas: ' ' }, { atas: `${c.profil.kota}, ${PB.tanggalID(pn.tanggal || c.tanggal)}`, jabatan: 'Penilai,', nama: pn.penilai || '' }] }
    ] };
  };
  // 6. Lembar telaah reviewer
  Dk.telaah = (p, c, t) => {
    t = t || {}; return { judul: 'Lembar Telaah', judul_berkas: `Lembar Telaah - ${t.reviewer || 'reviewer'} - ${p.judul}`, blok: [
      { t: 'judul', teks: 'LEMBAR TELAAH NASKAH' }, { t: 'spasi' },
      tabelId([['Judul naskah', judulLengkap(p)], ['Penelaah', t.reviewer || '...'], ['Tanggal', t.tanggal ? PB.tanggalID(t.tanggal) : '...']]),
      { t: 'p', teks: '**Catatan telaah dan saran perbaikan:**' }, { t: 'kotak', teks: t.catatan || '\n\n\n\n\n\n', ukuran: 10 },
      { t: 'p', teks: '**Rekomendasi:** ' + ({ terima: 'Layak terbit', revisi: 'Layak terbit setelah revisi', tolak: 'Tidak layak terbit' }[t.rekomendasi] || '[  ] Layak terbit   [  ] Layak setelah revisi   [  ] Tidak layak terbit') },
      { t: 'ttd', kolom: [{ atas: ' ' }, { atas: `${c.profil.kota}, ${PB.tanggalID(t.tanggal || c.tanggal)}`, jabatan: 'Penelaah,', nama: t.reviewer || '' }] }
    ] };
  };
  // 7. Laporan proofreading
  Dk.proofreading = (p, c) => {
    const h = p.periksa && p.periksa.hasil; const blok = [{ t: 'judul', teks: 'LAPORAN PEMERIKSAAN NASKAH' }, { t: 'nomor', teks: judulLengkap(p) }];
    if (!h) { blok.push({ t: 'p', teks: 'Pemeriksaan otomatis belum dijalankan.' }); return { judul: 'Laporan Pemeriksaan', blok }; }
    blok.push({ t: 'p', teks: `Tanggal pemeriksaan: ${PB.tanggalID(h.tanggal)}. Jumlah kata: ${h.kata.toLocaleString('id-ID')}. Temuan: ${h.ringkas.galat} galat, ${h.ringkas.peringatan} peringatan, ${h.ringkas.info} catatan. Pemeriksaan berbasis aturan; keputusan akhir tetap pada editor.` });
    h.kelompok.forEach((k) => { blok.push({ t: 'p', teks: `**${k.judul}** (${k.jumlah})`, sebelum: 6, sesudah: 2 }); if (k.keterangan) blok.push({ t: 'p', teks: '__' + k.keterangan + '__', ukuran: 9 }); blok.push({ t: 'tabel', kepala: true, lebar: [0.18, 0.28, 0.54], ukuran: 8.5, baris: [['Lokasi', 'Temuan / saran', 'Konteks'], ...k.item.slice(0, 60).map((x) => [x.lokasi || '', [x.kata, x.saran ? '→ ' + x.saran : '', x.jumlah > 1 ? `(${x.jumlah}×)` : ''].filter(Boolean).join(' '), x.konteks || ''])] }); if (k.item.length > 60) blok.push({ t: 'p', teks: `… dan ${k.jumlah - 60} temuan lain.`, ukuran: 9 }); });
    return { judul: 'Laporan Pemeriksaan', judul_berkas: `Laporan Pemeriksaan - ${p.judul}`, blok };
  };
  // Lembar Kendali Editorial: penilaian + telaah + ringkasan pemeriksaan + persetujuan akhir dalam satu dokumen
  Dk.kendali = (p, c) => {
    const pn = p.penilaian || {}; const krit = pn.kriteria && pn.kriteria.length ? pn.kriteria : (Dk.KRITERIA_PENILAIAN[p.lini === 'novel' ? 'novel' : 'akademik']).map((n) => ({ nama: n, skor: '' }));
    const total = krit.reduce((s, k) => s + (Number(k.skor) || 0), 0); const ada = krit.some((k) => k.skor !== '' && k.skor != null);
    const r = PB.penulisProyek(p, c.kamus); const orang = (PB.bookChapter(p) ? r.editor.concat(r.penulis) : r.penulis).slice(0, 6);
    const h = p.periksa && p.periksa.hasil; const telaah = (p.telaah || []).filter((t) => t.reviewer || t.catatan || t.rekomendasi);
    const REK = { terima: 'Layak terbit', revisi: 'Layak setelah revisi', tolak: 'Tidak layak terbit' };
    const ceklis = ((c.set && c.set.checklist && c.set.checklist[p.lini === 'novel' ? 'novel' : 'akademik']) || (D.CHECKLIST && D.CHECKLIST[p.lini === 'novel' ? 'novel' : 'akademik']) || []); const cek = ceklis.filter((x) => p.checklist && p.checklist[x.id]).length;
    const blok = [
      { t: 'judul', teks: 'LEMBAR KENDALI EDITORIAL' }, { t: 'spasi' },
      tabelId([['Judul naskah', judulLengkap(p)], ['Jenis', PB.jenis(p).nama], [PB.bookChapter(p) ? 'Editor & penulis' : 'Penulis', orang.map(PB.namaLengkap).join('; ') || '-']]),
      { t: 'p', teks: '**A. Penilaian kelayakan**', sebelum: 6, sesudah: 2 },
      tabelId([['Penilai', pn.penilai || '...'], ['Tanggal', pn.tanggal ? PB.tanggalID(pn.tanggal) : '...']]),
      { t: 'tabel', kepala: true, lebar: [0.08, 0.72, 0.2], ukuran: 9.5, baris: [['No.', 'Aspek penilaian', 'Skor (1-5)'], ...krit.map((k, i) => [String(i + 1), k.nama, k.skor === '' || k.skor == null ? '' : String(k.skor)]), ['', { teks: 'Jumlah', tebal: true, rata: 'kanan' }, ada ? String(total) + ' / ' + krit.length * 5 : '']] },
      { t: 'p', teks: '**Keputusan:** ' + ({ terima: 'Diterima', revisi_kecil: 'Diterima dengan revisi kecil', revisi_besar: 'Revisi besar, dinilai ulang', tolak: 'Ditolak' }[pn.keputusan] || '[  ] Diterima   [  ] Revisi kecil   [  ] Revisi besar   [  ] Ditolak') + (pn.catatan ? '. Catatan: ' + pn.catatan : '') },
      { t: 'p', teks: '**B. Telaah isi**', sebelum: 6, sesudah: 2 },
      telaah.length ? { t: 'tabel', kepala: true, lebar: [0.26, 0.16, 0.2, 0.38], ukuran: 9, baris: [['Penelaah', 'Tanggal', 'Rekomendasi', 'Catatan utama'], ...telaah.map((t) => [t.reviewer || '-', t.tanggal ? PB.tanggalID(t.tanggal) : '-', REK[t.rekomendasi] || '-', String(t.catatan || '').slice(0, 260)])] } : { t: 'p', teks: 'Belum ada telaah tercatat.', ukuran: 9.5 },
      { t: 'p', teks: '**C. Pemeriksaan naskah**', sebelum: 6, sesudah: 2 },
      { t: 'p', ukuran: 9.5, teks: h ? `Diperiksa ${PB.tanggalID(h.tanggal)} (${h.kata.toLocaleString('id-ID')} kata): ${h.ringkas.galat} galat, ${h.ringkas.peringatan} peringatan, ${h.ringkas.info} catatan. Rincian per kelompok: ${h.kelompok.map((k) => `${k.judul} ${k.jumlah}`).join('; ')}. Laporan lengkap tersedia di tab Pemeriksaan.` : 'Pemeriksaan otomatis belum dijalankan.' },
      ceklis.length ? { t: 'p', ukuran: 9.5, teks: `Checklist kebijakan: ${cek} dari ${ceklis.length} butir terpenuhi.` } : { t: 'spasi' },
      { t: 'p', teks: '**D. Persetujuan akhir**', sebelum: 6, sesudah: 2 },
      { t: 'p', ukuran: 9.5, teks: `Dengan menandatangani lembar ini, penulis menyetujui versi akhir naskah, tata letak, sampul, penulisan nama/gelar/afiliasi, dan data di halaman hak cipta untuk diterbitkan oleh ${c.profil.merek}.${p.persetujuan && p.persetujuan.tanggal ? ' Disetujui pada ' + PB.tanggalID(p.persetujuan.tanggal) + '.' : ''}` },
      { t: 'tabel', kepala: true, lebar: [0.08, 0.5, 0.42], ukuran: 9, baris: [['No.', 'Nama', 'Tanda tangan'], ...(orang.length ? orang : [{ nama: '' }, { nama: '' }]).map((o, i) => [String(i + 1), PB.namaLengkap(o) || '', '\n\n'])] },
      { t: 'ttd', kolom: [{ atas: ' ', jabatan: 'Editor,', nama: (p.metadata && p.metadata.penyunting) || '' }, ttdPenerbit(c.profil, c.tanggal, c.pakai_ttd)] }
    ];
    return { judul: 'Lembar Kendali Editorial', judul_berkas: `Lembar Kendali Editorial - ${p.judul}`, blok };
  };
  // 8. Persetujuan akhir penulis
  Dk.persetujuan = (p, c, o) => ({ judul: 'Lembar Persetujuan', judul_berkas: `Persetujuan Akhir - ${o.nama} - ${p.judul}`, blok: [
    { t: 'judul', teks: 'LEMBAR PERSETUJUAN AKHIR PENULIS' }, { t: 'spasi' }, tabelId(identitas(o)),
    { t: 'p', teks: PB.isi(c.set.teks_pola && c.set.teks_pola.persetujuan || D.TEKS_POLA.persetujuan, { judul: judulLengkap(p), penerbit: c.profil.merek }) },
    { t: 'daftar', item: ['Isi naskah sesuai versi akhir yang saya serahkan', 'Tata letak dan sampul', 'Nama, gelar, dan afiliasi penulis', 'Data di halaman hak cipta'], ukuran: 10 },
    { t: 'ttd', kolom: [{ atas: ' ' }, { atas: `${c.profil.kota}, ${PB.tanggalID(c.tanggal)}`, jabatan: 'Penulis,', nama: PB.namaLengkap(o) }] }
  ] });
  // 9. HKI: surat kuasa dan surat pernyataan pencipta
  Dk.kuasaHki = (p, c, o) => ({ judul: 'Surat Kuasa', judul_berkas: `Surat Kuasa HKI - ${o.nama} - ${p.judul}`, kop: false, blok: [
    { t: 'judul', teks: 'SURAT KUASA', garis: true, sebelum: 10 }, { t: 'nomor', teks: 'Nomor: ' + c.nomor },
    { t: 'p', teks: 'Yang bertanda tangan di bawah ini (selanjutnya disebut Pemberi Kuasa):' }, tabelId(identitas(o)),
    { t: 'p', teks: 'Dengan ini memberikan kuasa kepada (selanjutnya disebut Penerima Kuasa):' }, tabelId([['Nama', c.profil.direktur], ['Jabatan', `${c.profil.jabatan || 'Direktur'} ${c.profil.nama_pt}`], ['Alamat', [c.profil.alamat, c.profil.kota].filter(Boolean).join(', ')]]),
    { t: 'p', teks: '**KHUSUS**', rata: 'tengah' },
    { t: 'p', teks: PB.isi(c.set.teks_pola && c.set.teks_pola.kuasa_hki || D.TEKS_POLA.kuasa_hki, { judul: judulLengkap(p) }) },
    { t: 'ttd', kolom: [{ atas: `${c.profil.kota}, ${PB.tanggalID(c.tanggal)}`, jabatan: 'Penerima Kuasa,', nama: c.profil.direktur }, { atas: ' ', jabatan: 'Pemberi Kuasa,', nama: PB.namaLengkap(o), materai: true }] }
  ] });
  Dk.pernyataanHki = (p, c, para) => ({ judul: 'Surat Pernyataan', judul_berkas: `Pernyataan Pencipta HKI - ${p.judul}`, kop: false, blok: [
    { t: 'judul', teks: 'SURAT PERNYATAAN', garis: true, sebelum: 10 }, { t: 'spasi' },
    { t: 'p', teks: 'Yang bertanda tangan di bawah ini, pencipta/pemegang hak cipta:' },
    { t: 'tabel', kepala: true, lebar: [0.06, 0.34, 0.3, 0.3], baris: [['No.', 'Nama', 'Kewarganegaraan', 'Alamat'], ...para.map((o, i) => [String(i + 1), PB.namaLengkap(o), 'Indonesia', o.alamat || '-'])] },
    tabelId([['Jenis ciptaan', 'Buku'], ['Judul ciptaan', judulLengkap(p)], ['Tanggal & tempat diumumkan pertama kali', p.metadata.tanggal_terbit ? `${PB.tanggalID(p.metadata.tanggal_terbit)}, ${c.profil.kota}` : '...']]),
    { t: 'p', teks: PB.isi(c.set.teks_pola && c.set.teks_pola.pernyataan_hki || D.TEKS_POLA.pernyataan_hki, { judul: judulLengkap(p) }) },
    { t: 'ttd', kolom: para.slice(0, 3).map((o, i) => ({ atas: i === para.length - 1 || i === 2 ? `${c.profil.kota}, ${PB.tanggalID(c.tanggal)}` : ' ', jabatan: 'Pencipta,', nama: PB.namaLengkap(o), materai: i === 0 })) }
  ] });

  // ---------------- dokumen keuangan ----------------
  Dk.invoice = (inv, c) => {
    const { profil, kamus } = c; const tujuan = inv.ditujukan || {}; const pen = kamus[inv.penulis_id];
    const nama = tujuan.nama || PB.namaLengkap(pen) || '-'; const alamat = tujuan.alamat || (pen && [pen.afiliasi, pen.alamat].filter(Boolean).join('\n')) || '';
    const penawaran = inv.jenis_dok === 'penawaran';
    const baris = [['No.', 'Uraian', 'Jumlah', 'Harga', 'Subtotal'], ...inv.baris.map((b, i) => [String(i + 1), b.nama + (b.catatan ? `\n${b.catatan}` : ''), `${b.qty} ${b.satuan || ''}`.trim(), { teks: PB.rupiah(b.harga), rata: 'kanan' }, { teks: PB.rupiah(b.qty * b.harga), rata: 'kanan' }])];
    if (inv.diskon) baris.push(['', 'Potongan', '', '', { teks: '-' + PB.rupiah(inv.diskon), rata: 'kanan' }]);
    baris.push(['', { teks: 'TOTAL', tebal: true }, '', '', { teks: PB.rupiah(inv.total), tebal: true, rata: 'kanan' }]);
    const terbayar = c.terbayar || 0; if (!penawaran && terbayar) { baris.push(['', 'Sudah dibayar', '', '', { teks: PB.rupiah(terbayar), rata: 'kanan' }]); baris.push(['', { teks: 'Sisa tagihan', tebal: true }, '', '', { teks: PB.rupiah(inv.total - terbayar), tebal: true, rata: 'kanan' }]); }
    const rek = profil.rekening || {};
    return { judul: penawaran ? 'Penawaran Harga' : 'Invoice', judul_berkas: `${penawaran ? 'Penawaran' : 'Invoice'} ${inv.nomor} - ${nama}`, blok: [
      { t: 'judul', teks: penawaran ? 'PENAWARAN HARGA' : 'INVOICE' }, { t: 'nomor', teks: 'Nomor: ' + inv.nomor },
      { t: 'tabel', tanpa_garis: true, lebar: [0.5, 0.5], baris: [[{ teks: `Kepada:\n${nama}\n${alamat}` }, { teks: `Tanggal: ${PB.tanggalID(inv.tanggal)}\n${penawaran ? 'Berlaku sampai' : 'Jatuh tempo'}: ${PB.tanggalID(inv.jatuh_tempo || PB.tambahHari(inv.tanggal, 14))}\n${inv.proyek_judul ? 'Untuk: ' + inv.proyek_judul : ''}`, rata: 'kanan' }]] },
      { t: 'tabel', kepala: true, lebar: [0.06, 0.46, 0.14, 0.17, 0.17], baris },
      { t: 'p', teks: `__Terbilang: ${PB.terbilang(penawaran ? inv.total : inv.total - terbayar)}__`, ukuran: 9.5 },
      inv.catatan ? { t: 'p', teks: inv.catatan, ukuran: 9.5 } : { t: 'spasi' },
      rek.nomor ? { t: 'kotak', teks: `Pembayaran melalui transfer ke ${rek.bank} nomor ${rek.nomor} a.n. ${rek.atas_nama || profil.nama_pt}. Mohon cantumkan nomor ${penawaran ? 'penawaran' : 'invoice'} pada keterangan transfer.`, ukuran: 9.5 } : { t: 'spasi' },
      { t: 'ttd', kolom: [{ atas: ' ' }, ttdPenerbit(profil, inv.tanggal, c.pakai_ttd)] }
    ] };
  };
  Dk.kuitansi = (bayar, inv, c) => {
    const { profil, kamus } = c; const pen = kamus[inv.penulis_id]; const dari = (inv.ditujukan && inv.ditujukan.nama) || PB.namaLengkap(pen) || '-';
    return { judul: 'Kuitansi', judul_berkas: `Kuitansi ${bayar.nomor} - ${dari}`, blok: [
      { t: 'judul', teks: 'KUITANSI' }, { t: 'nomor', teks: 'Nomor: ' + bayar.nomor },
      { t: 'tabel', tanpa_garis: true, lebar: [0.28, 0.72], ukuran: 11, baris: [['Telah terima dari', ': ' + dari], ['Uang sejumlah', ': ' + PB.terbilang(bayar.jumlah)], ['Untuk pembayaran', `: ${inv.baris.map((b) => b.nama).join('; ')} (invoice ${inv.nomor})${inv.proyek_judul ? ', buku "' + inv.proyek_judul + '"' : ''}`], ['Cara bayar', ': ' + (bayar.metode || 'transfer')]] },
      { t: 'p', teks: `**${PB.rupiah(bayar.jumlah)}**`, ukuran: 16, sebelum: 8 },
      { t: 'ttd', kolom: [{ atas: ' ' }, Object.assign(ttdPenerbit(profil, bayar.tanggal, c.pakai_ttd), { jabatan: 'Penerima,' })] }
    ] };
  };
  Dk.laporanRoyalti = (r, baris, c) => {
    const { profil, kamus } = c; const o = kamus[baris.penulis_id] || {};
    return { judul: 'Laporan Royalti', judul_berkas: `Laporan Royalti ${r.periode} - ${o.nama || ''}`, blok: [
      { t: 'judul', teks: 'LAPORAN ROYALTI PENULIS' }, { t: 'nomor', teks: `Periode ${r.periode_label || r.periode}` },
      tabelId([['Penulis', PB.namaLengkap(o)], ['Judul buku', r.proyek_judul || '-'], ['Dasar perhitungan', 'Pendapatan bersih yang diterima penerbit dari penjualan edisi elektronik']]),
      { t: 'tabel', kepala: true, lebar: [0.6, 0.4], baris: [['Uraian', 'Jumlah'], ['Pendapatan bersih buku pada periode ini', { teks: PB.rupiah(r.dasar), rata: 'kanan' }], [`Persentase royalti (${r.persen}%) × porsi penulis (${baris.porsi}%)`, { teks: PB.rupiah(baris.bruto), rata: 'kanan' }], [`Pajak dipotong (${baris.tarif_pph}%)`, { teks: '-' + PB.rupiah(baris.pph), rata: 'kanan' }], [{ teks: 'Royalti diterima', tebal: true }, { teks: PB.rupiah(baris.neto), rata: 'kanan', tebal: true }]] },
      { t: 'p', teks: baris.dibayar ? `Dibayarkan pada ${PB.tanggalID(baris.dibayar)} ke rekening ${o.rekening && o.rekening.bank ? o.rekening.bank + ' ' + o.rekening.nomor : 'penulis'}.` : 'Status: belum dibayarkan.' },
      { t: 'ttd', kolom: [{ atas: ' ' }, ttdPenerbit(profil, r.tanggal || PB.hariIni(), c.pakai_ttd)] }
    ] };
  };

  // Rincian layanan: dikirim pribadi kepada calon penulis (tidak dipajang di website)
  Dk.LINGKUP_RINCIAN = { akademik: 'Buku akademik (ajar, referensi, monograf)', book_chapter: 'Book chapter (per bab)', novel: 'Novel', semua: 'Semua layanan' };
  Dk.rincianLayanan = (c, o) => {
    o = o || {}; const { profil, set } = c; const lingkup = o.lingkup || 'semua'; const roy = set.royalti || D.ROYALTI_BAWAAN;
    const items = (set.harga && set.harga.items || D.HARGA_BAWAAN).filter((h) => lingkup === 'semua' || (lingkup === 'book_chapter' ? h.id === 'book_chapter_bab' || h.id === 'hki' || h.id === 'ekspres' : lingkup === 'akademik' ? (h.lini === 'akademik' && h.id !== 'book_chapter_bab') || !h.lini : h.lini === 'novel' || !h.lini));
    const novel = lingkup === 'novel';
    const layanan = [
      'Penilaian kelayakan naskah dan telaah isi' + (novel ? '' : ' oleh penelaah bidang'), 'Penyuntingan dan pemeriksaan bahasa', 'Tata letak sesuai standar lini penerbit', 'Desain sampul khusus',
      novel ? 'Pengurusan ISBN ke Perpustakaan Nasional bila dipilih (untuk naskah yang memenuhi ketentuan)' : 'Pengurusan ISBN dan KDT ke Perpustakaan Nasional untuk naskah yang memenuhi ketentuan',
      'Distribusi e-book di Google Play Books', 'Halaman buku di website penerbit (katalog, cuplikan, dan data bibliografis)', novel ? 'Materi promosi buku' : 'Surat keterangan terbit dan materi promosi buku', 'Laporan royalti berkala'
    ];
    const rek = profil.rekening || {};
    return { judul: 'Rincian Layanan Penerbitan', judul_berkas: `Rincian Layanan ${profil.merek || ''}${o.kepada ? ' - ' + o.kepada : ''}`, blok: [
      { t: 'judul', teks: 'RINCIAN LAYANAN PENERBITAN' }, { t: 'nomor', teks: Dk.LINGKUP_RINCIAN[lingkup] || '' },
      { t: 'tabel', tanpa_garis: true, lebar: [0.5, 0.5], baris: [[{ teks: o.kepada ? `Kepada:\n${o.kepada}` : '' }, { teks: `Tanggal: ${PB.tanggalID(c.tanggal)}\nBerlaku sampai: ${PB.tanggalID(o.berlaku || PB.tambahHari(c.tanggal, 30))}`, rata: 'kanan' }]] },
      { t: 'p', teks: `Terima kasih atas minat Anda menerbitkan karya bersama ${profil.merek}. Berikut skema dan layanan kami. Naskah tetap melalui penilaian redaksi sebelum diterima.` },
      { t: 'p', teks: '**Skema penerbitan**', sebelum: 4, sesudah: 2 },
      { t: 'tabel', kepala: true, lebar: [0.24, 0.56, 0.2], baris: [['Skema', 'Keterangan', 'Royalti penulis'], ['Kurasi', 'Naskah terpilih diterbitkan tanpa biaya produksi.', { teks: roy.kurasi_persen + '%', rata: 'tengah' }], ['Kemitraan', 'Penulis berbagi biaya produksi sesuai daftar di bawah.', { teks: roy.berbayar_persen + '%', rata: 'tengah' }]] },
      { t: 'p', teks: '__Royalti dihitung dari pendapatan bersih yang diterima penerbit dari penjualan edisi elektronik dan dibayarkan setelah dipotong pajak sesuai ketentuan.__', ukuran: 9 },
      { t: 'p', teks: '**Layanan yang termasuk**', sebelum: 4, sesudah: 2 }, { t: 'daftar', item: layanan, ukuran: 10 },
      { t: 'p', teks: '**Biaya skema kemitraan**', sebelum: 4, sesudah: 2 },
      { t: 'tabel', kepala: true, lebar: [0.62, 0.16, 0.22], baris: [['Layanan', 'Satuan', 'Harga'], ...items.map((h) => [h.nama, h.satuan, { teks: PB.rupiah(h.harga), rata: 'kanan' }])] },
      { t: 'p', teks: `Harga dapat berubah sewaktu-waktu. Biaya final tercantum di invoice setelah naskah diterima. ${rek.nomor ? `Pembayaran melalui ${rek.bank} ${rek.nomor} a.n. ${rek.atas_nama || profil.nama_pt}.` : ''}`, ukuran: 9.5 },
      o.catatan ? { t: 'p', teks: o.catatan, ukuran: 9.5 } : { t: 'spasi' },
      { t: 'ttd', kolom: [{ atas: ' ' }, ttdPenerbit(profil, c.tanggal, c.pakai_ttd)] }
    ] };
  };
  // Bukti pembelian langsung (WhatsApp)
  Dk.notaJual = (j, c) => {
    const { profil } = c; const rek = profil.rekening || {};
    return { judul: 'Bukti Pembelian', judul_berkas: `Bukti Pembelian ${j.nomor} - ${j.pembeli || ''}`, blok: [
      { t: 'judul', teks: 'BUKTI PEMBELIAN' }, { t: 'nomor', teks: 'Nomor pesanan: ' + j.nomor },
      { t: 'tabel', tanpa_garis: true, lebar: [0.28, 0.72], baris: [['Tanggal', ': ' + PB.tanggalID(j.tanggal)], ['Pembeli', ': ' + (j.pembeli || '-')], ['Kontak', ': ' + (j.kontak || '-')], ['Cara bayar', ': ' + (j.metode || 'transfer')]] },
      { t: 'tabel', kepala: true, lebar: [0.52, 0.12, 0.18, 0.18], baris: [['Judul buku (e-book PDF)', 'Jumlah', 'Harga', 'Subtotal'], [j.proyek_judul || '-', String(j.qty || 1), { teks: PB.rupiah(j.harga), rata: 'kanan' }, { teks: PB.rupiah(j.jumlah), rata: 'kanan' }], ['', { teks: 'TOTAL', tebal: true }, '', { teks: PB.rupiah(j.jumlah), tebal: true, rata: 'kanan' }]] },
      { t: 'p', teks: `__Terbilang: ${PB.terbilang(j.jumlah)}__`, ukuran: 9.5 },
      { t: 'kotak', teks: `Berkas e-book diberikan sebagai lisensi pribadi untuk ${(j.qty || 1) > 1 ? (j.qty + ' pengguna') : 'pembeli'} dan memuat tanda nama pembeli di setiap halaman. Berkas tidak boleh disebarluaskan, diunggah ulang, atau diperjualbelikan. ${rek.nomor ? `Pembayaran ke ${rek.bank} ${rek.nomor} a.n. ${rek.atas_nama || profil.nama_pt}.` : ''}`, ukuran: 9 },
      { t: 'ttd', kolom: [{ atas: ' ' }, Object.assign(ttdPenerbit(profil, j.tanggal, c.pakai_ttd), { jabatan: 'Penjual,' })] }
    ] };
  };

  root.PBDokumen = Dk;
})(window);
