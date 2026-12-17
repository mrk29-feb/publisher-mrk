# Changelog — Publisher Studio MRK

## v1.26.1 (2026-12-17)
Keterangan tabel tidak lagi tertinggal sendirian di halaman, dan tabel berbaris tinggi tidak lagi melompat meninggalkan halaman kosong.
- **Keterangan tabel selalu sehalaman dengan judul kolom dan awal baris pertama.** Sebelumnya tabel dengan baris yang sangat tinggi (mis. Tabel 3.3 berisi uraian panjang di tiap sel) dikunci utuh bersama judul kolom, sehingga melompat ke halaman berikutnya dan keterangannya tertinggal sendirian di halaman yang hampir kosong.
- **Baris tabel yang tinggi (sekitar 10 baris teks ke atas) boleh terpotong di pergantian halaman**, dengan judul kolom diulang di halaman berikutnya. Tabel berbaris pendek tetap tidak dipotong per baris.
- Bila tabel tetap melompat padahal halaman sebelumnya masih lapang (30% tinggi halaman atau lebih), baris tabel otomatis dibolehkan terpotong sehingga tabel mulai tepat sesudah keterangan atau teks sebelumnya. Bila yang muat hanya judul kolom dan secuil baris pertama, keterangan dan tabel pindah bersama ke halaman berikutnya.
- Keterangan tanpa label "Tabel" yang tepat di atas tabel kini ikut aturan keterangan tabel. Keterangan gambar yang ditaruh di **atas** gambar kini disatukan dengan gambarnya (sebelumnya hanya keterangan di bawah gambar yang menyatu).
- Catatan teknis: uji baru tests/uji_tabel_halaman_v1261.js; uji tabel di tests/uji_layout_v124.js disesuaikan dengan aturan baru.

## v1.26.0 (2026-12-17)
Tabel lebar dipaskan otomatis, tagihan dari jumlah halaman naskah, dan warna sampul mengikuti tema naskah.
- **Tabel lebar selalu muat di halaman PDF:** lebar kolom dihitung dari isi sel lalu dipaskan ke lebar isi halaman (kolom pendek seperti "No" tetap utuh). Tabel 6–7 kolom memakai huruf lebih kecil (sampai 7 pt), 8 kolom atau lebih sampai 6,6 pt. Kata yang tetap terlalu panjang untuk kolomnya dipenggal per suku kata dengan tanda hubung ("ketidakpas-tian", "Ketergantu-ngan"); angka tidak pernah dipenggal. Baris judul tabel tetap diulang di setiap halaman lanjutan.
- **Baris "Sumber: …" di bawah tabel atau gambar** tampil sebagai catatan tabel: huruf sans kecil, tanpa indent, rata kiri di bawah tabel (rata tengah di bawah gambar), rapat ke tabelnya. Juga berlaku untuk "Keterangan:" dan "Catatan:" tepat di bawah tabel, di PDF dan EPUB.
- Peringatan "tabel terlalu lebar" di tab Pemeriksaan kini berupa info "dipaskan otomatis"; peringatan hanya muncul untuk tabel yang tetap rapat meski sudah dipaskan (lebih dari 9 kolom atau isi sangat panjang).
- **Tagihan dari jumlah halaman naskah:** jumlah halaman dibaca dari berkas Word penulis saat naskah diunggah (angka halaman yang disimpan Word sendiri). Bila berkas tidak menyimpannya (mis. ekspor Google Docs atau ZIP Novela), dashboard memperkirakan dari jumlah kata (350 kata per halaman). Tambahan halaman di atas batas paket dihitung dari angka ini; jumlah halaman hasil layout tidak lagi mengubah harga. Naskah koreksi tidak mengubah tagihan (tetap dari naskah asli penulis).
- Panel "Layanan yang dipilih" menampilkan jumlah halaman naskah beserta sumbernya ("dari file Word naskah" atau "perkiraan dari jumlah kata"); catatan baris tambahan halaman di invoice ikut menyebut sumbernya. Invoice otomatis yang belum dibayar ikut diperbarui; yang sudah dibayar tidak diubah. "Gratiskan kelebihan halaman" tetap berfungsi. Pesan WhatsApp /bayar menyebut "jumlah halaman naskah yang Anda kirim".
- **Warna dan motif sampul mengikuti tema naskah:** dashboard menghitung tema dari seluruh naskah (judul buku berbobot paling besar, lalu judul bab, subjudul, kata kunci, dan isi). Tema baru: kelautan dan maritim, energi, pertambangan, perkotaan dan infrastruktur, pertanian dan pangan, kesehatan masyarakat, hukum, etika dan tata kelola, pariwisata, budaya lokal, akuntansi dan pajak, teknologi keuangan, data dan statistik, kewirausahaan dan UMKM, dan lainnya; untuk novel: hujan, laut, kota, desa, duka, fantasi, petualangan, masa muda, masa lalu, persahabatan, ketegangan, selain romansa, religi, keluarga, misteri, dan komedi (genre ikut menentukan). Emas hanya dipakai pada tema yang cocok (keuangan, syariah, hukum, religi, masa lalu).
- Palet bawaan sampul memakai palet tema naskah, motif konseptual bawaan memakai motif tema, dan prompt Gemini memuat tema, nama palet, serta larangan mengganti warna dengan kombinasi biru tua dan emas. "Palet lain" diawali palet-palet tema, lalu palet bidang dan pustaka palet. "Saran dari naskah" tetap memberi tiga konsep dengan tiga palet berbeda. Proyek lama yang sudah punya artwork atau palet pilihan tidak diubah; tombol "Kembali ke palet tema naskah" memakai palet tema.
- Catatan teknis: jumlah halaman Word disimpan di statistik naskah (`halaman_word`). Uji baru: tests/uji_tabel_v126.js, tests/uji_halaman_v126.js, tests/uji_tema_sampul_v126.js.

## v1.25.1 (2026-12-16)
- **Gratiskan kelebihan halaman per proyek** (tab Ringkasan → panel "Layanan yang dipilih", di bawah pilihan promo): untuk paket berbatas halaman (mis. Terbit Ebook Akademik sampai 200 halaman). Mati secara bawaan; proyek lain tetap membayar seperti biasa. Baris "tambahan 50 halaman" tetap tampil di invoice dengan harga normal, lalu dipotong 100% dengan label yang bisa diubah (bawaan "Promo klien pertama: gratis kelebihan halaman"), jadi penulis melihat nilai yang dibebaskan.
- Invoice otomatis proyek itu yang belum dibayar ikut diperbarui saat pilihan diubah (nomor invoice tetap); Perjanjian dan Persetujuan Penerbitan serta pesan WhatsApp "Kirim invoice" memakai total baru. Invoice yang sudah ada pembayarannya atau dibuat manual tidak diubah.

## v1.25.0 (2026-12-16)
Putaran kedua perapian layout, gerbang koreksi manual lewat Word, dan perbaikan otomatis temuan proofreading.
- **Judul tidak tertinggal di bawah halaman:** judul "Peta Konsep" dan keterangan tabel/gambar selalu ikut pindah bersama gambar atau tabelnya, juga untuk gambar dan tabel yang tidak boleh terpotong. Jarak antarblok yang dilonggarkan untuk mencegah baris yatim kini dibatasi (≤ 3 pt), sehingga tidak ada lagi spasi ganda antarparagraf.
- **Kotak** pendek (≤ 8 baris) tidak pernah dipecah; kotak panjang tidak menyisakan satu baris di halaman pertama.
- **Kata "Seri" tidak ganda** bila nama seri sudah diawali "Seri" (mis. "Seri Literatur Terbuka").
- **Daftar Gambar dan Daftar Tabel** bergaya Daftar Isi (titik penuntun, nomor halaman rata kanan, judul diringkas bila sangat panjang); spasi ketiga daftar dirapatkan.
- **Keterangan palsu:** kalimat isi yang diawali "Gambar 6.2 memberi …" tidak lagi dijadikan keterangan gambar; huruf pertama judul keterangan yang sungguhan dikapitalkan otomatis ("Tabel 1.1 Perbandingan …").
- **Gerbang koreksi manual (tab Layout):** "Unduh Word untuk koreksi" memberi naskah yang sudah melalui perbaikan otomatis dengan Style template LARAYA; sesudah dikoreksi di Word, "Unggah koreksi" memasukkannya lagi ke proyek yang sama. Naskah asli penulis disimpan sebagai acuan: dashboard membandingkan per bab (kata, paragraf yang hilang, gambar, tabel) dan menampilkan hasilnya. "Kembali ke naskah asli" tersedia.
- **Perbaikan otomatis sebelum layout:** sekali untuk setiap versi naskah, sebelum Pratinjau/PDF/EPUB/Word koreksi dibuat (juga lewat tombol "Terapkan semua perbaikan otomatis"; "Tinjau dulu…" untuk memilih satu per satu). Baru: kata depan di/ke dipisah, awalan di- disambung (hanya kata yang akarnya ada di kamus), huruf kapital di awal kalimat yang sungguhan, bentuk sitasi diseragamkan ke bentuk mayoritas, nama penulis di daftar pustaka menjadi gaya APA ("Anju de Alwis, Tapan Sarker" → "de Alwis, A., & Sarker, T."), tahun dalam kurung, dan daftar pustaka diurutkan abjad per kelompok (subjudul di dalam daftar pustaka dihormati). Entri yang polanya tidak terbaca (nama lembaga, nama tunggal, catatan dalam kurung) hanya ditandai. **Daftar perubahan otomatis** tampil di tab Pemeriksaan dan bisa dikembalikan; bila dikembalikan, tidak diterapkan lagi sampai naskah diunggah ulang.
- **Aturan pemeriksaan yang salah tangkap diperbaiki:** huruf kecil sesudah opsi pilihan ganda (a., 1), i.), singkatan (dkk., et al., No.), inisial, tanda kutip penutup, isi kurung, atau sambungan paragraf tidak lagi ditandai; "keluar" (kata kerja) bukan kata depan; "di pendidikan" bukan awalan di-; judul seperti "(Education and Information Technologies, 2024)" bukan dua nama penulis; subjudul di dalam daftar pustaka bukan entri. Kemungkinan salah ketik tidak lagi menandai kata berimbuhan yang benar (berbahasa, mengaku), tetapi huruf ganda yang hilang tetap ditandai ("perusahan"). Tombol **Ganti** satu klik per kata (seluruh naskah, bisa dikembalikan); tidak pernah diganti otomatis.
- **Tabel lebar di EPUB** memakai huruf lebih kecil dan bisa digeser ke samping.
- Catatan teknis: pustaka vendor (pdfmake, pdf.js, pdf-lib) dimuat dengan penanda versi agar tidak tertahan cache lama. Perapian blok naskah kini mengubah blok di tempat (identitas blok model tetap), sehingga Terapkan perbaikan/penomoran tetap bekerja sesudah perapian. Uji baru: tests/uji_koreksi_v125.js, tests/uji_perbaikan_v125.js, tests/uji_otomatis_v125.js.

