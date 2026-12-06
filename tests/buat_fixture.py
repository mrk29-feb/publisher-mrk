# Membuat naskah contoh .docx untuk uji (python3 tests/buat_fixture.py)
import os, random
from docx import Document
from docx.shared import Cm, Pt
from docx.enum.style import WD_STYLE_TYPE
from PIL import Image, ImageDraw
D = os.path.join(os.path.dirname(__file__), 'fixture'); os.makedirs(D, exist_ok=True)
random.seed(7)
KATA = 'strategi perusahaan dalam menghadapi persaingan global membutuhkan pemahaman yang mendalam mengenai sumber daya kemampuan organisasi serta lingkungan eksternal yang terus berubah sehingga manajemen perlu merumuskan kebijakan yang tepat berdasarkan data dan analisis yang dapat dipertanggungjawabkan oleh seluruh pemangku kepentingan di tingkat lokal maupun internasional'.split()
def kalimat(n):
    w = [random.choice(KATA) for _ in range(n)]; w[0] = w[0].capitalize(); return ' '.join(w) + '.'
def paragraf(k=5): return ' '.join(kalimat(random.randint(12, 22)) for _ in range(k))
def gaya(doc, nama, dasar='Normal'):
    try: return doc.styles[nama]
    except KeyError:
        s = doc.styles.add_style(nama, WD_STYLE_TYPE.PARAGRAPH); s.base_style = doc.styles[dasar]; return s
def gambar(path, warna):
    im = Image.new('RGB', (900, 520), warna); d = ImageDraw.Draw(im)
    for i in range(8): d.rectangle([60 + i * 100, 450 - i * 45, 120 + i * 100, 470], fill=(30, 60, 100))
    im.save(path)
g1 = os.path.join(D, 'grafik.png'); gambar(g1, (235, 240, 246))
# ---- buku akademik ----
doc = Document(); gaya(doc, 'Bibliography')
doc.add_paragraph('Strategi Bisnis Internasional', style='Title'); doc.add_paragraph('Konsep dan Praktik di Kawasan BIMP-EAGA', style='Subtitle')
doc.add_paragraph('Kata Pengantar', style='Heading 1'); doc.add_paragraph(paragraf(4)); doc.add_paragraph(paragraf(3))
doc.add_paragraph('Daftar Isi', style='Heading 1'); doc.add_paragraph('Bab 1 ........ 1')
for b in range(1, 7):
    if b == 1:
        doc.add_paragraph('BAB I', style='Heading 1'); doc.add_paragraph('Pendahuluan', style='Heading 1')
    else:
        doc.add_paragraph(['', '', 'Lingkungan Bisnis Global', 'Strategi Masuk Pasar', 'Rantai Pasok Kawasan', 'Keuangan Internasional', 'Penutup'][b], style='Heading 1')
    for s in range(1, 4):
        doc.add_paragraph(f'{b}.{s} Subbab {s} Bab {b}', style='Heading 2')
        for k in range(6):
            t = paragraf(5)
            if k == 1: t += ' Hal ini sejalan dengan pandangan Porter (1985) dan temuan terdahulu (Barney, 1991; Teece et al., 1997).'
            if k == 2 and b == 1 and s == 1: t += ' Analisa awal dilakukan dikantor cabang dan hasilnya di gunakan oleh perusahan , sebagaimana terlihat pada Tabel 1.1 dan Gambar 1.1.'
            if k == 3: t += f' Data rinci disajikan pada Tabel {b}.{s}.'
            doc.add_paragraph(t)
        if s == 1:
            doc.add_paragraph(f'Tabel {b}.{s} Indikator Kinerja Kawasan', style='Caption')
            tb = doc.add_table(rows=4, cols=3); tb.style = 'Table Grid'
            for r in range(4):
                for c in range(3): tb.cell(r, c).text = ['Indikator', 'Tahun 2024', 'Tahun 2025'][c] if r == 0 else f'{random.randint(10, 99)},{random.randint(0, 9)}'
            doc.add_picture(g1, width=Cm(11)); doc.add_paragraph(f'Gambar {b}.{s} Pertumbuhan Perdagangan Kawasan', style='Caption')
        if s == 2:
            for i in range(3): doc.add_paragraph(f'Butir daftar ke-{i + 1}: ' + kalimat(10), style='List Bullet')
            doc.add_paragraph(paragraf(2), style='Quote')
    if b == 2:
        p = doc.add_paragraph(); r = p.add_run('Judul Manual Tanpa Style'); r.bold = True
        doc.add_paragraph(paragraf(3))
