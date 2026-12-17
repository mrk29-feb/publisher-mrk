/* ==========================================================================
   PUBLISHER STUDIO MRK: BISNIS & LAPORAN KEUANGAN (cash basis)
   Semua catatan keuangan ada di koleksi "keu" dengan field "jenis":
   invoice (termasuk penawaran) · bayar · biaya · gplay · royalti · kas_lain
   Pendapatan diakui saat uang diterima; beban saat uang dibayar.
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA;
  const B = {};
  const n = (v) => Math.round(Number(v) || 0);

  // ---------------- harga ----------------
  B.harga = (set) => (set.harga && set.harga.items) || D.HARGA_BAWAAN;
  B.ubahHarga = (setHarga, id, baru, ket) => {
    const h = setHarga || { items: PB.salin(D.HARGA_BAWAAN), riwayat: [] }; const it = h.items.find((x) => x.id === id); if (!it) return h;
    if (n(baru) !== n(it.harga)) { h.riwayat = h.riwayat || []; h.riwayat.unshift({ tanggal: new Date().toISOString(), id, nama: it.nama, lama: it.harga, baru: n(baru), ket: ket || '' }); it.harga = n(baru); }
    return h;
  };
  B.hargaItem = (p, set, id) => { const kh = p && p.keu && p.keu.harga_khusus && p.keu.harga_khusus[id]; if (kh != null && kh !== '') return n(kh); const it = B.harga(set).find((x) => x.id === id); return it ? n(it.harga) : 0; };
  B.namaItem = (set, id) => { const it = B.harga(set).find((x) => x.id === id); return it ? it.nama : id; };
  B.satuanItem = (set, id) => { const it = B.harga(set).find((x) => x.id === id); return it ? it.satuan : ''; };
  // Jumlah halaman naskah untuk tagihan: dari halaman yang disimpan Word di berkas naskah penulis (naskah asli, bukan hasil koreksi),
  // atau perkiraan dari jumlah kata bila berkas tidak menyimpannya (mis. ekspor Google Docs). Jumlah halaman hasil layout tidak mengubah harga.
  B.KATA_PER_HALAMAN = 350;
  B.halamanNaskah = (p) => {
    const nk = p && (p.naskah_asli || p.naskah); const st = (nk && nk.model && nk.model.statistik) || {}; const kata = Number(st.kata) || 0; const hw = Number(st.halaman_word) || 0;
    // angka halaman Word yang jelas basi (mis. berkas buatan program menulis "1") diabaikan
    if (hw > 0 && hw >= kata / 900) return { hal: hw, sumber: 'word', label: 'dari file Word naskah' };
    if (kata > 0) return { hal: Math.max(1, Math.ceil(kata / B.KATA_PER_HALAMAN)), sumber: 'kata', label: `perkiraan dari jumlah kata (${kata.toLocaleString('id-ID')} kata)` };
    return { hal: 0, sumber: '', label: '' };
  };
  B.estimasiHalaman = (p) => B.halamanNaskah(p).hal;
  // Baris invoice usulan dari proyek (bisa diubah sebelum disimpan)
  B.usulanBaris = (p, set, opsi) => {
    opsi = opsi || {}; const out = []; const baris = (id, qty, catatan) => out.push({ item_id: id, nama: B.namaItem(set, id), qty, satuan: B.satuanItem(set, id), harga: B.hargaItem(p, set, id), catatan: catatan || '' });
    if (PB.bookChapter(p)) { const bab = opsi.bab; baris('book_chapter_bab', 1, bab ? `Bab: ${bab.judul || '-'}` : ''); }
    else if (p.lini === 'novel') { if (p.keu.model !== 'kurasi') baris('novel_berbayar', 1); if (p.isbn && p.isbn.pakai) baris('isbn_novel', 1); }
    else { baris('paket_akademik', 1); const hal = B.estimasiHalaman(p); if (hal > 200) baris('tambahan_50_hal', Math.ceil((hal - 200) / 50), `Naskah ${hal} halaman (${B.halamanNaskah(p).label})`); }
    if (p.hki && p.hki.pilih && !PB.bookChapter(p)) baris('hki', 1);
    if (opsi.ekspres) baris('ekspres', 1);
    return out;
  };
  // ---------------- invoice dari layanan yang dipilih di proyek (p.layanan) ----------------
  // Harga pasti: paket + tambahan per kelipatan halaman (dari jumlah halaman naskah yang dikirim penulis, lihat B.halamanNaskah).
  // Promo yang dikunci di proyek (p.layanan.promo + promo_persen) mengurangi harga paket (bukan tambahan halaman).
  B.layananProyek = (p, set) => { const id = p && p.layanan && p.layanan.id; return id && set.layanan ? set.layanan.items.find((x) => x.id === id) || null : null; };
  B.halamanTagih = (p) => B.halamanNaskah(p).hal;
  B.usulanLayanan = (p, set, opsi) => {
    opsi = opsi || {}; const it = B.layananProyek(p, set); if (!it) return null; const LY = root.PBLayanan; const id = LY ? LY.idHarga(it) : 'lw_' + it.id;
    const baris = []; let diskon = 0; let halGratis = 0; const pr = p.layanan || {}; const persen = pr.promo ? Number(pr.promo_persen) || 0 : 0; const bulat = Number(((set.layanan || {}).promo || {}).bulat) || 1000;
    const promoHarga = (h) => (persen > 0 && LY ? LY.hargaPromo(h, { persen, bulat }) : h);
    const tambah = (bid, nama, qty, satuan, harga, catatan, kenaPromo) => { baris.push({ item_id: bid, nama, qty, satuan, harga: n(harga), catatan: catatan || '' }); if (kenaPromo && persen > 0) diskon += (n(harga) - promoHarga(n(harga))) * qty; };
    if (opsi.bab) { const pertama = !!opsi.pertama && n(it.harga_pertama) > 0; tambah(pertama ? id + '_p' : id, pertama ? `${it.nama}: ${it.ket_pertama || 'harga pertama'}` : it.nama, 1, it.satuan || 'bab', pertama ? it.harga_pertama : it.harga, `Bab: ${opsi.bab.judul || '-'}`, it.promo !== false); }
    else {
      tambah(id, it.nama, 1, it.satuan || 'judul', it.harga, '', it.promo !== false);
      const hal = B.halamanTagih(p); const batas = n(it.hal_termasuk); const blok = n(it.tambah_blok) || 50;
      if (hal && batas && hal > batas && n(it.tambah_harga)) { const q = Math.ceil((hal - batas) / blok); tambah(id + '_t', `${it.nama}: tambahan ${blok} halaman`, q, `${blok} hlm`, it.tambah_harga, `Naskah ${hal} halaman, ${B.halamanNaskah(p).label} (termasuk harga paket: ${batas} halaman)`, false);
        // kelebihan halaman bisa digratiskan per proyek (mis. klien pertama): baris tetap tampil dengan harga normal, lalu dipotong 100%
        if (pr.tambahan_hal_gratis) halGratis = q * n(it.tambah_harga); }
    }
    if (p.hki && p.hki.pilih && !opsi.bab && B.harga(set).some((x) => x.id === 'hki')) tambah('hki', B.namaItem(set, 'hki'), 1, B.satuanItem(set, 'hki'), B.hargaItem(p, set, 'hki'), '', false);
    // naskah di luar template: Penyesuaian Naskah di atas harga paket (tidak ikut promo); bisa digratiskan per proyek (potongan 100% baris ini)
    const pn = LY && LY.tambahanTemplate ? LY.tambahanTemplate(set) : null; const catat = [];
    if (pn && pr.penyesuaian && !opsi.bab && pn.id !== it.id) { tambah(LY.idHarga(pn), pn.nama, 1, pn.satuan || 'judul', pn.harga, 'Naskah di luar template penerbit', false); if (pr.penyesuaian_gratis && n(pn.harga)) { diskon += n(pn.harga); catat.push(`${pn.nama} digratiskan${pr.penyesuaian_alasan ? ' (' + pr.penyesuaian_alasan + ')' : ''}.`); } }
    const alasanHal = String(pr.tambahan_hal_alasan || '').trim() || 'Promo klien pertama';
    if (halGratis) { diskon += halGratis; catat.push(`Kelebihan halaman digratiskan (${alasanHal}).`); }
    if (persen > 0) catat.unshift(`Potongan ${pr.promo_nama || 'promo'} ${persen}% atas harga paket.`);
    const hasil = { baris, diskon: Math.round(diskon), catatan: catat.join(' ') };
    // label potongan dirinci bila kelebihan halaman digratiskan, supaya penulis melihat nilai yang dibebaskan
    if (halGratis) hasil.diskon_label = [persen > 0 ? `Potongan ${pr.promo_nama || 'promo'} ${persen}%` : '', pn && pr.penyesuaian && pr.penyesuaian_gratis && !opsi.bab && pn.id !== it.id && n(pn.harga) ? `${pn.nama} gratis` : '', `${alasanHal}: gratis kelebihan halaman`].filter(Boolean).join(' + ');
    return hasil;
  };
  B.total = (inv) => Math.max(0, inv.baris.reduce((s, b) => s + n(b.qty) * n(b.harga), 0) - n(inv.diskon));

  // ---------------- status invoice ----------------
  B.terbayar = (inv, keu) => keu.filter((x) => x.jenis === 'bayar' && x.invoice_id === inv.id).reduce((s, x) => s + n(x.jumlah), 0);
  // invoice layanan gratis (potongan 100%, total Rp0) otomatis dihitung lunas tanpa catatan pembayaran
  B.gratis = (inv) => !!inv && (inv.baris || []).some((b) => n(b.qty) * n(b.harga) > 0) && B.total(inv) <= 0;
  B.status = (inv, keu) => { if (inv.jenis_dok === 'penawaran') return 'penawaran'; if (inv.batal) return 'batal'; if (B.gratis(inv)) return 'lunas'; const t = B.terbayar(inv, keu); return t <= 0 ? 'belum' : t >= inv.total ? 'lunas' : 'sebagian'; };
  B.LABEL_STATUS = { penawaran: 'Penawaran', belum: 'Belum dibayar', sebagian: 'Dibayar sebagian', lunas: 'Lunas', batal: 'Batal' };

  // ---------------- royalti ----------------
  B.persenRoyalti = (p, set) => (p.keu && p.keu.model === 'tanpa_royalti' ? 0 : p.keu && p.keu.royalti_persen != null && p.keu.royalti_persen !== '' ? Number(p.keu.royalti_persen) : (p.keu && p.keu.model === 'kurasi' ? (set.royalti || D.ROYALTI_BAWAAN).kurasi_persen : (set.royalti || D.ROYALTI_BAWAAN).berbayar_persen));
  B.penerimaRoyalti = (p) => {
    if (p.keu && p.keu.model === 'tanpa_royalti') return [];
    if (PB.bookChapter(p)) { const ids = []; (p.bab_penulis || []).filter((b) => !['ditolak', 'abstrak'].includes(b.status)).forEach((b) => (b.penulis_ids || []).forEach((id) => { if (!ids.includes(id)) ids.push(id); })); return ids.map((id) => ({ penulis_id: id, porsi: ids.length ? 100 / ids.length : 0 })); }
    const pen = (p.penulis || []).filter((x) => x.peran !== 'editor'); const ada = pen.some((x) => Number(x.porsi) > 0);
    return pen.map((x) => ({ penulis_id: x.penulis_id, porsi: ada ? Number(x.porsi) || 0 : 100 / (pen.length || 1) }));
  };
  B.dalamPeriode = (tgl, periode) => { const t = PB.iso(tgl); if (/^\d{4}-\d{2}$/.test(periode)) return t.slice(0, 7) === periode; if (/^\d{4}-Q[1-4]$/.test(periode)) { const q = +periode.slice(-1); const m = +t.slice(5, 7); return t.slice(0, 4) === periode.slice(0, 4) && Math.ceil(m / 3) === q; } if (/^\d{4}-S[12]$/.test(periode)) { const s = +periode.slice(-1); const m = +t.slice(5, 7); return t.slice(0, 4) === periode.slice(0, 4) && (m <= 6 ? 1 : 2) === s; } return t.slice(0, 4) === String(periode); };
  B.labelPeriode = (periode) => { if (/^\d{4}-\d{2}$/.test(periode)) return PB.bulanID(periode); if (/Q/.test(periode)) return `Triwulan ${periode.slice(-1)} ${periode.slice(0, 4)}`; if (/S/.test(periode)) return `Semester ${periode.slice(-1)} ${periode.slice(0, 4)}`; return 'Tahun ' + periode; };
  B.hitungRoyalti = (p, periode, keu, kamus, set) => {
    const pajak = Object.assign({}, D.PAJAK_BAWAAN, set.pajak || {});
    const gplay = keu.filter((x) => x.jenis === 'gplay' && x.proyek_id === p.id && B.dalamPeriode(x.tanggal, periode)).reduce((s, x) => s + n(x.jumlah_idr), 0);
    const langsung = keu.filter((x) => x.jenis === 'jual' && !x.batal && x.proyek_id === p.id && B.dalamPeriode(x.tanggal, periode)).reduce((s, x) => s + n(x.jumlah), 0);
    const dasar = gplay + langsung;
    const persen = B.persenRoyalti(p, set); const pool = dasar * persen / 100;
    const baris = B.penerimaRoyalti(p).map((r) => { const o = kamus[r.penulis_id] || {}; const tarif = o.jenis_wp === 'badan' ? Number(pajak.pph_royalti_badan) : Number(pajak.pph_royalti_op); const bruto = Math.round(pool * r.porsi / 100); const pph = Math.round(bruto * tarif / 100); return { penulis_id: r.penulis_id, porsi: Math.round(r.porsi * 100) / 100, bruto, tarif_pph: tarif, pph, neto: bruto - pph, dibayar: '' }; });
    return { id: PB.id('ry'), jenis: 'royalti', periode, periode_label: B.labelPeriode(periode), proyek_id: p.id, proyek_judul: p.judul, dasar, dasar_gplay: gplay, dasar_langsung: langsung, persen, tanggal: PB.hariIni(), baris };
  };

  // ---------------- laporan (cash basis) ----------------
  B.laporan = (keu, dari, sampai, set, proyek) => {
    const dalam = (t) => PB.dalamPeriode(t, dari, sampai); const sebelum = (t) => PB.dalamPeriode(t, null, sampai);
    const pajak = Object.assign({}, D.PAJAK_BAWAAN, set.pajak || {});
    const inv = keu.filter((x) => x.jenis === 'invoice'); const invById = Object.fromEntries(inv.map((x) => [x.id, x]));
    const kas = { masuk: [], keluar: [] };
    keu.forEach((x) => {
      if (x.jenis === 'bayar') kas.masuk.push({ tanggal: x.tanggal, jumlah: n(x.jumlah), pos: 'jasa', ket: `Pembayaran ${(invById[x.invoice_id] || {}).nomor || ''}`, proyek_id: (invById[x.invoice_id] || {}).proyek_id });
      else if (x.jenis === 'gplay') kas.masuk.push({ tanggal: x.tanggal, jumlah: n(x.jumlah_idr), pos: 'ebook', ket: `Google Play ${x.keterangan || ''}`.trim(), proyek_id: x.proyek_id });
      else if (x.jenis === 'jual' && !x.batal) kas.masuk.push({ tanggal: x.tanggal, jumlah: n(x.jumlah), pos: 'langsung', ket: `Penjualan langsung ${x.nomor || ''} ${x.pembeli || ''}`.trim(), proyek_id: x.proyek_id });
      else if (x.jenis === 'biaya') kas.keluar.push({ tanggal: x.tanggal, jumlah: n(x.jumlah), pos: 'biaya_' + x.kategori, ket: x.keterangan || '', proyek_id: x.proyek_id });
      else if (x.jenis === 'kas_lain') { const j = D.JENIS_KAS_LAIN.find((k) => k.id === x.tipe) || { arah: 'masuk' }; (j.arah === 'masuk' ? kas.masuk : kas.keluar).push({ tanggal: x.tanggal, jumlah: n(x.jumlah), pos: x.tipe, ket: x.keterangan || '' }); }
      else if (x.jenis === 'royalti') (x.baris || []).forEach((b) => { if (b.dibayar) { kas.keluar.push({ tanggal: b.dibayar, jumlah: n(b.neto), pos: 'royalti_neto', bruto: n(b.bruto), pph: n(b.pph), ket: `Royalti ${x.periode_label || x.periode}`, proyek_id: x.proyek_id, penulis_id: b.penulis_id }); } });
    });
    const jumlah = (arr, f) => arr.filter(f).reduce((s, x) => s + x.jumlah, 0);
    // Laba rugi periode
    const jasa = jumlah(kas.masuk, (x) => x.pos === 'jasa' && dalam(x.tanggal));
    const ebook = jumlah(kas.masuk, (x) => x.pos === 'ebook' && dalam(x.tanggal));
    const langsung = jumlah(kas.masuk, (x) => x.pos === 'langsung' && dalam(x.tanggal));
    const lain = jumlah(kas.masuk, (x) => x.pos === 'pendapatan_lain' && dalam(x.tanggal));
    const royaltiBruto = kas.keluar.filter((x) => x.pos === 'royalti_neto' && dalam(x.tanggal)).reduce((s, x) => s + x.bruto, 0);
    const beban = D.KATEGORI_BIAYA.map((k) => ({ id: k.id, nama: k.nama, jumlah: jumlah(kas.keluar, (x) => x.pos === 'biaya_' + k.id && dalam(x.tanggal)) })).filter((x) => x.jumlah);
    const totalBeban = beban.reduce((s, x) => s + x.jumlah, 0) + royaltiBruto;
    const pendapatanUsaha = jasa + ebook + langsung; const laba = pendapatanUsaha + lain - totalBeban;
    // Estimasi PPh badan (tahunan; untuk periode kurang dari setahun hanya gambaran)
    const tarif = Number(pajak.tarif_pph_badan) / 100; let pph = 0; let ketPph = '';
    if (laba > 0) {
      if (pajak.fasilitas_31e && pendapatanUsaha <= Number(pajak.batas_31e_omzet)) {
        const bagian = pendapatanUsaha <= Number(pajak.batas_31e_bagian) ? laba : laba * Number(pajak.batas_31e_bagian) / (pendapatanUsaha || 1);
        pph = bagian * tarif * 0.5 + (laba - bagian) * tarif; ketPph = `Fasilitas pengurangan tarif 50% atas bagian penghasilan dari peredaran bruto s.d. ${PB.rupiah(pajak.batas_31e_bagian)}.`;
      } else { pph = laba * tarif; ketPph = 'Tarif umum tanpa fasilitas.'; }
    }
    // Neraca per tanggal "sampai" (dari awal pencatatan)
    const kasAkhir = jumlah(kas.masuk, (x) => sebelum(x.tanggal)) - jumlah(kas.keluar, (x) => sebelum(x.tanggal));
    const pphDipotong = kas.keluar.filter((x) => x.pos === 'royalti_neto' && sebelum(x.tanggal)).reduce((s, x) => s + x.pph, 0);
    const pphDisetor = jumlah(kas.keluar, (x) => x.pos === 'setor_pph' && sebelum(x.tanggal));
    const modal = jumlah(kas.masuk, (x) => x.pos === 'modal' && sebelum(x.tanggal)); const prive = jumlah(kas.keluar, (x) => x.pos === 'prive' && sebelum(x.tanggal));
    const pphBadanDisetor = jumlah(kas.keluar, (x) => x.pos === 'setor_pph_badan' && sebelum(x.tanggal));
    const labaKumulatif = jumlah(kas.masuk, (x) => ['jasa', 'ebook', 'langsung', 'pendapatan_lain'].includes(x.pos) && sebelum(x.tanggal)) - jumlah(kas.keluar, (x) => x.pos.startsWith('biaya_') && sebelum(x.tanggal)) - kas.keluar.filter((x) => x.pos === 'royalti_neto' && sebelum(x.tanggal)).reduce((s, x) => s + x.bruto, 0);
    const neraca = { kas: kasAkhir, utang_pph: pphDipotong - pphDisetor, modal, laba_ditahan: labaKumulatif - pphBadanDisetor, prive };
    neraca.total_aset = neraca.kas; neraca.total_pasiva = neraca.utang_pph + neraca.modal + neraca.laba_ditahan - neraca.prive; neraca.seimbang = Math.abs(neraca.total_aset - neraca.total_pasiva) < 1;
    // Memo (tidak dicatat dalam cash basis)
    const piutang = inv.filter((x) => x.jenis_dok !== 'penawaran' && !x.batal && sebelum(x.tanggal)).map((x) => ({ id: x.id, nomor: x.nomor, tanggal: x.tanggal, jatuh_tempo: x.jatuh_tempo, proyek_judul: x.proyek_judul, penulis_id: x.penulis_id, ditujukan: x.ditujukan, total: x.total, terbayar: B.terbayar(x, keu.filter((k) => sebelum(k.tanggal))) })).map((x) => Object.assign(x, { sisa: x.total - x.terbayar })).filter((x) => x.sisa > 0);
    const utangRoyalti = []; keu.filter((x) => x.jenis === 'royalti').forEach((r) => (r.baris || []).forEach((b) => { if (!b.dibayar || !sebelum(b.dibayar)) utangRoyalti.push({ royalti_id: r.id, periode: r.periode_label || r.periode, proyek_judul: r.proyek_judul, penulis_id: b.penulis_id, bruto: b.bruto, pph: b.pph, neto: b.neto }); }));
    // Arus kas per bulan dalam periode
    const bulan = {}; [...kas.masuk.map((x) => Object.assign({ arah: 1 }, x)), ...kas.keluar.map((x) => Object.assign({ arah: -1 }, x))].filter((x) => dalam(x.tanggal)).forEach((x) => { const k = PB.iso(x.tanggal).slice(0, 7); const b = bulan[k] || (bulan[k] = { bulan: k, masuk: 0, keluar: 0 }); if (x.arah > 0) b.masuk += x.jumlah; else b.keluar += x.jumlah; });
    const saldoAwal = jumlah(kas.masuk, (x) => dari && PB.iso(x.tanggal) < dari) - jumlah(kas.keluar, (x) => dari && PB.iso(x.tanggal) < dari);
    let saldo = saldoAwal; const arus = Object.values(bulan).sort((a, b) => a.bulan.localeCompare(b.bulan)).map((b) => { saldo += b.masuk - b.keluar; return Object.assign(b, { saldo }); });
    // PPh dipotong per bulan per penulis (bahan bukti potong)
    const pphMasa = kas.keluar.filter((x) => x.pos === 'royalti_neto' && dalam(x.tanggal)).map((x) => ({ bulan: PB.iso(x.tanggal).slice(0, 7), tanggal: x.tanggal, penulis_id: x.penulis_id, bruto: x.bruto, pph: x.pph, ket: x.ket }));
    // Per buku & per lini
    const perBuku = {}; const tambah = (pid, k, v) => { if (!pid) pid = '_umum'; const r = perBuku[pid] || (perBuku[pid] = { proyek_id: pid, jasa: 0, ebook: 0, biaya: 0, royalti: 0 }); r[k] += v; };
    kas.masuk.filter((x) => dalam(x.tanggal) && ['jasa', 'ebook', 'langsung'].includes(x.pos)).forEach((x) => tambah(x.proyek_id, x.pos === 'jasa' ? 'jasa' : 'ebook', x.jumlah));
    kas.keluar.filter((x) => dalam(x.tanggal) && x.pos.startsWith('biaya_')).forEach((x) => tambah(x.proyek_id, 'biaya', x.jumlah));
    kas.keluar.filter((x) => dalam(x.tanggal) && x.pos === 'royalti_neto').forEach((x) => tambah(x.proyek_id, 'royalti', x.bruto));
    const daftarBuku = Object.values(perBuku).map((r) => Object.assign(r, { laba: r.jasa + r.ebook - r.biaya - r.royalti }));
    const perLini = {}; daftarBuku.forEach((r) => { const pr = (proyek || []).find((x) => x.id === r.proyek_id); const l = pr ? pr.lini : '_umum'; const t = perLini[l] || (perLini[l] = { lini: l, jasa: 0, ebook: 0, biaya: 0, royalti: 0, laba: 0 }); ['jasa', 'ebook', 'biaya', 'royalti', 'laba'].forEach((k) => { t[k] += r[k]; }); });
    // Rekap per bulan dalam periode (laba rugi ringkas tiap bulan, cash basis)
    const rekapBulan = []; if (dari && sampai) { let k = dari.slice(0, 7); const akhir = sampai.slice(0, 7); let jaga = 0;
      while (k <= akhir && jaga++ < 120) { const diBulan = (t) => PB.iso(t).slice(0, 7) === k;
        const r = { bulan: k, jasa: jumlah(kas.masuk, (x) => x.pos === 'jasa' && diBulan(x.tanggal)), ebook: jumlah(kas.masuk, (x) => ['ebook', 'langsung'].includes(x.pos) && diBulan(x.tanggal)), lain: jumlah(kas.masuk, (x) => x.pos === 'pendapatan_lain' && diBulan(x.tanggal)), beban: jumlah(kas.keluar, (x) => x.pos.startsWith('biaya_') && diBulan(x.tanggal)), royalti: kas.keluar.filter((x) => x.pos === 'royalti_neto' && diBulan(x.tanggal)).reduce((a, x) => a + x.bruto, 0) };
        r.pendapatan = r.jasa + r.ebook + r.lain; r.laba = r.pendapatan - r.beban - r.royalti; rekapBulan.push(r);
        const [y, m] = k.split('-').map(Number); k = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; } }
    // Royalti per penulis: dibayar dalam periode dan yang masih terutang per tanggal akhir
    const perPenulis = {}; const pp = (id) => perPenulis[id] || (perPenulis[id] = { penulis_id: id, bruto: 0, pph: 0, neto: 0, terutang: 0, buku: new Set() });
    kas.keluar.filter((x) => x.pos === 'royalti_neto' && dalam(x.tanggal)).forEach((x) => { const r = pp(x.penulis_id); r.bruto += x.bruto; r.pph += x.pph; r.neto += x.jumlah; const b = (proyek || []).find((q) => q.id === x.proyek_id); if (b) r.buku.add(b.judul); });
    utangRoyalti.forEach((x) => { const r = pp(x.penulis_id); r.terutang += n(x.neto); if (x.proyek_judul) r.buku.add(x.proyek_judul); });
    const royaltiPenulis = Object.values(perPenulis).map((r) => Object.assign(r, { buku: Array.from(r.buku) }));
    // Omzet tahun berjalan (pemantau batas PKP)
    const th = (sampai || PB.hariIni()).slice(0, 4);
    const omzetTahun = jumlah(kas.masuk, (x) => ['jasa', 'ebook', 'langsung'].includes(x.pos) && PB.iso(x.tanggal).slice(0, 4) === th);
    // nilai layanan gratis (informasi, bukan pendapatan): invoice gratis dalam periode, per alasan
    const gratisMap = {}; inv.filter((x) => x.jenis_dok !== 'penawaran' && !x.batal && B.gratis(x) && dalam(x.tanggal)).forEach((x) => { const lbl = (x.gratis && x.gratis.label) || 'lainnya'; const g = (gratisMap[lbl] = gratisMap[lbl] || { alasan: lbl, jumlah: 0, nilai: 0, buku: [] }); g.jumlah++; g.nilai += x.baris.reduce((a, b) => a + n(b.qty) * n(b.harga), 0); if (x.proyek_judul && !g.buku.includes(x.proyek_judul)) g.buku.push(x.proyek_judul); });
    const gratis = Object.values(gratisMap).sort((a, b) => b.nilai - a.nilai);
    return { dari, sampai, laba_rugi: { jasa, ebook, langsung, lain, pendapatan: pendapatanUsaha + lain, beban, royalti: royaltiBruto, total_beban: totalBeban, laba, pph_estimasi: Math.round(pph), ket_pph: ketPph, laba_bersih: Math.round(laba - pph) }, neraca, piutang, utang_royalti: utangRoyalti, arus, saldo_awal: saldoAwal, pph_masa: pphMasa, rekap_bulan: rekapBulan, royalti_penulis: royaltiPenulis, per_buku: daftarBuku, per_lini: Object.values(perLini), omzet_tahun: omzetTahun, batas_pkp: Number(pajak.batas_pkp), tahun: th, gratis };
  };

  // ---------------- CSV (pemisah titik koma; terbuka langsung di Excel Indonesia) ----------------
  B.csv = (baris) => '﻿' + baris.map((r) => r.map((v) => { const s = v == null ? '' : String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');

  root.PBBisnis = B;
})(typeof window !== 'undefined' ? window : globalThis);