## v1.24.0 (2026-12-16)
Layout buku lebih rapi, draf ber-watermark untuk penulis, dan pemeriksaan otomatis naskah vs layout.
- **Kotak wawasan, studi kasus, dan catatan** tampil sebagai kotak berarsir dengan garis kiri di PDF dan EPUB (`<aside class="kotak">`). Dikenali dari Style "Kotak", paragraf berarsir/berbingkai di Word, atau awalan "Kotak Wawasan:", "Kotak …:", "Studi Kasus:", atau "Catatan:". Paragraf berurutan digabung dalam satu kotak, label dicetak tebal. Template Word kini memuat Style **Kotak** beserta contoh dan petunjuknya.
- **Aturan halaman otomatis:** tidak ada lagi satu baris paragraf yang tertinggal sendirian di awal atau akhir halaman (widow/orphan); jarak antarblok di halaman sebelumnya dilonggarkan sedikit agar baris itu ikut naik. Judul bab/subbab selalu disertai minimal dua baris isinya. Gambar yang tidak muat diperkecil sampai 70%; bila masih tidak muat, gambar pindah ke halaman berikutnya dan teks sesudahnya naik mengisi ruang kosong. Tabel hanya dimulai bila keterangan, baris judul, dan dua baris isi muat; baris judul tabel diulang di setiap halaman lanjutan. Ringkasan jumlah penyesuaian tampil di tab Layout.
- **Subbab panjang** rata kiri dengan indent gantung (baris kedua sejajar teks judul, bukan nomor). **Soal pilihan ganda** (1., 2. / a., b., A., B.) memakai indent gantung, opsi menjorok di bawah soal.
- **Paragraf pertama sesudah judul kini ber-indent** untuk buku akademik (buku ajar, monograf, referensi, book chapter), seperti paragraf lain. Novel dan antologi tetap tanpa indent di paragraf pertama (gaya buku fiksi).
- **Sampul bawaan (gaya pita):** judul panjang tidak lagi menimpa nama penulis atau anak judul; ukuran huruf judul dan ilustrasi menyesuaikan.
- **Kolom baru "Seri (opsional)"** di Data buku. Bila diisi, nama seri tampil sebagai pita di sampul, di atas judul pada halaman judul, dan sebagai "Seri: …" di kolofon/halaman hak cipta (PDF dan EPUB). Bila kosong, tidak tampil di mana pun.
- **Draf untuk penulis (ber-watermark):** tombol baru di tab Layout membuat PDF dengan tulisan miring "DRAF untuk pemeriksaan penulis" dan nama penulis di setiap halaman, ditambah baris kecil di atas halaman. Watermark digambar ke isi halaman. PDF final tetap tanpa watermark. Pesan WA baru "Kirim draf ber-watermark untuk diperiksa" meminta penulis memeriksa isi serta nama, gelar, dan urutan penulis, lalu membalas "Draf sudah sesuai".
- **Pemeriksaan otomatis naskah vs layout:** setiap kali draf atau PDF final dibuat (atau lewat tombol "Periksa sekarang"), dashboard membandingkan naskah Word yang diimpor dengan teks PDF per bab: jumlah kata, paragraf yang tidak ditemukan, gambar, dan tabel. Hasilnya tampil per bab di tab Layout sebagai "aman" atau "cek bagian ini" beserta potongan teks yang hilang.
- Daftar Isi tidak lagi menampilkan nomor halaman "000" untuk judul yang dipindah ke halaman berikutnya.
- Catatan teknis: js/vendor/pdfmake.min.js ditambal (kait `catat` untuk posisi akhir setiap blok, opsi `ringkas`, dan nilai kembali "ulang" pada pemutus halaman). Uji baru: tests/uji_layout_v124.js.

## v1.23.0 (2026-12-16)
Naskah yang sudah hampir sesuai template tidak lagi dirusak, dan bagian ketikan penulis yang dibuat ulang dashboard dibuang saat impor.
- **"Rapikan ke template" hanya untuk naskah yang judul babnya belum memakai Heading 1** (atau baru satu bab). Naskah yang babnya sudah ber-Heading 1 tidak ditawari Rapikan sama sekali, baik saat unggah maupun di tab Naskah. Rapikan juga tidak pernah lagi mengubah baris daftar isi ("Bab 1. Judul<tab>11", termasuk yang dicetak tebal), isi bagian Daftar Isi/Daftar Gambar, halaman judul, atau baris "BAB 1"/"BAB I" yang berdiri sendiri menjadi judul. Pada naskah tanpa Heading 1, "BAB I" + judul di baris berikutnya kini menjadikan baris judul itu Heading 1 dan membuang baris "BAB I".
- **Impor membuang bagian buatan penulis** dan mencatatnya di Hasil cek template: Daftar Isi; Daftar Gambar, Daftar Tabel, atau "Daftar Gambar dan Tabel" (termasuk baris ber-Heading 3 dan keterangan di dalamnya); halaman judul sebelum bagian pertama (judul dan subjudul disimpan, subjudul mengisi data proyek bila masih kosong); baris "BAB 1" tepat di atas judul bab ber-Heading 1 (nomor bab dibuat saat layout). Bila di bawah judul "Daftar Isi" ternyata ada isi sungguhan (tabel, gambar, banyak paragraf panjang, atau awal bab tanpa Heading), hanya baris daftarnya yang dibuang.
- **Bagian depan dan belakang dikenali lebih luas:** "Tentang Buku Ini …", "Cara Menggunakan Buku Ini", "Petunjuk Penggunaan", "Catatan Lisensi" masuk bagian depan; "Kunci Jawaban …" dan "Indeks Istilah/Subjek/Nama" masuk bagian belakang. Sebelumnya semuanya terbaca sebagai bab bernomor.
- **Keterangan tabel/gambar tanpa Style Caption** dikenali dengan pemisah "—", "–", ":", atau "." sesudah nomor (mis. "Gambar 1.1 — Judul | Sumber: …"); keterangan miring atau rata tengah boleh panjang. Kalimat isi seperti "Tabel 1.1 menunjukkan bahwa … ." tidak lagi dijadikan keterangan. Di PDF, pemisah dibuang (label tebal + judul); Daftar Gambar dan Daftar Tabel memakai judul tanpa bagian "Sumber: …".
- **Penomoran mulai dari x.0** (mis. "Gambar 1.0 — Peta konsep") tidak lagi dianggap loncat di Pemeriksaan, dan "Rapikan penomoran" tidak menggesernya menjadi x.1.
- Uji baru: tests/uji_naskah_manual.js (tiruan buku ajar; dump .txt naskah asli bisa diberikan sebagai argumen tanpa disimpan di repo).

## v1.22.0 (2026-12-16)
Impor formulir kirim naskah membaca semua kolom penting.
- **Penulis pendamping** dari kolom "Penulis pendamping (bila ada)" kini menjadi penulis proyek, setelah penulis utama (peran penulis; untuk book chapter: editor). Nama dipisah dengan cermat: label "Nama :" (huruf besar atau kecil), baris baru, titik koma, daftar bernomor, "dan", atau koma, tanpa memotong gelar seperti "S. Pd., M.T.". Nama huruf kapital semua dirapikan (FARA TRIADI → Fara Triadi), email/NIDN di belakang nama dibuang. Penulis yang sudah ada di daftar dipakai ulang, tidak digandakan.
- **Bidang ilmu dan genre** dicocokkan ke pilihan dashboard: mis. Ilmu komputer/Informatika/Teknik/Sistem informasi → Teknik & informatika, Manajemen/Bisnis → Ekonomi & manajemen, Akuntansi/Keuangan → Akuntansi & keuangan, Pendidikan → Pendidikan; yang tidak dikenali → Umum (sebelumnya selalu Ekonomi & manajemen). Fiksi: Romansa, Horor, Komedi, Remaja, dst. ke genre novel. Jenis "Antologi" ikut dikenali.
- **Kolom lain:** NIDN/NIP/NUPTK tanpa awalan ("Nuptk : 326…" → "326…"); nama pena (fiksi) menjadi nama penulis dengan nama lengkap sebagai nama sesuai KTP; perkiraan jumlah halaman ("200.0" → 200); penggunaan AI → "Pernyataan AI dari penulis". Kolom yang tidak dipasangkan (Asal karya, Sumber pendanaan, Dokumen pendukung, Target pembaca, Pernah dipublikasikan, Status penulisan, Dari mana mengetahui LARAYA, Pernyataan penulis) disimpan dan tampil di tab Ringkasan proyek, panel **Isian formulir kirim naskah**.
- **Tebakan kolom diperbaiki:** "Nama pena" tidak lagi dianggap nama penulis; kolom unggah berjudul "Unggah berkas. Beri nama berkas: JudulSingkat_NamaPenulis." kini terbaca sebagai tautan berkas (sebelumnya terlewat karena memuat kata "Judul").
- **Pratinjau impor** menampilkan judul, penulis, penulis pendamping hasil pemisahan, jenis, dan bidang/genre setiap baris sebelum diimpor.
- **Lengkapi proyek yang sudah ada:** baris yang pernah diimpor sebelum versi ini ditawarkan di jendela impor (CSV maupun "Tarik jawaban baru") dengan daftar yang akan ditambahkan. Bila dicentang: penulis pendamping ditambahkan, bidang ilmu yang masih bawaan impor lama (Ekonomi & manajemen) diganti, sinopsis/pernyataan AI/tautan berkas yang kosong diisi, NIDN yang tersimpan mentah dirapikan, dan isian formulir disimpan. Yang sudah disunting tidak diubah; penulis tidak digandakan; dicatat di Catatan proyek.
- Daftar "Pertanyaan yang disarankan" di Website → Formulir naskah ditambah penulis pendamping, bidang ilmu/genre, dan nama pena.
- Uji baru: tests/uji_formulir.js.

