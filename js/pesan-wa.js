/* ==========================================================================
   PUBLISHER STUDIO MRK: PESAN WHATSAPP (WhatsApp Business)
   1. Pesan per tahap, terisi otomatis dari data proyek (nama, judul, paket,
      nominal invoice, rekening PT, tenggat). Tombol Salin dan Buka di WhatsApp.
   2. Paket pengaturan WhatsApp Business (sekali pasang): pesan salam, pesan di
      luar jam kerja, balasan cepat (/layanan, /form, /rekening, ...), label.
   Redaksi ISBN aman: tidak menjanjikan ISBN pasti terbit dan tidak menjual ISBN
   sebagai produk (keputusan ada pada Perpusnas).
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const S = root.PBS; const U = root.PBU; const AKSI = root.PBAksi; const BS = root.PBBisnis;
  const W = {}; const esc = U.esc; const rp = PB.rupiah;

  const sapaan = (p, o) => (p && p.lini === 'novel' ? 'Kak' : 'Bapak/Ibu') + (o ? ' ' + (o.nama || '').split(' ')[0] : '');
  const rekening = (pr) => { const r = pr.rekening || {}; return r.nomor ? `${r.bank || 'Bank'} ${r.nomor} a.n. ${r.atas_nama || pr.nama_pt || ''}` : '(rekening PT belum diisi di Pengaturan → Profil)'; };
  const penerima = (p) => { const k = U.kamus(); const r = PB.penulisProyek(p, k); return PB.bookChapter(p) ? (r.editor[0] || r.penulis[0]) : (r.penulis[0] || r.editor[0]); };
  const invProyek = (p) => S.keu.filter((x) => x.jenis === 'invoice' && x.proyek_id === p.id && !x.batal && x.jenis_dok !== 'penawaran');
  const urlLayanan = (pr) => (PB.urlDasar(pr) ? PB.urlDasar(pr) + 'layanan/' : '');
  // /template: tautan template dari Pengaturan (Google Drive per jenis) atau halaman Untuk Penulis; sebut Penyesuaian Naskah bila layanannya tampil
  const teksTemplate = (pr, web) => {
    const dr = (S.set.web && S.set.web.template_drive) || {}; const nama = { akademik: 'Buku akademik', book_chapter: 'Book chapter', novel: 'Novel' };
    const drive = Object.keys(nama).filter((k) => /^https:\/\//.test(dr[k] || '')).map((k) => `• ${nama[k]}: ${dr[k]}`);
    const hal = PB.urlDasar(pr) ? PB.urlDasar(pr) + 'untuk-penulis/' : '';
    const L = root.PBLayanan; const pn = L && L.tambahanTemplate ? L.tambahanTemplate(S.set) : null;
    return `Template naskah ${pr.merek} bisa diunduh di sini:\n${drive.length ? drive.join('\n') : hal ? `• Halaman Untuk Penulis: ${hal}` : '[tautan template]'}\n\nTulis naskah langsung di template: judul bab memakai Style Heading 1, subbab Heading 2, keterangan tabel/gambar memakai Caption. Huruf, margin, dan spasi tidak perlu diatur karena kami tata ulang saat layout.\n\nHarga paket berlaku untuk naskah yang disiapkan dengan template.${pn && pn.aktif ? ` Naskah di luar template dikenai biaya tambahan ${pn.nama} ${PB.rupiah(pn.harga)}.` : ''}`;
  };
  const KEPUTUSAN = { terima: 'diterima untuk diterbitkan', revisi_kecil: 'diterima dengan revisi kecil', revisi_besar: 'perlu revisi besar sebelum diputuskan', tolak: 'belum dapat kami terima' };

  // kode → { nama, tahap, buat(p, o) → teks }
  W.PESAN = {
    sapa: { nama: 'Sapaan & rincian layanan', tahap: 'masuk', buat: (p, o, c) => `Halo ${sapaan(p, o)}, terima kasih sudah menghubungi ${c.pr.merek}.\n\nKami penerbit buku digital (e-book) untuk lini akademik dan novel. Rincian paket dan harga bisa dilihat di:\n${urlLayanan(c.pr) || c.web}\n\n${c.pr.form_naskah ? `Bila sudah siap, kirim naskah lewat formulir berikut:\n${c.pr.form_naskah}\n\n` : ''}Silakan tanya apa saja, kami bantu.` },
    form: { nama: 'Tautan formulir kirim naskah', tahap: 'masuk', buat: (p, o, c) => `${sapaan(p, o)}, silakan isi formulir kirim naskah berikut (lengkap dengan berkas .docx):\n${c.pr.form_naskah || '(tautan formulir belum diisi di Website → Formulir)'}\n\nSetelah formulir masuk, kami konfirmasi lewat WhatsApp ini.` },
    diterima: { nama: 'Naskah diterima', tahap: 'masuk', buat: (p, o, c) => `${sapaan(p, o)}, naskah "${p.judul}" sudah kami terima pada ${PB.tanggalID((p.masuk && p.masuk.tanggal) || PB.hariIni())}.\n\nLangkah berikutnya: penilaian kelayakan oleh tim ${c.pr.merek}. Hasilnya kami kabarkan lewat WhatsApp ini.${c.layanan ? `\n\nLayanan yang dipilih: ${c.layanan.nama}${p.layanan.promo ? ` (${p.layanan.promo_nama}, hemat ${p.layanan.promo_persen}%)` : ''}.` : ''}` },
    penilaian: { nama: 'Hasil penilaian', tahap: 'penilaian', buat: (p, o, c) => `${sapaan(p, o)}, berikut hasil penilaian naskah "${p.judul}": ${KEPUTUSAN[p.penilaian.keputusan] || '(keputusan belum diisi)'}.${p.penilaian.catatan ? `\n\nCatatan tim:\n${p.penilaian.catatan}` : ''}${['terima', 'revisi_kecil'].includes(p.penilaian.keputusan) ? '\n\nNaskah masuk ke tahap penyuntingan dan tata letak.' + (['kurasi', 'gratis'].includes(p.keu && p.keu.model) ? ' Tidak ada biaya penerbitan untuk naskah ini.' : ' Pembayaran dilakukan setelah tata letak selesai, sesuai invoice yang kami kirimkan.') : ''}` },
    revisi: { nama: 'Catatan revisi', tahap: 'penyuntingan', buat: (p, o, c) => { const r = (p.revisi || [])[(p.revisi || []).length - 1]; return `${sapaan(p, o)}, berikut catatan revisi${r ? ` putaran ${r.ke || p.revisi.length}` : ''} untuk naskah "${p.judul}":\n\n${(r && r.catatan_editor) || '(isi catatan revisi di tab Editorial)'}\n\nMohon kirim naskah revisi dalam format .docx. Terima kasih.`; } },
    draf: { nama: 'Kirim draf ber-watermark untuk diperiksa', tahap: 'layout', buat: (p, o, c) => { const k = U.kamus(); const r = PB.penulisProyek(p, k); const nama = (PB.bookChapter(p) ? r.editor.concat(r.penulis) : r.penulis.concat(r.editor)).map(PB.namaLengkap).filter(Boolean);
      return `${sapaan(p, o)}, terlampir draf tata letak "${p.judul}" untuk ${p.lini === 'novel' ? 'Kakak' : 'Bapak/Ibu'} periksa. Draf ini bertanda "DRAF" di setiap halaman dan belum untuk disebarkan.\n\nMohon dicek:\n• nama penulis, gelar, dan urutannya${nama.length ? ` (saat ini tertulis: ${nama.join('; ')})` : ''}\n• judul${p.subjudul ? ', anak judul' : ''}${p.seri ? ', dan seri' : ''}\n• isi tiap bab, tabel, gambar, dan soal sudah lengkap dan tidak ada yang terpotong\n\nBila ada yang perlu diubah, cukup tulis nomor halaman dan perbaikannya di sini. Bila sudah sesuai, mohon balas "Draf sudah sesuai".`; } },
    invoice: { nama: 'Kirim invoice', tahap: 'layout', buat: (p, o, c) => { const inv = c.inv; const BS = root.PBBisnis; const gratis = (inv && BS && BS.gratis(inv)) || (!inv && p.keu && p.keu.model === 'gratis');
      if (gratis) return `${sapaan(p, o)}, tata letak naskah "${p.judul}" sudah selesai${p.layout && p.layout.halaman_total ? ` (${p.layout.halaman_total} halaman)` : ''}. Layanan penerbitan untuk buku ini kami berikan *gratis*, jadi tidak ada pembayaran yang perlu dilakukan.${inv ? `\n\nSebagai catatan, invoice ${inv.nomor} kami lampirkan dengan nilai layanan ${rp(inv.baris.reduce((a, b) => a + b.qty * b.harga, 0))} yang dibebaskan 100% (total Rp0).` : ''}\n\nLangkah berikutnya: pemeriksaan PDF akhir dan penandatanganan Perjanjian dan Persetujuan Penerbitan.`;
      if (!inv) return `${sapaan(p, o)}, tata letak naskah "${p.judul}" sudah selesai. Invoice segera kami kirimkan.`; return `${sapaan(p, o)}, tata letak naskah "${p.judul}" sudah selesai${p.layout && p.layout.halaman_total ? ` (${p.layout.halaman_total} halaman)` : ''}. Berikut tagihannya:\n\nNomor invoice: ${inv.nomor}\n${inv.baris.map((b) => `• ${b.nama}${b.qty > 1 ? ` × ${b.qty}` : ''}: ${rp(b.qty * b.harga)}`).join('\n')}${inv.diskon ? `\n• ${inv.diskon_label || 'Potongan'}: -${rp(inv.diskon)}` : ''}\n*Total: ${rp(inv.total)}*\n\nPembayaran ke rekening ${rekening(c.pr)}, paling lambat ${PB.tanggalID(inv.jatuh_tempo)}. Setelah transfer, mohon kirim bukti pembayaran di sini. Invoice PDF kami lampirkan.`; } },
    bayar: { nama: 'Pembayaran diterima', tahap: 'persetujuan', buat: (p, o, c) => { const by = c.bayar; return `${sapaan(p, o)}, pembayaran${by ? ` sebesar ${rp(by.jumlah)} pada ${PB.tanggalID(by.tanggal)}` : ''} untuk "${p.judul}" sudah kami terima. Terima kasih.${by && by.nomor ? `\n\nKuitansi nomor ${by.nomor} kami lampirkan.` : ''}\n\nLangkah berikutnya: persetujuan akhir PDF dan berkas administrasi penerbitan.`; } },
    persetujuan: { nama: 'Minta persetujuan PDF akhir', tahap: 'persetujuan', buat: (p, o, c) => `${sapaan(p, o)}, terlampir PDF akhir "${p.judul}" (isi, sampul, dan halaman hak cipta).\n\nMohon diperiksa terutama:\n• penulisan nama, gelar, dan afiliasi\n• judul dan anak judul\n• urutan penulis\n\nSetelah disetujui, data judul dan nama penulis dikunci dan tidak bisa diubah lagi. Mohon balas "SETUJU" bila sudah sesuai, atau kirim koreksinya.\n\nTerlampir juga dokumen *Perjanjian dan Persetujuan Penerbitan*${PB.bookChapter(p) ? ' untuk bab Anda' : ''}. Dokumen ini menggabungkan perjanjian dan persetujuan akhir, jadi cukup ditandatangani sekali. Bila sudah sesuai, mohon tanda tangani lalu kirim kembali PDF atau fotonya di sini.${(PB.bookChapter(p) || ((p.penulis || []).length > 1)) ? ' Setiap penulis boleh menandatangani salinan PDF yang sama secara terpisah.' : ''}` },
    spkk: { nama: 'Kirim SPKK untuk ditandatangani', tahap: 'isbn', buat: (p, o, c) => `${sapaan(p, o)}, terlampir Surat Pernyataan Keaslian Karya untuk "${p.judul}". Mohon:\n\n1. Periksa nama sesuai KTP, NIK, alamat, dan nomor HP.\n2. Tanda tangani di kolom ${PB.bookChapter(p) ? 'Editor' : 'Penulis'}: cetak lalu tanda tangan basah dan pindai/foto dengan jelas (rata, tidak miring, seluruh halaman terlihat), atau tempel tanda tangan sebagai gambar biasa di aplikasi PDF.\n3. *Jangan* memakai tanda tangan elektronik bersertifikat (mis. Privy), dan *jangan* membubuhkan meterai/e-meterai. E-meterai dibubuhkan oleh penerbit pada berkas final.\n4. Kolom penerbit memang dibiarkan kosong; kami isi setelah surat dari ${sapaan(p, null)} kembali.\n\nKirim hasilnya (PDF atau foto) di sini. Terima kasih.` },
    isbn_diajukan: { nama: 'ISBN sedang diajukan', tahap: 'isbn', buat: (p, o, c) => `${sapaan(p, o)}, berkas pengajuan ISBN untuk "${p.judul}" sudah kami kirim ke Perpustakaan Nasional RI${p.isbn.diajukan ? ` pada ${PB.tanggalID(p.isbn.diajukan)}` : ''}.\n\nSaat ini berkas sedang diverifikasi oleh Perpusnas. Keputusan dan waktunya ada pada Perpusnas; kami kabarkan begitu ada hasil atau bila Perpusnas meminta perbaikan.` },
    isbn_terbit: { nama: 'ISBN terbit', tahap: 'isbn', buat: (p, o, c) => `${sapaan(p, o)}, kabar baik: ISBN untuk "${p.judul}" sudah diterbitkan Perpusnas${p.isbn.nomor ? `: *${p.isbn.nomor}*` : ''}.\n\nKami siapkan berkas final dengan ISBN dan barcode, lalu buku diterbitkan dalam waktu dekat. Tautan pembelian kami kirim setelah tayang.` },
    terbit: { nama: 'Buku terbit + tautan beli', tahap: 'terbit', buat: (p, o, c) => `${sapaan(p, o)}, "${p.judul}" ${PB.sudahTerbit(p) || !p.metadata.tanggal_terbit ? `resmi terbit${p.metadata.tanggal_terbit ? ` pada ${PB.tanggalID(p.metadata.tanggal_terbit)}` : ''}` : `dijadwalkan terbit pada ${PB.tanggalID(p.metadata.tanggal_terbit)}`}. 🎉\n\nHalaman buku: ${PB.urlBuku(p, c.pr) || '-'}${p.metadata.url_gplay ? `\nGoogle Play Books: ${p.metadata.url_gplay}` : ''}${PB.platformJual(p).map((x) => `\n${x.nama}: ${x.url}`).join('')}\n\nSilakan bagikan ke kolega dan pembaca. Terima kasih sudah menerbitkan bersama ${c.pr.merek}.` },
    sertifikat: { nama: 'Sertifikat & surat keterangan', tahap: 'pascaterbit', buat: (p, o, c) => `${sapaan(p, o)}, terlampir sertifikat penulis dan surat keterangan ${PB.sudahTerbit(p) ? 'terbit' : 'penerimaan naskah'} untuk "${p.judul}"${p.isbn.nomor ? ` (ISBN ${p.isbn.nomor})` : ''}.${p.lini !== 'novel' ? '\n\nUntuk klaim di SINTA, pastikan judul dan nama penulis sama persis dengan data di Perpusnas.' : ''}\n\nTerima kasih atas kepercayaannya.` }
  };
  W.namaPesan = (kode) => (W.PESAN[kode] || { nama: kode }).nama;
  W.ctx = (p, opsi) => {
    opsi = opsi || {}; const pr = S.set.profil; const inv = opsi.inv || invProyek(p).slice(-1)[0] || null;
    const bayar = S.keu.filter((x) => x.jenis === 'bayar' && invProyek(p).some((i) => i.id === x.invoice_id)).slice(-1)[0] || null;
    const layanan = BS.layananProyek(p, S.set); return { pr, inv, bayar, layanan, web: PB.urlDasar(pr) || pr.website || '' };
  };
  W.teks = (kode, p, opsi) => { const d = W.PESAN[kode]; if (!d) return ''; const k = U.kamus(); const o = (opsi && opsi.penulis_id && k[opsi.penulis_id]) || penerima(p); return d.buat(p, o, W.ctx(p, opsi)); };
  W.tujuan = (p, opsi) => { const k = U.kamus(); const o = (opsi && opsi.penulis_id && k[opsi.penulis_id]) || penerima(p); return o ? o.wa : ''; };

  // modal satu pesan (dibuka dari panel tahap / tab Ringkasan)
  AKSI['wa-pesan'] = (el) => {
    const p = S.pk; if (!p) return; const kode = el.dataset.kode; const invs = kode === 'invoice' ? invProyek(p) : []; const pilih = el.dataset.inv ? invs.find((x) => x.id === el.dataset.inv) : invs.slice(-1)[0];
    const opsi = pilih ? { inv: pilih, penulis_id: pilih.penulis_id } : {}; const t = W.teks(kode, p, opsi); const no = W.tujuan(p, opsi);
    S.tmp = S.tmp || {}; S.tmp.wa_teks = t; S.tmp.wa_no = no;
    U.modal('Pesan WhatsApp: ' + W.namaPesan(kode), `${invs.length > 1 ? `<div class="baris kecil" style="flex-wrap:wrap;gap:4px">Invoice: ${invs.map((x) => `<button class="kecil${pilih && x.id === pilih.id ? ' utama' : ''}" data-aksi="wa-pesan" data-kode="invoice" data-inv="${x.id}">${esc(x.nomor)}</button>`).join('')}</div>` : ''}
      <textarea id="wa-teks" rows="14" style="width:100%">${esc(t)}</textarea>
      <p class="kecil">${no ? `Dikirim ke ${esc(no)}.` : '<span class="kuning">Nomor WhatsApp penulis belum diisi; pesan tetap bisa disalin.</span>'} Teks bisa diubah sebelum dikirim.</p>
      <div class="aksi"><button class="utama" data-aksi="wa-salin">Salin</button>${no ? '<button class="emas" data-aksi="wa-buka">Buka di WhatsApp</button>' : ''}</div>`, { lebar: true });
  };
  const teksKini = () => { const el = document.getElementById('wa-teks'); return el ? el.value : (S.tmp && S.tmp.wa_teks) || ''; };
  AKSI['wa-salin'] = () => U.salinTeks(teksKini());
  AKSI['wa-buka'] = () => { const u = PB.waLink(S.tmp && S.tmp.wa_no, teksKini()); if (u) window.open(u, '_blank', 'noopener'); };
  AKSI['wa-salin-teks'] = (el) => U.salinTeks(el.closest('.wa-item').querySelector('textarea').value);

  // panel di tab Ringkasan: pesan tahap sekarang di atas, sisanya terlipat
  W.panelProyek = (p) => {
    const t = PB.tahapAktif(p); const kode = Object.keys(W.PESAN); const kini = kode.filter((k) => t && W.PESAN[k].tahap === t.id); const lain = kode.filter((k) => !kini.includes(k));
    const tombol = (k) => `<button class="kecil${kini.includes(k) ? ' emas' : ''}" data-aksi="wa-pesan" data-kode="${k}">${esc(W.PESAN[k].nama)}</button>`;
    return `<div class="panel"><h2>Pesan WhatsApp untuk penulis</h2><p class="kecil">Terisi otomatis dari data proyek. Tahap sekarang: <b>${t ? esc(t.nama) : 'selesai'}</b>.</p>
      <div class="baris" style="flex-wrap:wrap;gap:4px">${kini.map(tombol).join('') || '<span class="kecil redup">Tidak ada pesan khusus untuk tahap ini.</span>'}</div>
      <details><summary class="kecil">Pesan tahap lain</summary><div class="baris" style="flex-wrap:wrap;gap:4px;margin-top:6px">${lain.map(tombol).join('')}</div></details></div>`;
  };

  // ---------------- paket pengaturan WhatsApp Business ----------------
  W.paketBisnis = () => {
    const pr = S.set.profil; const web = PB.urlDasar(pr) || pr.website || ''; const ly = urlLayanan(pr);
    const balasan = [
      ['/layanan', `Rincian paket dan harga ${pr.merek} ada di: ${ly || web}\nSemua paket untuk buku digital (e-book). Silakan tanya bila ada yang ingin dikonsultasikan.`],
      ['/form', `Silakan kirim naskah lewat formulir berikut (lengkap dengan berkas .docx): ${pr.form_naskah || '[tautan formulir]'}\nSetelah formulir masuk, kami konfirmasi lewat WhatsApp ini.`],
      ['/rekening', `Pembayaran ke rekening ${rekening(pr)}. Pembayaran dilakukan sesuai invoice setelah tata letak selesai. Mohon kirim bukti transfer di sini.`],
      ['/status', 'Terima kasih sudah menunggu. Mohon kirim judul naskah dan nama penulis (sesuai formulir) agar kami bisa cek prosesnya. Kami kabarkan hari ini.'],
      ['/naskah', 'Ketentuan naskah: format .docx, memakai template penerbit (bisa diunduh di halaman Untuk Penulis), tabel dan gambar memakai keterangan, daftar pustaka lengkap.'],
      ['/isbn', `${pr.nama_pt || pr.merek} terdaftar dan tervalidasi sebagai penerbit dalam sistem ISBN Perpustakaan Nasional RI. Pengajuan ISBN dilakukan per judul setelah naskah siap terbit; keputusan dan waktunya ada pada Perpusnas.`],
      ['/terimakasih', `Terima kasih sudah menerbitkan bersama ${pr.merek}. Kami senang bisa membantu.`],
      ['/template', teksTemplate(pr, web)],
      ['/alur', `Alur penerbitan di ${pr.merek}:\n1. Kirim naskah${pr.form_naskah ? ` lewat formulir: ${pr.form_naskah}` : ' lewat formulir di website kami'}.\n2. Naskah kami periksa, lalu perjanjian penerbitan ditandatangani.\n3. Penyuntingan dan revisi bersama Anda.\n4. Tata letak isi dan desain sampul, lalu Anda setujui versi akhirnya.\n5. Untuk buku ber-ISBN, ISBN diajukan per judul ke Perpustakaan Nasional RI. Jadwal dan keputusannya ada pada Perpusnas.\n6. Buku terbit di Google Play Books dan punya halaman sendiri di ${web || 'website kami'}.\nRincian paket: ${ly || web || '[tautan website]'}`],
      ['/dataspkk', `Selamat, naskah Anda kami terima untuk diterbitkan oleh ${pr.merek}. 🎉\n\nUntuk Surat Pernyataan Keaslian Karya (SPKK) yang menjadi lampiran pengajuan ISBN ke Perpustakaan Nasional RI, mohon kirim:\n1. NIK (sesuai KTP)\n2. Alamat lengkap sesuai KTP\n3. Nomor HP yang aktif\n\nData ini hanya dipakai untuk SPKK dan pengajuan ISBN. Draf SPKK kami kirimkan untuk Anda cek sebelum ditandatangani.`, 'kirim hanya ke penanda tangan SPKK (book chapter dan antologi: editor), setelah naskah diterima'],
      ['/bayar', `Cara pembayaran di ${pr.merek}:\n• Invoice kami kirim lewat WhatsApp ini, sesuai paket yang Anda pilih dan jumlah halaman final setelah tata letak.\n• Pembayaran ke rekening ${rekening(pr)}, sesuai nominal di invoice.\n• Kirim bukti transfer di sini; kuitansi kami kirimkan setelah pembayaran kami terima.\nPembayaran hanya melalui rekening atas nama perusahaan di atas.`]
    ];
    return {
      salam: `Halo, terima kasih sudah menghubungi ${pr.merek}${pr.nama_pt ? ` (${pr.nama_pt})` : ''}, penerbit buku digital lini akademik dan novel. 📚\n\nPaket & harga: ${ly || web || '[tautan website]'}${pr.form_naskah ? `\nKirim naskah: ${pr.form_naskah}` : ''}\n\nAtau ceritakan naskah Anda (judul, jenis buku, perkiraan jumlah halaman), kami balas secepatnya.`,
      luar: `Terima kasih sudah menghubungi ${pr.merek}. Saat ini di luar jam layanan (Senin–Jumat, 08.00–17.00 ${pr.zona_waktu || 'WITA'}). Pesan Anda kami balas pada jam kerja berikutnya. Paket & harga: ${ly || web || '[tautan website]'}${pr.form_naskah ? `\nKirim naskah: ${pr.form_naskah}` : ''}`,
      balasan,
      label: ['Calon penulis', 'Naskah masuk', 'Penilaian', 'Menunggu bayar', 'Diproses', 'Terbit', 'Pelanggan lama']
    };
  };
  W.halamanBisnis = () => {
    const k = W.paketBisnis(); const kotak = (judul, teks, ket) => `<div class="wa-item panel" style="background:#f7f5ef"><b>${esc(judul)}</b>${ket ? ` <span class="kecil">${esc(ket)}</span>` : ''}<textarea rows="${Math.min(8, teks.split('\n').length + 2)}" style="width:100%;margin-top:6px">${esc(teks)}</textarea><button class="kecil" data-aksi="wa-salin-teks">Salin</button></div>`;
    return `<p class="kecil">Salin sekali ke aplikasi WhatsApp Business: <b>Alat bisnis</b> → Pesan salam / Pesan di luar jam kerja / Balasan cepat / Label. Teks terisi dari Profil penerbit; perbarui bila profil berubah.</p>
      <p class="kecil"><b>Penting:</b> pintasan balasan cepat (mis. /layanan) hanya bekerja bila <b>Anda (admin)</b> yang mengetiknya di kolom chat WhatsApp Business: ketik garis miring, pilih balasannya, lalu kirim. Calon penulis tidak bisa memakai pintasan; bila mereka mengetik /layanan, tidak ada yang terjadi. Karena itu pesan salam dan pesan di luar jam kerja langsung memuat tautan.</p>
      <div class="grid2">${kotak('Pesan salam', k.salam, 'dikirim otomatis saat pelanggan pertama kali menghubungi')}${kotak('Pesan di luar jam kerja', k.luar, 'atur jam layanan di WhatsApp Business')}</div>
      <h3>Balasan cepat</h3><div class="grid2">${k.balasan.map(([pintas, t, ket]) => kotak(pintas, t, ket || 'pintasan, diketik admin')).join('')}</div>
      <h3>Label percakapan</h3><p>${k.label.map((x) => `<span class="badge">${esc(x)}</span>`).join(' ')}</p><p class="kecil">Pindahkan label sesuai tahap: Calon penulis → Naskah masuk → Penilaian → Menunggu bayar → Diproses → Terbit.</p>`;
  };
  root.PBPesanWa = W;
})(window);
