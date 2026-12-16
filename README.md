# Publisher Studio MRK (v1.19.0)

Dashboard penerbit buku digital untuk GitHub Pages, **tanpa AI**. Satu tempat untuk seluruh alur satu buku: naskah .docx → cek template → penilaian & telaah → pemeriksaan bahasa → layout PDF/EPUB → sampul & promosi → berkas ISBN → terbit (Google Play, website, Google Scholar) → pascaterbit (serah simpan, HKI, surat keterangan), ditambah modul bisnis dan laporan keuangan.

Lini awal: **Akademik** (buku ajar, buku referensi, monograf, book chapter) dan **Novel**. Struktur lini disiapkan untuk ditambah.

## Isi folder

| Berkas | Fungsi |
|---|---|
| `index.html`, `css/app.css` | Halaman dashboard |
| `js/data.js` | Nilai bawaan: tahapan, lini, jenis buku, harga, pajak, checklist, teks perjanjian, bank prompt sampul, kata tidak baku |
| `js/core.js` | Utilitas, model proyek, tenggat, penomoran surat, terbilang, validasi ISBN |
| `js/store.js` | Penyimpanan di browser (IndexedDB) dan cadangan JSON |
| `js/docx.js` | Membaca .docx (berdasarkan Style Word) dan membuat .docx (template naskah, surat) |
| `js/periksa.js` | Pemeriksa naskah berbasis aturan: ejaan, kata tidak baku, kata depan, tanda baca, sitasi ↔ pustaka (termasuk tahun yang beda), keseragaman format daftar pustaka dan sitasi, rujukan tabel/gambar, tabel lebar/bersel gabung, gambar buram/melayang, tabel/gambar tanpa sumber, serta rencana perbaikan aman (Terapkan perbaikan) |
| `js/kamus.js` | Kamus kata dasar bahasa Indonesia (±30.000 kata, dari Sastrawi, MIT); dimuat hanya saat pemeriksaan |
| `js/tata.js` | Layout buku: PDF (pdfmake, dua lintasan), PDF ber-watermark untuk ISBN, cuplikan, EPUB 3 |
| `js/sampul.js` | Sampul depan & belakang, barcode ISBN, prompt artwork, kartu promosi, mockup |
| `js/dokumen.js` | Dokumen administrasi dalam PDF dan .docx |
| `js/bisnis.js` | Harga, invoice, royalti, laporan keuangan cash basis |
| `js/bisac.js` | Daftar kode subjek BISAC pilihan dan pencarian/saran kode |
| `js/layanan.js`, `js/hal-layanan.js` | Layanan Penerbitan: daftar layanan dengan tombol tampil/sembunyi, promo awal, laman `<website>/layanan/` |
| `js/flyer.js`, `js/hal-flyer.js` | Menu Flyer: flyer layanan (Akademik/Fiksi) dari data Layanan Penerbitan, Flyer Bebas, QR luring, unduh feed/story/A4 PDF, halaman Kabar Terbaru |
| `js/kado.js`, `js/hal-kado.js` | Menu Kotak Kado: kado novel bernama penerima (cicip atau utuh), kunci kode, EPUB/PDF bertanda, undangan, kirim ke website |
| `situs-kado/` | Templat halaman penerima di `<website>/kado/`: kotak berpita, surat dari Lia, pembaca dengan pita pembatas, story dan video 7 detik (MP4 via WebCodecs, pustaka `mp4-muxer.js` dan `fix-webm-duration.js` berlisensi MIT) |
| `js/hal-hki.js` | Menu HKI: formulir data ciptaan, KTP, surat pernyataan, persetujuan, status pencatatan |
| `js/formulir.js` | Membaca isian Google Form kirim naskah: penulis pendamping, bidang ilmu/genre, NIDN, nama pena, isian lain |
| `js/ui.js`, `js/hal-*.js` | Antarmuka |
| `js/kunci.js`, `alat/ganti-sandi.html` | Gerbang kata sandi dan alat ganti sandi |
| `js/vendor/`, `fonts/` | pdfmake & JSZip (MIT), huruf Source Serif 4, Source Sans 3, Lora, DM Serif Display (SIL OFL) |
| `tests/` | Uji otomatis (tidak wajib diunggah ke Pages) |

## Website penerbit
Menu **Website → Ekspor** membangun seluruh website statis (ZIP). Unggah isinya ke repository GitHub milik akun penerbit, aktifkan GitHub Pages, lalu pasang domain sendiri (petunjuk lengkap ada di `BACA-DULU.txt` di dalam ZIP). Website hanya memuat konten publik. Harga jasa hanya muncul di laman Layanan Penerbitan.

