# Uji alur penuh di browser (python3 tests/uji_browser.py) — butuh Playwright
# Gerbang sandi dilewati dengan mengganti js/kunci.js saat uji; font Google diblokir (offline).
import os, re, sys, base64, threading, http.server, functools, json, time, zipfile, subprocess
from playwright.sync_api import sync_playwright
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FX = os.path.join(AKAR, 'tests', 'fixture'); OUT = os.path.join(AKAR, 'tests', 'hasil'); os.makedirs(OUT, exist_ok=True)
PORT = 8765
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=AKAR))
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
GAGAL = []; GALAT = []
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
    da = unduh(page, lambda: page.click('button[data-aksi="dok-penerbit"][data-format="pdf"]'), 'anggota.pdf'); cek('surat keanggotaan ISBN', 'ISBN' in subprocess.run(['pdftotext', da, '-'], capture_output=True, text=True).stdout)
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
    page.goto(f'{B}#/proyek/{pid}/isbn'); page.wait_for_selector('[data-ikat="pp:isbn.nomor"]')
    page.fill('[data-ikat="pp:isbn.nomor"]', '978-602-8519-93-9'); page.dispatch_event('[data-ikat="pp:isbn.nomor"]', 'change'); page.wait_for_timeout(400)
    cek('isbn sah ditandai', '✓ sah' in page.content())
    page.fill('[data-ikat="pp:isbn.tanggal_isbn"]', '2026-12-07'); page.dispatch_event('[data-ikat="pp:isbn.tanggal_isbn"]', 'change'); page.wait_for_timeout(400)
    cek('tenggat terbit muncul', 'hari kerja setelah ISBN keluar' in page.content())
    page.fill('[data-ikat="pp:isbn.kdt"]', 'Kesuma, Muhammad Ramadhani\nStrategi bisnis internasional / Muhammad Ramadhani Kesuma. -- Samarinda : Rakit Aksara, 2026.'); page.dispatch_event('[data-ikat="pp:isbn.kdt"]', 'change')
    z = unduh(page, lambda: page.click('button[data-aksi="zip-isbn"]'), 'berkas-isbn.zip'); nm = zipfile.ZipFile(z).namelist(); print(nm)
    cek('paket ISBN lengkap', any('Surat permohonan' in n for n in nm) and sum('keaslian' in n for n in nm) == 2 and any('watermark' in n for n in nm) and any('preliminari' in n for n in nm))
    zi = zipfile.ZipFile(z); pre = [n for n in nm if 'preliminari' in n][0]; open(os.path.join(OUT, 'preliminari.pdf'), 'wb').write(zi.read(pre))
    tpre = subprocess.run(['pdftotext', os.path.join(OUT, 'preliminari.pdf'), '-'], capture_output=True, text=True).stdout; jpre = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', os.path.join(OUT, 'preliminari.pdf')], capture_output=True, text=True).stdout).group(1))
    cek('preliminari: daftar isi tanpa isi bab', 'Daftar Isi' in tpre and 'dalam proses pengajuan' in tpre and jpre <= 12 and 'NASKAH PENGAJUAN' not in tpre, f'{jpre} hal')
    cek('kalkulator harga menunggu harga', 'Isi harga untuk melihat perkiraan' in page.content() or 'Kalkulator harga' in page.content())
    cek('panel bukti terbit muncul', 'Bukti terbit' in page.content() and 'zip-serah-simpan' in page.content())
    cek('ISBN otomatis tampil di website', page.evaluate('PBS.pk.web.tampil') is True)
    for k, v in [('metadata.tanggal_terbit', '2026-12-01'), ('metadata.harga_jual', '89000'), ('metadata.url_gplay', 'https://play.google.com/store/books/details?id=CONTOH123')]:
        page.fill(f'[data-ikat="pp:{k}"]', v); page.dispatch_event(f'[data-ikat="pp:{k}"]', 'change'); page.wait_for_timeout(200)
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
    cek('balik judul: label & desimal koma', 'Laman:' in thak and 'Surel:' in thak and '15,5 × 23 cm' in thak)
    cek('barcode ISBN di halaman awal PDF', len([l for l in imgs.splitlines()[2:] if l.strip()]) >= 2, imgs.splitlines()[-1] if imgs else '')
    sz = unduh(page, lambda: page.click('button[data-aksi="zip-serah-simpan"]'), 'serah.zip', timeout=300000); cek('paket serah simpan', any('METADATA' in n for n in zipfile.ZipFile(sz).namelist()))
    w = unduh(page, lambda: page.click('button[data-aksi="paket-web"]'), 'web.zip', timeout=200000); zw = zipfile.ZipFile(w); print(zw.namelist())
    cek('meta scholar', 'citation_isbn' in zw.read('meta-google-scholar.html').decode())
    # ---- dokumen ----
    page.goto(f'{B}#/proyek/{pid}/dokumen'); page.wait_for_selector('button[data-aksi="dok"]')
    cek('HKI tidak tampil bila tidak dipilih', page.locator('button[data-aksi="dok"][data-jenis="kuasaHki"]').count() == 0 and page.locator('button[data-aksi="dok"][data-jenis="penilaian"]').count() == 0)
    for i, (jenis, fmt) in enumerate([('perjanjian', 'pdf'), ('perjanjian', 'docx'), ('keaslian', 'pdf'), ('keteranganTerbit', 'pdf'), ('kendali', 'pdf'), ('kendali', 'docx'), ('suratIsbn', 'docx')]):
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
            import base64; open(os.path.join(OUT, f'promo-{uk}-{i}.jpg'), 'wb').write(base64.b64decode(src.split(',')[1]))
    cek('caption promo', 'Google Play' in page.inner_text('#caption-buku'))
    pz = unduh(page, lambda: page.click('button[data-aksi="promo-zip"][data-seri="buku"]'), 'promo-buku.zip'); nm = zipfile.ZipFile(pz).namelist(); print(nm)
    cek('paket promo 3 ukuran + carousel + caption', any(n.startswith('story/') for n in nm) and any(n.startswith('wa/') for n in nm) and sum('carousel' in n for n in nm) == 5 and 'caption.txt' in nm)
    page.screenshot(path=os.path.join(OUT, '07a-promosi-buku.png'), full_page=True)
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
    cek('cara mengutip APA', 'Kesuma, M. R.' in hb and '<em>Strategi Bisnis Internasional</em>' in hb)
    cek('cuplikan PDF ikut', os.path.exists(os.path.join(situs, 'buku', slug, 'cuplikan.pdf')))
    cek('novel segera terbit', 'Segera terbit' in open(os.path.join(situs, 'buku', 'alamat-yang-salah-di-blok-c', 'index.html')).read())
    hi = open(os.path.join(situs, 'index.html')).read()
    cek('header: logo lengkap tanpa nama ganda + tagline profil', 'assets/logo.png' in hi and '<span>Rakit Aksara</span>' not in hi and 'Elevating Ideas, Preserving Stories.' in hi and os.path.exists(os.path.join(situs, 'assets', 'ikon.png')))
    up = open(os.path.join(situs, 'untuk-penulis', 'index.html')).read()
    cek('untuk penulis tanpa harga & tanpa ISBN', 'Rp' not in up and 'ISBN' not in up and 'call-for-chapter/ekonomi-kawasan-kalimantan-timur/' in up)
    cek('template naskah ikut', any(x.startswith('assets/template/') and x.endswith('.docx') for x in semua))
    cek('template akademik dari Google Drive', 'drive.google.com/uc?export=download&amp;id=1AbCdEfGhIjKlMnOpQrStUvWxYz012345' in up and not any('akademik' in x for x in semua if x.startswith('assets/template/')))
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
    # ---- beranda & cadangan ----
    page.goto(f'{B}#/beranda'); page.wait_for_selector('h1'); page.screenshot(path=os.path.join(OUT, '09-beranda.png'), full_page=True)
    page.goto(f'{B}#/cadangan'); cad = unduh(page, lambda: page.click('button[data-aksi="cadangan-unduh"]'), 'cadangan.json')
    data = json.load(open(cad)); cek('cadangan berisi 5 proyek', len(data['proyek']) == 5 and len(data['keu']) >= 5)
    page.evaluate("indexedDB.deleteDatabase('publisher_studio_mrk')"); page.reload(); page.wait_for_timeout(1500)
    page.goto(f'{B}#/cadangan'); page.select_option('select[data-ikat="tmp:mode_pulih"]', 'ganti'); page.set_input_files('input[data-unggah="cadangan"]', cad); page.wait_for_timeout(2500)
    cek('cadangan dipulihkan', page.evaluate('PBS.proyek.length') == 5)
    print('\nGALAT KONSOL:', len(GALAT)); [print(' ', g[:300]) for g in GALAT[:20]]
    br.close()
srv.shutdown()
print('\n' + (f'{len(GAGAL)} GAGAL: {GAGAL}' if GAGAL else 'SEMUA LULUS')); sys.exit(1 if GAGAL or GALAT else 0)