## v1.21.1 (2026-12-16)
- **Perbaikan pesan WhatsApp Business:** pesan salam tidak lagi menyuruh calon penulis mengetik "/layanan" atau "/form". Pintasan balasan cepat hanya bekerja bila admin yang mengetiknya, jadi pelanggan yang mengetiknya tidak mendapat apa-apa. Pesan salam dan pesan di luar jam kerja kini langsung memuat tautan halaman Layanan dan formulir kirim naskah (dari Pengaturan), lalu mengajak calon penulis menceritakan naskahnya. Balasan /alur juga tidak lagi menyebut "ketik /form".
- Pengaturan → WhatsApp Business memuat catatan bahwa pintasan diketik oleh admin; setiap kotak balasan cepat diberi keterangan "pintasan, diketik admin".

## v1.21.0 (2026-12-16)
Naskah yang belum memakai template.
- **"Rapikan ke template" ditawarkan otomatis** setelah unggah .docx bila naskah tidak memakai Heading 1. Dashboard menampilkan daftar usulan (judul bab, subbab, keterangan tabel/gambar) untuk dicek; centang dapat dilepas sebelum diterapkan. Pengenalan diperbaiki: "BAB I" dengan judul di baris berikutnya digabung menjadi satu judul bab; "1.1" menjadi subbab, "1.1.1" sub-subbab; baris tebal huruf kapital diusulkan sebagai judul bab (tanpa centang yakin); untuk novel, baris tebal pendek di tengah diusulkan sebagai judul bab. Pesan galat "tanpa judul bab" kini menunjuk tombol ini.
- **Layanan tambahan "Penyesuaian Naskah"** di Website → Layanan Penerbitan (kelompok baru Layanan Tambahan): Rp250.000 per judul, bisa diubah, **mati secara bawaan**, tidak ikut potongan Program Perintis. Saat dinyalakan, halaman layanan memuat catatan bahwa harga paket berlaku untuk naskah dengan template LARAYA dan naskah di luar template dikenai biaya tambahan ini. Data lama dimigrasi otomatis (versi 3) tanpa mengubah harga yang sudah diatur.
- **Per proyek** (tab Bisnis, panel layanan): centang "Naskah di luar template" menambah baris Penyesuaian Naskah ke usulan invoice; pilihan "Gratiskan untuk proyek ini" memberi potongan sebesar harga layanan itu (mis. selama promo). Tidak berlaku untuk book chapter.
- **Balasan cepat WhatsApp Business baru** (Pengaturan → WhatsApp Business), memakai data Pengaturan: `/template` (tautan template per jenis naskah, dan biaya Penyesuaian Naskah bila layanan tampil), `/alur` (6 langkah dari kirim naskah sampai terbit), `/bayar` (cara bayar dan rekening dari Profil), `/dataspkk` (meminta NIK, alamat sesuai KTP, dan nomor HP untuk SPKK; kirim hanya ke penanda tangan SPKK, untuk book chapter dan antologi: editor). `/status` kini meminta judul naskah dan nama penulis. `/layanan` dan `/form` tetap dipakai untuk daftar harga dan formulir kirim naskah.
- Uji baru: tests/uji_luar_template.js.

## v1.20.0 (2026-12-16)
- **Website diperbarui otomatis** di tiga momen, memakai token GitHub yang sama dengan tombol "Perbarui website" (tanpa jendela konfirmasi):
  - saat proyek ditandai **"Siap diajukan"** (halaman buku memuat "ISBN: Dalam proses pengajuan"; buku otomatis ditandai tampil di website);
  - saat **nomor ISBN** diisi atau diubah (Catat ISBN);
  - saat **tautan Google Play Books** diisi (di Catat ISBN atau kolom di tab Terbit). Dashboard bertanya **"Buku sudah tayang hari ini?"**: OK mengganti Tanggal terbit ke hari ini sehingga label "Segera terbit" hilang; Batal membiarkan tanggal. Website tetap diperbarui. Bila Tanggal terbit sudah hari ini, tidak ditanya.
  Bila token belum disimpan, kedaluwarsa, kata sandi tidak diisi, atau pengiriman gagal, data tetap tersimpan dan muncul catatan "Website belum diperbarui … Tekan "Perbarui website" bila perlu." Pemicu yang datang saat pembaruan masih berjalan digabung menjadi satu pembaruan susulan. Mode otomatis tidak menghapus berkas lama di repo; penghapusan tetap lewat tombol "Perbarui website". Tombol itu tetap ada untuk perubahan lain.
- **Nama berkas di ZIP ISBN dipendekkan** agar tidak melewati batas alamat Windows (~260 karakter) saat diekstrak ke folder yang dalam: `1 Lampiran.pdf` (atau `1 Lampiran - BELUM E-METERAI.pdf`), `2 Dummy.pdf`, `3 Cover.jpg`, `0 Lembar isian ISBN.txt`, dan folder `Terpisah/` (Surat permohonan, SPKK, Halaman awal). Judul di nama ZIP dibatasi 40 karakter (dipotong di batas kata). Lembar isian menyebut nama berkas yang baru.
- Uji baru: tests/uji_web_otomatis.js.

## v1.19.0 (2026-12-16)
Penyesuaian dengan prosedur ISBN Perpusnas.
- **SPKK tanpa kop** (Juknis ISBN 2023: "tidak perlu menggunakan kop surat"), untuk versi draf, versi penulis, dan final. Susunan tetap: judul di atas, meterai di tanda tangan penulis/editor, kolom penerbit, catatan (*) dan (**). Alur tetap: penulis menandatangani, penerbit menempel blok penerbit, e-meterai dibubuhkan paling akhir. Surat permohonan ISBN tetap berkop.
- **Jenis proyek Antologi** (lini fiksi). Satu naskah gabungan seperti novel; semua penulis karya dimasukkan sebagai penulis dan penyunting kumpulan sebagai editor. SPKK ditandatangani editor, kepengarangan di surat permohonan dan lembar isian ISBN memakai editor (Perpusnas: karya bunga rampai dan antologi). Book chapter tidak berubah.
- **Lembar isian ISBN:** "Memerlukan KDT?" bawaan Ya untuk akademik dan Tidak untuk novel/antologi, bisa diubah per proyek di tab ISBN & Terbit. Bila KDT tidak diminta, langkah "KDT diterima" dan pengingat KDT dilewati. Ruas Distributor dikosongkan bila belum ada tautan Google Play Books (ruas opsional dan berupa tautan).
- **Alamat halaman buku dikunci.** Slug disimpan saat paket berkas ISBN dibuat dan dikunci saat "Siap diajukan" (juga bila tanggal diajukan atau nomor ISBN sudah diisi). Setelah itu mengubah judul tidak mengubah alamat yang dicatat Perpusnas. Alamat tampil di tab ISBN & Terbit; kolom slug menjadi hanya-baca.
- **EPUB dan Kotak Kado:** ISBN di halaman hak cipta ditulis "ISBN … (PDF)" karena ISBN diajukan untuk Digital (PDF). PDF tidak berubah.
- **Sitasi hanya untuk buku akademik:** "Cara mengutip (APA)" dan tag Google Scholar (citation_*) tidak lagi tampil di halaman novel dan antologi; paket website novel tanpa meta-google-scholar.html. "Kutip bab ini" di book chapter tetap.
- Uji baru: tests/uji_isbn_perpusnas.js.

## v1.18.0 (2026-12-16)
- **Tanggal pengajuan ISBN per proyek** (tab ISBN & Terbit, di atas alur pengajuan). Kosong = tanggal hari ini; hanya bisa diisi hari ini atau sesudahnya, jadi tidak bisa memundurkan tanggal. Bila diisi (mis. berkas disiapkan Desember, diajukan 4 Januari 2027):
  - surat permohonan ISBN, SPKK (draf dan versi penulis), dan satu PDF lampiran memakai tanggal itu; nomor surat permohonan ikut bulan dan tahunnya (dibuat ulang otomatis bila bulan/tahun berubah);
  - tahun di buku (halaman hak cipta, baris edisi, kota-tahun di PDF, EPUB, kolofon Kotak Kado) memakai Tanggal terbit bila ada, lalu tahun Tanggal pengajuan ISBN, lalu tahun berjalan;
  - perkiraan bulan terbit di lembar isian formulir ISBN dihitung dari tanggal itu + 30 hari;
  - dokumen lain (invoice, kuitansi, perjanjian, surat keterangan, sertifikat) tetap memakai tanggal saat dibuat.
  Ada pengingat untuk membuat ulang PDF/layout setelah tanggal diubah, dan peringatan bila SPKK versi penulis sudah pernah dikirim atau ditandatangani.
