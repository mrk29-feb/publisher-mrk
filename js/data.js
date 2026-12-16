/* ==========================================================================
   PUBLISHER STUDIO MRK: DATA BAWAAN
   Semua angka dan teks di sini hanya nilai awal. Harga, lini, pajak, teks
   perjanjian, dan checklist bisa diubah dari dashboard (menu Pengaturan).
   ========================================================================== */
(function (root) {
  'use strict';
  const D = {};
  D.VERSI = '1.21.0';

  // ------------------------------------------------------------------
  // Alur kerja satu buku. Tidak ada tahap yang mengunci tahap lain:
  // setiap tahap bisa dikerjakan, dilewati, atau dibuka ulang kapan saja.
  // ------------------------------------------------------------------
  D.TAHAPAN = [
    { id: 'masuk', nama: 'Naskah masuk', ringkas: 'Unggah .docx penulis atau ZIP Novela Studio, isi data buku dan penulis.' },
    { id: 'template', nama: 'Cek template', ringkas: 'Pastikan naskah memakai Style Word: Judul Bab, Subbab, Keterangan, dsb.' },
    { id: 'penilaian', nama: 'Penilaian kelayakan', ringkas: 'Lembar penilaian dan keputusan diterima, revisi, atau ditolak.' },
    { id: 'penyuntingan', nama: 'Penyuntingan isi', ringkas: 'Telaah reviewer/editor, catatan revisi, unggah naskah revisi.' },
    { id: 'proofreading', nama: 'Bahasa & proofreading', ringkas: 'Pemeriksaan otomatis ejaan, konsistensi, sitasi, rujukan tabel/gambar.' },
    { id: 'layout', nama: 'Layout', ringkas: 'Pratinjau PDF sesuai lini, hitung halaman inti, EPUB untuk novel.' },
    { id: 'sampul', nama: 'Sampul', ringkas: 'Prompt artwork, unggah gambar, tipografi lini, sampul belakang.' },
    { id: 'persetujuan', nama: 'Persetujuan penulis', ringkas: 'Kirim PDF akhir, catat persetujuan, kebijakan dicentang.' },
    { id: 'isbn', nama: 'Pengajuan ISBN', ringkas: 'Paket berkas ISBN, catat ISBN/KDT yang terbit. Opsional untuk novel.' },
    { id: 'terbit', nama: 'Terbit', ringkas: 'File final, metadata Google Play, paket website, promosi.' },
    { id: 'pascaterbit', nama: 'Pascaterbit', ringkas: 'Serah simpan, HKI (opsional), surat keterangan, SINTA.' }
  ];
  D.STATUS_TAHAP = { belum: 'Belum', proses: 'Dikerjakan', selesai: 'Selesai', lewati: 'Dilewati' };
  D.STATUS_PROYEK = { aktif: 'Aktif', ditunda: 'Ditunda', ditolak: 'Ditolak', terbit: 'Terbit', arsip: 'Arsip' };

  // ------------------------------------------------------------------
  // Lini penerbitan. Ukuran dalam milimeter; margin [kiri, atas, kanan, bawah].
  // ------------------------------------------------------------------
  D.LINI_BAWAAN = [
    {
      id: 'akademik', nama: 'Akademik', label_sampul: 'Akademika', aktif: true,
      ukuran: { nama: 'UNESCO 15,5 × 23 cm', lebar_mm: 155, tinggi_mm: 230 },
      margin_mm: [22, 22, 20, 22],
      font_isi: 'SourceSerif', ukuran_isi: 10, spasi: 1.35, font_judul: 'SourceSans',
      penomoran_judul: true, daftar_tabel_gambar: true, isbn_wajib: true, epub: false,
      sampul: { gaya: 'pita', warna: '#1f3a5f', warna2: '#c8a24a', font_judul: 'Source Serif 4', font_teks: 'Source Sans 3' },
      jenis: ['buku_ajar', 'buku_referensi', 'monograf', 'book_chapter']
    },
    {
      id: 'novel', nama: 'Novel', label_sampul: 'Kisah', aktif: true,
      ukuran: { nama: 'A5 (14,8 × 21 cm)', lebar_mm: 148, tinggi_mm: 210 },
      margin_mm: [17, 20, 17, 20],
      font_isi: 'Lora', ukuran_isi: 10, spasi: 1.32, font_judul: 'DMSerif',
      penomoran_judul: false, daftar_tabel_gambar: false, isbn_wajib: false, epub: true,
      sampul: { gaya: 'ilustrasi', warna: '#2d3047', warna2: '#c8553d', font_judul: 'DM Serif Display', font_teks: 'Lora' },
      jenis: ['novel', 'antologi']
    }
  ];

  D.JENIS_BUKU = {
    buku_ajar: { nama: 'Buku Ajar', lini: 'akademik', min_halaman_inti: 0, ak: 'Sesuai juknis yang berlaku', bab_penulis: false },
    buku_referensi: { nama: 'Buku Referensi', lini: 'akademik', min_halaman_inti: 125, ak: '40 (AK Prestasi, maks. 1 per tahun)', bab_penulis: false },
    monograf: { nama: 'Monograf', lini: 'akademik', min_halaman_inti: 125, ak: '40 (AK Prestasi, maks. 1 per tahun)', bab_penulis: false },
    book_chapter: { nama: 'Book Chapter (Bunga Rampai)', lini: 'akademik', min_halaman_inti: 0, ak: '10 nasional (maks. 1 per tahun)', bab_penulis: true, min_bab: 5 },
    novel: { nama: 'Novel', lini: 'novel', min_halaman_inti: 0, ak: '', bab_penulis: false },
    // v1.19: antologi (kumpulan karya banyak penulis, lini fiksi). Satu naskah gabungan; SPKK dan kepengarangan surat ISBN memakai editor
    antologi: { nama: 'Antologi', lini: 'novel', min_halaman_inti: 0, ak: '', bab_penulis: false }
  };

  // ------------------------------------------------------------------
  // Daftar harga awal (Rupiah). Bisa diubah; invoice menyimpan harga saat dibuat.
  // ------------------------------------------------------------------
  D.HARGA_BAWAAN = [
    { id: 'paket_akademik', nama: 'Paket penerbitan buku akademik e-book (s.d. 200 halaman)', harga: 750000, satuan: 'judul', lini: 'akademik' },
    { id: 'tambahan_50_hal', nama: 'Tambahan per 50 halaman di atas 200', harga: 100000, satuan: '50 halaman', lini: 'akademik' },
    { id: 'book_chapter_bab', nama: 'Book chapter, per bab', harga: 300000, satuan: 'bab', lini: 'akademik' },
    { id: 'novel_berbayar', nama: 'Paket novel e-book (berbayar)', harga: 450000, satuan: 'judul', lini: 'novel' },
    { id: 'isbn_novel', nama: 'Administrasi penerbitan novel (jalur Perpusnas)', harga: 100000, satuan: 'judul', lini: 'novel' },
    { id: 'hki', nama: 'Pengurusan pencatatan hak cipta (HKI)', harga: 200000, satuan: 'judul', lini: '' },
    { id: 'ekspres', nama: 'Proses ekspres', harga: 250000, satuan: 'judul', lini: '' },
    { id: 'emeterai', nama: 'Pembubuhan e-meterai (surat pernyataan, perjanjian)', harga: 10000, satuan: 'dokumen', lini: '' }
  ];
  // Nama lama yang otomatis diganti saat dashboard dibuka (kata yang terkesan menjual ISBN)
  D.NAMA_HARGA_LAMA = { paket_akademik: 'Paket buku akademik e-book ber-ISBN (s.d. 200 halaman)', isbn_novel: 'Tambahan ISBN untuk novel' };
  D.ROYALTI_BAWAAN = { berbayar_persen: 35, kurasi_persen: 50 };

  D.KATEGORI_BIAYA = [
    { id: 'domain', nama: 'Domain & hosting' }, { id: 'reviewer', nama: 'Honor reviewer' }, { id: 'editor', nama: 'Honor editor/penyunting' },
    { id: 'promosi', nama: 'Iklan & promosi' }, { id: 'pnbp', nama: 'PNBP (HKI, merek, AHU)' }, { id: 'langganan', nama: 'Alat & langganan' },
    { id: 'atk', nama: 'ATK, materai, cetak' }, { id: 'bank', nama: 'Biaya bank & transfer' }, { id: 'pajak', nama: 'Pajak & retribusi selain PPh' }, { id: 'lain', nama: 'Lain-lain' }
  ];
  D.JENIS_KAS_LAIN = [
    { id: 'modal', nama: 'Setoran modal', arah: 'masuk' }, { id: 'pendapatan_lain', nama: 'Pendapatan lain', arah: 'masuk' },
    { id: 'prive', nama: 'Pengambilan pemilik (prive/dividen)', arah: 'keluar' }, { id: 'setor_pph', nama: 'Setor PPh yang dipotong dari royalti', arah: 'keluar' }, { id: 'setor_pph_badan', nama: 'Setor PPh badan (angsuran/kurang bayar)', arah: 'keluar' }
  ];

  // Nilai pajak awal: semuanya bisa diubah di Pengaturan > Pajak.
  D.PAJAK_BAWAAN = {
    tarif_pph_badan: 22, fasilitas_31e: true, batas_31e_omzet: 50000000000, batas_31e_bagian: 4800000000,
    pph_royalti_op: 15, pph_royalti_badan: 15, batas_pkp: 4800000000,
    catatan: 'Tarif pemotongan royalti dan cara hitung PPh badan perlu ditinjau sesuai aturan terbaru sebelum dipakai untuk pelaporan.'
  };

  // ------------------------------------------------------------------
  // WEBSITE PENERBIT (statis). Semua teks bisa diubah di menu Website → Konten.
  // Aturan: website tidak mempromosikan jasa penerbitan yang menawarkan ISBN
  // (Peraturan Perpusnas 11/2025 Pasal 5). Harga jasa hanya tampil di laman
  // Layanan Penerbitan (D.LAYANAN_BAWAAN), tanpa menyebut ISBN.
  // ------------------------------------------------------------------
  D.WEB_BAWAAN = {
    tagline: 'Buku digital yang bermutu, dari kampus dan dari hati.',
    misi: 'Kami menerbitkan buku akademik dan novel dalam format digital, melalui proses editorial yang cermat, agar karya penulis mudah ditemukan dan dibaca.',
    tentang: 'Kami adalah penerbit buku digital yang berfokus pada dua lini: buku akademik (buku ajar, buku referensi, monograf, dan book chapter) serta novel. Setiap naskah melewati penilaian kelayakan, penyuntingan, dan pemeriksaan akhir sebelum terbit. Seluruh buku kami terbit dalam format digital (e-book) dan dijual melalui Google Play Books.',
    lini_akademik: 'Buku ajar, buku referensi, monograf, dan bunga rampai dari para dosen dan peneliti. Disusun rapi, mudah dikutip, dan terindeks mesin pencari ilmiah.',
    lini_novel: 'Cerita yang hangat, dekat, dan membekas. Novel pilihan yang ditulis dengan hati dan disunting dengan teliti.',
    langkah: ['Kirim naskah atau abstrak melalui formulir.', 'Tim redaksi menilai dan menelaah naskah.', 'Naskah disunting, ditata letak, dan terbit digital.'],
    skema: 'Kami membuka dua skema penerbitan. **Skema kurasi**: naskah terpilih diterbitkan tanpa biaya produksi, dengan bagi hasil royalti. **Skema kemitraan**: penulis berbagi biaya produksi dan memperoleh royalti dari setiap penjualan. Rincian skema kami kirimkan setelah naskah atau pertanyaan Anda kami terima.',
    standar: ['Naskah ditulis dengan template .docx penerbit (unduh di halaman ini).', 'Naskah asli, belum pernah diterbitkan dalam bentuk buku, dan bebas plagiarisme.', 'Gambar, tabel, dan kutipan dari pihak lain bersumber jelas atau sudah berizin.', 'Penggunaan kecerdasan buatan (AI) dalam penyusunan naskah dinyatakan secara jujur.', 'Buku akademik menyertakan daftar pustaka dengan gaya sitasi yang konsisten.'],
    kebijakan: `**Penilaian dan telaah.** Setiap naskah dinilai kelayakannya oleh redaksi. Naskah akademik ditelaah oleh penelaah yang memahami bidangnya. Keputusan dapat berupa diterima, diterima dengan revisi, atau ditolak.

**Keaslian dan plagiarisme.** Penulis menandatangani pernyataan keaslian karya. Naskah akademik diperiksa kemiripannya sebelum terbit. Naskah yang terbukti melanggar akan dihentikan prosesnya atau ditarik dari peredaran.

**Penggunaan AI.** Penggunaan kecerdasan buatan wajib dinyatakan oleh penulis. Kami tidak menerima naskah yang sebagian besar ditulis oleh AI atau oleh penulis bayangan.

**Hak cipta.** Hak cipta tetap milik penulis. Penerbit memperoleh hak menerbitkan dan menjual edisi elektronik sesuai perjanjian.

**Konflik kepentingan.** Bila penulis memiliki hubungan dengan pengelola penerbit, hal itu dinyatakan dan naskah tetap melalui proses penilaian yang sama.

**Koreksi dan penarikan.** Kesalahan yang ditemukan setelah terbit diperbaiki melalui edisi revisi. Buku dapat ditarik bila terbukti melanggar etika publikasi.`,
    faq: [
      ['Apakah buku diterbitkan dalam bentuk cetak?', 'Saat ini kami fokus pada buku digital (e-book) yang tersedia di Google Play Books.'],
      ['Berapa lama proses penerbitan?', 'Tergantung kesiapan naskah dan hasil telaah. Naskah yang rapi sesuai template umumnya lebih cepat.'],
      ['Apakah hak cipta tetap milik penulis?', 'Ya. Penerbit hanya memperoleh hak menerbitkan edisi elektronik sesuai perjanjian.'],
      ['Bagaimana dengan biaya penerbitan?', 'Ada skema kurasi dan skema kemitraan. Rincian kami kirimkan setelah naskah atau pertanyaan Anda kami terima.'],
      ['Bisakah buku saya dikutip dan ditemukan di Google Scholar?', 'Setiap buku memiliki halaman sendiri di website kami, dilengkapi metadata bibliografis yang dibaca Google Scholar dan cuplikan PDF, serta tombol salin sitasi. Kapan sebuah buku terindeks tetap ditentukan oleh Google, umumnya beberapa minggu setelah halaman buku tayang.']
    ],
    manfaat_akademik: ['Proses editorial dan telaah yang jelas', 'Halaman buku yang mudah dikutip dan ditemukan mesin pencari', 'Terbit digital di Google Play Books'],
    manfaat_novel: ['Penyuntingan yang teliti dan hangat', 'Sampul yang dirancang khusus', 'Terbit digital di Google Play Books'],
    template_drive: { akademik: '', book_chapter: '', novel: '', folder: '' },
    ambang_statistik: 10,
    instagram: ''
  };
  // ------------------------------------------------------------------
  // LAYANAN PENERBITAN (laman <website>/layanan/). Semua bisa diubah di
  // Website → Layanan Penerbitan. Larangan: jangan menyebut ISBN di laman ini,
  // di nama paket, atau di manfaatnya (Perpusnas 11/2025 Pasal 5 ayat 2 huruf a).
  // Placeholder: {website} {merek} {persen} {kuota} {sisa} {sampai}
  // ------------------------------------------------------------------
  D.LAYANAN_BAWAAN = {
    versi: 3, tampil: true,
    pengantar: 'Pilih paket yang sesuai dengan naskah Anda. Harga sudah pasti untuk batas halaman yang tertulis di setiap paket, dan biaya tambahan untuk naskah yang lebih tebal juga tertulis di kartunya.',
    langkah: ['Klik Hubungi Kami dan ceritakan naskah Anda.', 'Kami kirimkan rincian layanan dan perjanjian penerbitan.', 'Naskah diproses bersama Anda hingga terbit.'],
    catatan: 'Semua paket untuk buku digital (e-book). Perjanjian dan pembayaran dilakukan setelah konsultasi, tidak melalui website ini.',
    kelompok: [
      { id: 'terbit', nama: 'Paket Penerbitan', sub: '', ket: '' },
      { id: 'naskah', nama: 'Pengembangan Naskah', sub: 'Manuscript Development', ket: 'Untuk naskah yang belum siap terbit. Isi buku tetap karya Anda; kami membantu menyusun kerangka dan alurnya.' },
      { id: 'tambahan', nama: 'Layanan Tambahan', sub: 'Add-on', ket: 'Ditambahkan pada paket penerbitan bila diperlukan.' }
    ],
    promo: { aktif: true, nama: 'Program Perintis', persen: 30, sampai: '2027-01-31', kuota: 10, terpakai: 0, bulat: 1000, teks: 'Hemat {persen}% untuk {kuota} penulis pertama yang bergabung bersama {merek}.' },
    items: [
      { id: 'terbit_novel', kelompok: 'terbit', aktif: true, nama: 'Terbit Ebook Novel', lini: 'novel', harga: 349000, satuan: 'judul', unggulan: true, label: 'Rekomendasi', promo: true,
        hal_min: 49, hal_termasuk: 250, tambah_harga: 50000, tambah_blok: 50,
        ringkas: 'Novel Anda terbit sebagai e-book yang rapi, nyaman dibaca di ponsel, dan siap dipromosikan.',
        manfaat: ['Pemeriksaan ejaan dan tanda baca', 'Tata letak isi khas {merek} untuk PDF dan EPUB, lengkap dengan halaman hak cipta', 'Desain sampul depan', 'Terbit di Google Play Books dan punya halaman buku di {website}', 'Kartu promosi siap unggah untuk media sosial'],
        alur: ['Konsultasi dan kirim naskah lewat WhatsApp.', 'Perjanjian penerbitan.', 'Pemeriksaan naskah dan revisi bersama penulis.', 'Tata letak isi dan desain sampul, lalu persetujuan akhir.', 'Terbit di Google Play Books dan {website}.'] },
      { id: 'terbit_akademik', kelompok: 'terbit', aktif: true, nama: 'Terbit Ebook Akademik', lini: 'akademik', harga: 449000, satuan: 'judul', unggulan: false, label: '', promo: true,
        hal_min: 49, hal_termasuk: 200, tambah_harga: 75000, tambah_blok: 50,
        ringkas: 'Untuk buku ajar, buku referensi, dan monograf: rapi, mudah dikutip, dan mudah ditemukan mesin pencari ilmiah.',
        manfaat: ['Proofreading bahasa, kutipan, dan daftar pustaka', 'Tata letak akademik: daftar isi, tabel, gambar, dan daftar pustaka', 'Desain sampul depan', 'Terbit di Google Play Books dan punya halaman buku di {website}', 'Dapat ditemukan di Google Scholar melalui Google Books, dengan cara mengutip yang siap disalin'],
        alur: ['Konsultasi dan kirim naskah dalam template penerbit.', 'Penilaian kelayakan dan perjanjian penerbitan.', 'Proofreading dan revisi bersama penulis.', 'Tata letak, desain sampul, dan persetujuan akhir.', 'Terbit dan halaman buku tayang. Buku dapat ditemukan di Google Scholar melalui Google Books; waktunya ditentukan oleh Google.'] },
      { id: 'book_chapter', kelompok: 'terbit', aktif: true, nama: 'Book Chapter', lini: 'akademik', harga: 175000, satuan: 'bab', unggulan: false, label: '', promo: true, cfc: true,
        hal_maks: 20, per_buku: 10, harga_pertama: 225000, ket_pertama: 'Bab 1 (posisi penulis pertama di data buku)',
        ringkas: 'Tulis satu bab dalam buku kolaboratif bertema. Setiap buku memuat 10 bab yang bisa dipilih para penulis.',
        manfaat: ['Pilih satu bab yang masih tersedia', 'Penyuntingan dan tata letak seragam untuk seluruh buku', 'Nama penulis tercantum di bab dan daftar isi', 'Terbit di Google Play Books dan punya halaman buku di {website}', 'Tombol Kutip bab ini di halaman buku'],
        alur: ['Pilih tema buku dan bab yang masih tersedia.', 'Kirim abstrak, lalu naskah bab lengkap.', 'Penyuntingan dan revisi.', 'Tata letak buku utuh dan persetujuan akhir.', 'Terbit bersama seluruh penulis.'] },
      { id: 'rilis_novel', kelompok: 'terbit', aktif: true, nama: 'Rilis Digital Novel', lini: 'novel', harga: 199000, satuan: 'judul', unggulan: false, label: '', promo: true,
        hal_min: 49, hal_termasuk: 250, tambah_harga: 30000, tambah_blok: 50,
        ringkas: 'Jalur rilis yang ringkas untuk novel yang naskahnya sudah siap: ditata rapi dan langsung tersedia secara digital.',
        manfaat: ['Tata letak isi khas {merek} untuk PDF dan EPUB', 'Desain sampul depan', 'Terbit di Google Play Books', 'Halaman buku di {website}', 'Proses lebih singkat'],
        alur: ['Kirim naskah final lewat WhatsApp.', 'Tata letak isi dan desain sampul.', 'Persetujuan akhir penulis.', 'Rilis di Google Play Books dan {website}.'] },
      { id: 'antologi', kelompok: 'terbit', aktif: true, nama: 'Antologi', lini: 'novel', harga: 125000, satuan: 'karya', unggulan: false, label: '', promo: true,
        hal_maks: 10,
        ringkas: 'Buku bersama berisi cerpen atau puisi dari beberapa penulis dalam satu tema.',
        manfaat: ['Karya Anda terbit bersama penulis lain dalam satu buku bertema', 'Penyuntingan ejaan dan tanda baca', 'Tata letak isi dan desain sampul untuk seluruh buku', 'Nama penulis tercantum di karya dan daftar isi', 'Terbit di Google Play Books dan punya halaman buku di {website}'],
        alur: ['Tanyakan tema antologi yang sedang dibuka.', 'Kirim karya sesuai tema dan batas halaman.', 'Penyuntingan dan persetujuan penulis.', 'Tata letak buku utuh dan desain sampul.', 'Terbit bersama seluruh penulis.'] },
      { id: 'outline_buku', kelompok: 'naskah', aktif: true, nama: 'Pengembangan Outline Buku', lini: '', harga: 149000, satuan: 'judul', unggulan: false, label: '', promo: false,
        catatan_harga: 'Bila Anda lanjut ke Terbit Ebook Akademik dalam 3 bulan, biaya ini dipotong dari harga paketnya.',
        ringkas: 'Untuk Anda yang sudah punya ide buku tetapi belum punya kerangka. Kami bantu menyusun outline yang siap ditulis.',
        manfaat: ['Diskusi tujuan buku dan calon pembacanya', 'Kerangka bab dan subbab beserta pokok isinya', 'Saran urutan dan panjang tiap bab', 'Outline dibahas dan dirapikan bersama Anda', 'Isi buku tetap Anda tulis sendiri'],
        alur: ['Konsultasi ide dan tujuan buku lewat WhatsApp.', 'Kirim bahan awal: ide, daftar topik, atau tulisan yang sudah ada.', 'Kami susun outline bab dan subbab.', 'Outline dibahas dan dirapikan bersama Anda.', 'Anda mulai menulis. Bila lanjut ke Terbit Ebook Akademik dalam 3 bulan, biaya outline dipotong dari paket.'] },
      { id: 'naskah_materi', kelompok: 'naskah', aktif: true, nama: 'Naskah dari Materi Kuliah', lini: 'akademik', harga: 299000, satuan: 'judul', unggulan: false, label: '', promo: false,
        hal_termasuk: 200, kata_termasuk: 'materi hingga', bundel_harga: 699000, bundel_dengan: 'Terbit Ebook Akademik',
        ringkas: 'Untuk dosen yang ingin menjadikan bahan ajar (slide, modul, atau catatan kuliah) sebagai buku. Isinya tetap karya Anda; kami menata alurnya menjadi naskah buku.',
        manfaat: ['Pemetaan materi kuliah menjadi bab buku', 'Penyusunan urutan dan alur antarbab', 'Penyelarasan gaya bahasa dan format naskah', 'Catatan bagian yang perlu Anda lengkapi', 'Siap lanjut ke paket Terbit Ebook Akademik'],
        alur: ['Kirim materi kuliah (slide, modul, atau catatan) lewat WhatsApp.', 'Kami petakan materi menjadi rancangan bab.', 'Materi ditata menjadi naskah buku.', 'Anda melengkapi dan menyetujui naskah.', 'Naskah diserahkan kepada Anda, atau langsung lanjut ke Terbit Ebook Akademik.'] },
      // tambahan di atas harga paket untuk naskah yang tidak memakai template; bawaan tidak tampil, tidak ikut Program Perintis
      { id: 'penyesuaian_naskah', kelompok: 'tambahan', tambahan: true, aktif: false, nama: 'Penyesuaian Naskah', lini: '', harga: 250000, satuan: 'judul', unggulan: false, label: '', promo: false,
        catatan_harga: 'Ditambahkan pada harga paket untuk naskah yang tidak disiapkan dengan template {merek}.',
        ringkas: 'Untuk naskah yang sudah jadi tetapi belum memakai template {merek}. Kami menyesuaikan struktur dan format naskah agar siap ditata.',
        manfaat: ['Judul bab dan subbab disesuaikan dengan template', 'Keterangan tabel dan gambar dirapikan', 'Kotak teks dan format yang tidak terbaca dipindahkan ke teks biasa', 'Daftar isi dibuat ulang otomatis saat tata letak', 'Gratis bila naskah Anda sudah memakai template'],
        alur: ['Kirim naskah Anda apa adanya.', 'Kami periksa naskah dan sampaikan bila perlu penyesuaian.', 'Naskah disesuaikan dengan template, lalu Anda periksa hasilnya.', 'Proses penerbitan berlanjut sesuai paket yang dipilih.'] }
    ]
  };
  // Tema warna website (bisa diubah; ikuti logo bila sudah ada)
  D.FAQ_SCHOLAR_LAMA = 'Setiap buku memiliki halaman sendiri di website kami dengan data bibliografis lengkap, sehingga mudah ditemukan mesin pencari.';
  D.TENTANG_LAMA = 'Kami adalah penerbit buku digital yang berfokus pada dua lini: buku akademik (buku ajar, buku referensi, monograf, dan book chapter) serta novel. Setiap naskah melewati penilaian kelayakan, penyuntingan, dan pemeriksaan akhir sebelum terbit. Buku kami tersedia di Google Play Buku dan dapat ditemukan melalui mesin pencari.';
  D.TEMA_WEB = {
    klasik: { nama: 'Navy & emas', utama: '#1f3a5f', aksen: '#c8a24a', akademik: '#1f5f6b', novel: '#9b4a3a', latar: '#faf6ee', tinta: '#1d2230' },
    hutan: { nama: 'Hijau hutan & tembaga', utama: '#21433a', aksen: '#c27c3e', akademik: '#2d5f73', novel: '#8a3f52', latar: '#f8f5ee', tinta: '#1c2420' },
    senja: { nama: 'Plum & jingga senja', utama: '#3b2a4f', aksen: '#e08a3c', akademik: '#28536b', novel: '#a2453d', latar: '#fbf6f0', tinta: '#221d2b' }
  };
  // Label sudut kiri atas untuk materi promosi buku (warna pita; warna huruf dipilih otomatis agar terbaca)
  D.LABEL_PROMO = [
    { v: 'COMING SOON', warna: '#f2b134' }, { v: 'SEGERA TERBIT', warna: '#f2b134' }, { v: 'PRA-PESAN', warna: '#e0763a' },
    { v: 'BARU TERBIT', warna: '#1f7a52' }, { v: 'TERBIT', warna: '#1f7a52' }, { v: 'SUDAH TERBIT', warna: '#1f7a52' }, { v: 'BUKU BARU', warna: '#2565a8' },
    { v: 'DISKON', warna: '#c62828' }, { v: 'TERLARIS', warna: '#c8a24a' }, { v: 'REKOMENDASI', warna: '#6a3fb0' }, { v: 'GRATIS', warna: '#c2185b' }
  ];
  D.PROMO_UKURAN = { feed: { nama: 'Feed IG 4:5', w: 1080, h: 1350 }, story: { nama: 'Story IG / status WA 9:16', w: 1080, h: 1920 }, wa: { nama: 'Grup WA 1:1', w: 1080, h: 1080 } };

  // Hari libur nasional & cuti bersama (SKB 3 Menteri; 2027: SKB 15 September 2026). Bisa diubah di Pengaturan → Tenggat.
  D.LIBUR_BAWAAN = ['2026-12-24', '2026-12-25', '2027-01-01', '2027-01-05', '2027-02-05', '2027-02-06', '2027-03-08', '2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12', '2027-03-15', '2027-03-25', '2027-03-26', '2027-03-28', '2027-05-01', '2027-05-06', '2027-05-17', '2027-05-18', '2027-05-19', '2027-05-20', '2027-06-01', '2027-06-06', '2027-08-15', '2027-08-17', '2027-12-24', '2027-12-25', '2027-12-26'];
  D.TENGGAT = { terbit_setelah_isbn_hari_kerja: 10, serah_simpan_hari: 90, cadangan_hari: 7, libur: D.LIBUR_BAWAAN.slice() };

  // ------------------------------------------------------------------
  // Checklist kebijakan per lini (wajib dicentang sebelum ISBN; tidak memblokir alur)
  // ------------------------------------------------------------------
  D.CHECKLIST = {
    akademik: [
      { id: 'keaslian', teks: 'Surat pernyataan keaslian karya ditandatangani penulis (bermaterai).' },
      { id: 'tulis_sendiri', teks: 'Penulis menyatakan naskah ditulis sendiri, bukan oleh penulis bayangan (ghostwriter).' },
      { id: 'ai', teks: 'Pernyataan penggunaan AI dari penulis sudah diterima.' },
      { id: 'kemiripan', teks: 'Hasil cek kemiripan (Turnitin atau sejenisnya) sudah dicatat dan di bawah batas.' },
      { id: 'konflik', teks: 'Konflik kepentingan sudah dideklarasikan (termasuk bila penulis terkait dengan pemilik penerbit).' },
      { id: 'izin', teks: 'Gambar, tabel, dan kutipan panjang dari pihak lain sudah berizin atau bersumber jelas.' },
      { id: 'perjanjian', teks: 'Perjanjian dan Persetujuan Penerbitan sudah ditandatangani penerbit dan semua penulis.' }
    ],
    novel: [
      { id: 'keaslian', teks: 'Surat pernyataan keaslian karya ditandatangani penulis.' },
      { id: 'ai', teks: 'Pernyataan penggunaan AI dari penulis sudah diterima dan dicantumkan bila perlu.' },
      { id: 'konten', teks: 'Naskah sesuai batas konten penerbit (tanpa konten dewasa eksplisit).' },
      { id: 'izin', teks: 'Tidak ada lirik lagu, kutipan panjang, atau gambar pihak lain tanpa izin.' },
      { id: 'perjanjian', teks: 'Perjanjian dan Persetujuan Penerbitan sudah ditandatangani penerbit dan semua penulis.' }
    ]
  };

  // ------------------------------------------------------------------
  // Template perjanjian penerbitan (bisa diubah di Pengaturan > Teks dokumen)
  // Placeholder: {penerbit} {pt} {direktur} {alamat_penerbit} {penulis} {alamat_penulis}
  // {judul} {jenis} {masa} {royalti} {tanggal} {kota} {harga} {nomor}
  // ------------------------------------------------------------------
  D.PERJANJIAN = `PERJANJIAN PENERBITAN BUKU ELEKTRONIK
Nomor: {nomor}

Pada hari ini, {tanggal}, di {kota}, yang bertanda tangan di bawah ini:

1. {direktur}, Direktur {pt}, beralamat di {alamat_penerbit}, bertindak untuk dan atas nama penerbit {penerbit} (selanjutnya disebut PENERBIT); dan
2. {penulis}, beralamat di {alamat_penulis} (selanjutnya disebut PENULIS).

Kedua pihak sepakat mengadakan perjanjian penerbitan atas karya berjudul "{judul}" ({jenis}) dengan ketentuan berikut.

Pasal 1. Hak Cipta
Hak cipta atas karya tetap dimiliki PENULIS. Perjanjian ini hanya memberikan hak kepada PENERBIT sebagaimana diatur dalam Pasal 2.

Pasal 2. Hak yang Diberikan
PENULIS memberikan kepada PENERBIT hak eksklusif untuk menerbitkan, menyebarluaskan, dan menjual edisi elektronik karya yang diterbitkan PENERBIT dengan ISBN atas nama PENERBIT (bila ada), selama {masa} tahun sejak tanggal terbit. Masa ini diperpanjang otomatis dengan jangka waktu yang sama kecuali salah satu pihak memberitahukan secara tertulis paling lambat 30 hari sebelum berakhir. PENULIS tetap bebas menerbitkan edisi cetak di pihak lain dan menggunakan isi karya untuk karya baru.

Pasal 3. Biaya Penerbitan
PENULIS membayar biaya penerbitan sebesar {harga}. Biaya ini mencakup layanan yang tercantum dalam invoice.

Pasal 4. Royalti
PENERBIT membayar royalti kepada PENULIS sebesar {royalti}% dari pendapatan bersih yang benar-benar diterima PENERBIT dari penjualan edisi elektronik, setelah dikurangi potongan platform. Royalti dihitung dan dilaporkan per periode yang ditetapkan PENERBIT, dan dibayarkan setelah dipotong pajak sesuai ketentuan yang berlaku.

Pasal 5. Jaminan Penulis
PENULIS menjamin bahwa karya adalah asli, ditulis sendiri, tidak melanggar hak pihak lain, dan penggunaan kecerdasan buatan (AI) dalam penyusunannya telah dinyatakan secara jujur. Segala tuntutan pihak lain atas isi karya menjadi tanggung jawab PENULIS.

Pasal 6. Sampul dan Tata Letak
Desain sampul dan tata letak menjadi kewenangan PENERBIT.

Pasal 7. Pengakhiran
PENULIS dapat menarik karyanya setelah masa perjanjian berakhir, atau lebih awal dengan pemberitahuan tertulis 30 hari sebelumnya. Bila PENERBIT tidak membayar royalti yang telah jatuh tempo dalam 60 hari setelah ditegur secara tertulis, PENULIS berhak mengakhiri perjanjian ini.

Pasal 8. Penyelesaian Perselisihan
Perselisihan diselesaikan secara musyawarah. Bila tidak tercapai mufakat, kedua pihak memilih penyelesaian sesuai hukum yang berlaku di Republik Indonesia.

Perjanjian ini dibuat rangkap dua dan masing-masing pihak memperoleh satu salinan yang berkekuatan hukum sama.`;

  D.TEKS_POLA = {
    // centang di Google Form kirim naskah: persetujuan atas ketentuan umum sejak awal (perjanjian lengkap ditandatangani di akhir)
    centang_form: 'Saya menyetujui ketentuan penerbitan {penerbit}.',
    ketentuan_umum: `Ketentuan penerbitan {penerbit} (ringkas):
1. Hak cipta tetap milik penulis. Penerbit hanya memperoleh hak menerbitkan dan menjual edisi elektronik (e-book) selama {masa} tahun sejak terbit, diperpanjang otomatis kecuali salah satu pihak memberi tahu paling lambat 30 hari sebelumnya.
2. Penulis menjamin naskah asli, ditulis sendiri, tidak melanggar hak pihak lain, dan penggunaan AI dinyatakan dengan jujur.
3. Biaya penerbitan dan royalti mengikuti paket yang disepakati, sebagaimana tercantum dalam invoice dan perjanjian.
4. Naskah melalui penilaian, penyuntingan, dan pemeriksaan sebelum terbit. Penerbit dapat menolak naskah yang tidak layak.
5. Sebelum terbit, penulis memeriksa PDF akhir dan menandatangani satu dokumen: Perjanjian dan Persetujuan Penerbitan, yang memuat ketentuan lengkapnya.`,
    keaslian: `Yang bertanda tangan di bawah ini menyatakan bahwa karya berjudul "{judul}" adalah karya asli saya/kami, ditulis sendiri, belum pernah diterbitkan dalam bentuk buku oleh pihak lain, tidak mengandung plagiat, dan tidak melanggar hak cipta pihak mana pun. Penggunaan kecerdasan buatan (AI) dalam penyusunan karya ini: {ai}. Apabila di kemudian hari terbukti pernyataan ini tidak benar, saya/kami bersedia menanggung segala akibat hukum yang timbul dan membebaskan penerbit dari segala tuntutan.`,
    persetujuan: `Saya/kami telah memeriksa berkas akhir buku berjudul "{judul}" (isi, tata letak, sampul, dan data di halaman hak cipta) dan menyetujuinya untuk diajukan ISBN dan diterbitkan oleh {penerbit}.`,
    keterangan_terbit: `Dengan ini {penerbit} menerangkan bahwa naskah berikut telah diterima dan {status_terbit}:`,
    persetujuan_hki: `Dengan surat ini saya menyetujui dan memberi kewenangan kepada {penerbit} untuk mengurus permohonan pencatatan ciptaan berjudul "{judul}" ke Direktorat Jenderal Kekayaan Intelektual, Kementerian Hukum Republik Indonesia, melalui akun penerbit. Kewenangan ini meliputi mengisi formulir permohonan, mengunggah dokumen, menanggapi permintaan perbaikan, serta menerima surat pencatatan ciptaan untuk diteruskan kepada saya. Persetujuan ini tidak mengalihkan hak cipta: saya tetap tercatat sebagai pencipta dan pemegang hak cipta. Saya menyatakan data yang saya berikan benar, dan salinan KTP saya hanya dipakai untuk keperluan pencatatan ini.`,
    kuasa_hki: `Pemberi kuasa memberikan kuasa kepada penerima kuasa untuk mengajukan permohonan pencatatan ciptaan atas karya berjudul "{judul}" kepada Direktorat Jenderal Kekayaan Intelektual, termasuk mengisi formulir, mengunggah dokumen, dan menerima surat pencatatan ciptaan.`,
    pernyataan_hki: `Yang bertanda tangan di bawah ini menyatakan dengan sebenarnya bahwa ciptaan berjudul "{judul}" adalah asli ciptaan saya/kami, bukan merupakan ciptaan yang tidak dilindungi hak cipta, dan tidak sedang dalam sengketa. Apabila di kemudian hari terbukti tidak benar, saya/kami bersedia menerima pembatalan pencatatan dan bertanggung jawab atas segala akibatnya.`
  };

  // ------------------------------------------------------------------
  // Bank prompt sampul: motif konseptual per bidang/genre (artwork dibuat di Gemini)
  // ------------------------------------------------------------------
  D.BIDANG = [
    { id: 'ekonomi', nama: 'Ekonomi & manajemen', bisac: 'BUS000000', motif: ['arus garis yang bercabang seperti rantai pasok', 'jaringan simpul yang terhubung', 'peta abstrak dengan rute dagang', 'tangga data naik dalam bentuk geometris lembut', 'roda gigi organisasi yang saling mengunci'], palet: ['#1f3a5f', '#c8a24a', '#e9eef4', '#5b7fa6'] },
    { id: 'keuangan', nama: 'Akuntansi & keuangan', bisac: 'BUS001000', motif: ['grafik garis abstrak yang menyatu dengan cakrawala kota', 'lapisan kertas yang tersusun rapi seperti neraca', 'aliran koin dan garis yang dibuat sangat minimal', 'pola kisi seperti buku besar'], palet: ['#163a35', '#d4a84b', '#eef3f1', '#4d8b7f'] },
    { id: 'pendidikan', nama: 'Pendidikan', bisac: 'EDU000000', motif: ['buku terbuka yang memancarkan cahaya dan bentuk geometris', 'tangga dari tumpukan buku', 'pohon dengan daun berupa simbol pengetahuan', 'jendela kelas dengan cahaya pagi'], palet: ['#2c4a7a', '#f2a541', '#f4f1e8', '#7da0c4'] },
    { id: 'kesehatan', nama: 'Kesehatan', bisac: 'MED000000', motif: ['garis denyut yang menjadi lanskap', 'molekul dan sel dalam gaya ilustrasi ilmiah lembut', 'daun dan tetes air sebagai simbol pemulihan', 'tangan yang menangkup simbol hati secara abstrak'], palet: ['#0f5c63', '#e07a5f', '#f1f7f6', '#81b29a'] },
    { id: 'informatika', nama: 'Teknik & informatika', bisac: 'COM000000', motif: ['jalur sirkuit yang membentuk kontur peta', 'kisi isometrik dengan balok data', 'jaringan titik bercahaya di latar gelap', 'blok kode abstrak tanpa huruf yang terbaca'], palet: ['#14213d', '#00a6a6', '#e5e9f0', '#fca311'] },
    { id: 'hukum', nama: 'Hukum', bisac: 'LAW000000', motif: ['timbangan yang dibuat dari garis arsitektural', 'pilar gedung dengan bayangan panjang', 'lembaran dokumen bersegel abstrak'], palet: ['#3d2c2e', '#b08d57', '#f3efe8', '#7a5c58'] },
    { id: 'sosial', nama: 'Sosial & politik', bisac: 'SOC000000', motif: ['siluet kerumunan yang menjadi pola', 'peta kepulauan dengan garis penghubung', 'tangan-tangan yang membentuk lingkaran', 'jalan kota dari atas dengan pola manusia'], palet: ['#4a3f6b', '#e9b44c', '#f2eef7', '#9b8fc2'] },
    { id: 'lingkungan', nama: 'Pertanian & lingkungan', bisac: 'TEC003000', motif: ['sawah berundak dari udara dalam warna lembut', 'sungai besar yang membelah hutan', 'daun dengan urat seperti peta', 'lanskap pesisir dan mangrove'], palet: ['#2f5233', '#d9a441', '#eef4ea', '#7fa36b'] },
    { id: 'agama', nama: 'Agama & filsafat', bisac: 'REL000000', motif: ['cahaya yang masuk dari jendela lengkung', 'pola geometri ornamen yang tenang', 'jalan setapak menuju cakrawala terang'], palet: ['#1d3c34', '#c9a227', '#f6f2e7', '#5e8c7a'] },
    { id: 'bahasa', nama: 'Bahasa & sastra', bisac: 'LAN000000', motif: ['huruf-huruf abstrak yang menjadi burung', 'pena dan tinta yang menjadi aliran sungai', 'lembaran kertas yang terbang membentuk pola'], palet: ['#5a2a27', '#d4a373', '#faf3e8', '#a26769'] },
    { id: 'kaltim', nama: 'Kalimantan Timur & kawasan', bisac: 'POL000000', motif: ['Sungai Mahakam dari udara dengan garis penghubung kawasan', 'peta Borneo abstrak dengan rute laut', 'motif tenun yang menjadi pola jaringan'], palet: ['#12355b', '#d1a050', '#eef2f6', '#4f86a6'] },
    { id: 'umum', nama: 'Umum', bisac: 'NON000000', motif: ['komposisi geometris yang tenang', 'lanskap abstrak dengan cahaya lembut', 'pola garis yang mengalir'], palet: ['#2d3047', '#c8553d', '#f4f1ea', '#93a8ac'] }
  ];
  // Pustaka palet sampul (latar, aksen, terang, pendamping) untuk tombol "Palet lain" dan saran artwork
  // Kutipan UU 28/2014 untuk halaman setelah kolofon (teks undang-undang tidak dilindungi hak cipta, Pasal 42)
  D.KUTIPAN_UU = {
    judul: 'Undang-Undang Republik Indonesia Nomor 28 Tahun 2014 tentang Hak Cipta',
    bagian: [
      { judul: 'Pasal 4', butir: ['Hak Cipta sebagaimana dimaksud dalam Pasal 3 huruf a merupakan hak eksklusif yang terdiri atas hak moral dan hak ekonomi.'] },
      { judul: 'Pasal 9 ayat (2) dan (3)', butir: ['Setiap Orang yang melaksanakan hak ekonomi sebagaimana dimaksud pada ayat (1) wajib mendapatkan izin Pencipta atau Pemegang Hak Cipta.', 'Setiap Orang yang tanpa izin Pencipta atau Pemegang Hak Cipta dilarang melakukan Penggandaan dan/atau Penggunaan Secara Komersial Ciptaan.'] },
      { judul: 'Ketentuan Pidana, Pasal 113', butir: [
        'Setiap Orang yang dengan tanpa hak melakukan pelanggaran hak ekonomi sebagaimana dimaksud dalam Pasal 9 ayat (1) huruf i untuk Penggunaan Secara Komersial dipidana dengan pidana penjara paling lama 1 (satu) tahun dan/atau pidana denda paling banyak Rp100.000.000,00 (seratus juta rupiah).',
        'Setiap Orang yang dengan tanpa hak dan/atau tanpa izin Pencipta atau pemegang Hak Cipta melakukan pelanggaran hak ekonomi Pencipta sebagaimana dimaksud dalam Pasal 9 ayat (1) huruf c, huruf d, huruf f, dan/atau huruf h untuk Penggunaan Secara Komersial dipidana dengan pidana penjara paling lama 3 (tiga) tahun dan/atau pidana denda paling banyak Rp500.000.000,00 (lima ratus juta rupiah).',
        'Setiap Orang yang dengan tanpa hak dan/atau tanpa izin Pencipta atau pemegang Hak Cipta melakukan pelanggaran hak ekonomi Pencipta sebagaimana dimaksud dalam Pasal 9 ayat (1) huruf a, huruf b, huruf e, dan/atau huruf g untuk Penggunaan Secara Komersial dipidana dengan pidana penjara paling lama 4 (empat) tahun dan/atau pidana denda paling banyak Rp1.000.000.000,00 (satu miliar rupiah).',
        'Setiap Orang yang memenuhi unsur sebagaimana dimaksud pada ayat (3) yang dilakukan dalam bentuk pembajakan, dipidana dengan pidana penjara paling lama 10 (sepuluh) tahun dan/atau pidana denda paling banyak Rp4.000.000.000,00 (empat miliar rupiah).'] }
    ],
    catatan: 'Berdasarkan Putusan Mahkamah Konstitusi Nomor 28/PUU-XXIII/2025, frasa "huruf f" dalam Pasal 113 ayat (2) dimaknai: dalam penerapan sanksi pidana dilakukan dengan terlebih dahulu menerapkan prinsip restorative justice.'
  };
  D.PALET_SAMPUL = [
    { nama: 'Navy dan emas', palet: ['#1f3a5f', '#c8a24a', '#e9eef4', '#5b7fa6'] },
    { nama: 'Hijau tua dan tembaga', palet: ['#1e4034', '#c7834a', '#eef2ec', '#6f9a86'] },
    { nama: 'Marun dan krem', palet: ['#5c1f2b', '#e0b872', '#f7efe4', '#a65a64'] },
    { nama: 'Arang dan jingga', palet: ['#2b2d33', '#e07a3c', '#f2efea', '#8a8f99'] },
    { nama: 'Teal dan pasir', palet: ['#14535c', '#e3c08d', '#eef5f4', '#5fa0a5'] },
    { nama: 'Ungu tua dan emas muda', palet: ['#3b2f5c', '#e2b85c', '#f3f0f7', '#8a7fb0'] },
    { nama: 'Cokelat dan zaitun', palet: ['#4a3426', '#c2ab5a', '#f5efe6', '#8c6e55'] },
    { nama: 'Biru petrol dan koral', palet: ['#1c3d5a', '#e8735a', '#eef3f7', '#6d93b3'] },
    { nama: 'Hijau zamrud dan emas', palet: ['#0f4c3a', '#c9a227', '#f6f1e3', '#4f8f74'] },
    { nama: 'Krem dan bata', palet: ['#efe6d4', '#9c3d2e', '#2a2626', '#c9b28f'] },
    { nama: 'Terakota senja', suasana: 'Hangat', palet: ['#7a3423', '#f2b45c', '#fbf1e4', '#c46a45'] },
    { nama: 'Mustard dan cokelat', suasana: 'Hangat', palet: ['#3d2a1e', '#e0a92e', '#f7efdc', '#a9743a'] },
    { nama: 'Biru laut dan es', suasana: 'Sejuk', palet: ['#0f3550', '#7cc6d9', '#eef7fa', '#3c7d9b'] },
    { nama: 'Hutan pagi', suasana: 'Sejuk', palet: ['#18382f', '#9fd3b0', '#eef6f0', '#4f8b74'] },
    { nama: 'Lavender dan persik', suasana: 'Pastel', palet: ['#5b4b7a', '#f4b9a1', '#f7f2fb', '#b7a6d6'] },
    { nama: 'Mint dan salem', suasana: 'Pastel', palet: ['#2f5d57', '#f2a490', '#f1f8f5', '#9ccfc2'] },
    { nama: 'Hitam dan kuning lemon', suasana: 'Kontras tinggi', palet: ['#121212', '#f5d31d', '#f4f4f0', '#5c5c5c'] },
    { nama: 'Biru elektrik dan merah', suasana: 'Kontras tinggi', palet: ['#0b1f6b', '#ff4b3e', '#f2f4fb', '#4c6fff'] },
    { nama: 'Abu grafit', suasana: 'Monokrom', palet: ['#26282b', '#b9bcc2', '#f3f3f2', '#6d7178'] },
    { nama: 'Sepia', suasana: 'Monokrom', palet: ['#3b3128', '#c7a983', '#f6efe5', '#86705a'] }
  ];
  D.CAHAYA_ARTWORK = ['cahaya pagi lembut', 'cahaya keemasan sore (golden hour)', 'cahaya dramatis dengan bayangan tegas', 'cahaya datar merata (tanpa bayangan)', 'cahaya malam dengan sumber lampu hangat'];
  D.SUDUT_ARTWORK = ['tampak depan sejajar mata', 'dari atas (flat lay / bird\'s eye)', 'dari bawah (low angle, megah)', 'jarak dekat pada satu detail', 'lanskap luas dari kejauhan'];
  D.GENRE_NOVEL = [
    { id: 'romansa', nama: 'Romansa', bisac: 'FIC027000' }, { id: 'drama_keluarga', nama: 'Drama keluarga', bisac: 'FIC045000' },
    { id: 'misteri', nama: 'Misteri ringan', bisac: 'FIC022000' }, { id: 'religi', nama: 'Religi', bisac: 'FIC026000' },
    { id: 'komedi_romantis', nama: 'Komedi romantis', bisac: 'FIC027000' }, { id: 'fantasi', nama: 'Fantasi ringan', bisac: 'FIC009000' },
    { id: 'thriller', nama: 'Thriller psikologis ringan', bisac: 'FIC031000' }, { id: 'petualangan', nama: 'Petualangan', bisac: 'FIC002000' },
    { id: 'sejarah', nama: 'Romansa sejarah', bisac: 'FIC014000' }, { id: 'awal_dewasa', nama: 'Awal dewasa', bisac: 'FIC043000' }, { id: 'umum', nama: 'Fiksi umum', bisac: 'FIC000000' }
  ];
  D.GAYA_ARTWORK = ['ilustrasi editorial datar dengan tekstur kertas halus', 'cat air lembut', 'gouache dengan bidang warna tegas', 'kolase kertas', 'ilustrasi garis tipis dengan warna terbatas', 'fotografi konseptual minimal', 'isometrik lembut', 'cukil kayu modern', 'fotografi realistis dengan cahaya alami', 'flat vector geometris', 'cetak risograf dua warna dengan butiran', 'potongan kertas berlapis (paper-cut)', 'lukisan minyak impresionis', 'gradien abstrak modern', 'motif tenun/ornamen Kalimantan yang disederhanakan'];

  // ------------------------------------------------------------------
  // Proofreading: pasangan tidak baku → baku (konsistensi istilah)
  // ------------------------------------------------------------------
  D.TIDAK_BAKU = {
    analisa: 'analisis', menganalisa: 'menganalisis', dianalisa: 'dianalisis', resiko: 'risiko', beresiko: 'berisiko', praktek: 'praktik', prakteknya: 'praktiknya',
    sistim: 'sistem', nasehat: 'nasihat', kwalitas: 'kualitas', kwantitas: 'kuantitas', ijin: 'izin', ijazah: 'ijazah', aktifitas: 'aktivitas', efektifitas: 'efektivitas',
    produktifitas: 'produktivitas', kreatifitas: 'kreativitas', sensitifitas: 'sensitivitas', obyek: 'objek', subyek: 'subjek', obyektif: 'objektif', subyektif: 'subjektif',
    apotik: 'apotek', merubah: 'mengubah', dirubah: 'diubah', perubahaan: 'perubahan', ketrampilan: 'keterampilan', trampil: 'terampil', jadual: 'jadwal', silahkan: 'silakan',
    kedepan: 'ke depan', diantaranya: 'di antaranya', disamping: 'di samping', dimana: 'di mana', kemana: 'ke mana', darimana: 'dari mana', mengkonsumsi: 'mengonsumsi',
    mengkoordinasikan: 'mengoordinasikan', mempengaruhi: 'memengaruhi', dipengaruhi: 'dipengaruhi', memperhatikan: 'memperhatikan', menterjemahkan: 'menerjemahkan', tehnik: 'teknik', tehnologi: 'teknologi',
    tekhnologi: 'teknologi', teoritis: 'teoretis', hipotesa: 'hipotesis', sintesa: 'sintesis', propinsi: 'provinsi', karir: 'karier', kharisma: 'karisma', standarisasi: 'standardisasi',
    kategorisasi: 'kategorisasi', konsekwensi: 'konsekuensi', frekwensi: 'frekuensi', kwitansi: 'kuitansi', otentik: 'autentik', ekstrim: 'ekstrem', sekedar: 'sekadar', memerintahkan: 'memerintahkan',
    nampak: 'tampak', nampaknya: 'tampaknya', antri: 'antre', atlit: 'atlet', cabe: 'cabai', detil: 'detail', gubug: 'gubuk', hutang: 'utang', jaman: 'zaman', jenazah: 'jenazah',
    kadaluwarsa: 'kedaluwarsa', kadaluarsa: 'kedaluwarsa', komplit: 'komplet', lembab: 'lembap', mantera: 'mantra', methode: 'metode', nomer: 'nomor', orisinil: 'orisinal', paska: 'pasca',
    pondasi: 'fondasi', rubah: 'ubah', sholat: 'salat', sistimatis: 'sistematis', tauladan: 'teladan', terlanjur: 'telanjur', varitas: 'varietas', walikota: 'wali kota', ramadhan: 'Ramadan', pebruari: 'Februari', nopember: 'November'
  };
  // "di" dan "ke" sebagai kata depan sebelum kata tempat/arah ditulis terpisah
  D.KATA_TEMPAT = ['atas', 'bawah', 'dalam', 'luar', 'sini', 'sana', 'situ', 'mana', 'depan', 'belakang', 'samping', 'antara', 'tengah', 'rumah', 'kantor', 'sekolah', 'kampus', 'kota', 'desa', 'pasar', 'jalan', 'kelas', 'masjid', 'luar negeri', 'sekitar', 'seberang', 'dekat', 'pinggir', 'atasnya', 'bawahnya', 'dalamnya', 'luarnya', 'sekitarnya'];
  // Kata serapan/istilah yang lazim di naskah akademik dan sering tidak ada di kamus kata dasar
  D.KATA_UMUM_TAMBAHAN = ('data,model,variabel,regresi,signifikan,signifikansi,responden,kuesioner,sampel,populasi,hipotesis,validitas,reliabilitas,indikator,konstruk,koefisien,determinasi,parsial,simultan,' +
    'analisis,teknologi,digital,digitalisasi,inovasi,strategi,strategis,manajemen,manajerial,organisasi,organisasional,implementasi,evaluasi,efektivitas,efisiensi,kinerja,kompetensi,kapabilitas,' +
    'internasional,nasional,regional,global,globalisasi,ekspor,impor,investasi,investor,finansial,akuntansi,audit,laporan,neraca,ekuitas,likuiditas,profitabilitas,solvabilitas,rasio,' +
    'pemasaran,konsumen,produk,merek,loyalitas,persepsi,preferensi,kepuasan,transformasi,platform,aplikasi,sistem,informasi,internet,online,daring,luring,media,sosial,ekonomi,ekonomis,' +
    'universitas,fakultas,mahasiswa,dosen,akademik,kurikulum,pembelajaran,literatur,referensi,metodologi,kuantitatif,kualitatif,deskriptif,eksploratif,empiris,teoretis,konseptual,framework,' +
    'tabel,gambar,grafik,diagram,persamaan,lampiran,bab,subbab,halaman,ibid,dkk,dll,dsb,dst,yaitu,yakni,misalnya,contohnya,adalah,merupakan,terhadap,melalui,berdasarkan,sehingga,namun,akan,dapat,telah,sudah,belum,tidak,bukan,' +
    'rinci,terperinci,merinci,rincian,perinci,covid,pandemi,ekosistem,keberlanjutan,berkelanjutan,umkm,koperasi,syariah,fintech,blockchain,ritel,startup,e-commerce,kompetitif,daya,saing').split(',');

  root.PB_DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
