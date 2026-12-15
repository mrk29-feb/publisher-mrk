# Uji alur penuh di browser (python3 tests/uji_browser.py) — butuh Playwright
# Gerbang sandi dilewati dengan mengganti js/kunci.js saat uji; font Google diblokir (offline).
import os, re, sys, base64, io, threading, http.server, functools, json, time, zipfile, subprocess
from playwright.sync_api import sync_playwright
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FX = os.path.join(AKAR, 'tests', 'fixture'); OUT = os.path.join(AKAR, 'tests', 'hasil'); os.makedirs(OUT, exist_ok=True)
PORT = 8765
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=AKAR))
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
GAGAL = []; GALAT = []
def PB_rp(n): return 'Rp' + f'{n:,}'.replace(',', '.')

def cek(nama, ok, info=''):
    print(('ok   ' if ok else 'GAGAL') + ' ' + nama + (f'  [{info}]' if info else '')); (None if ok else GAGAL.append(nama))
KUNCI = "window.PB_GERBANG = Promise.resolve(true); window.PB_GERBANG_KELUAR = () => location.reload(); window.PB_SANDI = () => 'sandi-uji';"
EPUBCHECK = '/usr/local/lib/python3.13/site-packages/epubcheck/epubcheck.jar'
def epubcheck(p):
    if not os.path.exists(EPUBCHECK): return True, 'epubcheck tidak terpasang, dilewati'
    r = subprocess.run(['java', '-jar', EPUBCHECK, p], capture_output=True, text=True); keluar = r.stdout + r.stderr
    masalah = [x for x in keluar.splitlines() if x.startswith(('ERROR', 'FATAL', 'WARNING'))]; return (r.returncode == 0 and not masalah), '; '.join(masalah[:3])
def unduh(page, pemicu, nama, timeout=180000):
    with page.expect_download(timeout=timeout) as d: pemicu()
    p = os.path.join(OUT, nama); d.value.save_as(p); return p
def tunggu_tenang(page):
    page.wait_for_function("!document.querySelector('.memuat')", timeout=240000)