- **Surat keterangan baru menjadi "terbit" setelah tanggal terbit lewat.** Sebelum itu tetap "Surat Keterangan Penerimaan Naskah". Sertifikat hanya mencantumkan tanggal terbit setelah tanggal itu lewat; pesan WhatsApp "Buku terbit" berbunyi "dijadwalkan terbit pada …" bila tanggalnya belum tiba, dan pesan sertifikat menyebut surat keterangan yang sesuai.
- Uji baru: tests/uji_tanggal_isbn.js.

## v1.17.0 (2026-12-16)
- **Satu dokumen untuk penulis: "Perjanjian dan Persetujuan Penerbitan".** Perjanjian dan persetujuan naskah akhir digabung, ditandatangani sekali oleh penerbit dan semua penulis (tabel penulis + porsi royalti). Book chapter: satu dokumen per bab. Salinan PDF yang identik dan ditandatangani terpisah tetap sah (klausul salinan). Perjanjian per penulis yang sudah ada tetap tampil sebagai "versi lama" dan tetap berlaku.
- **Meterai opsional** (bawaan mati) lewat centang di tab Dokumen; meterai adalah bea dokumen, bukan syarat sah perjanjian.
- **Lembar kendali editorial bagian D** tidak lagi berisi tabel tanda tangan penulis; diganti catatan, lembar ditandatangani editor dan penerbit.
- **Surat keterangan terbit/penerimaan** bawaan satu surat untuk semua penulis; ada opsi per penulis (nama berkas memuat nama penulis). Book chapter tetap per bab.
- **Teks centang Google Form** ("Saya menyetujui ketentuan penerbitan …" + ketentuan ringkas) di Pengaturan → Teks dokumen, siap disalin; formulir Call for Chapter otomatis memakainya.
- **Model biaya Gratis** dengan alasan (promosi, karya sendiri, kerja sama, lainnya): invoice harga normal dengan potongan 100% berlabel, total Rp0, otomatis lunas, alur tidak tertahan. Tombol "Jadikan invoice gratis" untuk invoice yang belum dibayar. Laporan: tidak dihitung pendapatan, tabel terpisah "Nilai layanan gratis" per alasan; biaya produksi tetap tercatat.
- Pesan WhatsApp, checklist, dan uji baru (tests/uji_dokumen.js) menyesuaikan.

## v1.16.0 (2026-12-15)
- **Berkas ISBN tidak dikunci lagi.** SPKK bertanda tangan penulis bisa diunggah dan berkas disiapkan kapan saja; gerbang lunas/persetujuan kini hanya berlaku saat menandai "Siap diajukan" dan menyusun ZIP ISBN.
- **Tanda tangan & stempel lebih kecil** sebagai posisi bawaan, dan tombol 👁 pratinjau untuk invoice dan kuitansi. Posisi yang sudah disimpan tetap dipakai; atur ulang lewat pratinjau bila perlu.
- **Pernyataan AI tidak terisi otomatis dari Novela.** Kolom tetap kosong; ada tombol "Pakai pernyataan dari Novela".
- **Perbaikan otomatis daftar pustaka:** judul jurnal/buku dimiringkan (APA), DOI dirapikan ke https://doi.org/…, titik akhir, dan spasi ganda.
- **Sertifikat otomatis saat terbit** untuk semua penulis (ZIP), termasuk Rilis Digital tanpa ISBN (baris ISBN dihilangkan).
- **Daftar platform jual** (lebih dari satu: Google Play Books, Mayar, KaryaKarsa, dll.) dengan tombol "Beli di …" di website. Titik akses hanya peringatan saat pengajuan ISBN dan wajib di tahap Terbit.
- **Model tanpa royalti:** seluruh hasil penjualan milik penerbit; perjanjian dan laporan menyesuaikan.
- **Tab Berkas baru:** kelengkapan semua dokumen proyek dengan status ○ belum bisa · ◐ siap · ✓ jadi · ✍ ditandatangani · 🔏 e-meterai · ✉ dikirim, kekurangan disebut eksplisit, tandai dikirim manual, dan "Unduh semua yang sudah jadi & siap (ZIP)".
- **Naskah dari WhatsApp:** buat penulis + proyek langsung dari berkas .docx yang dikirim via WhatsApp.
- **Rapikan ke template:** naskah yang tidak memakai Style template dikenali (bab, subbab, keterangan tabel/gambar, bagian depan/belakang), daftar isi ketikan dibuang, lalu bisa diunduh sebagai naskah tertata (.docx).
- **Tutorial skrip Google Form (Apps Script)** di Website → Formulir dan menu Panduan, termasuk layar "Google hasn't verified this app" dan pemecahan masalah.

## v1.15.0 (2026-12-15)
- **Alur kerja terstruktur dari naskah masuk sampai terbit.** Setiap tahap kini punya tiga bagian: *yang dibutuhkan* (dicentang otomatis bila datanya ada; setiap kekurangan disebut eksplisit, milik siapa, dengan tombol langsung ke tempat mengisinya), *yang dihasilkan otomatis* (dokumen dan pesan WhatsApp tahap itu), dan *gerbang wajib*. Ringkasan tahap sekarang tampil di bawah deretan tahap di setiap proyek; klik nama tahap untuk rinciannya.
- **Gerbang wajib** hanya di titik berakibat hukum/keuangan: persetujuan penulis (tanggal wajib), berkas dan pengajuan ISBN (persetujuan, pembayaran lunas, SPKK final, lampiran ber-e-meterai ≤ 2 MB, katalog tayang, titik akses), ISBN tercatat, dan terbit (lunas, titik akses, bukti terbit). Tahap lain tetap berupa peringatan.
- **Kunci data bibliografis** (Perpusnas 11/2025 Pasal 22): judul, anak judul, nama dan urutan penulis/editor dikunci saat persetujuan penulis selesai; perubahan sesudahnya diperingatkan (merah setelah ISBN diajukan).
- **SPKK alur baru**: SPKK versi penulis (berkop, isi lengkap, kolom penerbit kosong tanpa nama direktur, tanda tangan, dan stempel) → penulis menandatangani dan hasilnya diunggah (PDF atau foto; halaman pertama diratakan menjadi gambar A4 agar tanda tangan pasti tampil) → nama direktur, tanda tangan, dan stempel ditempel di kolom penerbit dengan editor geser (isi surat tidak diubah) → satu PDF lampiran → e-meterai dibubuhkan paling akhir dan berkasnya dipakai apa adanya. Gambar tanda tangan penulis tidak lagi disimpan (yang lama dihapus otomatis).
- **Tanda tangan, stempel, dan ruang e-meterai dibangun ulang ("yang dilihat = yang dicetak")**: pratinjau menampilkan halaman surat tanpa gambar, lalu gambar aslinya bisa digeser dan diubah ukurannya dengan bebas, termasuk ruang e-meterai. Letak disimpan relatif terhadap kolom tanda tangan sehingga ikut turun bila surat memanjang; PDF membubuhkan gambar di koordinat yang sama persis. Posisi lama direset ke bawaan baru.
- **Tenggat terbit 10 hari kerja** setelah ISBN keluar (sampai bukti terbit diisi), dengan peringatan sanksi pembekuan layanan ISBN (Pasal 25). Hari kerja kini melewati **hari libur nasional dan cuti bersama** (bawaan SKB 3 Menteri 2027, bisa diubah di Pengaturan → Tenggat).
- **Titik akses ketersediaan buku**: langkah baru di alur ISBN dan isian di panel Terbit: tautan Google Play, **tautan toko langsung** (mis. Mayar atas nama PT), dan pemesanan WhatsApp. Status akun Google Play Books dicatat di Profil (belum/diperiksa/disetujui). Halaman buku di website menampilkan **tombol beli bertingkat**: Google Play → toko langsung → WhatsApp.
- **Baris "ISBN: Dalam proses pengajuan"** di website kini baru muncul setelah buku ditandai *siap diajukan* (tombol "Siap diajukan: perbarui website") atau diajukan; sebelumnya baris ISBN tidak tampil. Surat keterangan terbit mengikuti aturan yang sama.
- **Layanan dan promo per proyek**: pilih layanan yang dipilih penulis dan centang "Ikut promo" (kuota terpakai otomatis, harga promo dikunci untuk proyek itu walau promo sudah berakhir).
- **Invoice otomatis** saat tahap Layout ditandai selesai: harga pasti dari jumlah halaman final (paket + tambahan per kelipatan halaman), potongan promo, rekening PT; book chapter satu invoice per bab (bab 1 memakai harga bab 1). Status pembayaran tampil di tab Keuangan dan menjadi gerbang.
- **Pesan WhatsApp per tahap**, terisi otomatis (nama, judul, paket, nominal invoice, rekening, tenggat) dengan tombol Salin dan Buka di WhatsApp: sapaan & layanan, formulir, naskah diterima, hasil penilaian, revisi, invoice, pembayaran diterima, persetujuan PDF akhir, SPKK + petunjuk tanda tangan, ISBN diajukan, ISBN terbit, buku terbit, sertifikat. Redaksi ISBN aman (tanpa janji). **Paket WhatsApp Business** di Pengaturan: pesan salam, pesan di luar jam kerja, balasan cepat (/layanan, /form, /rekening, /status, /naskah, /isbn), dan label.
- **Tarik jawaban Google Form otomatis** (Website → Formulir): skrip Apps Script siap tempel dengan kunci rahasia (disimpan terenkripsi), lalu tombol "Tarik jawaban baru". Formulir tidak diubah; baris yang sudah pernah diimpor lewat CSV dikenali (stempel waktu dinormalkan). Kiriman naskah yang diimpor masuk antrean naskah masuk; kolom layanan dicocokkan bila ada.
- **Beranda**: panel *Tugas berikutnya* untuk semua proyek aktif dan *Kesiapan pengajuan ISBN* (hijau/kuning/merah dengan daftar yang kurang).
- Uji browser diperbarui mengikuti alur v1.8 ke atas dan ditambah uji alur baru (195 pemeriksaan), termasuk uji piksel bahwa letak stempel di PDF sama dengan di pratinjau; uji baru `tests/uji_skrip_tarik.js`.