## Layanan Penerbitan
Menu **Website → Layanan Penerbitan** mengatur laman `<website>/layanan/`.
1. Setiap layanan punya tombol **Tampil di website** dan masuk ke salah satu kelompok (**Paket Penerbitan** atau **Pengembangan Naskah**). Layanan yang dimatikan tetap tersimpan dan tetap bisa dipakai di invoice. Tambah, ubah, urutkan (↑ ↓), atau hapus layanan di sana. Harga, harga pertama (mis. bab 1), biaya tambahan halaman, dan harga bundel ikut ke Bisnis → Daftar harga (baris bertanda "Layanan Penerbitan"), dan sebaliknya.
2. Harga pasti. Keterangan di kartu dibangun otomatis dari isian minimal halaman, halaman termasuk harga, biaya tambahan per kelipatan halaman, maksimal halaman per bab/karya, dan jumlah per buku, misalnya "Minimal 49 halaman, termasuk hingga 250 halaman, +Rp50.000 per 50 halaman berikutnya". Kartu juga memuat 3–5 manfaat, detail alur, pita unggulan (opsional), dan tombol **Hubungi Kami** yang membuka WhatsApp dengan nama paket. Tidak ada keranjang, formulir bayar, atau nomor rekening.
3. **Promo** (mis. Program Perintis) berlaku untuk harga paket dan harga pertama layanan yang ikut promo: nyala/mati, persen, tanggal berakhir (akhir hari WITA), kuota, dan kuota terpakai. Kartu menampilkan harga coret, harga promo (dibulatkan ke bawah ke ribuan, bisa diubah), dan sisa kuota. Promo hilang otomatis setelah tanggal berakhir (dicek di browser pengunjung), saat kuota penuh, atau saat dimatikan. Kuota terpakai diperbarui manual, lalu terbitkan ulang website.
4. Kata ISBN tidak boleh muncul di laman ini (Perpusnas 11/2025 Pasal 5 ayat 2 huruf a). Layanan yang teksnya menyebut ISBN tidak ditampilkan dan muncul peringatan merah.
5. **Pratinjau laman** untuk melihat hasilnya, lalu **Terbitkan website** (atau Website → Ekspor & unggah).

Halaman buku book chapter di website punya tombol **Kutip bab ini** di setiap bab: sitasi APA (penulis bab, tahun, judul bab, editor, judul buku, rentang halaman dari hasil tata letak, penerbit, URL) dengan tombol salin. Bila rentang halaman belum ada, halaman tidak ditulis.

## Kotak Kado
Menu **Kotak Kado** membuat kado novel bernama penerima dari novel yang tata letaknya sudah Selesai.
1. Pilih novel, jenis kado (**cicip**: rentang bab sebelum rilis, atau **utuh**: novel lengkap), nama penerima, surat, dan satu kutipan dari rekomendasi.
2. **Buat kado (draf)**: isi kado (teks pembaca, EPUB, PDF bertanda "Kado untuk (nama)") dikunci dengan kode unik NAMA-XXXX dan disimpan di browser.
3. **Kirim semua draf**: satu commit ke repo website memakai token dari menu Website. Berkas `kado/k/*.bin` terenkripsi; nama penerima tidak terbaca di repo. Tidak ada berkas lain yang dihapus, dan penerbitan website penuh tidak pernah menghapus `kado/k/`.
4. **Undangan**: gambar 1080×1350 dengan kode QR, plus pesan WA/DM siap salin.
Penerima membuka `<website>/kado/`, memasukkan kode, membuka kotak, membaca surat dari Lia, melihat sampul, lalu membaca di browser (posisi terakhir dan pita pembatas tersimpan di perangkatnya), mengunduh EPUB/PDF, dan membuat story atau video ±6 detik.

## Kata sandi

Kata sandi diminta setiap kali dashboard dibuka (tidak ada lagi pilihan "ingat saya"). Untuk mengganti: buka `alat/ganti-sandi.html`, salin baris `GARAM` dan `HASH` ke `js/kunci.js`, lalu commit. Gerbang ini menghalangi pengunjung iseng; kode situs tetap publik. Setelah sandi diganti, simpan ulang token GitHub di tab Website karena token dikunci dengan sandi lama.

## Data & cadangan

Semua data (proyek, naskah, penulis, keuangan, pengaturan) tersimpan **di browser perangkat yang dipakai**, bukan di GitHub. Unduh cadangan dari menu **Cadangan** secara rutin (dashboard mengingatkan setiap 7 hari) dan pulihkan berkas itu bila berpindah perangkat. Sejak v1.8.0 berkas cadangan dikunci dengan kata sandi dashboard (cadangan lama yang belum terkunci tetap bisa dipulihkan). Pindaian KTP untuk HKI tidak ikut cadangan dan hanya tersimpan di perangkat.

## Batas yang perlu diketahui

- Pemeriksa ejaan berbasis aturan; salah ketik yang membentuk kata benar tidak tertangkap.
- Rumus Equation Editor ditampilkan sebagai teks sederhana; sebaiknya disisipkan sebagai gambar.
- Unggah ke Perpusnas, Google Play, dan DJKI tetap dilakukan manual; dashboard menyiapkan berkasnya.
- Laporan keuangan dan estimasi PPh adalah bahan kerja, bukan SPT. Tarif dan aturan pajak bisa diubah di Pengaturan → Pajak.

## Menjalankan uji (opsional)

```
node tests/uji_periksa.js
node tests/uji_penomoran.js
node tests/uji_perbaikan.js
node tests/uji_bisnis.js
node tests/uji_layanan.js
node tests/uji_web_otomatis.js
node tests/uji_luar_template.js
node tests/uji_formulir.js
python3 tests/buat_fixture.py && python3 tests/uji_browser.py   # butuh python-docx, Pillow, Playwright
```