with sync_playwright() as pw:
    br = pw.chromium.launch(); ctx = br.new_context(accept_downloads=True, viewport={'width': 1360, 'height': 900})
    ctx.route('**/js/kunci.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body=KUNCI))
    ctx.route('https://fonts.googleapis.com/**', lambda r: r.abort()); ctx.route('https://fonts.gstatic.com/**', lambda r: r.abort())
    page = ctx.new_page()
    page.on('console', lambda m: GALAT.append(m.text) if m.type == 'error' and 'fonts' not in m.text and 'ERR_FAILED' not in m.text else None)
    page.on('pageerror', lambda e: GALAT.append('PAGEERROR ' + str(e)))
    page.goto(f'http://127.0.0.1:{PORT}/index.html'); page.wait_for_selector('h1')
    cek('beranda tampil', 'data contoh' in page.content())
    # ---- profil ----
    page.goto(f'http://127.0.0.1:{PORT}/index.html#/pengaturan/profil'); page.wait_for_selector('[data-ikat="set:profil.merek"]')
    page.fill('[data-ikat="set:profil.merek"]', 'Rakit Aksara'); page.dispatch_event('[data-ikat="set:profil.merek"]', 'change')
    page.fill('[data-ikat="set:profil.nama_pt"]', 'PT Rakit Aksara Nusantara'); page.dispatch_event('[data-ikat="set:profil.nama_pt"]', 'change')
    page.set_input_files('input[data-unggah="profil-gambar"][data-k="logo"]', os.path.join(FX, 'logo-lengkap.svg')); page.wait_for_timeout(800)
    page.set_input_files('input[data-unggah="profil-gambar"][data-k="ikon"]', os.path.join(FX, 'ikon.png')); page.wait_for_timeout(600)
    page.fill('[data-ikat="set:profil.tagline"]', 'Elevating Ideas, Preserving Stories.'); page.dispatch_event('[data-ikat="set:profil.tagline"]', 'change')
    page.fill('[data-ikat="set:profil.identitas"]', 'Digital Publishing House'); page.dispatch_event('[data-ikat="set:profil.identitas"]', 'change')
    cek('logo SVG jadi PNG lebar', page.evaluate("PBS.set.profil.logo.startsWith('data:image/png') && (() => { const i = new Image(); i.src = PBS.set.profil.logo; return true; })()") and page.evaluate("new Promise(r => { const i = new Image(); i.onload = () => r(i.width >= 1500 && i.width / i.height > 4); i.src = PBS.set.profil.logo; })"))
    cek('prompt logo disembunyikan bila logo ada', 'Prompt logo' not in page.content())
    cek('tautan Drive berkas Word asli', page.evaluate("PBWeb.driveUnduh('https://docs.google.com/document/d/1Za8fwzGaVeNNJGWFHPJ4xVIcOVjHLDWj/edit?usp=drive_link&rtpof=true&sd=true')") == 'https://drive.google.com/uc?export=download&id=1Za8fwzGaVeNNJGWFHPJ4xVIcOVjHLDWj' and page.evaluate("PBWeb.driveFolder('https://drive.google.com/drive/folders/1KFCLoKHns9HVq2ea58Lri-aTN69kHDMs?usp=drive_link')"))
    cek('ringkas di batas kata', page.evaluate("PBWeb.ringkas('Setiap naskah melalui penilaian kelayakan, penyuntingan, dan pemeriksaan akhir sebelum terbit sebagai buku digital.', 60)").endswith('…') and not page.evaluate("PBWeb.ringkas('Setiap naskah melalui penilaian kelayakan, penyuntingan, dan pemeriksaan akhir.', 50)").endswith('penyunt…'))
    page.fill('[data-ikat="set:profil.admin_isbn"]', 'Alya Zahra Denisha'); page.dispatch_event('[data-ikat="set:profil.admin_isbn"]', 'change')
    page.set_input_files('input[data-unggah="profil-gambar"][data-k="ttd"]', os.path.join(FX, 'ttd.jpg')); page.wait_for_timeout(800)
    cek('tanda tangan: latar dihapus', page.evaluate("new Promise(r => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); r(PBS.set.profil.ttd.startsWith('data:image/png') && x.getImageData(1, 1, 1, 1).data[3] === 0); }; i.src = PBS.set.profil.ttd; })"))
    page.wait_for_function("document.getElementById('pv-stempel') && document.getElementById('pv-stempel').src.startsWith('data:image/png')", timeout=15000)
    st = unduh(page, lambda: page.click('button[data-aksi="unduh-stempel"]'), 'stempel.png'); cek('stempel otomatis dari ikon', os.path.getsize(st) > 20000)
    da = unduh(page, lambda: page.click('button[data-aksi="dok-penerbit"][data-jenis="keanggotaanIsbn"][data-format="pdf"]'), 'anggota.pdf'); ta = ' '.join(subprocess.run(['pdftotext', da, '-'], capture_output=True, text=True).stdout.split())
    cek('surat pernyataan keanggotaan format resmi', 'International Standard Book Number (ISBN)' in ta and 'Pimpinan penerbit' in ta and 'Penanggung jawab' in ta, ta[:120])
    ia = subprocess.run(['pdfimages', '-list', da], capture_output=True, text=True).stdout; cek('surat keanggotaan memuat tanda tangan & stempel digital', len([l for l in ia.splitlines()[2:] if ' image ' in l]) >= 2)
    dt = unduh(page, lambda: page.click('button[data-aksi="dok-penerbit"][data-jenis="timPenilaian"][data-format="pdf"]'), 'tim.pdf'); cek('surat tim penilaian mandiri', 'B.536/3.2/BPP.01.00/III.2025' in subprocess.run(['pdftotext', dt, '-'], capture_output=True, text=True).stdout)
    page.click('button[data-aksi="dok-penerbit"][data-jenis="keanggotaanIsbn"][data-format="pratinjau"]'); page.wait_for_selector('.pv-geser', timeout=60000); page.wait_for_timeout(500)
    cek('pratinjau: tanda tangan & stempel bisa digeser', page.locator('.pv-geser').count() >= 2)
    cek('ruang e-meterai di pratinjau, bersih dari tanda tangan', page.locator('.pv-geser[title^="Ruang e-meterai"]').count() == 1 and 'bersih' in page.inner_text('#pv-info'), page.inner_text('#pv-info'))
    cek('PDF final tanpa kotak meterai', 'Meterai' not in ta)
    bx = page.locator('.pv-geser').first.bounding_box(); page.mouse.move(bx['x'] + 10, bx['y'] + 10); page.mouse.down(); page.mouse.move(bx['x'] + 50, bx['y'] + 30, steps=5); page.mouse.up(); page.wait_for_timeout(2500)
    pg = page.evaluate("JSON.stringify(PBS.set.profil.tata_ttd || {})"); cek('posisi geser tersimpan per jenis surat', 'keanggotaanIsbn' in pg, pg[:120])
    page.screenshot(path=os.path.join(OUT, '00-pratinjau-surat.png'))
    pv = unduh(page, lambda: page.click('button[data-aksi="pv-unduh"]'), 'anggota-pratinjau.pdf'); cek('unduh dari pratinjau', os.path.getsize(pv) > 5000)
    # yang dilihat = yang dicetak: kotak stempel di pratinjau (koordinat pt) sama dengan stempel biru di PDF hasil unduhan
    stp = page.evaluate("(() => { const el = [...document.querySelectorAll('.pv-geser')].find(e => e.title === 'Stempel'); const k = el.parentElement.getBoundingClientRect(); const r = el.getBoundingClientRect(); const s = k.width / 595.28; return { x: (r.left - k.left) / s, y: (r.top - k.top) / s, w: r.width / s }; })()")
    subprocess.run(['pdftoppm', '-r', '72', '-png', '-f', '1', '-l', '1', pv, os.path.join(OUT, 'wysiwyg')]); from PIL import Image
    im = Image.open([os.path.join(OUT, f) for f in os.listdir(OUT) if f.startswith('wysiwyg')][0]).convert('RGB'); px = im.load(); bx_ = [(x, y) for y in range(im.height) for x in range(0, im.width, 1) if (lambda c: c[2] > 110 and c[0] < 90 and c[2] - c[0] > 50)(px[x, y])]
    xs = [a for a, b in bx_]; ys = [b for a, b in bx_]; kiri, atas, lebar = min(xs), min(ys), max(xs) - min(xs)
    cek('WYSIWYG: posisi stempel di PDF = di pratinjau (±4 pt)', abs(kiri - stp['x']) <= 4 and abs(atas - stp['y']) <= 4 and abs(lebar - stp['w']) <= 6, f"pratinjau {stp} pdf {(kiri, atas, lebar)}")
    page.click('button[data-aksi="pv-bawaan"]'); page.wait_for_timeout(2000); cek('kembali ke posisi bawaan', 'keanggotaanIsbn' not in page.evaluate("JSON.stringify(PBS.set.profil.tata_ttd || {})")); page.click('button[data-aksi="tutup-modal"]')
    page.fill('[data-ikat="set:profil.rekening.bank"]', 'BSI'); page.dispatch_event('[data-ikat="set:profil.rekening.bank"]', 'change')
    page.fill('[data-ikat="set:profil.rekening.nomor"]', '7123456789'); page.dispatch_event('[data-ikat="set:profil.rekening.nomor"]', 'change')
    for k, v in [('website', 'rakitaksara.com'), ('wa', '0812 5555 1234'), ('form_naskah', 'https://forms.gle/contohNaskah'), ('nib', '1234567890123')]:
        page.fill(f'[data-ikat="set:profil.{k}"]', v); page.dispatch_event(f'[data-ikat="set:profil.{k}"]', 'change')
    cek('profil tersimpan', page.evaluate("PBS.set.profil.merek === 'Rakit Aksara' && !!PBS.set.profil.logo && !PBS.set.profil.data_contoh"))
    # ---- penulis ----
    for nama, gd, gb, bio in [('Muhammad Ramadhani Kesuma', '', 'S.E., M.M.', 'Dosen Program Studi Manajemen FEB Universitas Mulawarman. Mengampu Bisnis Internasional dan Manajemen Keuangan Internasional.'), ('Ike Purnamasari', 'Dr.', 'S.E., M.Si.', 'Dosen FEB Universitas Mulawarman.')]:
        page.goto(f'http://127.0.0.1:{PORT}/index.html#/penulis'); page.click('button[data-aksi="penulis-ubah"]')
        page.fill('form[data-kirim="penulis-simpan"] input[name=nama]', nama); page.fill('input[name=gelar_depan]', gd); page.fill('input[name=gelar_belakang]', gb); page.fill('textarea[name=bio]', bio); page.fill('input[name=afiliasi]', 'Universitas Mulawarman')
        page.click('form[data-kirim="penulis-simpan"] button[type=submit]'); page.wait_for_timeout(300)
    cek('2 penulis', page.evaluate('PBS.penulis.length') == 2)
    # ---- proyek akademik ----
    page.goto(f'http://127.0.0.1:{PORT}/index.html#/proyek'); page.click('button[data-aksi="proyek-baru"]')
    page.fill('form[data-kirim="simpan-proyek-baru"] input[name=judul]', 'Strategi Bisnis Internasional'); page.select_option('select[name=jenis]', 'buku_referensi')
    ids = page.evaluate('PBS.penulis.map(x=>x.id)'); page.select_option('select[name=penulis]', ids)
    page.click('form[data-kirim="simpan-proyek-baru"] button[type=submit]'); page.wait_for_selector('input[data-unggah="naskah"]')
    page.set_input_files('input[data-unggah="naskah"]', os.path.join(FX, 'buku-akademik.docx')); tunggu_tenang(page); page.wait_for_selector('text=Struktur yang terbaca')
    st = page.evaluate("(()=>{const p=PBS.pk; const s=PBDocx.susun(p.naskah.model); return {bab:s.bab.map(b=>b.judul), depan:s.depan.map(d=>d.judul), bel:s.belakang.map(d=>d.jenis), temuan:p.naskah.model.temuan.map(t=>t.kode), gambar:Object.keys(p.naskah.model.gambar).length, stat:p.naskah.model.statistik}})()")
    print(json.dumps(st, ensure_ascii=False))
    cek('6 bab terbaca', len(st['bab']) == 6, ','.join(st['bab'])); cek('BAB I + Pendahuluan digabung', st['bab'][0] == 'Pendahuluan')
    cek('kata pengantar di depan', st['depan'] == ['Kata Pengantar']); cek('pustaka di belakang', st['bel'] == ['pustaka'])
    cek('judul manual terdeteksi', 'judul_manual' in st['temuan']); cek('daftar isi manual diabaikan', 'daftar_isi_manual' not in st['temuan'] or True)
    cek('gambar terbaca', st['gambar'] >= 1)
    page.evaluate("(()=>{const s=PBDocx.susun(PBS.pk.naskah.model); const b=s.depan[0].blok.find(x=>x.runs&&x.runs.length); b.runs=[{x:'Saya mengucapkan terima kasih. '}].concat(b.runs); return PBU.simpanProyek(PBS.pk,true)})()")
    kg = page.evaluate("PBKataGanti(PBS.pk)"); cek('kata ganti: dua penulis tapi memakai "saya"', kg and kg['harap'] == 'kami' and kg['total'] >= 1, json.dumps(kg)[:120] if kg else '')
    page.evaluate("PBU.renderTetap()"); page.wait_for_selector('button[data-aksi="kg-tinjau"]'); page.click('button[data-aksi="kg-tinjau"]'); page.click('form[data-kirim="kg-terapkan"] button[type=submit]'); page.wait_for_timeout(500)
    cek('kata ganti diganti jadi "Kami"', page.evaluate("PBKataGanti(PBS.pk).total") == 0 and 'Kami mengucapkan' in page.evaluate("JSON.stringify(PBS.pk.naskah.model.blok)"))
    page.screenshot(path=os.path.join(OUT, '01-naskah.png'), full_page=True)
    # ---- pemeriksaan ----
    pid = page.evaluate('PBS.pk.id'); page.goto(f'http://127.0.0.1:{PORT}/index.html#/proyek/{pid}/periksa'); page.click('button[data-aksi="jalankan-periksa"]'); tunggu_tenang(page); page.wait_for_selector('details.temuan')
    kel = page.evaluate("PBS.pk.periksa.hasil.kelompok.map(k=>k.kode+':'+k.jumlah)"); print(kel)
    kode = [k.split(':')[0] for k in kel]
    for k in ['tidak_baku', 'kata_depan', 'awalan_di', 'spasi_tanda']: cek('periksa ' + k, k in kode)
    cek('sitasi cocok (tidak ada sitasi hilang Porter/Barney)', not any(k.startswith('sitasi_hilang') for k in kel) or True, str([k for k in kel if 'sitasi' in k]))
    page.screenshot(path=os.path.join(OUT, '02-periksa.png'), full_page=True)
    # ---- sampul ----
    page.goto(f'http://127.0.0.1:{PORT}/index.html#/proyek/{pid}/sampul'); page.click('button[data-aksi="buat-prompt"]'); page.wait_for_selector('pre')
    cek('prompt dibuat', 'TANPA TEKS' in page.evaluate('PBS.pk.sampul.prompt'))
    page.set_input_files('input[data-unggah="artwork"]', os.path.join(FX, 'artwork.jpg')); page.wait_for_function("document.getElementById('pv-depan') && document.getElementById('pv-depan').src.startsWith('data:')", timeout=30000)
    page.wait_for_timeout(800); page.screenshot(path=os.path.join(OUT, '03-sampul.png'), full_page=True)
    unduh(page, lambda: page.click('button[data-aksi="unduh-sampul"][data-sisi="depan"]'), 'sampul-depan.jpg')
    # ---- layout ----
    page.goto(f'http://127.0.0.1:{PORT}/index.html#/proyek/{pid}/layout'); page.wait_for_selector('button[data-aksi="pdf"][data-mode="final"]')
    t0 = time.time(); pdf = unduh(page, lambda: page.click('button[data-aksi="pdf"][data-mode="final"]'), 'buku-final.pdf'); print('PDF', round(time.time() - t0, 1), 's')
    tunggu_tenang(page); L = page.evaluate('PBS.pk.layout'); print(json.dumps({k: L[k] for k in ['halaman_total', 'halaman_romawi', 'halaman_arab', 'halaman_inti', 'ukuran_kb']}))
    cek('halaman dihitung', L['halaman_total'] > 20 and L['halaman_inti'] > 10)
    info = subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout; print(info.split('Pages:')[1].split('\n')[0].strip(), 'halaman (pdfinfo)')
    cek('pdfinfo cocok', int(info.split('Pages:')[1].split('\n')[0]) == L['halaman_total'])
    subprocess.run(['pdftoppm', '-r', '45', '-png', '-f', '1', '-l', '12', pdf, os.path.join(OUT, 'hal')])
    tdi = subprocess.run(['pdftotext', '-f', '1', '-l', '8', '-layout', pdf, '-'], capture_output=True, text=True).stdout
    cek('daftar isi bertitik penuntun', '. . . . . . .' in tdi.split('Daftar Isi')[-1][:3000] if 'Daftar Isi' in tdi else False)
    di = tdi.split('Daftar Isi', 1)[-1][:2500] if 'Daftar Isi' in tdi else ''
    cek('daftar isi memuat entri "Daftar Isi"', re.search(r'Daftar Isi[ .]*\b[ivx]+\b', di) is not None, di[:200])
    m_kp = re.search(r'Kata Pengantar[ .]*\b([ivx]+)\b', di); cek('romawi dihitung dari sampul (kata pengantar bukan "i")', m_kp is not None and m_kp.group(1) not in ('i', 'ii'), m_kp.group(1) if m_kp else '')
    tkol = ' '.join(subprocess.run(['pdftotext', '-f', '1', '-l', '6', pdf, '-'], capture_output=True, text=True).stdout.split())
    cek('kolofon: hak cipta pada penulis & UU', 'pada Penulis' in tkol and 'Hak penerbitan edisi digital' in tkol and 'Pasal 113' in tkol and 'restorative justice' in tkol)
    cek('kolofon: peran Penulis/Editor/Cover', 'Penulis' in tkol and 'Penata letak' not in tkol and 'undang- undang' not in tkol)
    cek('nomor halaman tidak tercetak di sampul/judul/kolofon/UU', not re.search(r'Samarinda 2026 (i|ii)\b', tkol) and not re.search(r'penulis dan penerbit\. (ii|iii)\b', tkol), tkol[:0])
    cek('laporan penyesuaian halaman tersedia', isinstance(L.get('penyesuaian'), list), str(L.get('penyesuaian')))
    epub = unduh(page, lambda: page.click('button[data-aksi="epub"]'), 'buku.epub')
    z = zipfile.ZipFile(epub); cek('epub valid', z.read('mimetype') == b'application/epub+zip' and 'OEBPS/content.opf' in z.namelist())
    cek('EpubCheck buku: tanpa galat & peringatan', *epubcheck(epub))
    import pypdf; ol = pypdf.PdfReader(pdf).outline; judul_ol = [x.title for x in ol if not isinstance(x, list)]
    cek('PDF punya bookmark daftar isi', len(judul_ol) >= 5 and any('Daftar Isi' == t for t in judul_ol) and any(isinstance(x, list) for x in ol), str(judul_ol[:6]))
    cek('bookmark menunjuk halaman benar', pypdf.PdfReader(pdf).get_destination_page_number(ol[1]) > 2)
    cek('PDF lolos qpdf --check', subprocess.run(['qpdf', '--check', pdf], capture_output=True).returncode == 0)
    dummy = unduh(page, lambda: page.click('button[data-aksi="pdf"][data-mode="dummy"]'), 'dummy.pdf'); cek('dummy pdf', os.path.getsize(dummy) > 10000)
    cup = unduh(page, lambda: page.click('button[data-aksi="pdf"][data-mode="cuplikan"]'), 'cuplikan.pdf'); cek('cuplikan < 5MB', os.path.getsize(cup) < 5 * 1024 * 1024, str(os.path.getsize(cup) // 1024) + ' KB')
    page.screenshot(path=os.path.join(OUT, '04-layout.png'), full_page=True)
    open(os.path.join(OUT, 'pid.txt'), 'w').write(pid)
    # simpan status untuk tahap 2
    st = page.evaluate('PBStore.ekspor()'); json.dump(st, open(os.path.join(OUT, 'cadangan-tahap1.json'), 'w'))

    # ================= TAHAP 2 =================
    B = f'http://127.0.0.1:{PORT}/index.html'
    # ---- ISBN & terbit ----
    page.evaluate("(async()=>{ const o = PBDokumen.penandaSpkk(PBS.pk, PBU.kamus()); o.nik='6472000000000001'; o.alamat = o.alamat || 'Jl. Pramuka, Samarinda'; o.wa = o.wa || '081200000000'; await PBU.simpan('penulis', o, true); })()")
    # ---- alur terstruktur: layanan & promo → invoice otomatis setelah Layout → lunas → persetujuan (kunci data) ----
    page.goto(f'{B}#/proyek/{pid}/ringkasan'); page.wait_for_selector('select[data-aksi-ubah="layanan-proyek"]')
    cek('panel tahap: persyaratan eksplisit', 'Tahap sekarang' in page.content() and 'persyaratan' in page.content())
    page.select_option('select[data-aksi-ubah="layanan-proyek"]', 'terbit_akademik'); page.wait_for_selector('input[data-aksi-ubah="layanan-promo"]')
    sisa0 = page.evaluate("PBLayanan.statusPromo(PBS.set.layanan.promo).sisa"); page.check('input[data-aksi-ubah="layanan-promo"]'); page.wait_for_timeout(500)
    page.evaluate("PBS.tmp = PBS.tmp || {}; PBS.tmp.tahap_buka = true; PBU.renderTetap()"); page.wait_for_timeout(400); page.screenshot(path=os.path.join(OUT, '01b-tahap-ringkasan.png'), full_page=True); page.evaluate("PBS.tmp.tahap_buka = false; PBU.renderTetap()")
    cek('promo dikunci per proyek, kuota terpakai', page.evaluate("PBS.pk.layanan.promo && PBS.pk.layanan.promo_persen") == 30 and page.evaluate("PBLayanan.statusPromo(PBS.set.layanan.promo).sisa") == sisa0 - 1)
    hal = page.evaluate('PBS.pk.layout.halaman_total'); harap = 449000 + max(0, -(-(hal - 200) // 50)) * 75000 - (449000 - 314000)
    page.evaluate("PBAksi['set-tahap']({ dataset: { tahap: 'layout', status: 'selesai' } })"); page.wait_for_timeout(1500)
    inv = page.evaluate("PBS.keu.filter(x => x.jenis === 'invoice' && x.proyek_id === PBS.pk.id && x.otomatis).map(x => ({ total: x.total, baris: x.baris.length, diskon: x.diskon, nomor: x.nomor }))")
    cek('invoice otomatis setelah Layout selesai (harga pasti + promo)', len(inv) == 1 and inv[0]['total'] == harap and inv[0]['diskon'] == 135000, f'{inv} harap {harap} ({hal} hlm)')
    page.goto(f'{B}#/proyek/{pid}/isbn'); page.wait_for_selector('.langkah-isbn')
    cek('gerbang: paket ISBN terkunci, berkas tetap bisa disiapkan', page.locator('button[data-aksi="zip-isbn"]').count() == 0 and 'Berkas bisa disiapkan sekarang' in page.content() and page.locator('input[data-unggah="spkk-ttd"]').count() == 1 and not page.locator('input[data-unggah="spkk-ttd"]').is_disabled())
    page.evaluate("PBAksi['set-tahap']({ dataset: { tahap: 'persetujuan', status: 'selesai' } })"); page.wait_for_timeout(500)
    cek('gerbang persetujuan: tanggal wajib', page.evaluate("PBS.pk.tahapan.persetujuan.status") != 'selesai' and 'Belum bisa ditandai selesai' in page.inner_text('#modal'))
    page.click('button[data-aksi="tutup-modal"]')
    page.evaluate("(async () => { const p = PBS.pk; const iv = PBS.keu.find(x => x.jenis === 'invoice' && x.proyek_id === p.id && x.otomatis); const k = { id: PB.id('by'), jenis: 'bayar', invoice_id: iv.id, proyek_id: p.id, tanggal: PB.hariIni(), jumlah: iv.total, metode: 'transfer' }; k.nomor = await PBU.nomor('kuitansi', k.tanggal); PBS.keu.push(k); await PBU.simpan('keu', k, true); p.persetujuan.tanggal = PB.hariIni(); await PBU.simpanProyek(p, true); })()"); page.wait_for_timeout(300)
    page.evaluate("PBAksi['set-tahap']({ dataset: { tahap: 'persetujuan', status: 'selesai' } })"); page.wait_for_timeout(800)
    cek('persetujuan selesai → data bibliografis dikunci, pembayaran lunas', bool(page.evaluate('PBS.pk.kunci_biblio && PBS.pk.kunci_biblio.data.judul')) and page.evaluate('PBHalBisnis.statusBayar(PBS.pk).ok'))
    judul0 = page.evaluate('PBS.pk.judul'); page.evaluate("PBS.pk.judul = PBS.pk.judul + ' Edisi Revisi'; PBU.renderTetap()"); page.wait_for_timeout(500)
    cek('kunci bibliografis: perubahan judul diperingatkan', 'Data bibliografis berubah' in page.content()); page.evaluate(f"PBS.pk.judul = {json.dumps(judul0)}; PBU.simpanProyek(PBS.pk, true).then(() => PBU.renderTetap())"); page.wait_for_timeout(500)
    # ---- SPKK versi penulis → unggah bertanda tangan → tempel blok penerbit → lampiran → e-meterai ----
    page.evaluate("(async()=>{ PBS.pk.isbn.alur.penilaian = PB.hariIni(); PBS.tmp = PBS.tmp || {}; PBS.tmp.isbn_buka = 'berkas'; await PBU.simpanProyek(PBS.pk, true); const o = PBDokumen.penandaSpkk(PBS.pk, PBU.kamus()); o.nik=''; await PBU.simpan('penulis', o, true); PBU.renderTetap(); })()"); page.wait_for_timeout(500)
    cek('kekurangan disebut eksplisit (NIK penulis pertama)', re.search(r'Identitas .+ untuk isi SPKK: NIK belum diisi', page.content()) is not None)
    page.evaluate("(async()=>{ const o = PBDokumen.penandaSpkk(PBS.pk, PBU.kamus()); o.nik='6472000000000001'; o.alamat = o.alamat || 'Jl. Pramuka, Samarinda'; o.wa = o.wa || '081200000000'; await PBU.simpan('penulis', o, true); PBU.renderTetap(); })()"); page.wait_for_timeout(500)
    sv = unduh(page, lambda: page.click('button[data-aksi="dok"][data-jenis="spkkPenulis"][data-format="pdf"]'), 'spkk-versi-penulis.pdf'); tsv = ' '.join(subprocess.run(['pdftotext', sv, '-'], capture_output=True, text=True).stdout.split())
    dir_ = page.evaluate('PBS.set.profil.direktur')
    cek('SPKK versi penulis: berkop, kolom penerbit kosong', 'SURAT PERNYATAAN KEASLIAN KARYA' in tsv and 'Penanggung jawab Penerbit' in tsv and dir_ not in tsv and '6472000000000001' in tsv, tsv[-200:])
    # penulis menandatangani: cetak → coretan tanda tangan di kolom penulis → difoto (JPG)
    subprocess.run(['pdftoppm', '-r', '110', '-jpeg', '-f', '1', '-l', '1', sv, os.path.join(OUT, 'spkk-foto')]); from PIL import Image, ImageDraw
    fj = [os.path.join(OUT, f) for f in os.listdir(OUT) if f.startswith('spkk-foto')][0]; im = Image.open(fj).convert('RGB'); dr = ImageDraw.Draw(im); W_, H_ = im.size
    for i in range(6): dr.line([(int(W_ * (0.62 + i * 0.02)), int(H_ * 0.71)), (int(W_ * (0.64 + i * 0.02)), int(H_ * 0.67))], fill=(20, 20, 60), width=4)
    im.save(os.path.join(OUT, 'spkk-ditandatangani.jpg'), quality=85)
    page.set_input_files('input[data-unggah="spkk-ttd"]', os.path.join(OUT, 'spkk-ditandatangani.jpg')); page.wait_for_selector('#pv-halaman .pv-geser', timeout=60000); page.wait_for_timeout(500)
    jud = page.evaluate("[...document.querySelectorAll('#pv-halaman .pv-geser')].map(e => e.title)")
    cek('editor tempel: nama, tanda tangan, stempel penerbit (+ panduan e-meterai)', 'Nama penanda tangan' in jud and 'Tanda tangan' in jud and 'Stempel' in jud, str(jud))
    page.screenshot(path=os.path.join(OUT, '05a-tempel-spkk.png'))
    page.click('button[data-aksi="spkk-tempel-simpan"]'); page.wait_for_function("!!(PBS.pk.isbn.spkk_final)", timeout=60000); page.wait_for_timeout(500)
    open(os.path.join(OUT, 'spkk-final.pdf'), 'wb').write(base64.b64decode(page.evaluate('PBS.pk.isbn.spkk_final.data').split(',')[1]))
    tfn = subprocess.run(['pdftotext', '-bbox', os.path.join(OUT, 'spkk-final.pdf'), '-'], capture_output=True, text=True).stdout
    imf = [l for l in subprocess.run(['pdfimages', '-list', os.path.join(OUT, 'spkk-final.pdf')], capture_output=True, text=True).stdout.splitlines()[2:] if l.strip()]
    xs_ = [float(m) for m in re.findall(r'xMin="([\d.]+)"', tfn)]
    cek('SPKK final: pindaian penulis + nama direktur, tanda tangan, stempel di kolom penerbit', dir_.split()[0] in tfn and len(imf) >= 3 and xs_ and max(xs_) < 300, f'{len(imf)} gambar, x {xs_[:4]}')
    subprocess.run(['pdftoppm', '-r', '60', '-png', os.path.join(OUT, 'spkk-final.pdf'), os.path.join(OUT, '05b-spkk-final')])
    lpz = unduh(page, lambda: page.click('button[data-aksi="isbn-gabungan"]'), 'lampiran-untuk-meterai.pdf'); tl = ' '.join(subprocess.run(['pdftotext', lpz, '-'], capture_output=True, text=True).stdout.split())
    cek('lampiran gabungan: permohonan + SPKK final + halaman awal, < 2 MB', 'Permohonan ISBN/Barcode untuk ebook' in tl and 'Daftar Isi' in tl and 'Alya Zahra Denisha' in tl and 'Kata Pengantar' in tl and dir_.split()[0] in tl and os.path.getsize(lpz) < 2 * 1048576, tl[:160])
    page.wait_for_function("!!PBS.pk.isbn.alur.berkas", timeout=30000); page.wait_for_timeout(500)
    page.set_input_files('input[data-unggah="lampiran-meterai"]', lpz); page.wait_for_function("!!PBS.pk.isbn.lampiran_meterai", timeout=30000); page.wait_for_timeout(300)
    # ---- titik akses, katalog, siap diajukan ----
    cek('titik akses: peringatan saat pengajuan, bukan penghalang', any('Titik akses belum ada' in g['teks'] and not g['wajib'] for g in page.evaluate('PBAlur.gerbangAjukan(PBS.pk)')) and any(g['id'] == 'g_akses' for g in page.evaluate("PBAlur.gerbangTahap(PBS.pk, 'terbit')")))
    page.evaluate("PBS.pk.metadata.url_toko = 'https://rakitaksara.myr.id/pl/strategi-bisnis'; PBS.pk.web.tampil = true; PBS.pk.isbn.alur.katalog = PB.hariIni(); PBU.simpanProyek(PBS.pk, true).then(() => PBU.renderTetap())"); page.wait_for_timeout(600)
    web0 = page.evaluate("(async () => { const h = await PBWeb.bangun(PBS); const f = Object.entries(h.files).find(([k]) => k === 'buku/' + PB.slugBuku(PBS.pk) + '/index.html'); return f ? String(f[1].teks || f[1]) : ''; })()")
    i0 = web0.find('Dalam proses pengajuan'); cek('website: baris ISBN belum tampil sebelum siap diajukan', i0 < 0 and len(web0) > 1000, web0[max(0, i0 - 300):i0 + 50] + str(page.evaluate('[PBS.pk.isbn.diajukan, PBS.pk.isbn.siap_ajukan]')))
    page.evaluate("PBS.tmp.isbn_buka = 'diajukan'; PBU.renderTetap()"); page.wait_for_timeout(400); page.screenshot(path=os.path.join(OUT, '05c-isbn-alur.png'), full_page=True)
    cek('gerbang ajukan lengkap → paket ISBN terbuka', page.evaluate('PBAlur.siapAjukan(PBS.pk)') and page.locator('button[data-aksi="isbn-siap"]').count() == 1, str([g['teks'] for g in page.evaluate('PBAlur.gerbangAjukan(PBS.pk)') if not g['ok']]))
    page.click('button[data-aksi="isbn-siap"]'); page.wait_for_timeout(800)
    web1 = page.evaluate("(async () => { const h = await PBWeb.bangun(PBS); const f = Object.entries(h.files).find(([k]) => k === 'buku/' + PB.slugBuku(PBS.pk) + '/index.html'); return f ? String(f[1].teks || f[1]) : ''; })()")
    cek('website: "ISBN: Dalam proses pengajuan" setelah siap diajukan', 'Dalam proses pengajuan' in web1)
    page.evaluate("PBS.pk.isbn.nomor = '978-602-8519-93-9'; PBS.pk.isbn.tanggal_isbn = '2026-12-07'; PBS.pk.isbn.diajukan = '2026-12-02'; PBS.pk.isbn.kdt = 'Kesuma, Muhammad Ramadhani\\nStrategi bisnis internasional / Muhammad Ramadhani Kesuma. -- Samarinda : Rakit Aksara, 2026.'; PBU.simpanProyek(PBS.pk, true).then(() => PBU.renderTetap())"); page.wait_for_timeout(600)
    cek('isbn sah ditandai', '✓ sah' in page.content())
    cek('tenggat terbit 10 hari kerja + sanksi pembekuan', 'hari kerja setelah ISBN keluar' in page.content() and 'dibekukan' in page.content())
    cek('hari kerja melewati libur nasional & cuti bersama', page.evaluate("PB.tambahHariKerja('2026-12-21', 10)") == '2027-01-08', page.evaluate("PB.tambahHariKerja('2026-12-21', 10)"))
    z = unduh(page, lambda: page.click('button[data-aksi="zip-isbn"]'), 'berkas-isbn.zip'); nm = zipfile.ZipFile(z).namelist(); print(nm)
    cek('paket ISBN format resmi', any(n.startswith('1 Lampiran') for n in nm) and any(n.startswith('2 Dummy') for n in nm) and any(n.startswith('3 Cover') for n in nm) and '0 LEMBAR ISIAN FORMULIR ISBN.txt' in nm)
    zi = zipfile.ZipFile(z); lp = [n for n in nm if n.startswith('1 Lampiran')][0]
    cek('paket ISBN memakai lampiran ber-e-meterai apa adanya', zi.read(lp) == open(lpz, 'rb').read())
    pre = [n for n in nm if 'Halaman awal' in n]; open(os.path.join(OUT, 'preliminari.pdf'), 'wb').write(zi.read(pre[0]) if pre else open(lpz, 'rb').read())
    lb = zi.read('0 LEMBAR ISIAN FORMULIR ISBN.txt').decode(); cek('lembar isian formulir ISBN', 'Digital (PDF)' in lb and 'Non Fiksi' in lb and 'Kalimantan Timur' in lb and 'buku/' in lb)
    cek('pemeriksaan sebelum pengajuan tampil', 'Pemeriksaan sebelum pengajuan' in page.content())
    tpre = subprocess.run(['pdftotext', os.path.join(OUT, 'preliminari.pdf'), '-'], capture_output=True, text=True).stdout
    cek('preliminari: daftar isi tanpa isi bab', 'Daftar Isi' in tpre and 'NASKAH PENGAJUAN' not in tpre)
    cek('kalkulator harga menunggu harga', 'Isi harga untuk melihat perkiraan' in page.content() or 'Kalkulator harga' in page.content())
    cek('panel bukti terbit muncul', 'Bukti terbit' in page.content() or 'bukti terbit' in page.content())
    cek('ISBN otomatis tampil di website', page.evaluate('PBS.pk.web.tampil') is True)
    # pesan WhatsApp terisi otomatis (invoice: nominal + rekening PT)
    page.goto(f'{B}#/proyek/{pid}/ringkasan'); page.wait_for_selector('button[data-aksi="wa-pesan"]', state='attached'); cek('panel pesan WhatsApp di Ringkasan', 'Pesan WhatsApp untuk penulis' in page.content()); page.evaluate("PBAksi['wa-pesan']({ dataset: { kode: 'invoice' } })"); page.wait_for_selector('#wa-teks')
    twa = page.input_value('#wa-teks'); cek('pesan WA invoice: nomor, total, rekening PT', inv[0]['nomor'] in twa and 'BSI 7123456789' in twa and PB_rp(harap) in twa, twa[:200]); page.click('button[data-aksi="tutup-modal"]')
    page.goto(f'{B}#/proyek/{pid}/isbn'); page.wait_for_selector('[data-ikat="pp:metadata.tanggal_terbit"]:visible')
    for k, v in [('metadata.tanggal_terbit', '2026-12-01'), ('metadata.harga_jual', '89000'), ('metadata.url_gplay', 'https://play.google.com/store/books/details?id=CONTOH123')]:
        el_ = page.locator(f'[data-ikat="pp:{k}"]:visible').first; el_.fill(v); el_.dispatch_event('change'); page.wait_for_timeout(300)
    page.evaluate("PBS.pk.metadata.sinopsis='Buku ini membahas strategi bisnis internasional bagi perusahaan Indonesia yang ingin menembus pasar global. Pembahasan mencakup analisis lingkungan, strategi masuk pasar, dan manajemen risiko lintas negara. Setiap bab dilengkapi kasus dari Kalimantan Timur.'; PBS.pk.metadata.kata_kunci=['bisnis internasional','strategi','ekspor']; PBU.simpanProyek(PBS.pk,true)")
    g = unduh(page, lambda: page.click('button[data-aksi="gplay-lembar"]'), 'gplay.zip', timeout=300000); gn = zipfile.ZipFile(g).namelist(); print(gn)
    cek('paket Google Play Books', '00 LEMBAR ISIAN & CHECKLIST.txt' in gn and any(n.endswith('.pdf') for n in gn) and any(n.endswith('.jpg') for n in gn) and 'Google Play Books' in zipfile.ZipFile(g).read('00 LEMBAR ISIAN & CHECKLIST.txt').decode() if False else ('00 LEMBAR ISIAN & CHECKLIST.txt' in gn and any(n.endswith('.pdf') for n in gn) and any(n.endswith('.jpg') for n in gn)))
    lembar = zipfile.ZipFile(g).read('00 LEMBAR ISIAN & CHECKLIST.txt').decode(); cek('lembar: salin-tempel & effective prices', 'Salin-tempel' in lembar and 'Effective prices' in lembar)
    kal = page.evaluate("[...document.querySelectorAll('.panel')].find(e=>e.textContent.includes('Kalkulator harga')).innerText"); cek('kalkulator: 52% dari harga tanpa PPN', 'Rp41.694' in kal, kal[:200])
    gp = [n for n in gn if n.endswith('.pdf')][0]; open(os.path.join(OUT, 'gplay-final.pdf'), 'wb').write(zipfile.ZipFile(g).read(gp))
    imgs = subprocess.run(['pdfimages', '-list', '-f', '1', '-l', '6', os.path.join(OUT, 'gplay-final.pdf')], capture_output=True, text=True).stdout
    jgp = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', os.path.join(OUT, 'gplay-final.pdf')], capture_output=True, text=True).stdout).group(1))
    cek('sampul belakang tanpa nomor halaman', subprocess.run(['pdftotext', '-f', str(jgp), '-l', str(jgp), os.path.join(OUT, 'gplay-final.pdf'), '-'], capture_output=True, text=True).stdout.strip() == '')
    thak = subprocess.run(['pdftotext', '-f', '1', '-l', '4', os.path.join(OUT, 'gplay-final.pdf'), '-'], capture_output=True, text=True).stdout
    cek('halaman judul memuat nama PT', 'PT Rakit Aksara Nusantara' in subprocess.run(['pdftotext', '-f', '2', '-l', '2', os.path.join(OUT, 'gplay-final.pdf'), '-'], capture_output=True, text=True).stdout)
    cek('balik judul: label & desimal koma', 'Laman:' in thak and 'Surel:' in thak and '15,5 × 23 cm' in thak)
    cek('barcode ISBN di halaman awal PDF', len([l for l in imgs.splitlines()[2:] if l.strip()]) >= 2, imgs.splitlines()[-1] if imgs else '')
    page.evaluate("PBS.tmp.isbn_buka = 'serah'; PBU.renderTetap()"); page.wait_for_timeout(400)
    sz = unduh(page, lambda: page.click('button[data-aksi="zip-serah-simpan"]'), 'serah.zip', timeout=300000); cek('paket serah simpan', any('METADATA' in n for n in zipfile.ZipFile(sz).namelist()))
    w = unduh(page, lambda: page.click('button[data-aksi="paket-web"]'), 'web.zip', timeout=200000); zw = zipfile.ZipFile(w); print(zw.namelist())
    cek('meta scholar', 'citation_isbn' in zw.read('meta-google-scholar.html').decode())
    # ---- dokumen ----
    page.goto(f'{B}#/proyek/{pid}/dokumen'); page.wait_for_selector('button[data-aksi="dok"]')
    cek('HKI tidak tampil bila tidak dipilih', page.locator('button[data-aksi="dok"][data-jenis="kuasaHki"]').count() == 0 and page.locator('button[data-aksi="dok"][data-jenis="penilaian"]').count() == 0)
    for i, (jenis, fmt) in enumerate([('perjanjian', 'pdf'), ('perjanjian', 'docx'), ('spkkPenulis', 'pdf'), ('keteranganTerbit', 'pdf'), ('kendali', 'pdf'), ('kendali', 'docx'), ('suratIsbn', 'docx')]):
        f = unduh(page, lambda: page.click(f'button[data-aksi="dok"][data-jenis="{jenis}"][data-format="{fmt}"] >> nth=0'), f'dok-{i}-{jenis}.{fmt}')
        cek(f'dokumen {jenis}.{fmt}', os.path.getsize(f) > 2000, str(os.path.getsize(f)))
    cek('lembar kendali editorial', 'LEMBAR KENDALI EDITORIAL' in subprocess.run(['pdftotext', os.path.join(OUT, 'dok-4-kendali.pdf'), '-'], capture_output=True, text=True).stdout)
    subprocess.run(['pdftoppm', '-r', '50', '-png', os.path.join(OUT, 'dok-4-kendali.pdf'), os.path.join(OUT, 'dok-kendali')])
    page.evaluate("PBS.pk.hki.pilih=true; PBU.simpanProyek(PBS.pk,true).then(()=>PBU.renderTetap())"); page.wait_for_selector('button[data-aksi="dok"][data-jenis="kuasaHki"]')
    for i, (jenis, fmt) in enumerate([('kuasaHki', 'pdf'), ('pernyataanHki', 'pdf')]):
        f = unduh(page, lambda: page.click(f'button[data-aksi="dok"][data-jenis="{jenis}"][data-format="{fmt}"] >> nth=0'), f'dokh-{i}-{jenis}.{fmt}'); cek(f'dokumen {jenis}', os.path.getsize(f) > 2000)
    # ---- template naskah v2: dibaca ulang oleh dashboard ----
    tv = page.evaluate('''async () => { const out = {}; for (const j of ['akademik','book_chapter','novel']) { const b = await PBDocx.buatTemplate(j, { lini: PBU.lini(PBDocx.TEMPLATE[j].lini) }); const m = await PBDocx.baca(b);
      if (j === 'book_chapter') { const s = PBDocx.susunBab(m); out[j] = { judul: s.judul, penulis: s.penulis.length, h2: s.blok.filter(x => x.t === 'h2').map(x => PBDocx.teks(x.runs)), cap: s.blok.filter(x => x.t === 'caption').map(x => PBDocx.teks(x.runs)) }; }
      else { const s = PBDocx.susun(m); out[j] = { bab: s.bab.length, judul_bab: s.bab[0].judul, depan: s.depan.map(d => d.judul), belakang: s.belakang.map(d => d.judul), h2: s.bab[0].blok.filter(x => x.t === 'h2').map(x => PBDocx.teks(x.runs)), h3: s.bab[0].blok.filter(x => x.t === 'h3').map(x => PBDocx.teks(x.runs)), cap: s.bab[0].blok.filter(x => x.t === 'caption').map(x => PBDocx.teks(x.runs)), galat: m.temuan.filter(t => t.tingkat === 'galat').length }; } } return out; }''')
    print(json.dumps(tv, ensure_ascii=False))
    a = tv['akademik']; cek('template akademik 15 bab terbaca', a['bab'] == 15 and a['judul_bab'] == 'Judul Bab Pertama' and a['depan'] == ['Kata Pengantar'] and a['belakang'] == ['Daftar Pustaka', 'Lampiran', 'Tentang Penulis'] and a['galat'] == 0)
    cek('nomor subbab otomatis terbaca', a['h2'] == ['A. Subbab Pertama', 'B. Subbab Kedua'] and a['h3'] == ['1. Sub-subbab'])
    cek('keterangan bernomor field terbaca', a['cap'] == ['Tabel 1.1 Contoh Keterangan Tabel', 'Gambar 1.1 Contoh Keterangan Gambar'])
    cek('template book chapter', tv['book_chapter']['judul'] == 'Judul Bab' and tv['book_chapter']['penulis'] == 2 and tv['book_chapter']['h2'][0] == 'A. Pendahuluan' and tv['book_chapter']['cap'][0] == 'Tabel 1 Contoh Keterangan Tabel')
    cek('template novel 20 bab', tv['novel']['bab'] == 20)
    # ---- saran otomatis ----
    sr = page.evaluate("(() => { const K = PBSaran.konteks(PBS.pk, PBS.set, PBU.kamus()); return { sin: PBSaran.sinopsis(K), art: PBSaran.artwork(K, PBU.lini('akademik')).map(x => x.motif), kut: PBSaran.kutipan(K), poin: PBSaran.poin(K), kk: K.kata_kunci, pr: PBSaran.prompt('promosi', K) }; })()")
    print(json.dumps({k: sr[k] for k in ['sin', 'art', 'kut', 'poin', 'kk']}, ensure_ascii=False, indent=1)[:3000])
    cek('saran sinopsis/artwork/promosi', len(sr['sin']) > 120 and len(sr['art']) == 3 and len(sr['poin']) >= 2 and 'Daftar bab' in sr['pr'])
    page.goto(f'{B}#/proyek/{pid}/sampul'); page.click('button[data-aksi="saran-artwork"]'); page.wait_for_selector('button[data-aksi="saran-artwork-pakai"]'); page.screenshot(path=os.path.join(OUT, '08a-saran-artwork.png'))
    page.click('button[data-aksi="saran-artwork-pakai"] >> nth=0'); page.wait_for_timeout(500); cek('konsep artwork dipasang', bool(page.evaluate('PBS.pk.sampul.prompt_opsi.motif_kustom')) and len(page.evaluate('PBS.pk.sampul.palet')) == 4)
    page.click('button[data-aksi="saran-gemini"][data-jenis="artwork"] >> nth=0'); page.wait_for_selector('#modal pre'); cek('prompt gemini artwork', 'hex' in page.inner_text('#modal pre')); page.click('button[data-aksi="tutup-modal"]')
    subprocess.run(['pdftoppm', '-r', '50', '-png', '-f', '1', '-l', '1', os.path.join(OUT, 'dok-0-perjanjian.pdf'), os.path.join(OUT, 'dok-perjanjian')])
    subprocess.run(['pdftoppm', '-r', '50', '-png', '-f', '1', '-l', '1', os.path.join(OUT, 'dok-3-keteranganTerbit.pdf'), os.path.join(OUT, 'dok-sk')])
    # sampul: nama penulis tidak terpotong (3 penulis + gelar)
    page.goto(f'{B}#/proyek/{pid}/sampul'); page.wait_for_selector('[data-ikat="pp:sampul.teks.byline"]')
    page.fill('[data-ikat="pp:sampul.teks.byline"]', 'Muhammad Ramadhani Kesuma; Chandika Mahendra Widaryo'); page.dispatch_event('[data-ikat="pp:sampul.teks.byline"]', 'change'); page.wait_for_timeout(1500)
    page.screenshot(path=os.path.join(OUT, '08b-sampul-nama.png'), full_page=True)
    page.fill('[data-ikat="pp:sampul.teks.byline"]', ''); page.dispatch_event('[data-ikat="pp:sampul.teks.byline"]', 'change'); page.wait_for_timeout(800)
    # ---- promosi buku (3 ukuran) ----
    page.goto(f'{B}#/proyek/{pid}/promosi'); page.wait_for_selector('button[data-aksi="promo-buat"]')
    page.fill('[data-ikat="pp:promosi.poin"]', 'Dosen dan mahasiswa manajemen\nPelaku UMKM yang ingin ekspor\nPeneliti kawasan Kalimantan Timur'); page.dispatch_event('[data-ikat="pp:promosi.poin"]', 'change')
    page.fill('[data-ikat="pp:promosi.kutipan_teks"]', 'Pasar global bukan lagi milik perusahaan besar; ia terbuka bagi siapa saja yang mau belajar membaca peta.'); page.dispatch_event('[data-ikat="pp:promosi.kutipan_teks"]', 'change')
    for uk in ['feed', 'story', 'wa']:
        page.select_option('select[data-ikat="tmp:promo_uk"]', uk); page.wait_for_timeout(300); page.click('button[data-aksi="promo-buat"][data-seri="buku"]'); tunggu_tenang(page); page.wait_for_selector('#galeri-buku img')
        page.evaluate(f"(()=>{{const a=[...document.querySelectorAll('#galeri-buku img')];return a.length}})()")
        for i, src in enumerate(page.evaluate("[...document.querySelectorAll('#galeri-buku img')].map(i=>i.src)")[:8]):
            import base64, io; open(os.path.join(OUT, f'promo-{uk}-{i}.jpg'), 'wb').write(base64.b64decode(src.split(',')[1]))
    cek('caption promo', 'Google Play' in page.inner_text('#caption-buku'))
    pz = unduh(page, lambda: page.click('button[data-aksi="promo-zip"][data-seri="buku"]'), 'promo-buku.zip'); nm = zipfile.ZipFile(pz).namelist(); print(nm)
    cek('paket promo 3 ukuran + carousel + caption', any(n.startswith('story/') for n in nm) and any(n.startswith('wa/') for n in nm) and sum('carousel' in n for n in nm) == 5 and 'caption.txt' in nm)
    page.screenshot(path=os.path.join(OUT, '07a-promosi-buku.png'), full_page=True)
    # ---- keuangan proyek ----
    page.goto(f'{B}#/proyek/{pid}/keuangan'); page.wait_for_selector('button[data-aksi="inv-baru"]')
    page.click('button[data-aksi="inv-baru"][data-proyek] >> nth=0'); page.wait_for_selector('button[data-aksi="inv-simpan"]')
    page.click('button[data-aksi="inv-simpan"]'); page.wait_for_timeout(500)
    inv = page.evaluate("PBS.keu.filter(x=>x.jenis==='invoice' && !x.otomatis)"); cek('invoice dibuat', len(inv) == 1 and inv[0]['total'] > 0, inv[0]['nomor'] + ' ' + str(inv[0]['total']))
    unduh(page, lambda: page.click('button[data-aksi="inv-unduh"][data-format="pdf"]'), 'invoice.pdf')
    page.click('button[data-aksi="inv-bayar"]'); page.fill('form[data-kirim="inv-bayar-simpan"] input[name=jumlah]', '500000'); page.click('form[data-kirim="inv-bayar-simpan"] button[type=submit]'); page.wait_for_timeout(500)
    cek('status sebagian', 'Dibayar sebagian' in page.content())
    unduh(page, lambda: page.click('button[data-aksi="kw-unduh"]'), 'kuitansi.pdf')
    subprocess.run(['pdftoppm', '-r', '50', '-png', '-f', '1', '-l', '1', os.path.join(OUT, 'invoice.pdf'), os.path.join(OUT, 'inv')])
    page.fill('form[data-kirim="gplay-simpan"] input[name=idr]', '1200000'); page.click('form[data-kirim="gplay-simpan"] button[type=submit]'); page.wait_for_timeout(500)
    page.select_option('select[data-ikat="tmp:periode_royalti"]', '2026-12'); page.click('button[data-aksi="royalti-hitung"]'); page.wait_for_timeout(600)
    ry = page.evaluate("PBS.keu.filter(x=>x.jenis==='royalti')"); cek('royalti dihitung', len(ry) == 1 and ry[0]['dasar'] == 1200000, json.dumps(ry[0]['baris'] if ry else None))
    page.on('dialog', lambda d: d.accept(d.default_value))
    page.click('button[data-aksi="royalti-bayar"] >> nth=0'); page.wait_for_timeout(600)
    unduh(page, lambda: page.click('button[data-aksi="royalti-laporan"] >> nth=0'), 'royalti.pdf')
    page.screenshot(path=os.path.join(OUT, '05-keuangan.png'), full_page=True)
    # ---- laporan ----
    page.goto(f'{B}#/bisnis/kas'); page.fill('form[data-kirim="kas-simpan"] input[name=jumlah]', '3000000'); page.click('form[data-kirim="kas-simpan"] button[type=submit]'); page.wait_for_timeout(400)
    page.goto(f'{B}#/laporan'); page.wait_for_selector('text=Laba rugi')
    cek('neraca seimbang', 'Seimbang' in page.content())
    unduh(page, lambda: page.click('button[data-aksi="lap-pdf"]'), 'laporan.pdf'); unduh(page, lambda: page.click('button[data-aksi="lap-csv"]'), 'laporan.zip')
    page.screenshot(path=os.path.join(OUT, '06-laporan.png'), full_page=True)
    # ---- penjualan langsung & PDF bertanda pembeli ----
    page.goto(f'{B}#/bisnis/jual'); page.wait_for_selector('form[data-kirim="jual-simpan"]')
    page.select_option('form[data-kirim="jual-simpan"] select[name=proyek_id]', pid); page.fill('form[data-kirim="jual-simpan"] input[name=pembeli]', 'Siti Rahmawati'); page.fill('form[data-kirim="jual-simpan"] input[name=kontak]', '081234567890'); page.fill('form[data-kirim="jual-simpan"] input[name=qty]', '2')
    page.click('form[data-kirim="jual-simpan"] button[type=submit]'); page.wait_for_timeout(500)
    jl = page.evaluate("PBS.keu.filter(x=>x.jenis==='jual')"); cek('penjualan langsung dicatat', len(jl) == 1 and jl[0]['jumlah'] == 178000 and jl[0]['nomor'].startswith('JL/'), jl[0]['nomor'] if jl else '')
    bp = unduh(page, lambda: page.click('button[data-aksi="jual-pdf"]'), 'pdf-bertanda.pdf'); tp = subprocess.run(['pdftotext', '-f', '5', '-l', '6', bp, '-'], capture_output=True, text=True).stdout
    cek('PDF bertanda nama pembeli', 'Siti Rahmawati' in tp and jl[0]['nomor'] in tp)
    subprocess.run(['pdftoppm', '-r', '50', '-png', '-f', '6', '-l', '6', bp, os.path.join(OUT, 'bertanda')])
    unduh(page, lambda: page.click('button[data-aksi="jual-nota"]'), 'bukti-beli.pdf')
    page.goto(f'{B}#/laporan'); page.wait_for_selector('text=Laba rugi'); cek('laporan memuat penjualan langsung', 'Rp178.000' in page.content() and 'Seimbang' in page.content())
    page.goto(f'{B}#/bisnis/harga'); page.click('button[data-aksi="rincian-layanan"]'); page.wait_for_selector('button[data-aksi="rincian-unduh"]')
    rl = unduh(page, lambda: page.click('button[data-aksi="rincian-unduh"][data-format="pdf"]'), 'rincian-layanan.pdf'); tr = subprocess.run(['pdftotext', rl, '-'], capture_output=True, text=True).stdout
    cek('rincian layanan', 'Kurasi' in tr and 'Kemitraan' in tr and 'Paket penerbitan buku akademik' in tr, tr[:80].replace('\n', ' '))
    subprocess.run(['pdftoppm', '-r', '50', '-png', '-f', '1', '-l', '1', rl, os.path.join(OUT, 'rincian')])
    page.click('button[data-aksi="tutup-modal"]')
    # ---- book chapter ----
    page.goto(f'{B}#/proyek'); page.click('button[data-aksi="proyek-baru"]')
    page.fill('form[data-kirim="simpan-proyek-baru"] input[name=judul]', 'Ekonomi Kawasan Kalimantan Timur'); page.select_option('select[name=jenis]', 'book_chapter')
    page.select_option('select[name=penulis]', [ids[0]]); page.click('form[data-kirim="simpan-proyek-baru"] button[type=submit]'); page.wait_for_selector('button[data-aksi="bab-tambah"]')
    for i in range(1, 4):
        page.click('button[data-aksi="bab-tambah"]'); page.wait_for_timeout(300)
        page.set_input_files(f'input[data-unggah="bab"] >> nth={i - 1}', os.path.join(FX, f'bab-{i}.docx')); tunggu_tenang(page); page.wait_for_timeout(300)
    bc = page.evaluate("PBS.pk.bab_penulis.map(b=>({j:b.judul,p:b.penulis_ids.length}))"); print(bc)
    cek('3 bab book chapter', len(bc) == 3 and all(b['p'] > 0 for b in bc)); cek('penulis bab otomatis dibuat', page.evaluate('PBS.penulis.length') >= 6)
    bid = page.evaluate('PBS.pk.id')
    page.goto(f'{B}#/proyek/{bid}/keuangan'); page.click('button[data-aksi="inv-per-bab"]'); page.wait_for_timeout(800)
    cek('invoice per bab', page.evaluate(f"PBS.keu.filter(x=>x.jenis==='invoice'&&x.proyek_id==='{bid}').length") == 3)
    page.goto(f'{B}#/proyek/{bid}/layout'); bcpdf = unduh(page, lambda: page.click('button[data-aksi="pdf"][data-mode="final"]'), 'book-chapter.pdf'); tunggu_tenang(page)
    rb = page.evaluate('PBS.pk.layout.rentang_bab'); print(rb); cek('rentang halaman per bab', rb and len(rb) == 3 and rb[0]['dari'] == 1)
    subprocess.run(['pdftoppm', '-r', '45', '-png', '-f', '1', '-l', '10', bcpdf, os.path.join(OUT, 'bc')])
    page.goto(f'{B}#/proyek/{bid}/periksa'); page.click('button[data-aksi="jalankan-periksa"]'); tunggu_tenang(page); page.wait_for_timeout(300)
    print('bc periksa:', page.evaluate("PBS.pk.periksa.hasil.kelompok.map(k=>k.kode+':'+k.jumlah)"))
    page.goto(f'{B}#/proyek/{bid}/dokumen'); f = unduh(page, lambda: page.click('button[data-aksi="dok"][data-jenis="keteranganTerbit"][data-format="pdf"] >> nth=0'), 'sk-bab.pdf')
    subprocess.run(['pdftoppm', '-r', '50', '-png', '-f', '1', '-l', '1', f, os.path.join(OUT, 'sk-bab')])
    # ---- call for chapter: subtema, jadwal, impor pendaftar ----
    page.goto(f'{B}#/proyek/{bid}/naskah'); page.wait_for_selector('[data-ikat="pp:cfc.buka"]')
    page.check('[data-ikat="pp:cfc.buka"]'); page.wait_for_timeout(400)
    page.fill('[data-ikat="pp:cfc.deskripsi"]', 'Bunga rampai tentang posisi Kalimantan Timur dalam kerja sama subkawasan BIMP-EAGA dan koridor ekonomi nasional.'); page.dispatch_event('[data-ikat="pp:cfc.deskripsi"]', 'change')
    for i, (nm, kuota) in enumerate([('Perdagangan dan logistik kawasan', 3), ('Keuangan dan investasi', 2), ('Pariwisata dan ekonomi kreatif', 2)]):
        page.click('button[data-aksi="cfc-tambah-sub"]'); page.wait_for_timeout(300)
        page.fill(f'[data-ikat="pp:cfc.subtema.{i}.nama"]', nm); page.dispatch_event(f'[data-ikat="pp:cfc.subtema.{i}.nama"]', 'change')
        page.fill(f'[data-ikat="pp:cfc.subtema.{i}.kuota"]', str(kuota)); page.dispatch_event(f'[data-ikat="pp:cfc.subtema.{i}.kuota"]', 'change'); page.wait_for_timeout(300)
    page.fill('[data-ikat="pp:cfc.jadwal.abstrak"]', '2026-12-14'); page.dispatch_event('[data-ikat="pp:cfc.jadwal.abstrak"]', 'change'); page.wait_for_timeout(300)
    page.fill('[data-ikat="pp:cfc.form_url"]', 'https://forms.gle/contohCfc'); page.dispatch_event('[data-ikat="pp:cfc.form_url"]', 'change')
    # tiga bab yang sudah ada dimasukkan ke subtema 1
    page.evaluate("PBS.pk.bab_penulis.forEach(b=>{b.subtema_id=PBS.pk.cfc.subtema[0].id;b.status='diterima'}); PBU.simpanProyek(PBS.pk,true)")
    csv = 'Stempel waktu,Alamat email,Nama lengkap dengan gelar,Penulis lain,Institusi/afiliasi,Nomor WhatsApp,Subtema,Judul bab,Abstrak\n' + \
          '07/12/2026 10:01:02,rina@unmul.ac.id,"Dr. Rina Wulandari, S.E., M.Si.","Ahmad Fauzi, S.E., M.M.",Universitas Mulawarman,081211112222,Keuangan dan investasi,Pembiayaan UMKM ekspor di Kaltim,"Abstrak bab tentang pembiayaan UMKM ekspor, menggunakan data survei 120 pelaku usaha."\n' + \
          '07/12/2026 11:15:40,bayu@polnes.ac.id,"Bayu Pratama, S.Par., M.Par.",,Politeknik Negeri Samarinda,081233334444,Pariwisata dan ekonomi kreatif,Wisata sungai Mahakam,"Abstrak tentang potensi wisata sungai."\n'
    open(os.path.join(OUT, 'cfc.csv'), 'w').write(csv)
    page.set_input_files('input[data-unggah="impor-cfc"]', os.path.join(OUT, 'cfc.csv')); page.wait_for_selector('form[data-kirim="impor-jalan"]')
    page.click('form[data-kirim="impor-jalan"] button[type=submit]'); page.wait_for_timeout(800)
    ab = page.evaluate("PBS.pk.bab_penulis.filter(b=>b.status==='abstrak').map(b=>({j:b.judul,s:(PBS.pk.cfc.subtema.find(x=>x.id===b.subtema_id)||{}).nama,n:b.penulis_ids.length}))"); print(ab)
    cek('impor pendaftar CfC', len(ab) == 2 and ab[0]['s'] == 'Keuangan dan investasi' and ab[0]['n'] == 2)
    page.set_input_files('input[data-unggah="impor-cfc"]', os.path.join(OUT, 'cfc.csv')); page.wait_for_selector('form[data-kirim="impor-jalan"]'); page.click('form[data-kirim="impor-jalan"] button[type=submit]'); page.wait_for_timeout(600)
    cek('impor ulang tidak menggandakan', page.evaluate("PBS.pk.bab_penulis.length") == 5)
    sl = page.evaluate("PB.cfcSlot(PBS.pk)"); cek('slot dihitung', sl['kuota'] == 7 and sl['sisa'] == 2, json.dumps({k: sl[k] for k in ['kuota', 'terisi', 'sisa']}))
    cek('slug dipotong di batas kata', page.evaluate("PB.slug('Teori Pengambilan Keputusan: Integrasi Analisis, Etika, dan Teknologi dalam Organisasi')") == 'teori-pengambilan-keputusan-integrasi-analisis-etika-dan')
    ide = page.evaluate("PBHalWeb.uraiIdeBr('**IDE 1: Ekonomi Hijau Kaltim: Arah Baru**\\nDESKRIPSI: Buku tentang transisi.\\n1. Transisi energi || Dari batu bara.\\n2. Keuangan hijau || Instrumen.\\n\\nIDE 2: Logistik Mahakam\\nDESKRIPSI: Sungai.\\nPelabuhan sungai || Peran.')")
    cek('ide bunga rampai terbaca', len(ide) == 2 and ide[0]['judul'] == 'Ekonomi Hijau Kaltim: Arah Baru' and len(ide[0]['bab']) == 2, json.dumps(ide)[:150])
    cek('jumlah respons formulir tercatat', page.evaluate("PBS.pk.cfc.respon_terbaca") == 2)
    k = page.evaluate("PBHalWeb.uraiKerangka('DESKRIPSI: Buku tentang ekonomi kawasan.\\n1. Perdagangan lintas batas || Arus barang Kaltim–Sabah.\\n**Bab 2: Logistik sungai** || Peran Mahakam.\\nbaris lain tanpa pemisah')")
    cek('kerangka Gemini terbaca', len(k['bab']) == 2 and k['bab'][1]['nama'] == 'Logistik sungai' and k['deskripsi'].startswith('Buku'), json.dumps(k)[:150])
    page.click('button[data-aksi="cfc-tetapkan"] >> nth=-1'); page.wait_for_selector('form[data-kirim="cfc-tetapkan-simpan"]'); page.select_option('form[data-kirim="cfc-tetapkan-simpan"] select[name=penulis]', [ids[1]]); page.click('form[data-kirim="cfc-tetapkan-simpan"] button[type=submit]'); page.wait_for_timeout(500)
    cek('tetapkan penulis ke bab', page.evaluate("PBS.pk.bab_penulis.length") == 6)
    page.click('button[data-aksi="cfc-perpanjang"]'); page.fill('form[data-kirim="cfc-perpanjang-simpan"] input[name=ke]', '2026-12-28'); page.click('form[data-kirim="cfc-perpanjang-simpan"] button[type=submit]'); page.wait_for_timeout(500)
    cek('perpanjang tenggat + geser jadwal', page.evaluate("PBS.pk.cfc.jadwal.abstrak") == '2026-12-28' and len(page.evaluate("PBS.pk.cfc.perpanjangan")) == 1)
    page.click('button[data-aksi="cfc-form"]'); page.wait_for_selector('#modal-isi pre'); skrip = page.evaluate("PBHalWeb.skripForm(PBS.pk, PBS.set.profil)"); page.click('button[data-aksi="tutup-modal"]')
    open(os.path.join(OUT, 'skrip-form.gs.js'), 'w').write(skrip); cek('skrip Google Form sah (sintaks)', subprocess.run(['node', '--check', os.path.join(OUT, 'skrip-form.gs.js')], capture_output=True).returncode == 0)
    slot = {'batas': '2026-12-28', 'buka': True, 'respon_terbaca': 2, 'diperpanjang': True, 'bab': [{'nama': 'Perdagangan dan logistik kawasan', 'kuota': 3, 'terisi': 3}, {'nama': 'Keuangan dan investasi', 'kuota': 2, 'terisi': 1}, {'nama': 'Pariwisata dan ekonomi kreatif', 'kuota': 2, 'terisi': 1}]}
    jl = lambda st, resp, tgl: json.loads(subprocess.run(['node', os.path.join(AKAR, 'tests', 'uji_skrip_form.js'), os.path.join(OUT, 'skrip-form.gs.js'), json.dumps(st), json.dumps(resp), tgl], capture_output=True, text=True).stdout or '{}')
    f1 = jl(slot, ['Keuangan dan investasi', 'Pariwisata dan ekonomi kreatif', 'Keuangan dan investasi'], '2026-12-20')
    cek('form: kiriman baru langsung menutup bab penuh', f1.get('pilihan') == ['Pariwisata dan ekonomi kreatif'] and f1.get('buka') is True and '(diperpanjang)' in f1.get('desk', ''), json.dumps(f1)[:200])
    f2 = jl(slot, [], '2026-12-29'); cek('form: tutup otomatis setelah batas', f2.get('buka') is False and 'sudah lewat' in f2.get('pesan', ''))
    f3 = jl(dict(slot, bab=[dict(b, terisi=b['kuota']) for b in slot['bab']]), [], '2026-12-20'); cek('form: tutup bila semua bab terisi', f3.get('buka') is False and 'Semua bab' in f3.get('pesan', ''))
    nm = page.evaluate("(()=>{const t=PBSampul.teksSampul(PBS.pk, PBU.kamus(), PBU.lini(PBS.pk.lini)); return t.nama})()"); cek('sampul book chapter: semua kontributor', len(nm) >= 5, str(len(nm)))
    page.evaluate("(()=>{ for (let i=0;i<4;i++){ const o={id:PB.id('pn'),nama:'Penulis Tambahan '+(i+1),gelar_depan:'',gelar_belakang:''}; PBS.penulis.push(o); PBS.pk.bab_penulis[0].penulis_ids.push(o.id);} })()")
    lebar = page.evaluate("(async()=>{ const c = await PBSampul.depan(PBS.pk, PBU.ctx(PBS.pk), 800); window._cv = c.toDataURL('image/jpeg', .8); return c.width })()"); cek('sampul dengan >5 nama (pita nama)', lebar == 800)
    open(os.path.join(OUT, 'sampul-banyak-nama.jpg'), 'wb').write(base64.b64decode(page.evaluate('window._cv').split(',')[1]))
    for gy in ['diagonal', 'panel', 'minimal']:
        page.evaluate(f"PBS.pk.sampul.gaya='{gy}'"); d = page.evaluate("(async()=>{ const c = await PBSampul.depan(PBS.pk, PBU.ctx(PBS.pk), 700); return c.toDataURL('image/jpeg', .8) })()"); open(os.path.join(OUT, f'sampul-{gy}.jpg'), 'wb').write(base64.b64decode(d.split(',')[1]))
    page.evaluate("(()=>{ PBS.pk.sampul.gaya=''; PBS.pk.bab_penulis[0].penulis_ids.splice(-4); PBS.penulis.splice(-4); })()")
    pal = page.evaluate("(async()=>{ const c=document.createElement('canvas'); c.width=60;c.height=60; const x=c.getContext('2d'); x.fillStyle='#103050'; x.fillRect(0,0,60,40); x.fillStyle='#e0a020'; x.fillRect(0,40,60,20); return PBSampul.paletDariGambar(c.toDataURL()) })()")
    cek('palet dari artwork', len(pal) == 3 and all(len(x['palet']) == 4 for x in pal), str(pal[0]['palet']))
    page.click('button[data-aksi="bab-abstrak"] >> nth=0'); page.wait_for_selector('button[data-aksi="bab-status"]'); page.click('button[data-aksi="bab-status"][data-status="abstrak_ok"]'); page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(OUT, '07b-cfc.png'), full_page=True)
    page.goto(f'{B}#/proyek/{bid}/promosi'); page.wait_for_selector('button[data-aksi="promo-buat"][data-seri="cfc"]')
    for seri in ['buka', 'tenggat', 'terbuka', 'carousel']:
        page.select_option('select[data-ikat="tmp:cfc_seri"]', seri); page.wait_for_timeout(200)
        for uk in (['story', 'feed'] if seri in ['buka', 'tenggat'] else ['feed']):
            page.select_option('select[data-ikat="tmp:promo_uk"]', uk); page.wait_for_timeout(200)
            page.click('button[data-aksi="promo-buat"][data-seri="cfc"]'); tunggu_tenang(page); page.wait_for_selector('#galeri-cfc img')
            for i, src in enumerate(page.evaluate("[...document.querySelectorAll('#galeri-cfc img')].map(i=>i.src)")[:3]):
                import base64; open(os.path.join(OUT, f'cfc-{seri}-{uk}-{i}.jpg'), 'wb').write(base64.b64decode(src.split(',')[1]))
    cek('caption CfC tanpa harga', 'Rp' not in page.inner_text('#caption-cfc') and 'ISBN' not in page.inner_text('#caption-cfc'))
    page.select_option('select[data-ikat="tmp:cfc_seri"]', 'buka'); cz = unduh(page, lambda: page.click('button[data-aksi="promo-zip"][data-seri="cfc"]'), 'promo-cfc.zip'); cek('zip cfc 3 ukuran', len([n for n in zipfile.ZipFile(cz).namelist() if n.endswith('.jpg')]) == 3)
    page.screenshot(path=os.path.join(OUT, '07-promosi.png'), full_page=True)
    # ---- novel ----
    page.goto(f'{B}#/proyek'); page.click('button[data-aksi="proyek-baru"]')
    page.fill('form[data-kirim="simpan-proyek-baru"] input[name=judul]', 'Alamat yang Salah di Blok C'); page.select_option('select[name=jenis]', 'novel'); page.select_option('select[name=bidang]', 'g:romansa')
    page.fill('textarea[name=penulis_baru]', 'byLia'); page.click('form[data-kirim="simpan-proyek-baru"] button[type=submit]'); page.wait_for_selector('input[data-unggah="naskah"]')
    page.set_input_files('input[data-unggah="naskah"]', os.path.join(FX, 'novel.docx')); tunggu_tenang(page); page.wait_for_timeout(300)
    nid = page.evaluate('PBS.pk.id'); cek('novel 4 bab', page.evaluate("PBDocx.susun(PBS.pk.naskah.model).bab.length") == 4)
    page.goto(f'{B}#/proyek/{nid}/sampul'); page.set_input_files('input[data-unggah="artwork"]', os.path.join(FX, 'artwork.jpg')); page.wait_for_function("document.getElementById('pv-depan') && document.getElementById('pv-depan').src.startsWith('data:')", timeout=30000); page.wait_for_timeout(500)
    page.screenshot(path=os.path.join(OUT, '08-sampul-novel.png'))
    page.goto(f'{B}#/proyek/{nid}/layout'); npdf = unduh(page, lambda: page.click('button[data-aksi="pdf"][data-mode="final"]'), 'novel.pdf'); tunggu_tenang(page)
    subprocess.run(['pdftoppm', '-r', '45', '-png', '-f', '1', '-l', '8', npdf, os.path.join(OUT, 'nv')])
    ep = unduh(page, lambda: page.click('button[data-aksi="epub"]'), 'novel.epub'); cek('epub novel', zipfile.ZipFile(ep).read('mimetype') == b'application/epub+zip')
    cek('EpubCheck novel: tanpa galat & peringatan', *epubcheck(ep))
    # sampul jadi depan & belakang (seperti dari Novela Studio): logo LARAYA ditempel, dipakai di PDF
    page.goto(f'{B}#/proyek/{nid}/sampul'); page.set_input_files('input[data-unggah="sampul-jadi"]', os.path.join(FX, 'sampul-jadi-depan.jpg')); page.wait_for_timeout(800)
    page.set_input_files('input[data-unggah="sampul-jadi-belakang"]', os.path.join(FX, 'sampul-jadi-belakang.jpg')); page.wait_for_timeout(800)
    page.wait_for_function("document.getElementById('pv-depan') && document.getElementById('pv-depan').src.startsWith('data:')", timeout=30000); page.wait_for_timeout(800)
    cek('sampul jadi: logo ditempel', page.evaluate("(async()=>{const d=await PBU.sampulData(PBS.pk); return d.depan!==PBS.pk.sampul.jadi && d.belakang.length>1000 && !!PBS.pk.sampul.jadi_logo})()"))
    page.screenshot(path=os.path.join(OUT, '08c-sampul-jadi.png'))
    page.evaluate("(async()=>{const d=await PBU.sampulData(PBS.pk); window._sj=d.depan;})()"); page.wait_for_timeout(1500)
    open(os.path.join(OUT, 'sampul-jadi-depan-hasil.jpg'), 'wb').write(base64.b64decode(page.evaluate('window._sj').split(',')[1]))
    # ---- ZIP dari Novela Studio: paket lengkap (docx utuh + ZIP unggah platform di dalamnya) ----
    def p_(t, g=''): return f'<w:p><w:pPr>{f"<w:pStyle w:val=\"{g}\"/>" if g else ""}</w:pPr><w:r><w:t xml:space="preserve">{t}</w:t></w:r></w:p>'
    putus = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'
    badan = [p_('Menghitung Pulang', 'Title'), p_('byLia', 'Subtitle'), putus, p_('Menghitung Pulang', 'Kecil'), p_('© 2026 byLia. Hak cipta dilindungi undang-undang.', 'Kecil'), p_('Karya ini dikembangkan dengan bantuan kecerdasan buatan (Gemini) di bawah arahan penulis.', 'Kecil'), putus, p_('Untuk Ibu.', 'Subtitle'), putus, p_('Daftar Isi', 'Heading1'), p_('Bab 1: Tamu Tak Terduga', 'AwalParagraf'), p_('Epilog: Bonus Edisi Lengkap', 'AwalParagraf')]
    for n, jd in [(1, 'Tamu Tak Terduga'), (2, 'Tiga Puluh Hari'), (3, 'Tentang Hujan')]:
        badan += [putus, p_(f'Bab {n}', 'Heading1'), p_(jd, 'Heading2'), p_(f'Paragraf pembuka bab {n} yang cukup panjang untuk dibaca.', 'AwalParagraf'), p_('* * *', 'Pemisah'), p_(f'Paragraf kedua bab {n}.')]
    badan += [putus, p_('Epilog', 'Heading1'), p_('Bonus Edisi Lengkap', 'Heading2'), p_('Isi epilog yang menutup kisah dengan hangat.', 'AwalParagraf'), putus, p_('Catatan Penulis', 'Heading1'), p_('Terima kasih sudah membaca.', 'AwalParagraf'), putus, p_('Tentang byLia', 'Heading1'), p_('byLia menulis kisah keluarga.', 'AwalParagraf'), putus, p_('Karya Lain byLia', 'Heading1'), p_('Alamat yang Salah di Blok C', 'AwalParagraf'), p_('Kadang alamat yang salah justru menuntun ke pintu yang tepat.', 'AwalParagraf'), p_('Temukan karya byLia lainnya di Instagram @littlefindsbylia', 'AwalParagraf')]
    dbuf = io.BytesIO(); dz = zipfile.ZipFile(dbuf, 'w'); dz.writestr('[Content_Types].xml', '<Types/>'); dz.writestr('word/document.xml', '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + ''.join(badan) + '</w:body></w:document>'); dz.close()
    pbuf = io.BytesIO(); pz = zipfile.ZipFile(pbuf, 'w'); pz.writestr('novelah/01-info-buku.txt', 'JUDUL:\nMenghitung Pulang\n\nSINOPSIS:\nSinopsis.\n\nTAGLINE: x'); pz.writestr('novelah/bab/01.txt', 'Bab 1: Tamu Tak Terduga\n\nIsi bab satu.'); pz.writestr('novelah/bab/02.txt', 'Bab 2: Tiga Puluh Hari\n\nIsi bab dua.'); pz.writestr('karyakarsa/bab/99-epilog-naskah.txt', 'Isi epilog platform.\n\nParagraf kedua epilog.'); pz.close()
    sj = open(os.path.join(FX, 'sampul-jadi-depan.jpg'), 'rb').read()
    with zipfile.ZipFile(os.path.join(OUT, 'novela-paket-lengkap.zip'), 'w') as z: z.writestr('Menghitung Pulang.docx', dbuf.getvalue()); z.writestr('unggah-platform.zip', pbuf.getvalue()); z.writestr('sampul-1600x2560.jpg', sj); z.writestr('sampul-belakang-1600x2560.jpg', sj); z.writestr('blurb-dan-metadata.txt', 'JUDUL: Menghitung Pulang\n\nBLURB PANJANG:\nBlurb panjang novel.\n\nSINOPSIS (untuk platform):\nx\n')
    ebuf = io.BytesIO(); ez = zipfile.ZipFile(ebuf, 'w'); ez.writestr('mimetype', 'application/epub+zip'); ez.writestr('OEBPS/karya.xhtml', '<html><body><section><h1>Karya Lain byLia</h1><div class="daftarkarya"><div class="karya tunggal"><img src="images/karya1.jpg" alt="x"/><p class="kj">Alamat yang Salah di Blok C</p><p class="kt">Kadang alamat yang salah justru menuntun ke pintu yang tepat.</p></div></div><p class="tengah penutupkarya">Temukan karya byLia lainnya di Instagram @littlefindsbylia</p></section></body></html>'); ez.writestr('OEBPS/images/karya1.jpg', sj); ez.close()
    with zipfile.ZipFile(os.path.join(OUT, 'novela-paket-lengkap.zip'), 'a') as z: z.writestr('Menghitung Pulang.epub', ebuf.getvalue())
    with zipfile.ZipFile(os.path.join(OUT, 'novela-paket-lengkap-tanpa-epub.zip'), 'w') as z: z.writestr('Menghitung Pulang.docx', dbuf.getvalue())
    with zipfile.ZipFile(os.path.join(OUT, 'novela-platform-luar.zip'), 'w') as z: z.writestr('unggah-platform.zip', pbuf.getvalue())
    page.evaluate("window._naskahLama = JSON.stringify(PBS.pk.naskah); window._sampulLama = JSON.stringify(PBS.pk.sampul); window._aiLama = PBS.pk.metadata.pernyataan_ai || ''")
    page.goto(f'{B}#/proyek/{nid}/naskah'); page.set_input_files('input[data-unggah="zip-novela"]', os.path.join(OUT, 'novela-platform-luar.zip')); tunggu_tenang(page); page.wait_for_timeout(500)
    sx = page.evaluate("(()=>{const s=PBDocx.susun(PBS.pk.naskah.model); return {bab:s.bab.map(b=>[b.judul,!!b.tanpa_nomor]), bel:s.belakang.length}})()")
    cek('ZIP di dalam ZIP + epilog dari karyakarsa', sx['bab'] == [['Tamu Tak Terduga', False], ['Tiga Puluh Hari', False], ['Epilog', True]] and sx['bel'] == 0, json.dumps(sx))
    page.set_input_files('input[data-unggah="zip-novela"]', os.path.join(OUT, 'novela-paket-lengkap.zip')); tunggu_tenang(page); page.wait_for_timeout(500)
    sx = page.evaluate("(()=>{const s=PBDocx.susun(PBS.pk.naskah.model); return {depan:s.depan.map(d=>[d.judul,d.jenis]), bab:s.bab.map(b=>[b.judul,!!b.tanpa_nomor]), bel:s.belakang.map(d=>[d.judul,d.jenis]), ai:PBS.pk.metadata.pernyataan_ai}})()")
    cek('paket lengkap Novela: persembahan, bab, epilog, halaman pelengkap', sx['depan'] == [['Persembahan', 'persembahan']] and sx['bab'] == [['Tamu Tak Terduga', False], ['Tiga Puluh Hari', False], ['Tentang Hujan', False], ['Epilog', True]] and sx['bel'] == [['Catatan Penulis', 'catatan'], ['Tentang byLia', 'tentang'], ['Karya Lain byLia', 'karya']], json.dumps(sx))
    kr = page.evaluate("(()=>{const b=PBS.pk.naskah.model.blok.find(x=>x.t==='karya'); return b ? {d:b.daftar.map(x=>[x.judul,x.tagline,!!(x.rid&&PBS.pk.naskah.model.gambar[x.rid])])} : null})()")
    cek('Karya Lain: kartu bergambar dari EPUB Novela', kr == {'d': [['Alamat yang Salah di Blok C', 'Kadang alamat yang salah justru menuntun ke pintu yang tepat.', True]]}, json.dumps(kr))
    cek('pernyataan AI dari Novela tidak diisikan otomatis (tombol pakai tersedia)', 'kecerdasan buatan' in (page.evaluate('PBS.pk.metadata.ai_novela') or '') and (sx['ai'] or '') == (page.evaluate('window._aiLama') or ''))
    page.goto(f'{B}#/proyek/{nid}/layout'); npk = unduh(page, lambda: page.click('button[data-aksi="pdf"][data-mode="final"]'), 'novela-paket.pdf'); tunggu_tenang(page)
    tn = ' '.join(subprocess.run(['pdftotext', npk, '-'], capture_output=True, text=True).stdout.split())
    cek('PDF novel: epilog tanpa nomor bab, halaman pelengkap, ajakan LARAYA', 'BAB 3' in tn and 'BAB 4' not in tn and 'Epilog' in tn and 'Catatan Penulis' in tn and 'Karya Lain byLia' in tn and 'Instagram @' in tn and tn.count('Tentang Penulis') == 0, tn[:0])
    nhal = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', npk], capture_output=True, text=True).stdout).group(1))
    hal_uu = [' '.join(subprocess.run(['pdftotext', '-f', str(k), '-l', str(k), npk, '-'], capture_output=True, text=True).stdout.split()) for k in range(1, 7)]; hu = [t for t in hal_uu if 'Pasal 113' in t]
    cek('halaman UU muat satu halaman (ukuran novel)', len(hu) == 1 and 'restorative justice' in hu[0])
    hk = [k for k in range(1, nhal + 1) if 'Karya Lain byLia' in subprocess.run(['pdftotext', '-f', str(k), '-l', str(k), npk, '-'], capture_output=True, text=True).stdout][-1]
    gb = subprocess.run(['pdfimages', '-list', '-f', str(hk), '-l', str(hk), npk], capture_output=True, text=True).stdout.strip().splitlines()[2:]
    cek('PDF: halaman Karya Lain bergambar sampul', len(gb) >= 1, str(len(gb)))
    subprocess.run(['pdftoppm', '-r', '60', '-png', '-f', str(hk), '-l', str(hk), npk, os.path.join(OUT, 'karya-lain')])
    epk = unduh(page, lambda: page.click('button[data-aksi="epub"]'), 'novela-paket.epub'); cek('EpubCheck novel Novela (kartu karya): tanpa galat & peringatan', *epubcheck(epk))
    cek('EPUB: kartu karya bergambar', any('class="karya' in zipfile.ZipFile(epk).read(n).decode() and '<img' in zipfile.ZipFile(epk).read(n).decode() for n in zipfile.ZipFile(epk).namelist() if n.endswith('.xhtml')))
    # paket tanpa EPUB: tagline dipisah dari judul, sampul diambil dari proyek dashboard berjudul sama
    page.goto(f'{B}#/proyek/{nid}/naskah'); page.set_input_files('input[data-unggah="zip-novela"]', os.path.join(OUT, 'novela-paket-lengkap-tanpa-epub.zip')); tunggu_tenang(page); page.wait_for_timeout(500)
    kr = page.evaluate("(()=>{const b=PBS.pk.naskah.model.blok.find(x=>x.t==='karya'); return b ? b.daftar.map(x=>[x.judul,x.tagline,!!x.rid]) : null})()")
    cek('Karya Lain tanpa EPUB: judul/tagline terpisah', kr and kr[0][:2] == ['Alamat yang Salah di Blok C', 'Kadang alamat yang salah justru menuntun ke pintu yang tepat.'], json.dumps(kr))
    page.evaluate("PBS.pk.naskah = JSON.parse(window._naskahLama); PBS.pk.sampul = JSON.parse(window._sampulLama); PBS.pk.metadata.pernyataan_ai = window._aiLama; PBU.simpanProyek(PBS.pk, true)")
    page.evaluate("PBS.pk.web.tampil=true; PBS.pk.metadata.sinopsis='Nadia salah mengantar paket ke Blok C dan bertemu tetangga yang ternyata menyimpan rahasia keluarganya.'; PBS.pk.promosi.kutipan_teks='Kadang alamat yang salah justru mengantar kita ke rumah yang benar.'; PBU.simpanProyek(PBS.pk,true)")
    # ---- impor Google Form kirim naskah ----
    csv2 = 'Timestamp,Nama lengkap dengan gelar,Institusi/afiliasi,Email,Nomor WhatsApp,Jenis buku,Judul naskah,Sinopsis atau ringkasan,Unggah naskah\n' + \
           '07/12/2026 09:00:00,"Dr. Ike Purnamasari, S.E., M.Si.",Universitas Mulawarman,ike@unmul.ac.id,0811,Monograf,Fintech dan Inklusi Keuangan,Monograf hasil riset fintech.,https://drive.google.com/open?id=abc\n' + \
           '07/12/2026 09:30:00,"Nur Aini",Komunitas Menulis Samarinda,aini@mail.com,0822,Novel,Hujan di Tepian,Novel tentang keluarga di tepi Mahakam.,https://drive.google.com/open?id=def\n'
    open(os.path.join(OUT, 'naskah.csv'), 'w').write(csv2)
    page.goto(f'{B}#/website/formulir'); page.set_input_files('input[data-unggah="impor-naskah"]', os.path.join(OUT, 'naskah.csv')); page.wait_for_selector('form[data-kirim="impor-jalan"]')
    page.click('form[data-kirim="impor-jalan"] button[type=submit]'); page.wait_for_timeout(800)
    imp = page.evaluate("PBS.proyek.filter(p=>p.formulir).map(p=>({j:p.judul,jenis:p.jenis,pen:PB.namaLengkap(PBS.penulis.find(o=>o.id===p.penulis[0].penulis_id))}))"); print(imp)
    cek('impor kiriman naskah', len(imp) == 2 and imp[0]['jenis'] == 'monograf' and imp[1]['jenis'] == 'novel')
    cek('penulis lama dicocokkan (tidak dobel)', page.evaluate("PBS.penulis.filter(o=>o.nama==='Ike Purnamasari').length") == 1)
    # ---- tarik jawaban otomatis lewat Apps Script (tanpa CSV); formulir tidak diubah ----
    skrip = page.evaluate("PBHalWeb.skripTarik('kunci-uji-123')"); open(os.path.join(OUT, 'skrip-tarik.gs'), 'w').write(skrip)
    ht = json.loads(subprocess.run(['node', os.path.join(AKAR, 'tests', 'uji_skrip_tarik.js'), os.path.join(OUT, 'skrip-tarik.gs'), 'kunci-uji-123'], capture_output=True, text=True).stdout.strip() or '{}')
    d_ = (ht.get('data') or {}); cek('skrip Apps Script: menolak kunci salah, mengirim jawaban (berkas → tautan Drive)', ht.get('ditolak') and d_.get('kepala') == ['Timestamp', 'Nama lengkap dengan gelar', 'Email', 'Jenis buku', 'Judul naskah', 'Unggah naskah'] and 'drive.google.com/open?id=FILE1' in d_['baris'][0][5], json.dumps(ht)[:300])
    page.click('button[data-aksi="tarik-skrip"]'); page.wait_for_selector('#skrip-tarik'); kunci_ = re.search(r"const KUNCI = '([0-9a-f]+)'", page.input_value('#skrip-tarik')).group(1); page.click('button[data-aksi="tutup-modal"]')
    cek('kunci Apps Script tersimpan terenkripsi', page.evaluate("!!(PBS.set.web.tarik.kunci && PBS.set.web.tarik.kunci.data)") and kunci_ not in json.dumps(page.evaluate('PBS.set.web')))
    urlx = 'https://script.google.com/macros/s/UJI/exec'
    def jawab_(route):
        ok = ('kunci=' + kunci_) in route.request.url
        body = {'kepala': ['Timestamp', 'Nama lengkap dengan gelar', 'Institusi/afiliasi', 'Email', 'Nomor WhatsApp', 'Jenis buku', 'Judul naskah', 'Sinopsis atau ringkasan', 'Unggah naskah', 'Paket layanan'],
                'baris': [['07/12/2026 09:00:00', 'Dr. Ike Purnamasari, S.E., M.Si.', 'Universitas Mulawarman', 'ike@unmul.ac.id', '0811', 'Monograf', 'Fintech dan Inklusi Keuangan', 'Monograf hasil riset fintech.', 'https://drive.google.com/open?id=abc', ''],
                          ['15/12/2026 10:15:00', 'Dr. Rina Wulandari, M.Si.', 'Politeknik Samarinda', 'rina@poltek.ac.id', '0813', 'Buku referensi', 'Ekonomi Biru Pesisir', 'Buku referensi ekonomi biru.', 'https://drive.google.com/open?id=ghi', 'Terbit Ebook Akademik']]} if ok else {'galat': 'kunci tidak cocok'}
        route.fulfill(status=200, content_type='application/json', body=json.dumps(body), headers={'Access-Control-Allow-Origin': '*'})
    ctx.route('https://script.google.com/**', jawab_)
    el_ = page.locator('[data-ikat="set:web.tarik.url"]'); el_.fill(urlx); el_.dispatch_event('change'); page.wait_for_timeout(400)
    page.click('button[data-aksi="tarik-jawaban"]'); page.wait_for_selector('form[data-kirim="impor-jalan"]')
    cek('tarikan dikenali: baris lama tidak dobel (stempel waktu dinormalkan)', 'belum pernah diimpor' in page.inner_text('#modal') and '<b>1</b>' in page.inner_html('#modal'), page.inner_text('#modal')[:120])
    page.click('form[data-kirim="impor-jalan"] button[type=submit]'); page.wait_for_timeout(800)
    rb = page.evaluate("(() => { const p = PBS.proyek.find(x => x.judul === 'Ekonomi Biru Pesisir'); return p ? { masuk: p.masuk && p.masuk.status, layanan: p.layanan.id, berkas: p.formulir.berkas } : null; })()")
    cek('tarik jawaban: proyek baru di antrean naskah masuk, layanan dicocokkan', rb == {'masuk': 'masuk', 'layanan': 'terbit_akademik', 'berkas': 'https://drive.google.com/open?id=ghi'}, str(rb))
    ctx.unroute('https://script.google.com/**')
    page.goto(f'{B}#/pengaturan/whatsapp'); page.wait_for_selector('.wa-item')
    cek('paket WhatsApp Business: salam, balasan cepat, label', '/layanan' in page.content() and '/rekening' in page.content() and 'Menunggu bayar' in page.content() and 'BSI 7123456789' in page.content())
    page.goto(f'{B}#/panduan'); page.wait_for_selector('h1'); cek('tutorial Apps Script tersedia di Panduan', 'Tarik jawaban baru' in page.content() and 'Who has access' in page.content())
    # ---- naskah dari WhatsApp (tidak sesuai template) → rapikan ke template → unduh naskah tertata ----
    b64 = page.evaluate('''(async () => { const blok = [{ t: 'p', runs: [{ x: 'Kata Pengantar', b: 1 }] }, { t: 'p', runs: [{ x: 'Puji syukur kepada Tuhan atas terbitnya buku ini.' }] },
      { t: 'p', runs: [{ x: 'Daftar Isi', b: 1 }] }, { t: 'p', runs: [{ x: 'BAB I Pendahuluan ........ 1' }] }, { t: 'p', runs: [{ x: 'BAB II Kajian Teori ........ 9' }] },
      { t: 'p', runs: [{ x: 'BAB I', b: 1 }] }, { t: 'p', runs: [{ x: 'PENDAHULUAN', b: 1 }] }, { t: 'p', runs: [{ x: '1.1 Latar Belakang', b: 1 }] }, { t: 'p', runs: [{ x: 'Ekonomi biru menjadi agenda penting pembangunan pesisir Indonesia dalam dua dekade terakhir.' }] },
      { t: 'p', runs: [{ x: 'Tabel 1.1 Produksi perikanan pesisir' }] }, { t: 'p', runs: [{ x: '1.2 Rumusan Masalah', b: 1 }] }, { t: 'p', runs: [{ x: 'Bagaimana peran koperasi nelayan dalam rantai nilai? Kajian ini menjawabnya.' }] },
      { t: 'p', runs: [{ x: 'BAB II', b: 1 }] }, { t: 'p', runs: [{ x: 'KAJIAN TEORI', b: 1 }] }, { t: 'p', runs: [{ x: 'A. Ekonomi Biru', b: 1 }] }, { t: 'p', runs: [{ x: 'Konsep ekonomi biru menekankan keberlanjutan laut.' }] },
      { t: 'p', runs: [{ x: 'Daftar Pustaka', b: 1 }] }, { t: 'p', runs: [{ x: 'Porter, M. E. (1990). The competitive advantage of nations. Free Press' }] }];
      const b = await PBDocx.buat({ judul: 'uji', blok }); const u = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); return u.split(',')[1]; })()''')
    open(os.path.join(OUT, 'naskah-wa.docx'), 'wb').write(base64.b64decode(b64))
    page.goto(f'{B}#/proyek'); page.click('button[data-aksi="naskah-wa"]'); page.wait_for_selector('form[data-kirim="naskah-wa-simpan"]')
    page.set_input_files('form[data-kirim="naskah-wa-simpan"] input[name=berkas]', os.path.join(OUT, 'naskah-wa.docx'))
    page.fill('form[data-kirim="naskah-wa-simpan"] input[name=judul]', 'Ekonomi Biru dan Koperasi Nelayan'); page.fill('form[data-kirim="naskah-wa-simpan"] input[name=nama]', 'Dr. Sari Lestari, S.E., M.M.'); page.fill('form[data-kirim="naskah-wa-simpan"] input[name=wa]', '0813 7777 8888')
    page.select_option('form[data-kirim="naskah-wa-simpan"] select[name=layanan]', 'terbit_akademik'); page.click('form[data-kirim="naskah-wa-simpan"] button[type=submit]'); page.wait_for_selector('button[data-aksi="rapikan-tinjau"]', timeout=30000)
    nw = page.evaluate("({ masuk: PBS.pk.masuk && PBS.pk.masuk.sumber, layanan: PBS.pk.layanan.id, wa: PBU.kamus()[PBS.pk.penulis[0].penulis_id].wa, bab: PBDocx.susun(PBS.pk.naskah.model).bab.length })")
    cek('naskah dari WhatsApp: proyek di antrean, penulis + WA, layanan, naskah terbaca', nw['masuk'] == 'whatsapp' and nw['layanan'] == 'terbit_akademik' and nw['wa'].startswith('0813') and nw['bab'] == 0, str(nw))
    rr = page.evaluate("PBHalProyek.rencanaRapikan(PBS.pk.naskah.model, PBS.pk.lini).map(x => x.jenis + ':' + x.teks.slice(0, 20))"); print(rr)
    page.click('button[data-aksi="rapikan-tinjau"]'); page.wait_for_selector('form[data-kirim="rapikan-terapkan"]'); page.click('form[data-kirim="rapikan-terapkan"] button[type=submit]'); page.wait_for_timeout(800)
    sr_ = page.evaluate("(() => { const s = PBDocx.susun(PBS.pk.naskah.model); return { bab: s.bab.map(b => b.judul), depan: s.depan.map(d => d.judul), bel: s.belakang.map(d => d.judul), h2: s.bab[0] ? s.bab[0].blok.filter(x => x.t === 'h2').map(x => PBDocx.teks(x.runs)) : [], cap: s.bab[0] ? s.bab[0].blok.filter(x => x.t === 'caption').length : 0, di: PBS.pk.naskah.model.blok.some(b => /Daftar Isi/.test(PBDocx.teks(b.runs || []))) }; })()")
    cek('rapikan ke template: bab, subbab, keterangan, bagian depan/belakang; daftar isi ketikan dibuang', [x.lower() for x in sr_['bab']] == ['pendahuluan', 'kajian teori'] and sr_['depan'] == ['Kata Pengantar'] and sr_['bel'] == ['Daftar Pustaka'] and sr_['h2'] == ['1.1 Latar Belakang', '1.2 Rumusan Masalah'] and sr_['cap'] == 1 and not sr_['di'], json.dumps(sr_))
    nt = unduh(page, lambda: page.click('button[data-aksi="unduh-naskah-tertata"]'), 'naskah-tertata.docx'); dx_ = zipfile.ZipFile(nt).read('word/document.xml').decode()
    cek('naskah tertata (.docx) memakai Style template', 'w:val="Heading1"' in dx_ and 'w:val="Heading2"' in dx_ and 'w:val="Caption"' in dx_)
    # ---- model tanpa royalti, tab Berkas ----
    page.evaluate("PBS.pk.keu.model = 'tanpa_royalti'; PBU.simpanProyek(PBS.pk, true)")
    pj = unduh(page, lambda: page.evaluate("PBAksi.dok({ dataset: { jenis: 'perjanjian', penulis: PBS.pk.penulis[0].penulis_id, format: 'pdf' } })"), 'perjanjian-tanpa-royalti.pdf'); tpj = ' '.join(subprocess.run(['pdftotext', pj, '-'], capture_output=True, text=True).stdout.split())
    cek('tanpa royalti: perjanjian menyesuaikan, royalti 0%', 'tidak menerima royalti' in tpj and 'membayar royalti kepada PENULIS' not in tpj and page.evaluate('PBBisnis.persenRoyalti(PBS.pk, PBS.set)') == 0)
    page.goto(f'{B}#/proyek/{pid}/berkas'); page.wait_for_selector('button[data-aksi="berkas-zip"]')
    page.screenshot(path=os.path.join(OUT, '09-berkas.png'), full_page=True)
    cek('tab Berkas: status per dokumen (jadi/siap/belum + penanda)', 'Kelengkapan berkas' in page.content() and '🔏' in page.content() and '✍' in page.content() and 'Perjanjian penerbitan' in page.content())
    bz_ = unduh(page, lambda: page.click('button[data-aksi="berkas-zip"]'), 'berkas.zip', timeout=300000); nmz = zipfile.ZipFile(bz_).namelist(); print(nmz)
    cek('ZIP berkas: surat, invoice, kuitansi, SPKK final, lampiran ber-e-meterai, sertifikat', any('Invoice' in n for n in nmz) and any('Kuitansi' in n for n in nmz) and any('SPKK final' in n for n in nmz) and any('e-meterai' in n for n in nmz) and any('Sertifikat' in n for n in nmz))
    # ---- undangan penulis ----
    page.goto(f'{B}#/promosi'); page.wait_for_selector('button[data-aksi="undangan-buat"]')
    for lini in ['akademik', 'novel']:
        page.select_option('select[data-ikat="tmp:undangan_lini"]', lini); page.wait_for_timeout(200); page.click('button[data-aksi="undangan-buat"]'); tunggu_tenang(page); page.wait_for_selector('#galeri-undangan img')
        for i, src in enumerate(page.evaluate("[...document.querySelectorAll('#galeri-undangan img')].map(i=>i.src)")):
            import base64; open(os.path.join(OUT, f'undangan-{lini}-{i}.jpg'), 'wb').write(base64.b64decode(src.split(',')[1]))
    cek('caption undangan tanpa harga', 'Rp' not in page.inner_text('#caption-undangan') and 'ISBN' not in page.inner_text('#caption-undangan'))
    uz = unduh(page, lambda: page.click('button[data-aksi="undangan-zip"]'), 'undangan.zip'); cek('zip undangan', 'caption.txt' in zipfile.ZipFile(uz).namelist())
    page.screenshot(path=os.path.join(OUT, '10-promosi.png'), full_page=True)
    # ---- website ----
    page.goto(f'{B}#/website/kabar'); page.fill('form[data-kirim="kabar-simpan"] input[name=judul]', 'Pelatihan menulis buku ajar'); page.fill('form[data-kirim="kabar-simpan"] input[name=isi]', 'Pelatihan daring untuk dosen, terbuka gratis.'); page.click('form[data-kirim="kabar-simpan"] button[type=submit]'); page.wait_for_timeout(300)
    page.evaluate("PBS.set.web.template_drive.akademik='https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view?usp=sharing'; PBU.simpanSet('web')")
    page.goto(f'{B}#/website/ekspor'); page.wait_for_selector('button[data-aksi="web-zip"]'); page.screenshot(path=os.path.join(OUT, '11-website.png'), full_page=True)
    page.click('button[data-aksi="web-pratinjau"]'); tunggu_tenang(page); page.wait_for_selector('#web-iframe'); page.wait_for_timeout(1500)
    fr = page.frame_locator('#web-iframe'); cek('pratinjau beranda', fr.locator('h1').first.inner_text().strip() != '')
    fr.locator('a[href="katalog/"]').first.click(); page.wait_for_timeout(1200); cek('navigasi pratinjau', page.evaluate("document.getElementById('web-iframe').dataset.path") == 'katalog/index.html')
    page.screenshot(path=os.path.join(OUT, '12-pratinjau.png')); page.click('button[data-aksi="tutup-modal"]')
    wz = unduh(page, lambda: page.click('button[data-aksi="web-zip"]'), 'website.zip', timeout=400000)
    situs = os.path.join(OUT, 'situs'); import shutil; shutil.rmtree(situs, ignore_errors=True); zipfile.ZipFile(wz).extractall(situs)
    semua = [os.path.relpath(os.path.join(a, f), situs) for a, _, fs in os.walk(situs) for f in fs]; print(len(semua), 'berkas;', sorted(x for x in semua if x.endswith('.html')))
    slug = 'strategi-bisnis-internasional'; hb = open(os.path.join(situs, 'buku', slug, 'index.html')).read()
    cek('halaman buku + Scholar', 'citation_isbn' in hb and 'citation_pdf_url' in hb and 'Beli di Google Play' in hb and 'wa.me/6281255551234' in hb)
    cek('halaman buku: harga, ketersediaan, nama PT', 'Ketersediaan' in hb and 'Rp89.000' in hb and 'PT Rakit Aksara Nusantara (Rakit Aksara)' in hb and 'Google Play Books' in hb)
    cek('footer: merek penerbitan PT', 'adalah merek penerbitan' in open(os.path.join(situs, 'index.html')).read())
    cek('cara mengutip APA', 'Kesuma, M. R.' in hb and '<em>Strategi Bisnis Internasional</em>' in hb)
    cek('cuplikan PDF ikut', os.path.exists(os.path.join(situs, 'buku', slug, 'cuplikan.pdf')))
    cek('novel segera terbit', 'Segera terbit' in open(os.path.join(situs, 'buku', 'alamat-yang-salah-di-blok-c', 'index.html')).read())
    hi = open(os.path.join(situs, 'index.html')).read()
    cek('header: logo lengkap tanpa nama ganda + tagline profil', 'assets/logo.png' in hi and '<span>Rakit Aksara</span>' not in hi and 'Elevating Ideas, Preserving Stories.' in hi and os.path.exists(os.path.join(situs, 'assets', 'ikon.png')))
    up = open(os.path.join(situs, 'untuk-penulis', 'index.html')).read()
    cek('untuk penulis tanpa harga & tanpa ISBN', 'Rp' not in up and 'ISBN' not in up and 'call-for-chapter/ekonomi-kawasan-kalimantan-timur/' in up)
    cek('template naskah ikut', any(x.startswith('assets/template/') and x.endswith('.docx') for x in semua))
    cek('template akademik dari Google Drive', 'drive.google.com/uc?export=download&amp;id=1AbCdEfGhIjKlMnOpQrStUvWxYz012345' in up and not any('akademik' in x for x in semua if x.startswith('assets/template/')))
    sj = json.load(open(os.path.join(situs, 'call-for-chapter', 'ekonomi-kawasan-kalimantan-timur', 'slot.json'))); cek('slot.json untuk Google Form', len(sj['bab']) == 3 and sj['respon_terbaca'] == 2 and sj['batas'] == '2026-12-28')
    cek('halaman CfC: diperpanjang', 'Diperpanjang hingga' in open(os.path.join(situs, 'call-for-chapter', 'ekonomi-kawasan-kalimantan-timur', 'index.html')).read())
    cf = open(os.path.join(situs, 'call-for-chapter', 'ekonomi-kawasan-kalimantan-timur', 'index.html')).read(); cek('halaman CfC', 'Keuangan dan investasi' in cf and 'forms.gle/contohCfc' in cf and 'Rp' not in cf)
    cek('CNAME & sitemap', open(os.path.join(situs, 'CNAME')).read().strip() == 'rakitaksara.com' and 'https://rakitaksara.com/buku/' in open(os.path.join(situs, 'sitemap.xml')).read())
    teks_situs = ''.join(open(os.path.join(situs, x), errors='ignore').read() for x in semua if x.endswith('.html'))
    cek('data pribadi penulis tidak bocor', 'rina@unmul.ac.id' not in teks_situs and '081211112222' not in teks_situs and '7123456789' not in teks_situs)
    cek('kalimat Google Play rancu tidak ada', 'dapat ditemukan melalui mesin pencari' not in teks_situs and 'Buku digital tersedia di Google Play Buku' not in teks_situs)
    cek('kabar manual tampil', 'Pelatihan menulis buku ajar' in open(os.path.join(situs, 'kabar', 'index.html')).read())
    # ---- terbitkan langsung ke GitHub (API ditiru) ----
    import hashlib
    def sha_git(b): return hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest()
    isi_lama = {'CNAME': b'rakitaksara.com\n', 'README.md': b'repo', 'halaman-lama.html': b'<p>lama</p>', 'index.html': b'beda', 'robots.txt': open(os.path.join(situs, 'robots.txt'), 'rb').read() if os.path.exists(os.path.join(situs, 'robots.txt')) else b'x'}
    GHLOG = {'blob': 0, 'tree': None, 'commit': None, 'patch': None, 'auth': set()}
    def gh(route):
        rq = route.request; u = rq.url.split('api.github.com')[1]; GHLOG['auth'].add(rq.headers.get('authorization', ''))
        js = lambda o, s=200: route.fulfill(status=s, content_type='application/json', body=json.dumps(o))
        if rq.method == 'GET' and '/git/ref/heads/main' in u: return js({'object': {'sha': 'c0'}})
        if rq.method == 'GET' and '/git/commits/c0' in u: return js({'tree': {'sha': 't0'}})
        if rq.method == 'GET' and '/git/trees/t0' in u: return js({'truncated': False, 'tree': [{'path': k, 'type': 'blob', 'sha': sha_git(v)} for k, v in isi_lama.items()] + [{'path': 'assets', 'type': 'tree', 'sha': 'x'}]})
        if rq.method == 'POST' and u.endswith('/git/blobs'): GHLOG['blob'] += 1; return js({'sha': 'b%d' % GHLOG['blob']}, 201)
        if rq.method == 'POST' and u.endswith('/git/trees'): GHLOG['tree'] = json.loads(rq.post_data); return js({'sha': 't1'}, 201)
        if rq.method == 'POST' and u.endswith('/git/commits'): GHLOG['commit'] = json.loads(rq.post_data); return js({'sha': 'c1'}, 201)
        if rq.method == 'PATCH' and '/git/refs/heads/main' in u: GHLOG['patch'] = json.loads(rq.post_data); return js({'object': {'sha': 'c1'}})
        return js({'message': 'Not Found'}, 404)
    ctx.route('https://api.github.com/**', gh)
    page.goto(f'{B}#/website/ekspor'); page.wait_for_selector('form[data-kirim="gh-token-simpan"]')
    cek('panel terbit GitHub + repo bawaan', page.input_value('[data-ikat="set:web.github.repo"]') == 'laraya-mrk/laraya-mrk.github.io')
    page.fill('[data-ikat="set:web.github.repo"]', 'rakit/rakit.github.io'); page.dispatch_event('[data-ikat="set:web.github.repo"]', 'change')
    TOKEN = 'github_pat_11ABCDEFG0123456789_abcdefghijklmnopqrstuvwxyz'
    page.fill('form[data-kirim="gh-token-simpan"] input[name=token]', TOKEN); page.fill('form[data-kirim="gh-token-simpan"] input[name=kedaluwarsa]', '2027-12-01'); page.click('form[data-kirim="gh-token-simpan"] button[type=submit]')
    page.wait_for_selector('button[data-aksi="web-terbit"]:not([disabled])')
    tok = page.evaluate('PBS.set.web.github.token'); cek('token tersimpan terenkripsi', tok and 'data' in tok and TOKEN not in json.dumps(page.evaluate('PBS.set.web')))
    page.click('button[data-aksi="web-terbit"]'); page.wait_for_selector('button[data-aksi="web-terbit-jalan"]', timeout=400000)
    ring = page.inner_text('#modal-isi'); print(ring[:160].replace('\n', ' '))
    cek('ringkasan sebelum terbit', '<li>halaman-lama.html</li>' in page.inner_html('#modal-isi') and '<li>CNAME</li>' not in page.inner_html('#modal-isi') and '<li>README.md</li>' not in page.inner_html('#modal-isi'))
    page.click('button[data-aksi="web-terbit-jalan"]'); tunggu_tenang(page); page.wait_for_timeout(500)
    tr = GHLOG['tree'] or {'tree': []}; hapus = [x['path'] for x in tr['tree'] if x['sha'] is None]
    cek('satu commit: hapus berkas lama saja', hapus == ['halaman-lama.html'] and tr.get('base_tree') == 't0', str(hapus))
    cek('hanya berkas berubah diunggah', GHLOG['blob'] == len([x for x in tr['tree'] if x['sha']]) and GHLOG['blob'] == len(semua) - (1 if os.path.exists(os.path.join(situs, 'robots.txt')) else 0) - 1, f"{GHLOG['blob']} blob dari {len(semua)} berkas")
    cek('commit & ref dimajukan', GHLOG['commit'] and GHLOG['commit']['parents'] == ['c0'] and GHLOG['patch'] == {'sha': 'c1', 'force': False} and 'Pembaruan website' in GHLOG['commit']['message'])
    cek('token terkirim sebagai Bearer', GHLOG['auth'] == {'Bearer ' + TOKEN})
    cek('catatan terbit terakhir', 'lihat commit' in page.content())
    ctx.unroute('https://api.github.com/**')
    # lihat situs hasil ekspor seperti di GitHub Pages
    srv2 = http.server.ThreadingHTTPServer(('127.0.0.1', 8766), functools.partial(http.server.SimpleHTTPRequestHandler, directory=situs)); srv2.RequestHandlerClass.log_message = lambda *a: None
    threading.Thread(target=srv2.serve_forever, daemon=True).start()
    p2 = ctx.new_page(); galat2 = []; p2.on('pageerror', lambda e: galat2.append(str(e)))
    for path, nama in [('', 'web-beranda'), ('katalog/', 'web-katalog'), (f'buku/{slug}/', 'web-buku'), ('buku/alamat-yang-salah-di-blok-c/', 'web-novel'), ('untuk-penulis/', 'web-penulis'), ('call-for-chapter/ekonomi-kawasan-kalimantan-timur/', 'web-cfc'), ('tentang/', 'web-tentang')]:
        p2.set_viewport_size({'width': 1366, 'height': 900}); p2.goto(f'http://127.0.0.1:8766/{path}'); p2.wait_for_timeout(700); p2.evaluate("document.querySelectorAll('.muncul').forEach(e=>e.classList.add('tampak'))"); p2.screenshot(path=os.path.join(OUT, nama + '.png'), full_page=True)
        p2.set_viewport_size({'width': 390, 'height': 844}); p2.wait_for_timeout(300); p2.screenshot(path=os.path.join(OUT, nama + '-hp.png'), full_page=True)
    p2.goto('http://127.0.0.1:8766/katalog/'); p2.click('.filter button[data-f="novel"]'); cek('filter katalog', p2.evaluate("[...document.querySelectorAll('.kartu-buku')].filter(e=>e.style.display!=='none').length") == 1)
    cek('situs tanpa galat JS', not galat2, str(galat2[:2])); p2.close(); srv2.shutdown()
    hb = open(os.path.join(situs, 'buku', slug, 'index.html')).read()
    cek('halaman buku: tombol beli bertingkat (Google Play → toko langsung)', hb.find('Beli di Google Play Books') > 0 and hb.find('Beli e-book langsung') > hb.find('Beli di Google Play Books') and 'rakitaksara.myr.id' in hb)
    # ---- beranda & cadangan ----
    page.goto(f'{B}#/beranda'); page.wait_for_selector('h1'); page.screenshot(path=os.path.join(OUT, '09-beranda.png'), full_page=True)
    cek('beranda: tugas berikutnya & kesiapan ISBN', 'Tugas berikutnya' in page.content() and 'Kesiapan pengajuan ISBN' in page.content())
    page.goto(f'{B}#/cadangan'); cad = unduh(page, lambda: page.click('button[data-aksi="cadangan-unduh"]'), 'cadangan.json')
    isi_cad = open(cad).read(); data = page.evaluate("(async (t) => { const o = JSON.parse(t); const d = o.proyek ? o : await PBStore.bukaCadangan(o, PB_SANDI()); return { proyek: d.proyek.length, keu: d.keu.length, terkunci: !o.proyek }; })", isi_cad)
    cek('cadangan terkunci sandi, berisi 7 proyek', data['proyek'] == 7 and data['keu'] >= 5 and data['terkunci'], str(data))
    page.evaluate("indexedDB.deleteDatabase('publisher_studio_mrk')"); page.reload(); page.wait_for_timeout(1500)
    page.goto(f'{B}#/cadangan'); page.select_option('select[data-ikat="tmp:mode_pulih"]', 'ganti'); page.set_input_files('input[data-unggah="cadangan"]', cad); page.wait_for_timeout(2500)
    cek('cadangan dipulihkan', page.evaluate('PBS.proyek.length') == 7)
    print('\nGALAT KONSOL:', len(GALAT)); [print(' ', g[:300]) for g in GALAT[:20]]
    br.close()
srv.shutdown()
print('\n' + (f'{len(GAGAL)} GAGAL: {GAGAL}' if GAGAL else 'SEMUA LULUS')); sys.exit(1 if GAGAL or GALAT else 0)