## v1.14.0 (2026-12-15)
- Menu baru **Flyer**. Gaya penerbit: latar krem, navy dan emas, logo, banyak ruang kosong, dengan kode QR di pita bawah (dibuat di dashboard, tanpa layanan luar). Setiap flyer bisa diunduh sebagai feed Instagram (1080×1350), story Instagram / status WhatsApp (1080×1920, memperhatikan area aman), dan PDF A4, atau semuanya sekaligus dalam ZIP bersama caption.
- Flyer **layanan Program Perintis** dalam dua versi, Akademik (dosen dan peneliti) dan Fiksi (penulis cerita). Paket, harga promo, dan harga normal yang dicoret diambil langsung dari Website → Layanan Penerbitan; hanya layanan yang menyala yang dipakai, dan label promo dibaca dari pengaturan promo (nama, persen, kuota, tanggal berakhir). Bila promo berakhir atau dimatikan, flyer otomatis memakai harga normal tanpa label. Paket bisa dipilih otomatis (sesuai lini) atau dicentang sendiri, maksimal 4. QR mengarah ke laman Layanan Penerbitan, nomor WhatsApp diambil dari Profil.
- **Flyer Bebas**: label, judul, kalimat pendukung, teks, hingga 4 poin, satu gambar, dan QR ke tautan apa pun (Google Form, laman buku, grup WA). Jenis berikutnya (buku baru terbit, call for chapter) sudah disiapkan tempatnya.
- Laman **Kabar Terbaru** di website: flyer yang dinyalakan "Tampil di website" muncul di daftar kabar (dengan gambar kecil) dan mendapat halaman sendiri `kabar/<judul>/` berisi gambar flyer, tombol unduh (gambar, versi story, PDF A4), tombol Bagikan ke WhatsApp, dan tautan tujuan QR. Menu Kabar ditambahkan ke navigasi situs. Tayang setelah Terbitkan website.
- Penjaga kata: flyer yang teksnya menyebut ISBN diberi peringatan dan tidak ditampilkan di website.
- Uji baru `tests/uji_flyer.js`.

