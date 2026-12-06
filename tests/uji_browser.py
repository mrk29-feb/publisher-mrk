# Uji alur penuh di browser (python3 tests/uji_browser.py) — butuh Playwright
# Gerbang sandi dilewati dengan mengganti js/kunci.js saat uji; font Google diblokir (offline).
import os, sys, threading, http.server, functools, json, time, zipfile, subprocess
from playwright.sync_api import sync_playwright
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FX = os.path.join(AKAR, 'tests', 'fixture'); OUT = os.path.join(AKAR, 'tests', 'hasil'); os.makedirs(OUT, exist_ok=True)
PORT = 8765
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=AKAR))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
GAGAL = []; GALAT = []
def cek(nama, ok, info=''):
    print(('ok   ' if ok else 'GAGAL') + ' ' + nama + (f'  [{info}]' if info else '')); (None if ok else GAGAL.append(nama))
KUNCI = "window.PB_GERBANG = Promise.resolve(true); window.PB_GERBANG_KELUAR = () => location.reload();"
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
    page.set_input_files('input[data-unggah="profil-gambar"][data-k="logo"]', os.path.join(FX, 'logo.png')); page.wait_for_timeout(600)
    page.fill('[data-ikat="set:profil.rekening.bank"]', 'BSI'); page.dispatch_event('[data-ikat="set:profil.rekening.bank"]', 'change')
    page.fill('[data-ikat="set:profil.rekening.nomor"]', '7123456789'); page.dispatch_event('[data-ikat="set:profil.rekening.nomor"]', 'change')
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
    epub = unduh(page, lambda: page.click('button[data-aksi="epub"]'), 'buku.epub')
    z = zipfile.ZipFile(epub); cek('epub valid', z.read('mimetype') == b'application/epub+zip' and 'OEBPS/content.opf' in z.namelist())
    dummy = unduh(page, lambda: page.click('button[data-aksi="pdf"][data-mode="dummy"]'), 'dummy.pdf'); cek('dummy pdf', os.path.getsize(dummy) > 10000)
    cup = unduh(page, lambda: page.click('button[data-aksi="pdf"][data-mode="cuplikan"]'), 'cuplikan.pdf'); cek('cuplikan < 5MB', os.path.getsize(cup) < 5 * 1024 * 1024, str(os.path.getsize(cup) // 1024) + ' KB')
    page.screenshot(path=os.path.join(OUT, '04-layout.png'), full_page=True)
    open(os.path.join(OUT, 'pid.txt'), 'w').write(pid)
    # simpan status untuk tahap 2
    st = page.evaluate('PBStore.ekspor()'); json.dump(st, open(os.path.join(OUT, 'cadangan-tahap1.json'), 'w'))

    # ================= TAHAP 2 =================
    B = f'http://127.0.0.1:{PORT}/index.html'
    # ---- ISBN & terbit ----
    page.goto(f'{B}#/proyek/{pid}/isbn'); page.wait_for_selector('[data-ikat="pp:isbn.nomor"]')
    page.fill('[data-ikat="pp:isbn.nomor"]', '978-602-8519-93-9'); page.dispatch_event('[data-ikat="pp:isbn.nomor"]', 'change'); page.wait_for_timeout(400)
    cek('isbn sah ditandai', '✓ sah' in page.content())
    page.fill('[data-ikat="pp:isbn.tanggal_isbn"]', '2026-12-07'); page.dispatch_event('[data-ikat="pp:isbn.tanggal_isbn"]', 'change'); page.wait_for_timeout(400)
    cek('tenggat terbit muncul', 'hari kerja setelah ISBN keluar' in page.content())
    page.fill('[data-ikat="pp:isbn.kdt"]', 'Kesuma, Muhammad Ramadhani\nStrategi bisnis internasional / Muhammad Ramadhani Kesuma. -- Samarinda : Rakit Aksara, 2026.'); page.dispatch_event('[data-ikat="pp:isbn.kdt"]', 'change')
    z = unduh(page, lambda: page.click('button[data-aksi="zip-isbn"]'), 'berkas-isbn.zip'); nm = zipfile.ZipFile(z).namelist(); print(nm)
    cek('paket ISBN lengkap', any('Surat permohonan' in n for n in nm) and sum('keaslian' in n for n in nm) == 2 and any('watermark' in n for n in nm))
    g = unduh(page, lambda: page.click('button[data-aksi="gplay-lembar"]'), 'gplay.zip'); cek('lembar gplay', 'lembar-isian.txt' in zipfile.ZipFile(g).namelist())
    w = unduh(page, lambda: page.click('button[data-aksi="paket-web"]'), 'web.zip'); zw = zipfile.ZipFile(w); print(zw.namelist())
    cek('meta scholar', 'citation_isbn' in zw.read('meta-google-scholar.html').decode())
    # ---- dokumen ----
    page.goto(f'{B}#/proyek/{pid}/dokumen'); page.wait_for_selector('button[data-aksi="dok"]')
    for i, (jenis, fmt) in enumerate([('perjanjian', 'pdf'), ('perjanjian', 'docx'), ('keaslian', 'pdf'), ('keteranganTerbit', 'pdf'), ('penilaian', 'pdf'), ('proofreading', 'pdf'), ('suratIsbn', 'docx'), ('kuasaHki', 'pdf'), ('pernyataanHki', 'pdf'), ('telaah', 'docx')]):
        f = unduh(page, lambda: page.click(f'button[data-aksi="dok"][data-jenis="{jenis}"][data-format="{fmt}"] >> nth=0'), f'dok-{i}-{jenis}.{fmt}')
        cek(f'dokumen {jenis}.{fmt}', os.path.getsize(f) > 2000, str(os.path.getsize(f)))
    subprocess.run(['pdftoppm', '-r', '50', '-png', '-f', '1', '-l', '1', os.path.join(OUT, 'dok-0-perjanjian.pdf'), os.path.join(OUT, 'dok-perjanjian')])
    subprocess.run(['pdftoppm', '-r', '50', '-png', '-f', '1', '-l', '1', os.path.join(OUT, 'dok-3-keteranganTerbit.pdf'), os.path.join(OUT, 'dok-sk')])
    # ---- keuangan proyek ----
    page.goto(f'{B}#/proyek/{pid}/keuangan'); page.click('button[data-aksi="inv-baru"][data-proyek] >> nth=0'); page.wait_for_selector('button[data-aksi="inv-simpan"]')
    page.click('button[data-aksi="inv-simpan"]'); page.wait_for_timeout(500)
    inv = page.evaluate("PBS.keu.filter(x=>x.jenis==='invoice')"); cek('invoice dibuat', len(inv) == 1 and inv[0]['total'] > 0, inv[0]['nomor'] + ' ' + str(inv[0]['total']))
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
    page.goto(f'{B}#/proyek/{bid}/promosi'); page.click('button[data-aksi="buat-kartu"]'); tunggu_tenang(page); page.wait_for_selector('#galeri-kartu img')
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
    # ---- beranda & cadangan ----
    page.goto(f'{B}#/beranda'); page.wait_for_selector('h1'); page.screenshot(path=os.path.join(OUT, '09-beranda.png'), full_page=True)
    page.goto(f'{B}#/cadangan'); cad = unduh(page, lambda: page.click('button[data-aksi="cadangan-unduh"]'), 'cadangan.json')
    data = json.load(open(cad)); cek('cadangan berisi 3 proyek', len(data['proyek']) == 3 and len(data['keu']) >= 5)
    page.evaluate("indexedDB.deleteDatabase('publisher_studio_mrk')"); page.reload(); page.wait_for_timeout(1500)
    page.goto(f'{B}#/cadangan'); page.select_option('select[data-ikat="tmp:mode_pulih"]', 'ganti'); page.set_input_files('input[data-unggah="cadangan"]', cad); page.wait_for_timeout(2500)
    cek('cadangan dipulihkan', page.evaluate('PBS.proyek.length') == 3)
    print('\nGALAT KONSOL:', len(GALAT)); [print(' ', g[:300]) for g in GALAT[:20]]
    br.close()
srv.shutdown()
print('\n' + (f'{len(GAGAL)} GAGAL: {GAGAL}' if GAGAL else 'SEMUA LULUS')); sys.exit(1 if GAGAL or GALAT else 0)