doc.add_paragraph('Daftar Pustaka', style='Heading 1')
for e in ['Barney, J. (1991). Firm resources and sustained competitive advantage. Journal of Management, 17(1), 99-120.', 'Porter, M. E. (1985). Competitive advantage: Creating and sustaining superior performance. Free Press.', 'Teece, D. J., Pisano, G., & Shuen, A. (1997). Dynamic capabilities and strategic management. Strategic Management Journal, 18(7), 509-533.', 'Ansoff, H. I. (1965). Corporate strategy. McGraw-Hill.']:
    doc.add_paragraph(e, style='Bibliography')
doc.save(os.path.join(D, 'buku-akademik.docx'))
# ---- book chapter (3 bab) ----
for i, (judul, pen) in enumerate([('Digitalisasi UMKM di Kalimantan Timur', ['Dr. Rina Lestari, S.E., M.M.', 'Ahmad Fauzi, S.E., M.Si.']), ('Keuangan Syariah dan Pesantren', ['Siti Aminah, S.E.I., M.E.']), ('Ekonomi Kreatif Kota Samarinda', ['Budi Santoso, S.E., M.M.'])], 1):
    doc = Document()
    for n in ['Penulis Bab', 'Afiliasi', 'Abstrak', 'Kata Kunci', 'Bibliography']: gaya(doc, n)
    doc.add_paragraph(judul, style='Heading 1')
    for n in pen: doc.add_paragraph(n, style='Penulis Bab')
    doc.add_paragraph('Fakultas Ekonomi dan Bisnis, Universitas Mulawarman; penulis@contoh.ac.id', style='Afiliasi')
    doc.add_paragraph(paragraf(4), style='Abstrak'); doc.add_paragraph('Kata kunci: strategi, kawasan, UMKM', style='Kata Kunci')
    for s in ['Pendahuluan', 'Pembahasan', 'Penutup']:
        doc.add_paragraph(s, style='Heading 2')
        for k in range(8): doc.add_paragraph(paragraf(5) + (' Menurut Barney (1991), sumber daya menentukan keunggulan.' if k == 0 else ''))
        if s == 'Pembahasan':
            doc.add_paragraph('Tabel 1 Ringkasan Temuan', style='Caption'); tb = doc.add_table(rows=3, cols=2); tb.style = 'Table Grid'
            for r in range(3):
                for c in range(2): tb.cell(r, c).text = 'Aspek' if (r == 0 and c == 0) else 'Nilai' if r == 0 else kalimat(4)
    doc.add_paragraph('Daftar Pustaka', style='Heading 2'); doc.add_paragraph('Barney, J. (1991). Firm resources and sustained competitive advantage. Journal of Management, 17(1), 99-120.', style='Bibliography')
    doc.save(os.path.join(D, f'bab-{i}.docx'))
# ---- novel ----
doc = Document(); gaya(doc, 'Pemisah Adegan')
doc.add_paragraph('Alamat yang Salah di Blok C', style='Title')
doc.add_paragraph('Persembahan', style='Heading 1'); doc.add_paragraph('Untuk semua yang pernah salah alamat, lalu menemukan rumah.')
CER = 'hujan turun pelan di atas atap seng ketika Nara membuka pintu kamar kos dan menemukan sepucuk surat yang bukan untuknya namun alamatnya tertulis sangat jelas di amplop cokelat itu'.split()
def par():
    w = [random.choice(CER) for _ in range(random.randint(40, 70))]; w[0] = w[0].capitalize(); return ' '.join(w) + '.'
for b, j in enumerate(['Surat di Bawah Pintu', 'Tetangga Kamar Tujuh', 'Hujan yang Sama', 'Alamat Lama'], 1):
    doc.add_paragraph(j, style='Heading 1')
    for k in range(18):
        doc.add_paragraph(par())
        if k == 9: doc.add_paragraph('* * *', style='Pemisah Adegan')
doc.save(os.path.join(D, 'novel.docx'))
# ---- gambar uji ----
im = Image.new('RGB', (1600, 1300), (40, 70, 110)); d = ImageDraw.Draw(im)
for i in range(30):
    x, y = random.randint(0, 1300), random.randint(0, 1000); r = random.randint(40, 300); d.ellipse([x, y, x + r, y + r], outline=(200, 170, 90), width=6)
im.save(os.path.join(D, 'artwork.jpg'), quality=90)
lg = Image.new('RGBA', (600, 240), (0, 0, 0, 0)); d = ImageDraw.Draw(lg); d.rounded_rectangle([10, 10, 230, 230], 40, fill=(31, 58, 95, 255)); d.text((260, 90), 'RAKIT', fill=(31, 58, 95, 255)); lg.save(os.path.join(D, 'logo.png'))
print('fixture dibuat di', D)