## v1.13.0 (2026-12-15)
- Pemeriksaan → **keseragaman format daftar pustaka**: gaya mayoritas dikenali (APA, Harvard/tahun tanpa kurung, bernomor, tahun di akhir) dan entri yang berbeda ditandai. Rincian per entri: inisial vs nama lengkap, "&"/"dan", titik sesudah tahun, huruf miring, titik di akhir, penulisan DOI (https://doi.org/…), jurnal tanpa volume atau halaman, penerbit tidak tertulis, dan huruf kapital judul. Daftar pustaka tidak diubah otomatis.
- **Tahun sitasi berbeda**: bila nama penulis ada di daftar pustaka tetapi tahunnya lain, temuannya kini "Tahun sitasi berbeda" lengkap dengan tahun di daftar pustaka, bukan "sitasi tidak ada di daftar pustaka".
- **Sitasi di teks tidak seragam**: koma sebelum tahun, "dkk." vs "et al.", dan "&" vs "dan" di dalam kurung.
- **Tabel dan gambar**: tabel terlalu lebar untuk halaman ebook (lebih dari 6 kolom atau isi sel tidak muat), tabel bersel gabung, gambar di dalam sel tabel, tabel yang ditempel sebagai gambar, gambar beresolusi rendah (dihitung dari piksel dan ukuran tampil), gambar mengambang (wrap text), serta tabel/gambar tanpa baris "Sumber:" (buku akademik dan book chapter). Semua temuan bersifat peringatan atau catatan dan tidak menghentikan tahap.
- **Sel yang digabung ke bawah** (merge vertikal di Word) kini tampil sebagai satu sel di PDF dan EPUB, bukan sel kosong.
- Tombol baru **Terapkan perbaikan** di tab Pemeriksaan: daftar sebelum/sesudah per jenis (spasi ganda, spasi sebelum tanda baca, spasi sesudah koma, spasi di dalam kurung, spasi sebelum %, penulisan Rp, kata tidak baku → baku), semua tercentang dan bisa dikosongkan satu per satu atau per jenis. Judul bab, daftar pustaka, tautan/DOI, dan kata miring tidak disentuh; di novel, kata tidak baku di dalam dialog tidak dicentang. Perbaikan terakhir bisa dikembalikan selama naskah belum diunggah ulang, dan tercatat di Laporan Pemeriksaan.
- Deteksi gambar mengambang dan gambar di dalam sel tabel berlaku untuk naskah yang diunggah setelah versi ini.
- Uji baru `tests/uji_perbaikan.js`.

## v1.12.0 (2026-12-14)
- Layanan Penerbitan memakai **harga pasti**, bukan "mulai dari". Isian baru per layanan: minimal halaman, halaman termasuk harga, biaya tambahan per kelipatan halaman (bawaan 50), maksimal halaman per bab/karya, jumlah per buku, harga pertama (mis. bab 1), catatan harga, dan harga bundel. Keterangan di kartu dibangun otomatis dari isian itu.
- Harga baru: Terbit Ebook Novel Rp349.000 (49–250 hlm, +Rp50.000/50 hlm), Terbit Ebook Akademik Rp449.000 (49–200 hlm, +Rp75.000/50 hlm), Book Chapter Rp175.000/bab (maks. 20 hlm, bab 1 posisi penulis pertama Rp225.000), Rilis Digital Novel Rp199.000 (49–250 hlm, +Rp30.000/50 hlm), paket baru **Antologi** Rp125.000/karya (maks. 10 hlm).
- Kelompok baru **Pengembangan Naskah (Manuscript Development)**: Pengembangan Outline Buku Rp149.000 (dipotong dari Terbit Ebook Akademik bila lanjut dalam 3 bulan) dan Naskah dari Materi Kuliah Rp299.000 (materi hingga 200 hlm; bersama Terbit Ebook Akademik Rp699.000). Bawaannya tidak ikut Program Perintis; bisa dinyalakan per layanan.
- Tulisan Google Scholar diganti: "dapat ditemukan di Google Scholar melalui Google Books", tanpa janji pendaftaran.
- Halaman buku book chapter: tombol **Kutip bab ini** per bab dengan sitasi APA lengkap dan tombol salin. Rentang halaman diambil dari hasil tata letak, dan tidak ditulis bila belum ada.
- Data layanan dari v1.11.0 diperbarui otomatis saat dashboard dibuka; harga dan teks yang sudah Anda ubah tetap dipakai.
- Saring lini di laman: Fiksi dan Akademik; layanan Umum tampil di semua saringan.

## v1.11.0 (2026-12-14)
- **Laman baru Layanan Penerbitan** (`<website>/layanan/`), bergaya LARAYA (navy dan emas): kartu layanan dengan harga "mulai dari", 3–5 manfaat, detail alur yang bisa dibuka, pita unggulan, saring per lini (Novel/Akademik), langkah "Cara memulai", dan tombol **Hubungi Kami** yang membuka WhatsApp dengan nama paketnya. Tanpa keranjang, formulir bayar, atau nomor rekening. Menu situs dan kaki halaman mendapat tautan Layanan.
- **Website → Layanan Penerbitan**: tambah, ubah, urutkan, hapus layanan, masing-masing dengan tombol Tampil di website. Empat layanan awal: Terbit Ebook Novel (Rp349.000), Terbit Ebook Akademik (Rp449.000), Book Chapter (Rp175.000/bab), Rilis Digital Novel (Rp199.000). Harga tersambung dua arah dengan Bisnis → Daftar harga.
- **Promo awal** yang bisa diatur (Program Perintis: 30%, sampai 31 Januari 2027, 10 penulis pertama): spanduk dengan sisa kuota dan hitung mundur, harga coret dan harga promo di setiap kartu. Promo hilang otomatis setelah tanggal berakhir, saat kuota penuh, atau saat dimatikan.
- Penjaga ISBN: layanan yang teksnya menyebut ISBN tidak ditampilkan di website dan diberi peringatan (Perpusnas 11/2025 Pasal 5 ayat 2 huruf a).
- Uji baru `tests/uji_layanan.js`.

## v1.10.3 (2026-12-15)
- Kotak Kado: tombol bagikan kini dua, **Bagikan ke Story IG** dan **Bagikan ke Status WA**, di beranda kado dan di halaman akhir. Masing-masing punya caption dan petunjuk sendiri (WA tanpa tagar, menyebut IG @littlefindsbylia). Gambar dan video story tidak berubah.
- Surat bawaan (cicip dan utuh) ditutup dengan ajakan "Kalau suka, bantu kenalkan ke temanmu lewat story ya." Pesan WA di Undangan juga mengajak berbagi ke story IG atau status WA.
- Pengirim bawaan kini "byLia" (sebelumnya "Lia"); tulisan "dari byLia · byLia" tidak lagi berulang.

## v1.10.2 (2026-12-14)
- Kotak Kado: video story kini benar-benar 7 detik saat dibagikan. Video dibuat bingkai demi bingkai menjadi MP4 utuh (WebCodecs + mp4-muxer, MIT), bukan rekaman potongan yang durasinya terbaca sekitar 1 detik oleh Instagram/WhatsApp. Perangkat lama memakai perekam cadangan dengan durasi WebM yang diperbaiki (fix-webm-duration, MIT).
- Setelah video jadi, tombol berubah menjadi "Bagikan video" agar berbagi di ponsel tidak ditolak karena menunggu terlalu lama.
- Tombol "Perbarui halaman kado" di daftar kado: mengirim versi terbaru halaman kado ke website tanpa harus membuat kado baru.

## v1.10.1 (2026-12-14)
- Kotak Kado: saat novel diganti, pilihan bab Dari/Sampai, rekomendasi kutipan, warna, dan tabel tanda bab langsung ikut novel yang dipilih (sebelumnya masih isian novel lama). Mengganti jenis kado, bab, atau warna juga langsung memperbarui form tanpa melompat ke atas.

## v1.10.0 (2026-12-14)
- **Menu baru Kotak Kado**: kado novel bernama penerima untuk promosi, memakai hasil tata letak LARAYA (logo dan kolofon). Jenis **cicip** (rentang bab bebas, dengan peringatan bila memuat bab yang ditandai titik balik atau bagian akhir) dan **utuh** (novel lengkap untuk teman dekat).
- **Kode unik NAMA-XXXX** per penerima. Isi kado dikunci (AES-GCM) dan dikirim ke `kado/k/` di repo website dalam satu commit untuk semua draf. "Tarik" menghapus satu kado dari website.
- **Halaman penerima** di `<website>/kado/`: kotak berpita yang dibuka dengan ketukan (pita emas untuk kado utuh), surat dari Lia, sampul muncul pelan, warna mengikuti genre (romance, komedi romantis, misteri romantis), baris "Ikuti byLia" (Instagram, YouTube, website).
- **Pembaca di browser**: satu bab per halaman, daftar isi, ukuran huruf, warna halaman kertas/sepia/malam, "Lanjutkan dari Bab X" otomatis, dan pita pembatas berwarna (ketuk "Tandai di sini" atau ketuk dua kali paragraf). Semua tersimpan di perangkat penerima. Akhir kado cicip mengajak lanjut ke KaryaKarsa/Google Play Books atau "Lanjutannya segera".
- **Unduh EPUB dan PDF** bertanda "Kado untuk (nama)" (PDF: di kaki setiap halaman dan tanda air tipis).
- **Story 1080×1920 dan video ±6 detik**: kotak terbuka, sampul muncul, label sesuai kado (bocoran + rentang bab, atau edisi kado novel utuh), satu kutipan tanpa bocoran yang direkomendasikan dashboard, nama penerima opsional, ruang stiker tautan, dan caption yang mengingatkan tag @littlefindsbylia.
- **Undangan** 1080×1350 dengan kode QR dan pesan WA/DM siap salin.
- Penerbitan website penuh ikut memuat halaman kado dan tidak pernah menghapus isi `kado/k/`.

## v1.9.0 (2026-12-14)
- **Promosi buku berlabel** (menu Promosi, panel teratas): centang buku yang dipromosikan, pilih label per buku, lalu buat pratinjau atau unduh paket ZIP. Label tampil sebagai pita di pojok kiri atas sampul dan mockup.
- **Pilihan label**: Otomatis (Segera terbit sebelum tanggal terbit, Baru terbit sampai 30 hari setelahnya, lalu Terbit), COMING SOON, SEGERA TERBIT, PRA-PESAN, BARU TERBIT, TERBIT, SUDAH TERBIT, BUKU BARU, DISKON, TERLARIS, REKOMENDASI, GRATIS, Kustom (teks dan warna sendiri, maks. 24 karakter), atau Tanpa label. Warna huruf dipilih otomatis (gelap atau putih) dan pita diberi bayangan supaya tetap terbaca di sampul warna apa pun.
- **Isi paket**: per buku kartu bersampul berlabel (feed 4:5, story 9:16, grup WA 1:1), mockup ponsel berlabel, dan sampul berlabel; bila 2 buku atau lebih, gambar rak (maks. 6 buku, judul rak bisa diisi) dengan kode QR ke katalog. Caption Instagram, WhatsApp, dan status untuk setiap buku dan rak ada di caption.txt.
- Label yang sama dipakai di tab Promosi proyek (pilihan "Label pengumuman" kini "Label buku" dengan daftar yang sama). Label di katalog website tidak berubah.

## v1.8.1 (2026-12-13)
- **Peringatan baru "Nomor tabel/gambar tanpa nomor bab"** di Pemeriksaan buku akademik: "Tabel 1" di bab 2 kini ditandai dengan saran nomor yang benar (Tabel 2.1). Book chapter tetap memakai Tabel 1, 2, 3.
- **Tombol Rapikan penomoran** (tab Pemeriksaan, juga di dalam temuan penomoran): menomori ulang keterangan tabel dan gambar di setiap bab (Gambar, Grafik, dan Bagan satu urutan), lalu memperbarui rujukan di teks dalam bab yang sama, termasuk di dalam sel tabel. Daftar perubahan (nomor lama → baru) tampil dulu dan baru disimpan setelah dikonfirmasi. Rujukan yang tidak jelas (menyebut bab lain, berderet seperti "Tabel 1 dan 2", nomor yang tidak ada di bab itu, atau nomor ganda) tidak diubah, hanya ditandai untuk dicek manual.
- Perubahan langsung masuk ke naskah di dashboard, jadi layout PDF, daftar tabel/gambar, dan EPUB ikut memakai nomor baru. Perapian terakhir bisa dikembalikan selama naskah belum diunggah ulang.

## v1.8.0 (2026-12-12)
- **Kata sandi baru** dan diminta setiap kali dashboard dibuka (pilihan "ingat saya" dihapus). Token GitHub perlu disimpan ulang di tab Website.
- **Cadangan terkunci sandi**: berkas cadangan dienkripsi dengan kata sandi dashboard; cadangan lama tetap bisa dipulihkan. Pindaian KTP tidak pernah ikut cadangan.
- **Alur ISBN bertahap** di tab ISBN: penilaian, berkas, halaman katalog, pengajuan, perbaikan, diterima, KDT (pengingat 3 hari kerja, isbn@mail.perpusnas.go.id), kolofon, terbit, website, serah simpan; pengingat Bimbingan Edukasi.
- **Satu PDF lampiran ISBN**: surat permohonan, SPKK bertanda tangan penulis, dan halaman awal digabung, dikecilkan sekitar 1,5 MB, peringatan bila lebih dari 2 MB. Unggah PDF yang sudah ber-e-meterai; berkas itu dipakai apa adanya.
- **SPKK**: draf tanpa tanda tangan untuk dicek; final bertanda tangan dan stempel penerbit dengan ruang meterai kosong; penulis menandatangani sendiri lalu PDF-nya diunggah. Tanda tangan penulis tidak pernah ditempel dari gambar.
- **Tanda tangan tidak terpisah dari paragrafnya** dan bisa dinaikkan/diturunkan di pratinjau.
- **Sertifikat Penulis** (dan editor/kontributor) untuk buku ber-ISBN.
- **BISAC**: pencarian dan saran kode dari judul, kata kunci, dan lini; tautan ke daftar resmi BISG; kode manual tetap bisa diisi.
- **Catat ISBN** meminta tanggal terbit dan tautan Google Play, lalu tombol Perbarui website. Status "Segera terbit" hilang otomatis setelah tanggal terbit lewat.
- **Website**: harga tampil juga untuk buku segera terbit (pembelian tetap lewat Google Play/WhatsApp, tanpa keranjang); tombol bagikan berlogo WhatsApp, Facebook, X, Threads, dan Instagram (di ponsel membuka menu bagikan, di komputer menyalin tautan).
- **Antrean naskah masuk** dan **putaran revisi** (catatan revisi bisa diunduh PDF).
- **Menu HKI** untuk buku LARAYA maupun karya lain: data ciptaan dan pencipta (bisa diambil dari proyek atau impor CSV Google Form), formulir, gabungan KTP ke PDF, surat pernyataan pemegang hak, surat persetujuan pengurusan (pengganti surat kuasa), status dan tenggat perbaikan.
- **Rekap bulanan dan tahunan** di Laporan, royalti per penulis, dan pengingat rekap di beranda awal bulan.
- **Layanan manual** di Harga & royalti (tambah/hapus), serta baris harga pembubuhan e-meterai.
- Penyunting boleh orang yang sama dengan direktur.

## v1.7.3 (2026-12-09)
- **Halaman Karya Lain bergambar** seperti di Novela Studio: kartu berisi sampul mini, judul tebal, dan tagline miring, rata tengah (satu karya tampil besar, dua karya atau lebih dua kolom). Sampul mini diambil dari EPUB di dalam paket lengkap Novela; bila tidak ada, dari sampul proyek di dashboard yang judulnya sama. Judul dan tagline tidak lagi tergabung dalam satu kalimat.
- Kalimat penutup (ajakan penulis dan ajakan penerbit) kini rata tengah, miring, dan sedikit lebih kecil, di PDF maupun EPUB.

## v1.7.2 (2026-12-09)
- **Impor dari Novela Studio diperbaiki**: ZIP "Paket lengkap" kini dibaca utuh dari file .docx di dalamnya, termasuk **Persembahan, Epilog, Catatan Penulis, Tentang Penulis, dan Karya Lain**, serta sampul depan/belakang, blurb, dan pernyataan AI. ZIP di dalam ZIP (`unggah-platform.zip`) juga terbaca. ZIP "Unggah platform" tetap bisa dipakai (epilog diambil dari folder KaryaKarsa), dengan peringatan bahwa halaman pelengkap tidak ikut.
- **Epilog** tampil sebagai bab tanpa nomor berjudul "Epilog" (label "Bonus Edisi Lengkap" dihapus), di PDF, daftar isi, dan EPUB.
- **Halaman Karya Lain** diberi ajakan ke situs dan Instagram penerbit (mis. "Temukan buku LARAYA lainnya di larayabooks.com dan Instagram @larayabooks.").
- **Halaman kutipan UU Hak Cipta** kini muat satu halaman pada ukuran novel.

## v1.7.1 (2026-12-09)
- **Ruang e-meterai**: kotak "Meterai 10.000" tidak lagi dicetak di PDF final. Di pratinjau, ruang e-meterai tampil sebagai kotak oranye seukuran e-meterai di sebelah kiri tanda tangan, bisa digeser, dan dashboard memperingatkan bila tertimpa tanda tangan atau stempel. Berlaku untuk Surat Pernyataan keanggotaan dan kolom penulis pada SPKK.

## v1.7.0 (2026-12-09)
- **Paket ISBN mengikuti format resmi Perpusnas**: `1 Lampiran (File Attachment).pdf` berisi satu PDF gabungan (surat permohonan, surat pernyataan keaslian karya, halaman judul, balik judul, kata pengantar, daftar isi), `2 Dummy` (naskah ber-watermark), `3 Cover`, dan **lembar isian formulir** Tambah Permohonan ISBN (kepengarangan, media, kelompok pembaca, jenis pustaka, perkiraan terbit, distributor, jumlah halaman, tinggi buku, URL). Berkas terpisah tetap disertakan.
- **Tiga surat persis format resmi**: Surat Pernyataan keanggotaan (tanpa kop, pimpinan + meterai + stempel), Surat Permohonan (perihal ISBN/Barcode untuk ebook; Penerbit, Penanggung jawab, **Admin**; tautan halaman buku), dan SPKK (berkop; Nama/Alamat/NIK/HP; **satu penanda tangan**: penulis, penulis pertama, atau editor untuk bunga rampai; nama pena dalam kurung setelah nama KTP; kolom meterai; catatan kaki resmi).
- **Surat pemberitahuan Tim Penilaian Mandiri** (menanggapi surat Perpusnas B.536/3.2/BPP.01.00/III.2025) di Pengaturan → Profil.
- **Tanda tangan & stempel digital**: tanda tangan direktur diunggah dari foto (latar dihapus otomatis); **stempel dibuat otomatis** dari ikon dan nama PT (biru tua, kota kecil di bawah; bisa diunduh PNG atau diganti pindaian stempel fisik). Penulis bisa mengunggah tanda tangan untuk SPKK.
- **Pratinjau dokumen** (tombol 👁): tanda tangan dan stempel bisa digeser dan diubah ukurannya; posisi tersimpan per jenis surat dengan tombol kembali ke bawaan.
- **Pemeriksaan sebelum pengajuan ISBN**: halaman katalog, alamat halaman, sampul, sinopsis, harga, naskah, kata pengantar, keseragaman judul dan urutan nama penulis, data penanda tangan SPKK, profil.
- Data penulis: **NIK** dan **nama sesuai KTP** (untuk nama pena). Profil: **Admin ISBN** dan susunan tim penilaian.
- **Halaman judul** buku memuat nama PT di bawah logo. **Website**: "ISBN: Dalam proses pengajuan" untuk buku yang diajukan, baris harga dan ketersediaan Google Play Books, penerbit ditulis "PT … (merek)", footer menyebut merek sebagai merek penerbitan PT. EPUB tidak lagi menandai ISBN sebagai "(EPUB)".
- **Alamat halaman buku** maksimal 60 karakter dan dipotong di batas kata.
- **💡 Ide bunga rampai** (halaman Proyek): prompt Gemini untuk 3 alternatif judul beserta kerangka bab dari bidang/tema; satu klik menjadikannya proyek book chapter dengan daftar bab yang ditawarkan.

## v1.6.0 (2026-12-09)
- **Halaman balik judul (kolofon) baru**: blok judul; peran Penulis, Editor, dan Cover; penerbit dengan logo, kota–provinsi, dan kontak; kotak data buku (edisi, halaman, ukuran, ISBN, barcode) yang tetap tampil bersama KDT resmi; kotak hak cipta: *Hak cipta © pada Penulis/Para Penulis; hak penerbitan edisi digital pada penerbit*. Nama penulis yang banyak ditulis mengalir dan mengecil otomatis.
- **Halaman kutipan UU 28/2014** (Pasal 4, Pasal 9 ayat 2–3, Pasal 113) selalu dipasang setelah kolofon, termasuk catatan Putusan MK 28/PUU-XXIII/2025; juga di EPUB.
- **Daftar isi** memuat entri "Daftar Isi" (dan Daftar Tabel/Gambar bila ada). **Nomor romawi dihitung sejak sampul**, sehingga nomor halaman sama dengan nomor halaman PDF; sampul, halaman judul, kolofon, dan halaman UU tetap tanpa nomor tercetak.
- **Ukuran huruf dasar 10 pt** untuk isi, bagian depan, dan daftar isi (bab dan subbab berukuran sama); judul bab sedikit lebih kecil. Ukuran bisa diubah per buku di tab Layout.
- **Kata ganti kata pengantar**: dashboard mendeteksi "saya" pada buku banyak penulis (atau "kami" pada penulis tunggal; book chapter mengikuti jumlah editor) dan menawarkan penggantian per paragraf dengan pratinjau.
- **Peringatan ISBN**: PDF final atau paket Google Play Books tanpa nomor ISBN memunculkan peringatan; draf menulis "ISBN: (dalam proses pengajuan)".
- **Nama di sampul**: bawaan semua penulis/kontributor; lebih dari 5 nama ditulis di pita bawah sampul dan logo pindah ke atas. Pilihan lain: editor saja (book chapter) atau "nama pertama, dkk.".
- **Sampul lebih variatif**: tata letak baru *Diagonal*, *Panel*, dan *Minimal*; palet dari warna artwork; pustaka palet per suasana (hangat, sejuk, pastel, kontras tinggi, monokrom); pilihan gaya visual, pencahayaan, dan sudut pandang di prompt.
- **Promosi**: poster "Segera terbit" tersedia selama buku belum tayang di Google Play (dengan hitung mundur), label "SEGERA TERBIT" ditambahkan.
- **Call for chapter**: rancang kerangka bab lewat Gemini (salin prompt, tempel jawaban); tabel bab menampilkan siapa yang mengambil dan statusnya, dengan tombol "Tetapkan penulis"; website menandai bab "Tersedia/Sudah diambil"; **perpanjangan batas abstrak** (riwayat, geser jadwal, label "Diperpanjang" di website dan poster, saran perpanjangan bila slot masih banyak); **Google Form otomatis** lewat skrip Apps Script: bab hilang dari pilihan begitu diambil, sinkron tiap jam dengan status di website (`slot.json`), tertutup sendiri saat batas lewat atau semua bab terisi, dan terbuka lagi bila diperpanjang.

## v1.5.0 (2026-12-08)
- **Terbitkan langsung ke website** (Website → Ekspor): tombol "Terbitkan ke larayabooks.com" membangun website, membandingkannya dengan isi repo GitHub, menampilkan ringkasan (baru · diperbarui · dihapus) untuk dikonfirmasi, lalu mengirim **hanya berkas yang berubah** dan **menghapus berkas lama** dalam satu commit. CNAME, README, .nojekyll, dan berkas verifikasi Google tidak pernah dihapus. Token GitHub (fine-grained, satu repo, Contents: Read and write) disimpan **terenkripsi AES-GCM** dengan kata sandi dashboard; ada pengingat masa berlaku. Ekspor ZIP tetap tersedia sebagai cadangan.
- **EPUB lolos EpubCheck 5** tanpa galat maupun peringatan: deskripsi kosong tidak lagi ditulis, dan pengenal buku memakai UUID sah (tetap sama antarversi) bila tanpa ISBN.
- **Bookmark PDF**: daftar isi, bab, subbab, dan bagian depan/belakang masuk ke panel bookmark PDF, sehingga Google Play Books dan pembaca PDF bisa membangun daftar isi.
- **Kalkulator harga** di tab ISBN & Terbit: penerimaan penerbit per eksemplar pada bagi hasil 52% dan 70% (harga dipisahkan dari PPN 11% bila dicentang), royalti penulis bruto sesuai persentase proyek, dan sisa penerbit; juga untuk jual langsung.
- **Lembar isian Google Play Books**: ditambah setelan salin-tempel 10–20% dan pengingat memeriksa tabel *Effective prices* serta menyetujui Persyaratan Layanan terbaru.

## v1.4.1 (2026-12-08)
- **Logo di sampul jadi menyesuaikan diri**: posisi bawaan "Otomatis" memilih area paling lengang (pojok/tepi bawah lebih diutamakan) agar tidak menabrak judul, nama penulis, bingkai, atau elemen lain; ukuran bawaan kecil dengan jarak tepi lebih lega; pilihan manual tetap tersedia. Pengaturan lama v1.4.0 otomatis beralih ke bawaan baru.
- **Sampul belakang jadi**: logo penerbit kecil menyala secara bawaan (posisi otomatis), bisa dimatikan. Impor ZIP Novela membaca sampul belakang bila ada; bila tidak ada, dashboard mengingatkan untuk mengunggahnya di tab Sampul.
- **Sampul belakang tidak lagi diberi nomor halaman dan judul berjalan**; jumlah halaman (mis. "viii + 74 hlm.") dihitung dari jumlah halaman PDF sebenarnya tanpa sampul.
- **Halaman balik judul**: logo penerbit kecil di atas blok "Diterbitkan oleh", kontak berlabel (Surel · Laman · Instagram), dan ukuran buku memakai desimal koma (14,8 × 21 cm). EPUB ikut menyesuaikan.

## v1.4.0 (2026-12-08)
- **Sampul jadi depan & belakang** (mis. dari Novela Studio): dipakai apa adanya; logo penerbit ditempel otomatis di sampul depan (posisi, versi putih/berwarna/otomatis, dan ukuran bisa diatur, atau dimatikan); sampul belakang jadi bisa diberi logo dan barcode ISBN (bisa dimatikan bila sampul sudah memuat barcode). Halaman judul dan balik judul di dalam buku tetap memuat identitas penerbit.
- **Kelengkapan Perpusnas 11/2025**: berkas *halaman preliminari* (judul, balik judul, kata pengantar, daftar isi) terpisah di paket ISBN; ISBN **dan barcode** dicetak di halaman balik judul PDF dan EPUB; panel *bukti terbit* (tautan ketersediaan permanen siap salin, tanggal bukti terbit dan serah simpan); **paket serah simpan** (PDF, EPUB, sampul, metadata); **surat pernyataan keanggotaan ISBN** di Pengaturan → Profil.
- **Paket Google Play Books** (ZIP): PDF, EPUB, sampul JPG, lembar isian berurutan sesuai formulir Pusat Partner, dan checklist publikasi.
- **Template naskah dari Google Drive**: tautan berkas Word (`/file/d/…` atau `…rtpof=true`) diubah menjadi unduhan berkas asli sehingga penomoran dan daftar isi otomatis tetap utuh; tautan folder menampilkan tombol "Lihat semua template"; pemeriksa website memperingatkan bila template berupa Google Dokumen.
- Meta deskripsi dan pratinjau tautan dipotong di batas kata dengan elipsis.
- Jawaban FAQ Google Scholar lebih akurat (tidak menjanjikan pengindeksan).
- Penamaan seragam **Google Play Books** di seluruh dashboard; teks lama milik pengguna ikut diperbarui otomatis.

## v1.3.0 (2026-12-08)
- **Identitas merek**: Profil kini punya tiga slot gambar, yaitu **logo lengkap** (simbol + nama), **logo lengkap versi putih**, dan **ikon** (simbol saja), serta isian **Identitas** dan **Tagline**. Logo bisa diunggah sebagai SVG (diubah otomatis menjadi PNG beresolusi tinggi).
- Bila logo lengkap ada, nama penerbit **tidak dicetak ulang** di sampul depan/belakang, halaman judul, kop dokumen (PDF & Word), dan header website. Kop memakai logo lengkap di kiri dan data PT rata kanan; ukuran logo di Word mengikuti proporsi aslinya.
- Ikon dipakai untuk favicon website, logo kecil dashboard, dan sampul bila logo lengkap belum ada.
- **Tagline profil menjadi slogan utama**: judul beranda website, footer, gambar Open Graph, dan sampul belakang (di bawah logo). Label kecil di beranda memakai Identitas.
- Panel "Prompt logo" disembunyikan setelah logo diunggah.

## v1.2.1 (2026-12-07)
- **Daftar isi lebih rapat dan proporsional**: judul bab 9 pt, subbab 8,5 pt, spasi 1,15. Bila baris terakhir judul terlalu penuh, kata terakhir ikut turun bersama titik penuntun (tidak ada lagi baris berisi titik saja).
- **Daftar pustaka benar-benar rata kanan-kiri**: baris disusun sendiri dengan pengukur font; hanya spasi antarkata yang dilebarkan; URL/DOI dipecah di "/" (lalu "." atau "-") tanpa celah; paragraf di bawah subjudul "Daftar Pustaka" dalam bab ikut diperlakukan sebagai entri pustaka.
- **Palet sampul**: tombol "Palet lain" (pustaka 10 palet); tiga konsep "Saran dari naskah" kini selalu memakai palet yang berbeda satu sama lain.
- **Sampul depan menampilkan logo sekaligus nama penerbit** (nama saja bila logo belum diunggah), termasuk gaya ilustrasi novel. Gaya bingkai dan tipografi menata ulang blok judul agar tidak menabrak nama penulis.

## v1.2.0 (2026-12-07)
- **Template naskah v2**: bab (15 untuk akademik, 20 untuk novel), subbab A/B/C, sub-subbab 1/2/3, dan keterangan tabel/gambar bernomor otomatis lewat Style Word; daftar isi, daftar tabel, daftar gambar sebagai field (F9); header judul buku & judul bab, footer nomor halaman; ukuran halaman = ukuran buku. Pembaca naskah mengenali nomor otomatis Word dan mengabaikan daftar buatan Word.
- **Daftar isi PDF**: titik penuntun, indentasi gantung untuk "Bab n" dan "A.", nomor halaman sejajar baris terakhir, entri tidak terbelah halaman. Daftar tabel/gambar dengan format yang sama.
- **Judul subbab dan keterangan tabel tidak tertinggal di dasar halaman**; gambar tidak terpisah dari keterangannya; laporan penyesuaian di tab Layout.
- **Daftar pustaka rata kanan-kiri** (entri dengan URL panjang tetap rata kiri; diperbaiki di v1.2.1).
- **Sampul**: nama penulis tidak terpotong di tengah (satu nama per baris bila ada gelar atau ≥3 nama); label lini "Akademika" dihapus.
- **Saran dari naskah (tanpa AI)** untuk sinopsis, konsep artwork + palet, kutipan dan poin promosi; **prompt Gemini** berisi konteks naskah untuk ketiganya.
- **Dokumen lebih ringkas**: penilaian, telaah, ringkasan pemeriksaan, dan persetujuan akhir digabung menjadi Lembar Kendali Editorial; surat ISBN hanya bila memakai ISBN; dokumen HKI hanya bila HKI dipilih.
- **Website**: tautan template naskah dari Google Drive (unduh langsung); kalimat tentang Google Play diperbaiki.

## v1.1.0 (2026-12-07)
- **Website statis** (menu Website): beranda, katalog dengan filter, halaman buku (warna mengikuti sampul, tag Google Scholar, Open Graph, cara mengutip APA, cuplikan PDF), Untuk Penulis (dua pintu: pembaca dan penulis), call for chapter, tentang, kebijakan editorial, kabar, kontak, sitemap, CNAME. Pratinjau di dashboard, ekspor ZIP untuk GitHub Pages. Hanya konten publik yang ikut; harga jasa tidak dipajang.
- Label **Segera terbit**; buku otomatis ditandai tampil di website saat paket ISBN diunduh.
- **Call for chapter**: subtema dengan kuota, model terbuka/tertutup, jadwal, status abstrak, pesan WA ke penulis, impor pendaftar dari Google Form (CSV), hitung slot otomatis, tenggat abstrak di Beranda.
- **Impor kiriman naskah** dari Google Form (CSV) menjadi penulis dan proyek baru, tanpa duplikasi.
- **Promosi multi-ukuran** (feed 4:5, story/status 9:16, grup WA 1:1) dengan kode QR dan caption terpisah IG/WA: paket per buku (segera terbit, sudah terbit, isi, carousel 5 slide, mockup), seri call for chapter (pembukaan, subtema terbuka, sisa slot, tenggat H-n, kontributor, terbit), undangan penulis akademik dan novel.
- **Penjualan langsung (WhatsApp)**: catatan penjualan, PDF bertanda nama pembeli, bukti pembelian, pesan untuk pembeli; masuk laporan, omzet PKP, dan dasar royalti.
- **PDF Rincian Layanan** untuk calon penulis (dikirim pribadi).
- Profil: WhatsApp bisnis, domain, Instagram, tautan formulir, sertifikat pendirian, dewan redaksi. Tema warna website.
- Kata yang terkesan menjual ISBN dihapus dari poster call for chapter dan nama layanan.

## v1.0.0 (2026-12-06)
Rilis pertama.
- **Proyek buku** dengan 11 tahapan yang tidak saling mengunci, lini Akademik dan Novel, jenis buku ajar, referensi, monograf, book chapter, dan novel.
- **Naskah**: baca .docx berdasarkan Style Word; cek template (judul tanpa Style, gambar/tabel tanpa keterangan, rumus, kotak teks, lacak perubahan, catatan kaki); struktur depan/bab/belakang; template .docx untuk penulis; impor ZIP Novela Studio; book chapter satu berkas per bab dengan penulis bab otomatis.
- **Editorial**: lembar penilaian, telaah, checklist kebijakan per lini, persetujuan akhir.
- **Pemeriksaan**: ejaan dengan kamus kata dasar + pemenggal imbuhan + kata majemuk, deteksi salah ketik dari kata mirip, kata tidak baku, kata depan di/ke, awalan di- terpisah, kata ganda, spasi & tanda baca, kapital, kalimat panjang, sitasi ↔ daftar pustaka, rujukan & penomoran tabel/gambar, struktur bab; kamus penerbit.
- **Layout**: PDF per lini (UNESCO 15,5×23 untuk akademik, A5 untuk novel) dengan halaman judul, hak cipta (ISBN, KDT), daftar isi, daftar tabel/gambar, nomor romawi/arab, judul berjalan; hitung halaman inti (syarat 125 halaman) dan rentang halaman per bab; PDF ber-watermark untuk ISBN; cuplikan di bawah 5 MB; EPUB 3.
- **Sampul**: prompt artwork per bidang/genre, gaya pita/bingkai/tipografi/ilustrasi, palet, uji tampilan kecil, sampul belakang dengan barcode EAN-13 ISBN, sampul jadi.
- **Promosi**: kartu pengumuman, kutipan, poin, poster call for chapter, mockup ponsel, caption.
- **ISBN & terbit**: paket berkas ISBN (ZIP), tenggat 10 hari kerja, lembar isian Google Play, paket website dengan metadata Google Scholar, serah simpan, HKI.
- **Dokumen** (PDF/.docx): surat permohonan ISBN, pernyataan keaslian, perjanjian penerbitan, surat keterangan terbit/penerimaan (per penulis atau per bab), lembar penilaian & telaah, laporan pemeriksaan, persetujuan akhir, surat kuasa & pernyataan HKI.
- **Bisnis**: daftar harga dengan riwayat dan harga khusus per proyek, invoice/penawaran (per bab untuk book chapter), pembayaran & kuitansi, biaya, pendapatan Google Play (manual atau impor CSV), royalti dengan pemotongan pajak, kas lain-lain.
- **Laporan** cash basis: laba rugi, neraca, arus kas, piutang, royalti terutang, PPh dipotong, per buku & per lini, pemantau batas PKP, estimasi PPh badan; ekspor PDF dan CSV.
- Profil penerbit (logo, stempel, tanda tangan) dengan data contoh, gerbang kata sandi, cadangan JSON dengan pengingat.
