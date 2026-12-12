/* ==========================================================================
   PUBLISHER STUDIO MRK: MENU HKI (pencatatan hak cipta di DJKI)
   Untuk buku terbitan penerbit maupun karya lain (kecuali lagu dan musik).
   Penerbit mengurus dari akun penerbit; penulis tetap pencipta dan pemegang hak cipta.
   - Data: koleksi 'hki' (ikut berkas cadangan).
   - Scan KTP: koleksi 'hki_ktp', hanya di perangkat ini. Tidak pernah masuk cadangan, GitHub, atau website.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const S = root.PBS; const U = root.PBU; const HAL = root.PBHal; const AKSI = root.PBAksi; const UNGGAH = root.PBUnggah;
  const DK = root.PBDokumen; const Store = root.PBStore; const esc = U.esc;
  const H = {}; root.PBHki = H;

  H.STATUS = [
    { id: 'disiapkan', nama: 'Disiapkan' }, { id: 'diajukan', nama: 'Diajukan ke DJKI' }, { id: 'perbaikan', nama: 'Perbaikan' },
    { id: 'tercatat', nama: 'Tercatat' }, { id: 'sertifikat', nama: 'Surat pencatatan dikirim ke pencipta' }
  ];
  H.namaStatus = (id) => (H.STATUS.find((x) => x.id === id) || { nama: id || '-' }).nama;
  H.JENIS = ['Buku', 'Karya tulis lainnya', 'Modul', 'Buku panduan/petunjuk', 'Bahan ajar', 'Karya ilmiah', 'Artikel', 'Program komputer', 'Basis data', 'Fotografi', 'Lukisan', 'Seni gambar', 'Poster', 'Alat peraga', 'Karya rekaman video', 'Sinematografi', 'Ceramah, kuliah, atau pidato', 'Peta', 'Kompilasi ciptaan'];
  H.BATAS_PERBAIKAN_HARI = 7;
  const penciptaKosong = () => ({ nama: '', nik: '', email: '', hp: '', alamat: '', jenis_kelamin: '', provinsi: '', kota: '', kecamatan: '', kelurahan: '', kode_pos: '', kewarganegaraan: 'Indonesia', pemegang: 'ya', penulis_id: '' });
  H.baru = (o) => Object.assign({
    id: PB.id('hki'), judul: '', jenis: 'Buku', deskripsi: '', tautan: '', kota_terbit: '', tanggal_terbit: '', proyek_id: '',
    pengusul: { nama: '', hp: '', email: '' }, pencipta: [penciptaKosong()],
    pemegang_lain: { pakai: false, nama: '', alamat: '', kota: '', kode_pos: '', provinsi: '', kewarganegaraan: 'Indonesia' },
    status: 'disiapkan', diajukan: '', nomor_permohonan: '', perbaikan: [], tercatat: '', nomor_pencatatan: '', sertifikat_dikirim: '', catatan: '', dibuat: new Date().toISOString()
  }, o || {});
  const lagu = (h) => /lagu|musik|aransemen|rekaman suara/i.test(`${h.jenis} ${h.judul}`);
  // pemegang hak cipta: pencipta yang bertanda "ya", atau pemegang lain (mis. badan hukum) bila diisi
  H.pemegang = (h) => (h.pemegang_lain && h.pemegang_lain.pakai && h.pemegang_lain.nama ? [Object.assign({}, h.pemegang_lain)] : h.pencipta.filter((x) => x.pemegang !== 'tidak'));
  H.alamatLengkap = (x) => [x.alamat, x.kelurahan && 'Kel. ' + x.kelurahan, x.kecamatan && 'Kec. ' + x.kecamatan, x.kota, x.provinsi, x.kode_pos].filter(Boolean).join(', ');
  H.batasPerbaikan = (h) => { const r = (h.perbaikan || []).filter((x) => !x.selesai).slice(-1)[0]; return r ? PB.tambahHari(r.tanggal, H.BATAS_PERBAIKAN_HARI) : ''; };
  H.kurang = (h) => {
    const k = []; if (!h.judul) k.push('judul ciptaan'); if (!h.deskripsi) k.push('deskripsi'); if (!h.kota_terbit || !h.tanggal_terbit) k.push('kota dan tanggal pertama kali diumumkan');
    h.pencipta.forEach((x, i) => { const n = `pencipta ${i + 1}`; ['nama', 'nik', 'alamat', 'kelurahan', 'kecamatan', 'kota', 'provinsi', 'kode_pos', 'jenis_kelamin'].forEach((f) => { if (!x[f]) k.push(`${n}: ${f.replace('_', ' ')}`); }); if (x.nik && !/^\d{16}$/.test(String(x.nik).replace(/\s/g, ''))) k.push(`${n}: NIK harus 16 angka`); });
    if (!H.pemegang(h).length) k.push('minimal satu pemegang hak cipta'); return k;
  };
  // pengingat untuk Beranda
  H.pengingat = () => {
    const out = [];
    (S.hki || []).forEach((h) => {
      const b = H.batasPerbaikan(h); if (h.status === 'perbaikan' && b) out.push({ teks: `HKI "${h.judul}": perbaikan ditunggu DJKI sampai ${PB.tanggalID(b)}.`, batas: b, sisa: PB.selisihHari(PB.hariIni(), b), ke: '#/hki/' + h.id });
      if (h.status === 'sertifikat' && h._ada_ktp) out.push({ teks: `HKI "${h.judul}": surat pencatatan sudah dikirim. Scan KTP masih tersimpan di perangkat ini; hapus bila tidak diperlukan lagi.`, batas: '', sisa: 99, ke: '#/hki/' + h.id });
    });
    return out;
  };
  const hAktif = () => (S.hki || []).find((x) => x.id === S.rute.id);
  const simpan = (h, segera) => U.simpan('hki', h, segera);
  H.ktp = async (id) => { try { return (await Store.semua('hki_ktp')).find((x) => x.id === id) || null; } catch (e) { return null; } };
  H.tandai = () => tandaiKtp();
  const tandaiKtp = async () => { try { const ada = new Set((await Store.semua('hki_ktp')).map((x) => x.id)); (S.hki || []).forEach((h) => { h._ada_ktp = ada.has(h.id); }); } catch (e) { /* abaikan */ } };

  // ---------------- data dari proyek buku ----------------
  H.dariProyek = (p) => {
    const kamus = U.kamus(); const r = PB.penulisProyek(p, kamus); const orang = PB.bookChapter(p) ? r.editor.concat(r.penulis.filter((x) => !r.editor.includes(x))) : r.penulis;
    const pr = S.set.profil;
    return H.baru({
      judul: p.judul + (p.subjudul ? ': ' + p.subjudul : ''), jenis: 'Buku', deskripsi: p.metadata.sinopsis || '', tautan: PB.urlBuku(p, pr) || p.metadata.url_gplay || '',
      kota_terbit: pr.kota || '', tanggal_terbit: p.metadata.tanggal_terbit || '', proyek_id: p.id,
      pengusul: orang[0] ? { nama: PB.namaLengkap(orang[0]), hp: orang[0].wa || '', email: orang[0].email || '' } : { nama: '', hp: '', email: '' },
      pencipta: (orang.length ? orang : [{}]).map((o) => Object.assign(penciptaKosong(), { nama: (o.nama_ktp || o.nama || '').trim(), nik: o.nik || '', email: o.email || '', hp: o.wa || '', alamat: o.alamat || '', penulis_id: o.id || '' }))
    });
  };

  // ---------------- dokumen ----------------
  const ctx = async (kode, h, kunci) => {
    let nomor = '';
    if (kode) { h.nomor_dok = h.nomor_dok || {}; const k = kode + (kunci ? '_' + kunci : ''); if (!h.nomor_dok[k]) { h.nomor_dok[k] = await U.nomor(kode); await simpan(h, true); } nomor = h.nomor_dok[k]; }
    return { profil: S.set.profil, set: S.set, kamus: U.kamus(), tanggal: PB.hariIni(), nomor, pakai_ttd: !(S.tmp && S.tmp.pakai_ttd === false) };
  };
  const kv = (baris) => ({ t: 'tabel', tanpa_garis: true, lebar: [0.34, 0.66], baris: baris.map(([k, v]) => [k, ': ' + (v == null || v === '' ? '' : v)]) });
  // 1. Formulir data HKI (diisi, atau kosong untuk dikirim ke pencipta)
  H.dokFormulir = (h, kosong) => {
    const pr = S.set.profil; const pc = kosong ? [penciptaKosong(), penciptaKosong()] : h.pencipta; const pg = kosong ? [] : H.pemegang(h);
    const v = (x) => (kosong ? '' : x);
    const blok = [
      { t: 'judul', teks: 'FORMULIR DATA PENCATATAN HAK CIPTA', garis: true },
      { t: 'p', teks: `Direktorat Jenderal Kekayaan Intelektual, Kementerian Hukum Republik Indonesia · diurus oleh ${pr.merek || pr.nama_pt || 'penerbit'}`, rata: 'tengah', ukuran: 9.5, sesudah: 10 },
      kosong ? { t: 'kotak', teks: 'Isi semua kolom, lalu kirim kembali berkas ini dalam format Word (.docx) beserta foto/scan KTP setiap pencipta. Tambahkan tabel pencipta bila lebih dari dua. Pastikan data sama persis dengan KTP: data inilah yang tercetak di surat pencatatan ciptaan.' } : null,
      { t: 'p', teks: '**A. Data pengusul (kontak)**', sebelum: 6 }, kv([['Nama', v(h.pengusul.nama)], ['No. telepon/HP', v(h.pengusul.hp)], ['Email', v(h.pengusul.email)]])
    ].filter(Boolean);
    pc.forEach((x, i) => blok.push({ t: 'p', teks: `**B${pc.length > 1 ? '.' + (i + 1) : ''}. Data pencipta ${i + 1}**`, sebelum: 6 }, kv([['Nama lengkap (sesuai KTP)', x.nama], ['NIK', x.nik], ['Email', x.email], ['No. telepon/HP', x.hp], ['Alamat (jalan, RT/RW)', x.alamat], ['Jenis kelamin', kosong ? 'Laki-laki / Perempuan' : x.jenis_kelamin], ['Kelurahan/desa', x.kelurahan], ['Kecamatan', x.kecamatan], ['Kota/kabupaten', x.kota], ['Provinsi', x.provinsi], ['Kode pos', x.kode_pos], ['Kewarganegaraan', x.kewarganegaraan], ['Termasuk pemegang hak cipta?', kosong ? 'Ya / Tidak (wajib dipilih)' : (x.pemegang === 'tidak' ? 'Tidak' : 'Ya')]])));
    blok.push({ t: 'p', teks: '**C. Pemegang hak cipta**', sebelum: 6 });
    if (kosong) blok.push({ t: 'p', teks: 'Bila pemegang hak cipta bukan pencipta (misalnya lembaga), isi: nama, alamat, kota/kabupaten, kode pos, provinsi, kewarganegaraan. Bila sama dengan pencipta, cukup tulis "sama dengan pencipta".', ukuran: 9.5 }, kv([['Nama', ''], ['Alamat', ''], ['Kota/kabupaten', ''], ['Kode pos', ''], ['Provinsi', ''], ['Kewarganegaraan', '']]));
    else pg.forEach((x) => blok.push(kv([['Nama', x.nama], ['Alamat', H.alamatLengkap(x)], ['Kewarganegaraan', x.kewarganegaraan || 'Indonesia']])));
    blok.push({ t: 'p', teks: '**D. Data ciptaan**', sebelum: 6 }, kv([['Jenis ciptaan', v(h.jenis)], ['Judul ciptaan', v(h.judul)], ['Kota pertama kali diumumkan', v(h.kota_terbit)], ['Tanggal pertama kali diumumkan', kosong ? '' : (h.tanggal_terbit ? PB.tanggalID(h.tanggal_terbit) : '')], ['Tautan (bila ada)', v(h.tautan)]]),
      { t: 'p', teks: '**E. Deskripsi/sinopsis/abstrak ciptaan**', sebelum: 6 }, { t: 'kotak', teks: kosong ? 'Tulis deskripsi singkat ciptaan di sini. Untuk karya selain tulisan, lampirkan gambar atau tautan.\n\n\n\n' : (h.deskripsi || '-'), ukuran: 10 },
      { t: 'p', teks: 'Mohon baca kembali dan pastikan semua data benar sebelum dikirim. Data yang sudah diajukan ke DJKI tidak bisa diubah tanpa permohonan perubahan.', ukuran: 9, miring: true });
    return { judul: 'Formulir Data HKI', judul_berkas: kosong ? 'Formulir Data Pencatatan Hak Cipta (kosong)' : `Formulir Data HKI - ${h.judul}`, kop: false, blok };
  };
  // 2. Surat pernyataan pemegang hak cipta (ditandatangani semua pemegang di atas meterai; e-meterai dibubuhkan paling akhir)
  H.dokPernyataan = (h, c) => {
    const pg = H.pemegang(h); const th = (c.tanggal || PB.hariIni()).slice(0, 4);
    const blok = [
      { t: 'judul', teks: 'SURAT PERNYATAAN', garis: true, sebelum: 6 }, { t: 'spasi' },
      { t: 'p', teks: 'Yang bertanda tangan di bawah ini, pemegang hak cipta:' },
      { t: 'tabel', kepala: true, lebar: [0.06, 0.32, 0.2, 0.42], baris: [['No.', 'Nama', 'Kewarganegaraan', 'Alamat'], ...pg.map((x, i) => [String(i + 1), x.nama || '', x.kewarganegaraan || 'Indonesia', H.alamatLengkap(x) || ''])], ukuran: 9.5 },
      { t: 'p', teks: 'Dengan ini menyatakan bahwa:' },
      { t: 'p', teks: '1. Karya Cipta yang saya/kami mohonkan:' },
      { t: 'tabel', tanpa_garis: true, lebar: [0.22, 0.78], baris: [['Berupa', ': ' + (h.jenis || '')], ['Berjudul', ': ' + (h.judul || '')]] },
      { t: 'daftar', item: [
        'Tidak meniru dan tidak sama secara esensial dengan Karya Cipta milik pihak lain atau obyek kekayaan intelektual lainnya sebagaimana dimaksud dalam Pasal 68 ayat (2);',
        'Bukan merupakan Ekspresi Budaya Tradisional sebagaimana dimaksud dalam Pasal 38;',
        'Bukan merupakan Ciptaan yang tidak diketahui penciptanya sebagaimana dimaksud dalam Pasal 39;',
        'Bukan merupakan hasil karya yang tidak dilindungi Hak Cipta sebagaimana dimaksud dalam Pasal 41 dan 42;',
        'Bukan merupakan Ciptaan seni lukis yang berupa logo atau tanda pembeda yang digunakan sebagai merek dalam perdagangan barang/jasa atau digunakan sebagai lambang organisasi, badan usaha, atau badan hukum sebagaimana dimaksud dalam Pasal 65; dan',
        'Bukan merupakan Ciptaan yang melanggar norma agama, norma susila, ketertiban umum, pertahanan dan keamanan negara, atau melanggar peraturan perundang-undangan sebagaimana dimaksud dalam Pasal 74 ayat (1) huruf d Undang-Undang Nomor 28 Tahun 2014 tentang Hak Cipta.'
      ], ukuran: 10 },
      { t: 'p', teks: '2. Sebagai pemohon, saya/kami mempunyai kewajiban untuk menyimpan asli contoh ciptaan yang dimohonkan dan harus memberikannya apabila dibutuhkan untuk kepentingan penyelesaian sengketa perdata maupun pidana sesuai dengan ketentuan perundang-undangan.' },
      { t: 'p', teks: '3. Karya Cipta yang saya/kami mohonkan pada Angka 1 tersebut di atas tidak pernah dan tidak sedang dalam sengketa pidana dan/atau perdata di Pengadilan.' },
      { t: 'p', teks: '4. Dalam hal ketentuan sebagaimana dimaksud dalam Angka 1 dan Angka 3 tersebut di atas saya/kami langgar, maka saya/kami bersedia secara sukarela bahwa:' },
      { t: 'p', indent: 1, teks: 'a. permohonan karya cipta yang saya/kami ajukan dianggap ditarik kembali; atau' },
      { t: 'p', indent: 1, teks: 'b. Karya Cipta yang telah tercatat dalam Daftar Umum Ciptaan pada Direktorat Jenderal Kekayaan Intelektual, Kementerian Hukum Republik Indonesia dihapuskan sesuai dengan ketentuan perundang-undangan yang berlaku;' },
      { t: 'p', indent: 1, teks: 'c. dalam hal kepemilikan Hak Cipta yang dimohonkan secara elektronik sedang dalam berperkara dan/atau sedang dalam gugatan di Pengadilan, maka status kepemilikan surat pencatatan elektronik tersebut ditangguhkan menunggu putusan Pengadilan yang berkekuatan hukum tetap.' },
      { t: 'p', teks: 'Demikian surat pernyataan ini saya/kami buat dengan sebenarnya dan untuk dipergunakan sebagaimana mestinya.' }
    ];
    const kota = h.kota_tanda || S.set.profil.kota || '';
    for (let i = 0; i < Math.max(1, pg.length); i += 3) {
      const grup = pg.slice(i, i + 3);
      blok.push({ t: 'ttd', kolom: (grup.length ? grup : [{}]).map((x, j) => ({ kunci: 'pemegang' + (i + j), atas: i === 0 && j === grup.length - 1 ? `${kota}, ${PB.tanggalID(c.tanggal)}` : ' ', jabatan: 'Pemegang Hak Cipta*,', nama: x.nama || '', materai: true })) });
    }
    blok.push({ t: 'p', teks: '* Semua pemegang hak cipta agar menandatangani di atas meterai (e-meterai atau meterai tempel Rp10.000).', ukuran: 8.5, miring: true, sebelum: 6 });
    return { judul: 'Surat Pernyataan Pemegang Hak Cipta', judul_berkas: `Surat Pernyataan Pemegang Hak Cipta - ${h.judul} - ${th}`, kop: false, jenis_pos: 'pernyataanPemegang', blok };
  };
  const buatDok = async (h, jenis, ds) => {
    if (jenis === 'formulir') return H.dokFormulir(h, false);
    if (jenis === 'formulirKosong') return H.dokFormulir(H.baru(), true);
    if (jenis === 'pernyataan') return H.dokPernyataan(h, await ctx('', h));
    if (jenis === 'persetujuan') {
      const x = h.pencipta[+ds.i]; const o = (x.penulis_id && U.kamus()[x.penulis_id]) || { id: 'x' + ds.i, nama: x.nama, nik: x.nik, alamat: H.alamatLengkap(x), email: x.email, wa: x.hp };
      return DK.persetujuanHki({ judul: h.judul, jenis: h.jenis }, await ctx('kuasa', h, ds.i), o);
    }
    throw new Error('Jenis dokumen tidak dikenal.');
  };
  AKSI['hki-dok'] = async (el) => {
    const h = el.dataset.jenis === 'formulirKosong' ? null : hAktif(); const ds = Object.assign({}, el.dataset); const fmt = ds.format || 'pdf';
    const r = await U.sibuk('Membuat dokumen…', async () => { const dok = await buatDok(h, ds.jenis, ds); if (fmt === 'pratinjau') return { dok }; return { blob: fmt === 'docx' ? await DK.docx(dok, S.set.profil) : await DK.pdf(dok, S.set.profil), nama: PB.namaBerkas(dok.judul_berkas || dok.judul) + '.' + fmt }; });
    if (r && r.dok) { await U.pratinjauDok({ judul: r.dok.judul, buat: () => buatDok(h, ds.jenis, ds) }); return; }
    if (r) U.unduh(r.blob, r.nama);
  };
  const tombolDok = (jenis, label, extra, opsi) => `<span class="baris" style="display:inline-flex;gap:4px;align-items:center">${label ? `<span>${label}</span>` : ''}${opsi && opsi.pratinjau === false ? '' : `<button class="kecil" data-aksi="hki-dok" data-jenis="${jenis}" data-format="pratinjau"${extra || ''} title="Pratinjau & atur tanda tangan">👁</button>`}<button class="kecil" data-aksi="hki-dok" data-jenis="${jenis}" data-format="pdf"${extra || ''}>PDF</button><button class="kecil" data-aksi="hki-dok" data-jenis="${jenis}" data-format="docx"${extra || ''}>DOCX</button></span>`;

  // ---------------- KTP: digabung menjadi satu PDF, hanya di perangkat ini ----------------
  const bacaData = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
  UNGGAH['hki-ktp'] = async (f, el) => {
    const h = hAktif(); if (!h) return; const berkas = Array.from((el && el.files) || [f]);
    const hasil = await U.sibuk('Menggabungkan KTP menjadi satu PDF…', async () => {
      const L = await U.muatPdfLib(); const out = await L.PDFDocument.create(); const lama = await H.ktp(h.id);
      if (lama) { const src = await L.PDFDocument.load(await (await fetch(lama.data)).arrayBuffer()); (await out.copyPages(src, src.getPageIndices())).forEach((pg) => out.addPage(pg)); }
      const W = 595.28, T = 841.89, M = 40; let gambarDiHal = 0; let pg = null;
      for (const b of berkas) {
        if (b.type === 'application/pdf') { const src = await L.PDFDocument.load(await b.arrayBuffer(), { ignoreEncryption: true }); (await out.copyPages(src, src.getPageIndices())).forEach((x) => out.addPage(x)); gambarDiHal = 0; continue; }
        if (!/^image\//.test(b.type)) continue;
        const jpg = await U.gambarKecil(await bacaData(b), 1600, 0.85); const img = await out.embedJpg(jpg);
        if (!pg || gambarDiHal >= 2) { pg = out.addPage([W, T]); gambarDiHal = 0; }
        const kotakT = (T - 3 * M) / 2; const s = Math.min((W - 2 * M) / img.width, kotakT / img.height); const w = img.width * s, t = img.height * s;
        const y = gambarDiHal === 0 ? T - M - t : T - 2 * M - kotakT - t; pg.drawImage(img, { x: (W - w) / 2, y, width: w, height: t }); gambarDiHal++;
      }
      const bytes = await out.save(); const blob = new Blob([bytes], { type: 'application/pdf' });
      const rec = { id: h.id, nama: `KTP - ${h.judul || 'HKI'}.pdf`, ukuran: blob.size, halaman: out.getPageCount(), tanggal: PB.hariIni(), data: await bacaData(blob) };
      await Store.simpanItem('hki_ktp', rec); return rec;
    });
    if (hasil) { h._ada_ktp = true; U.toast(`KTP digabung: ${hasil.halaman} halaman. Tersimpan hanya di perangkat ini.`, 'ok'); U.renderTetap(); }
  };
  AKSI['hki-ktp-unduh'] = async () => { const h = hAktif(); const k = h && await H.ktp(h.id); if (!k) return; U.unduh(await (await fetch(k.data)).blob(), k.nama); };
  AKSI['hki-ktp-lihat'] = async () => { const h = hAktif(); const k = h && await H.ktp(h.id); if (!k) return; U.buka(await (await fetch(k.data)).blob()); };
  AKSI['hki-ktp-hapus'] = async () => { const h = hAktif(); if (!h || !U.konfirmasi('Hapus scan KTP dari perangkat ini? Tidak bisa dikembalikan (tidak ada di berkas cadangan).')) return; await Store.hapusItem('hki_ktp', h.id); h._ada_ktp = false; U.toast('Scan KTP dihapus dari perangkat ini.', 'ok'); U.renderTetap(); };

  // ---------------- impor dari Google Form (CSV) ----------------
  H.parseCsv = (teks) => {
    const baris = []; let r = [], sel = '', kutip = false; teks = String(teks || '').replace(/^﻿/, '');
    for (let i = 0; i < teks.length; i++) {
      const ch = teks[i];
      if (kutip) { if (ch === '"') { if (teks[i + 1] === '"') { sel += '"'; i++; } else kutip = false; } else sel += ch; continue; }
      if (ch === '"') kutip = true; else if (ch === ',' || ch === ';' && !teks.slice(0, 2000).includes(',')) { r.push(sel); sel = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && teks[i + 1] === '\n') i++; r.push(sel); baris.push(r); r = []; sel = ''; } else sel += ch;
    }
    if (sel || r.length) { r.push(sel); baris.push(r); }
    return baris.filter((x) => x.some((y) => String(y).trim()));
  };
  // judul kolom yang dikenali (huruf kecil); angka (1)/(2)/... di judul kolom menandai pencipta ke berapa
  const POLA = [
    ['pengusul.nama', /nama\s*pengusul|pengusul.*nama/], ['pengusul.hp', /(telp|hp|wa|whatsapp|telepon).*pengusul|pengusul.*(telp|hp|wa)/], ['pengusul.email', /email.*pengusul|pengusul.*email/],
    ['nik', /\bnik\b|nomor induk kependudukan/], ['email', /e-?mail|surel/], ['hp', /telp|telepon|\bhp\b|whatsapp|\bwa\b|ponsel/], ['jenis_kelamin', /jenis kelamin|gender/],
    ['kelurahan', /kelurahan|desa/], ['kecamatan', /kecamatan/], ['kota', /kota|kabupaten/], ['provinsi', /provinsi/], ['kode_pos', /kode\s*pos/],
    ['pemegang', /pemegang/], ['kewarganegaraan', /warga\s*negara|kewarganegaraan/],
    ['judul', /judul/], ['jenis', /jenis\s*ciptaan|jenis\s*karya/], ['deskripsi', /deskripsi|sinopsis|abstrak|uraian/], ['tanggal_terbit', /tanggal|tgl/], ['tautan', /tautan|link|url/],
    ['alamat', /alamat/], ['nama', /nama/]
  ];
  const UMUM = ['judul', 'jenis', 'deskripsi', 'tanggal_terbit', 'tautan'];
  H.petaKolom = (kepala) => kepala.map((k0) => {
    const k = String(k0).toLowerCase(); if (/cap waktu|timestamp/.test(k)) return null;
    if (/(pertama|diumumkan|terbit)/.test(k) && /kota/.test(k)) return { f: 'kota_terbit' };
    if (/(pertama|diumumkan|terbit)/.test(k) && /(tanggal|tgl)/.test(k)) return { f: 'tanggal_terbit' };
    const m = k.match(/\(\s*(\d)\s*\)|pencipta\s*(?:ke[-\s]*)?(\d)|\b(\d)\s*$/); const ke = m ? +(m[1] || m[2] || m[3]) - 1 : 0;
    const p = POLA.find(([, re]) => re.test(k)); if (!p) return null;
    if (p[0].startsWith('pengusul.') || UMUM.includes(p[0])) return { f: p[0] };
    return { f: p[0], ke };
  });
  const tanggalIso = (t) => { t = String(t || '').trim(); let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return ''; };
  H.dariBarisCsv = (peta, r) => {
    const h = H.baru({ pencipta: [] });
    peta.forEach((p, i) => {
      if (!p) return; const v = String(r[i] == null ? '' : r[i]).trim(); if (!v) return;
      if (p.f.startsWith('pengusul.')) { h.pengusul[p.f.split('.')[1]] = v; return; }
      if (p.f === 'tanggal_terbit') { h.tanggal_terbit = tanggalIso(v) || h.tanggal_terbit; return; }
      if (p.f === 'kota_terbit' || UMUM.includes(p.f)) { h[p.f] = v; return; }
      while (h.pencipta.length <= p.ke) h.pencipta.push(penciptaKosong());
      const x = h.pencipta[p.ke];
      if (p.f === 'pemegang') x.pemegang = /^(tidak|no|bukan)/i.test(v) ? 'tidak' : 'ya';
      else if (p.f === 'jenis_kelamin') x.jenis_kelamin = /^p|wanita|perempuan/i.test(v) ? 'Perempuan' : /^l|pria|laki/i.test(v) ? 'Laki-laki' : v;
      else if (p.f === 'nik') x.nik = v.replace(/[^\d]/g, '');
      else x[p.f] = v;
    });
    h.pencipta = h.pencipta.filter((x) => x.nama); if (!h.pencipta.length) h.pencipta.push(penciptaKosong());
    if (!h.pengusul.nama && h.pencipta[0]) h.pengusul = { nama: h.pencipta[0].nama, hp: h.pencipta[0].hp, email: h.pencipta[0].email };
    return h;
  };
  UNGGAH['hki-csv'] = async (f) => {
    const teks = await f.text(); const b = H.parseCsv(teks); if (b.length < 2) { U.toast('Berkas CSV kosong atau tidak terbaca.', 'galat'); return; }
    const peta = H.petaKolom(b[0]); const calon = b.slice(1).map((r) => H.dariBarisCsv(peta, r)).filter((h) => h.judul || h.pencipta[0].nama);
    const dikenal = peta.filter(Boolean).length;
    S.tmp = S.tmp || {}; S.tmp.hki_csv = calon;
    U.modal('Impor dari Google Form', `<p class="kecil">${calon.length} jawaban ditemukan; ${dikenal} dari ${b[0].length} kolom dikenali. Centang yang ingin dibuat menjadi berkas HKI. Data bisa dirapikan setelah diimpor.</p>
      <form data-kirim="hki-csv-impor"><table class="tabel kecil"><tr><th></th><th>Judul ciptaan</th><th>Pencipta</th><th>Kurang</th></tr>${calon.map((h, i) => { const k = H.kurang(h); const sudah = (S.hki || []).some((x) => x.judul && x.judul === h.judul); return `<tr><td><input type="checkbox" name="i${i}" ${sudah ? '' : 'checked'}></td><td>${esc(h.judul || '(tanpa judul)')}${sudah ? ' <span class="kuning">(judul ini sudah ada)</span>' : ''}</td><td>${esc(h.pencipta.map((x) => x.nama).join(', '))}</td><td>${k.length ? esc(k.slice(0, 3).join('; ')) + (k.length > 3 ? ` +${k.length - 3}` : '') : '<span class="hijau">lengkap</span>'}</td></tr>`; }).join('')}</table>
      <div class="aksi"><button class="utama" type="submit">Impor yang dicentang</button></div></form>`, { lebar: true });
  };
  AKSI['hki-csv-impor'] = async (f) => {
    const d = U.dataForm(f); const calon = (S.tmp && S.tmp.hki_csv) || []; let n = 0;
    for (let i = 0; i < calon.length; i++) if (d['i' + i]) { S.hki.push(calon[i]); await simpan(calon[i], true); n++; }
    S.tmp.hki_csv = null; U.tutupModal(); U.toast(`${n} berkas HKI dibuat dari Google Form.`, 'ok'); U.ke('#/hki');
  };

  // ---------------- aksi data ----------------
  AKSI['hki-baru'] = async () => { const h = H.baru(); S.hki.push(h); await simpan(h, true); U.ke('#/hki/' + h.id); };
  AKSI['hki-dari-proyek'] = async (el) => {
    let id = el.dataset.proyek;
    if (!id) {
      const daftar = S.proyek.filter((p) => p.status !== 'arsip' || PB.sudahTerbit(p));
      U.modal('Buat berkas HKI dari buku', `<form data-kirim="hki-dari-proyek-pilih"><label>Buku<select name="proyek">${daftar.map((p) => `<option value="${p.id}">${esc(p.judul)}</option>`).join('')}</select></label><div class="aksi"><button class="utama" type="submit">Buat</button></div></form>`); return;
    }
    const ada = (S.hki || []).find((x) => x.proyek_id === id); if (ada && !U.konfirmasi(`Sudah ada berkas HKI untuk buku ini ("${ada.judul}"). Buat berkas baru lagi?`)) { U.ke('#/hki/' + ada.id); return; }
    const p = S.proyek.find((x) => x.id === id); const h = H.dariProyek(p); S.hki.push(h); await simpan(h, true); U.ke('#/hki/' + h.id);
  };
  AKSI['hki-dari-proyek-pilih'] = async (f) => { const d = U.dataForm(f); U.tutupModal(); await AKSI['hki-dari-proyek']({ dataset: { proyek: d.proyek } }); };
  AKSI['hki-pencipta-tambah'] = async () => { const h = hAktif(); h.pencipta.push(penciptaKosong()); await simpan(h, true); U.renderTetap(); };
  AKSI['hki-pencipta-hapus'] = async (el) => { const h = hAktif(); if (h.pencipta.length < 2 || !U.konfirmasi('Hapus pencipta ini dari berkas?')) return; h.pencipta.splice(+el.dataset.i, 1); await simpan(h, true); U.renderTetap(); };
  AKSI['hki-pencipta-ambil'] = async (el) => {
    const h = hAktif(); const x = h.pencipta[+el.dataset.i]; const o = U.kamus()[el.dataset.penulis || x.penulis_id]; if (!o) return;
    Object.assign(x, { nama: (o.nama_ktp || o.nama || '').trim(), nik: o.nik || x.nik, email: o.email || x.email, hp: o.wa || x.hp, alamat: o.alamat || x.alamat, penulis_id: o.id }); await simpan(h, true); U.renderTetap();
  };
  AKSI['hki-hapus'] = async () => {
    const h = hAktif(); if (!h || !U.konfirmasi(`Hapus berkas HKI "${h.judul || '(tanpa judul)'}" beserta scan KTP-nya di perangkat ini?`)) return;
    await Store.hapusItem('hki', h.id); try { await Store.hapusItem('hki_ktp', h.id); } catch (e) { /* abaikan */ } S.hki = S.hki.filter((x) => x.id !== h.id); U.ke('#/hki');
  };
  AKSI['hki-status'] = async (el) => {
    const h = hAktif(); const st = el.dataset.status; const kini = PB.hariIni();
    if (st === 'diajukan') { const k = H.kurang(h); if (k.length && !U.konfirmasi(`Data belum lengkap: ${k.slice(0, 5).join('; ')}${k.length > 5 ? '…' : ''}. Tetap tandai sudah diajukan?`)) return; h.diajukan = h.diajukan || kini; }
    if (st === 'tercatat') h.tercatat = h.tercatat || kini; if (st === 'sertifikat') h.sertifikat_dikirim = h.sertifikat_dikirim || kini;
    h.status = st; await simpan(h, true); U.renderTetap();
  };
  AKSI['hki-perbaikan'] = async (f) => { const d = U.dataForm(f); const h = hAktif(); h.perbaikan.push({ tanggal: d.tanggal || PB.hariIni(), catatan: (d.catatan || '').trim(), selesai: '' }); h.status = 'perbaikan'; await simpan(h, true); U.renderTetap(); };
  AKSI['hki-perbaikan-selesai'] = async (el) => { const h = hAktif(); h.perbaikan[+el.dataset.i].selesai = PB.hariIni(); if (!h.perbaikan.some((x) => !x.selesai)) h.status = 'diajukan'; await simpan(h, true); U.renderTetap(); };
  AKSI['hki-perbaikan-hapus'] = async (el) => { const h = hAktif(); h.perbaikan.splice(+el.dataset.i, 1); await simpan(h, true); U.renderTetap(); };

  // ---------------- halaman ----------------
  const ikat = (h, jalur) => `hki:${h.id}:${jalur}`;
  const panelStatus = (h) => {
    const urut = H.STATUS.map((x) => x.id); const ke = urut.indexOf(h.status); const b = H.batasPerbaikan(h); const sisa = b ? PB.selisihHari(PB.hariIni(), b) : null;
    return `<div class="panel sorot"><h2>Status</h2><div class="baris" style="flex-wrap:wrap;gap:6px">${H.STATUS.map((x, i) => `<button class="kecil${x.id === h.status ? ' utama' : ''}" data-aksi="hki-status" data-status="${x.id}">${i < ke ? '✓ ' : ''}${esc(x.nama)}</button>`).join('')}</div>
      ${h.status === 'perbaikan' && b ? `<div class="info ${sisa < 0 ? 'merah' : sisa <= 2 ? 'kuning' : ''}">Perbaikan ditunggu DJKI paling lambat ${PB.tanggalID(b)} (${H.BATAS_PERBAIKAN_HARI} hari sejak notifikasi${sisa >= 0 ? `, sisa ${sisa} hari` : `, lewat ${-sisa} hari`}).</div>` : ''}
      <div class="grid3">${U.f.tanggal('Tanggal diajukan', ikat(h, 'diajukan'), h.diajukan)}${U.f.teks('Nomor permohonan', ikat(h, 'nomor_permohonan'), h.nomor_permohonan)}${U.f.tanggal('Tanggal tercatat', ikat(h, 'tercatat'), h.tercatat)}</div>
      <div class="grid3">${U.f.teks('Nomor pencatatan', ikat(h, 'nomor_pencatatan'), h.nomor_pencatatan)}${U.f.tanggal('Surat pencatatan dikirim ke pencipta', ikat(h, 'sertifikat_dikirim'), h.sertifikat_dikirim)}<div></div></div>
      <h3>Notifikasi perbaikan dari DJKI</h3><table class="tabel kecil"><tr><th>Tanggal</th><th>Isi</th><th>Batas</th><th></th></tr>${(h.perbaikan || []).map((r, i) => `<tr><td>${PB.tanggalID(r.tanggal)}</td><td>${esc(r.catatan)}</td><td>${r.selesai ? `<span class="hijau">selesai ${PB.tanggalID(r.selesai)}</span>` : PB.tanggalID(PB.tambahHari(r.tanggal, H.BATAS_PERBAIKAN_HARI))}</td><td>${r.selesai ? '' : `<button class="kecil" data-aksi="hki-perbaikan-selesai" data-i="${i}">Sudah diperbaiki</button>`} <button class="kecil bahaya" data-aksi="hki-perbaikan-hapus" data-i="${i}">Hapus</button></td></tr>`).join('') || '<tr><td colspan="4" class="kosong">Belum ada.</td></tr>'}</table>
      <form data-kirim="hki-perbaikan" class="baris"><input type="date" name="tanggal" value="${PB.hariIni()}" style="max-width:160px"><input name="catatan" placeholder="Isi notifikasi perbaikan" required><button class="kecil" type="submit">Catat</button></form></div>`;
  };
  const panelPencipta = (h) => {
    const kamus = U.kamus(); const opsiPenulis = S.penulis.slice().sort((a, b) => (a.nama || '').localeCompare(b.nama || ''));
    return `<div class="panel"><h2>Pencipta</h2><p class="kecil">Nama, NIK, dan alamat harus sama persis dengan KTP. Data ini tercetak di surat pencatatan ciptaan.</p>
      ${h.pencipta.map((x, i) => `<div class="panel" style="background:#f7f5ef"><div class="baris" style="align-items:center"><b style="flex:1">Pencipta ${i + 1}${x.penulis_id && kamus[x.penulis_id] ? ` <span class="kecil">(data penulis: ${esc(kamus[x.penulis_id].nama)})</span>` : ''}</b>
        <select class="kecil" onchange="this.nextElementSibling.dataset.penulis=this.value" style="max-width:200px"><option value="">Ambil dari data penulis…</option>${opsiPenulis.map((o) => `<option value="${o.id}"${o.id === x.penulis_id ? ' selected' : ''}>${esc(o.nama)}</option>`).join('')}</select><button class="kecil" data-aksi="hki-pencipta-ambil" data-i="${i}" data-penulis="${esc(x.penulis_id || '')}">Ambil</button>
        ${h.pencipta.length > 1 ? `<button class="kecil bahaya" data-aksi="hki-pencipta-hapus" data-i="${i}">Hapus</button>` : ''}</div>
        <div class="grid3">${U.f.teks('Nama lengkap (sesuai KTP)', ikat(h, `pencipta.${i}.nama`), x.nama)}${U.f.teks('NIK', ikat(h, `pencipta.${i}.nik`), x.nik, { render: true, ket: x.nik && !/^\d{16}$/.test(String(x.nik)) ? '<span class="merah">harus 16 angka</span>' : '' })}${U.f.pilih('Jenis kelamin', ikat(h, `pencipta.${i}.jenis_kelamin`), x.jenis_kelamin, [{ v: '', t: 'Pilih' }, { v: 'Laki-laki', t: 'Laki-laki' }, { v: 'Perempuan', t: 'Perempuan' }], { render: false })}</div>
        <div class="grid3">${U.f.teks('Email', ikat(h, `pencipta.${i}.email`), x.email)}${U.f.teks('No. telepon/HP', ikat(h, `pencipta.${i}.hp`), x.hp)}${U.f.pilih('Termasuk pemegang hak cipta?', ikat(h, `pencipta.${i}.pemegang`), x.pemegang || 'ya', [{ v: 'ya', t: 'Ya' }, { v: 'tidak', t: 'Tidak' }])}</div>
        ${U.f.teks('Alamat (jalan, nomor, RT/RW)', ikat(h, `pencipta.${i}.alamat`), x.alamat)}
        <div class="grid3">${U.f.teks('Kelurahan/desa', ikat(h, `pencipta.${i}.kelurahan`), x.kelurahan)}${U.f.teks('Kecamatan', ikat(h, `pencipta.${i}.kecamatan`), x.kecamatan)}${U.f.teks('Kota/kabupaten', ikat(h, `pencipta.${i}.kota`), x.kota)}</div>
        <div class="grid3">${U.f.teks('Provinsi', ikat(h, `pencipta.${i}.provinsi`), x.provinsi)}${U.f.teks('Kode pos', ikat(h, `pencipta.${i}.kode_pos`), x.kode_pos)}${U.f.teks('Kewarganegaraan', ikat(h, `pencipta.${i}.kewarganegaraan`), x.kewarganegaraan)}</div></div>`).join('')}
      <div class="aksi"><button class="kecil" data-aksi="hki-pencipta-tambah">+ Tambah pencipta</button></div>
      <details${h.pemegang_lain && h.pemegang_lain.pakai ? ' open' : ''}><summary class="kecil">Pemegang hak cipta bukan pencipta (misalnya lembaga)</summary>
        ${U.f.cek('Pakai pemegang hak cipta lain', ikat(h, 'pemegang_lain.pakai'), h.pemegang_lain.pakai, { render: true, ket: 'Untuk buku terbitan penerbit, biarkan kosong: penulis tetap pemegang hak cipta.' })}
        ${h.pemegang_lain.pakai ? `<div class="grid2">${U.f.teks('Nama', ikat(h, 'pemegang_lain.nama'), h.pemegang_lain.nama)}${U.f.teks('Alamat', ikat(h, 'pemegang_lain.alamat'), h.pemegang_lain.alamat)}</div><div class="grid3">${U.f.teks('Kota/kabupaten', ikat(h, 'pemegang_lain.kota'), h.pemegang_lain.kota)}${U.f.teks('Provinsi', ikat(h, 'pemegang_lain.provinsi'), h.pemegang_lain.provinsi)}${U.f.teks('Kode pos', ikat(h, 'pemegang_lain.kode_pos'), h.pemegang_lain.kode_pos)}</div>` : ''}</details></div>`;
  };
  const halDetail = async (h) => {
    const ktp = await H.ktp(h.id); h._ada_ktp = !!ktp; const kurang = H.kurang(h); const p = h.proyek_id ? S.proyek.find((x) => x.id === h.proyek_id) : null;
    return `<div class="baris" style="align-items:center"><a href="#/hki" class="kecil">← Semua berkas HKI</a></div>
      <div class="baris" style="align-items:center"><h1 style="flex:1">${esc(h.judul || '(tanpa judul)')}</h1><span class="lencana">${esc(H.namaStatus(h.status))}</span><button class="kecil bahaya" data-aksi="hki-hapus">Hapus berkas</button></div>
      ${p ? `<p class="kecil">Dari buku <a href="#/proyek/${p.id}/isbn">${esc(p.judul)}</a>.</p>` : ''}
      ${lagu(h) ? '<div class="info kuning">Lagu dan musik tidak termasuk pencatatan gratis. Periksa tarif DJKI sebelum mengajukan.</div>' : ''}
      ${kurang.length ? `<div class="info kuning">Belum lengkap (${kurang.length}): ${esc(kurang.slice(0, 8).join('; '))}${kurang.length > 8 ? '…' : ''}.</div>` : '<div class="info hijau">Data lengkap untuk diajukan.</div>'}
      <div class="grid2"><div>
        <div class="panel"><h2>Ciptaan</h2>${U.f.teks('Judul ciptaan', ikat(h, 'judul'), h.judul, { render: true })}
          <label>Jenis ciptaan<input list="hki-jenis" data-ikat="${ikat(h, 'jenis')}" data-render="1" value="${esc(h.jenis || '')}"></label><datalist id="hki-jenis">${H.JENIS.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
          <div class="grid2">${U.f.teks('Kota pertama kali diumumkan', ikat(h, 'kota_terbit'), h.kota_terbit)}${U.f.tanggal('Tanggal pertama kali diumumkan', ikat(h, 'tanggal_terbit'), h.tanggal_terbit)}</div>
          ${U.f.area('Deskripsi/sinopsis/abstrak', ikat(h, 'deskripsi'), h.deskripsi, { baris: 5 })}${U.f.teks('Tautan (bila ada)', ikat(h, 'tautan'), h.tautan)}
          <h3>Pengusul (kontak)</h3><div class="grid3">${U.f.teks('Nama', ikat(h, 'pengusul.nama'), h.pengusul.nama)}${U.f.teks('No. HP', ikat(h, 'pengusul.hp'), h.pengusul.hp)}${U.f.teks('Email', ikat(h, 'pengusul.email'), h.pengusul.email)}</div>
          ${U.f.area('Catatan internal', ikat(h, 'catatan'), h.catatan, { baris: 2 })}</div>
        ${panelPencipta(h)}</div>
      <div>${panelStatus(h)}
        <div class="panel"><h2>Berkas</h2>${U.f.cek('Pakai tanda tangan dan stempel digital penerbit', 'tmp:pakai_ttd', !(S.tmp && S.tmp.pakai_ttd === false))}
          <table class="tabel kecil"><tr><th>Berkas</th><th>Unduh</th></tr>
          <tr><td><b>1. Formulir data</b> (isian lengkap untuk arsip dan pengisian di portal DJKI)</td><td>${tombolDok('formulir', '', '', { pratinjau: false })}</td></tr>
          <tr><td><b>2. Scan KTP</b> semua penandatangan surat pernyataan (minimal satu), digabung menjadi satu PDF.<br><span class="kecil">Hanya tersimpan di perangkat ini: tidak ikut cadangan, GitHub, atau website.</span>
            ${ktp ? `<br><span class="hijau">✓ ${ktp.halaman} halaman · ${(ktp.ukuran / 1048576).toFixed(2).replace('.', ',')} MB · ${PB.tanggalID(ktp.tanggal)}</span>` : ''}</td>
            <td><label class="kecil">Tambah foto/PDF KTP<input type="file" accept="image/*,application/pdf" multiple data-unggah="hki-ktp"></label>${ktp ? `<br><button class="kecil" data-aksi="hki-ktp-lihat">Lihat</button><button class="kecil" data-aksi="hki-ktp-unduh">Unduh</button><button class="kecil bahaya" data-aksi="hki-ktp-hapus">Hapus KTP</button>` : ''}</td></tr>
          <tr><td><b>3. Surat pernyataan pemegang hak cipta</b>, ditandatangani semua pemegang di atas meterai. Bubuhkan e-meterai paling akhir, setelah PDF tidak diubah lagi.</td><td>${tombolDok('pernyataan', '')}</td></tr>
          ${h.pencipta.map((x, i) => `<tr><td>Surat persetujuan pengurusan dari ${esc(x.nama || 'pencipta ' + (i + 1))} <span class="kecil">(arsip penerbit; pencipta tetap pemegang hak cipta)</span></td><td>${tombolDok('persetujuan', '', ` data-i="${i}"`)}</td></tr>`).join('')}</table>
          ${h.status === 'sertifikat' && ktp ? '<div class="info kuning">Surat pencatatan sudah dikirim. Scan KTP sebaiknya dihapus dari perangkat ini bila tidak diperlukan lagi.</div>' : ''}
          <p class="kecil">Ajukan di portal e-Hak Cipta DJKI dari akun penerbit. Pencatatan gratis sejak 30 November 2026, kecuali lagu dan musik.</p></div></div></div>`;
  };
  HAL.hki = async (rute) => {
    S.hki = S.hki || []; await tandaiKtp();
    if (rute.id) { const h = hAktif(); if (h) return halDetail(h); }
    const urut = S.hki.slice().sort((a, b) => (b.diubah || b.dibuat || '').localeCompare(a.diubah || a.dibuat || ''));
    const peng = H.pengingat();
    return `<div class="baris" style="align-items:center"><h1 style="flex:1">HKI (pencatatan hak cipta)</h1><button class="utama" data-aksi="hki-dari-proyek">+ Dari buku</button><button data-aksi="hki-baru">+ Karya lain</button></div>
      <p class="kecil">Untuk buku terbitan sendiri maupun karya lain (kecuali lagu dan musik). Penerbit mengurus dari akun penerbit; penulis tetap tercatat sebagai pencipta dan pemegang hak cipta.</p>
      ${peng.length ? `<div class="panel">${peng.map((x) => `<div class="info ${x.sisa < 0 ? 'merah' : 'kuning'}"><a href="${x.ke}">${esc(x.teks)}</a></div>`).join('')}</div>` : ''}
      <div class="panel"><table class="tabel"><tr><th>Judul ciptaan</th><th>Jenis</th><th>Pencipta</th><th>Status</th><th>KTP</th></tr>${urut.map((h) => `<tr><td><a href="#/hki/${h.id}"><b>${esc(h.judul || '(tanpa judul)')}</b></a>${h.proyek_id ? ' <span class="kecil">buku</span>' : ''}</td><td>${esc(h.jenis || '')}</td><td>${esc(h.pencipta.map((x) => x.nama).filter(Boolean).join(', '))}</td><td>${esc(H.namaStatus(h.status))}${h.nomor_pencatatan ? `<br><span class="kecil">${esc(h.nomor_pencatatan)}</span>` : ''}</td><td>${h._ada_ktp ? '✓' : '<span class="redup">-</span>'}</td></tr>`).join('') || '<tr><td colspan="5" class="kosong">Belum ada berkas HKI.</td></tr>'}</table></div>
      <div class="panel"><h2>Kumpulkan data dari pencipta</h2>
        <p class="kecil">Cara 1: buat Google Form dengan pertanyaan berjudul seperti di bawah, lalu unduh jawabannya sebagai CSV (Google Sheets → File → Download → CSV) dan impor di sini. Untuk lebih dari satu pencipta, tambahkan nomor di judul pertanyaan, misalnya "Nama pencipta (2)", "NIK (2)".</p>
        <p class="kecil"><code>Nama pengusul · HP pengusul · Email pengusul · Nama pencipta (1) · NIK (1) · Email (1) · No HP (1) · Alamat (1) · Jenis kelamin (1) · Kelurahan (1) · Kecamatan (1) · Kota/Kabupaten (1) · Provinsi (1) · Kode pos (1) · Pemegang hak cipta (1) · Jenis ciptaan · Judul ciptaan · Kota pertama kali diumumkan · Tanggal pertama kali diumumkan · Deskripsi · Tautan</code></p>
        <div class="aksi"><label class="tombol kecil">⬆ Impor CSV Google Form<input type="file" accept=".csv,text/csv" data-unggah="hki-csv" style="display:none"></label></div>
        <p class="kecil">Cara 2: kirim formulir Word kosong, pencipta mengisi lalu mengirim balik. Data dari Word diketik ulang di berkas HKI.</p>
        <div class="aksi">${tombolDok('formulirKosong', 'Formulir data kosong:', '', { pratinjau: false })}</div></div>`;
  };

  // pengikatan data-ikat "hki:<id>:<jalur>" (lihat ui.js targetIkat)
  H.target = (id) => { const h = (S.hki || []).find((x) => x.id === id); return h ? { obj: h, simpan: () => simpan(h) } : null; };
})(window);
