/* ==========================================================================
   PUBLISHER STUDIO MRK: GENERATOR WEBSITE STATIS
   Menghasilkan seluruh website penerbit dari Profil, Website → Konten, dan
   data proyek: beranda, katalog, halaman buku (warna mengikuti sampul, tag
   Google Scholar, Open Graph, cara mengutip APA), Untuk Penulis, call for
   chapter, tentang, kebijakan editorial, kabar, kontak, sitemap.
   HANYA konten publik yang diekspor: sampul, sinopsis, cuplikan, profil.
   Naskah lengkap, invoice, kontak penulis, dan data keuangan tidak pernah
   ikut. Harga jasa hanya tampil di laman Layanan Penerbitan (layanan.js), tanpa
   menyebut ISBN (Perpusnas 11/2025 Ps. 5 ayat 2 huruf a).
   ========================================================================== */
(function (root) {
  'use strict';
  const PB = root.PB; const D = root.PB_DATA; const SP = root.PBSampul; const W = {};
  const h = PB.esc;

  // markdown kecil: **tebal**, paragraf kosong, baris baru
  W.md = (t) => String(t || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${h(p).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/__(.+?)__/g, '<em>$1</em>').replace(/\n/g, '<br>')}</p>`).join('\n');
  const kalimat = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s/).slice(0, n).join(' ');
  // tautan berbagi Google Drive → tautan unduh langsung
  // Tautan Google Drive → tautan unduh berkas asli.
  // - berkas .docx di Drive (tautan /file/d/… atau /document/d/…?rtpof=true) → unduh berkas asli, fitur otomatis Word utuh;
  // - Google Docs asli (/document/d/… tanpa rtpof) → ekspor .docx; - tautan folder → dikembalikan apa adanya.
  // potong teks di batas kata (untuk meta description / pratinjau tautan), tambahkan elipsis
  W.ringkas = (t, maks) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= maks) return t; const p = t.slice(0, maks + 1); const k = p.lastIndexOf(' '); return (k > maks * 0.6 ? p.slice(0, k) : t.slice(0, maks)).replace(/[\s,;:.\-–—]+$/, '') + '…'; };
  W.driveFolder = (u) => /drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/|folderview\?id=)/.test(String(u || ''));
  W.driveUnduh = (u) => {
    u = String(u || '').trim(); if (!u || W.driveFolder(u)) return u;
    const berkas = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=download&)?id=)([\w-]{20,})/);
    if (berkas) return `https://drive.google.com/uc?export=download&id=${berkas[1]}`;
    const dok = u.match(/docs\.google\.com\/document\/d\/([\w-]{20,})/); if (!dok) return u;
    if (/[?&]rtpof=true/.test(u)) return `https://drive.google.com/uc?export=download&id=${dok[1]}`;
    return `https://docs.google.com/document/d/${dok[1]}/export?format=docx`;
  };
  W.tema = (set) => Object.assign({}, D.TEMA_WEB[(set.web && set.web.tema) || 'klasik'] || D.TEMA_WEB.klasik, (set.web && set.web.warna) || {});

  // ---------------- APA 7 ----------------
  const inisial = (nama) => { const t = String(nama || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean); if (!t.length) return ''; if (t.length === 1) return t[0]; const akhir = t.pop(); return `${akhir}, ${t.map((x) => x[0].toUpperCase() + '.').join(' ')}`; };
  const gabungNama = (arr) => (arr.length <= 1 ? arr.join('') : arr.length === 2 ? `${arr[0]}, & ${arr[1]}` : arr.slice(0, -1).join(', ') + ', & ' + arr[arr.length - 1]);
  W.apa = (p, kamus, profil, url) => {
    const r = PB.penulisProyek(p, kamus); const th = (p.metadata.tanggal_terbit || '').slice(0, 4) || 's.a.'; const judul = p.judul + (p.subjudul ? ': ' + p.subjudul : '');
    const siapa = PB.bookChapter(p) ? (r.editor.length ? gabungNama(r.editor.map((o) => inisial(o.nama))) + (r.editor.length > 1 ? ' (Eds.)' : ' (Ed.)') : '') : gabungNama(r.penulis.map((o) => inisial(o.nama)));
    return { teks: `${siapa ? siapa + ' ' : ''}(${th}). ${judul}. ${profil.merek}.${url ? ' ' + url : ''}`, html: `${h(siapa ? siapa + ' ' : '')}(${h(th)}). <em>${h(judul)}</em>. ${h(profil.merek)}.${url ? ' ' + h(url) : ''}` };
  };
  // sitasi APA satu bab book chapter; halaman hanya ditulis bila rentangnya ada dari hasil tata letak
  W.apaBab = (bab, p, kamus, profil, rentang, url) => {
    const r = PB.penulisProyek(p, kamus); const th = (p.metadata.tanggal_terbit || '').slice(0, 4) || 's.a.';
    const pen = gabungNama((bab.penulis_ids || []).map((id) => kamus[id]).filter(Boolean).map((o) => inisial(o.nama)));
    const ed = r.editor.map((o) => { const t = o.nama.trim().split(/\s+/); const akhir = t.pop(); return `${t.map((x) => x[0].toUpperCase() + '.').join(' ')} ${akhir}`.trim(); });
    const judulBuku = p.judul + (p.subjudul ? ': ' + p.subjudul : ''); const edT = ed.length ? gabungNama(ed) + (ed.length > 1 ? ' (Eds.), ' : ' (Ed.), ') : ''; const hlm = rentang && rentang.dari && rentang.sampai ? ` (hlm. ${rentang.dari}–${rentang.sampai})` : '';
    const awal = `${pen ? pen + ' ' : ''}(${th}). ${bab.judul}. Dalam ${edT}`; const akhir = `${hlm}. ${profil.merek}.${url ? ' ' + url : ''}`;
    return { teks: awal + judulBuku + akhir, html: `${h(awal)}<em>${h(judulBuku)}</em>${h(akhir)}` };
  };

  // ---------------- gaya & skrip bersama ----------------
  W.css = (t) => `:root{--utama:${t.utama};--aksen:${t.aksen};--akademik:${t.akademik};--novel:${t.novel};--latar:${t.latar};--tinta:${t.tinta};--redup:#5d6472;--garis:rgba(0,0,0,.09);--kartu:#fffdf8;--r:14px;--serif:'DM Serif Display',Georgia,serif;--sans:'Source Sans 3',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--latar);color:var(--tinta);font:17px/1.6 var(--sans);-webkit-font-smoothing:antialiased}
img{max-width:100%;display:block}a{color:var(--utama)}a:hover{color:var(--aksen)}
h1,h2,h3{font-family:var(--serif);font-weight:400;line-height:1.15;margin:0 0 .45em;letter-spacing:-.005em}h1{font-size:clamp(2.1rem,4.6vw,3.6rem)}h2{font-size:clamp(1.6rem,3vw,2.3rem)}h3{font-size:1.35rem}
p{margin:0 0 1em}.wadah{max-width:1160px;margin:0 auto;padding:0 22px}.redup{color:var(--redup)}.kecil{font-size:.88rem}
.label{display:inline-block;font:700 .74rem/1 var(--sans);letter-spacing:.16em;text-transform:uppercase;color:var(--aksen);margin-bottom:12px}
.lencana{display:inline-block;font:700 .72rem/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;padding:6px 10px;border-radius:99px;background:var(--aksen);color:#1b1b1b}
.lencana.akademik{background:var(--akademik);color:#fff}.lencana.novel{background:var(--novel);color:#fff}.lencana.lembut{background:rgba(0,0,0,.06);color:var(--tinta)}
.tombol{display:inline-flex;align-items:center;gap:8px;font:600 1rem/1 var(--sans);padding:14px 22px;border-radius:99px;text-decoration:none;border:2px solid var(--utama);background:var(--utama);color:#fff;transition:transform .15s,box-shadow .15s}
.tombol:hover{color:#fff;transform:translateY(-2px);box-shadow:0 10px 24px rgba(0,0,0,.16)}.tombol.garis{background:transparent;color:var(--utama)}.tombol.garis:hover{color:var(--utama)}
.tombol.emas{background:var(--aksen);border-color:var(--aksen);color:#1b1b1b}.tombol.putih{background:#fff;border-color:#fff;color:var(--tinta)}.tombol.putih-garis{background:transparent;border-color:rgba(255,255,255,.7);color:#fff}
.tombol-baris{display:flex;flex-wrap:wrap;gap:12px;margin-top:8px}
header.situs{position:sticky;top:0;z-index:30;background:color-mix(in srgb,var(--latar) 90%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--garis)}
header.situs .wadah{display:flex;align-items:center;justify-content:space-between;gap:18px;min-height:68px}
.merek{display:flex;align-items:center;gap:12px;white-space:nowrap;text-decoration:none;color:var(--tinta);font-family:var(--serif);font-size:1.35rem}.merek img{height:46px;width:auto;max-width:62vw}
nav.utama{display:flex;gap:4px;overflow-x:auto}nav.utama a{text-decoration:none;color:var(--tinta);font-weight:600;padding:8px 12px;border-radius:99px;white-space:nowrap}nav.utama a:hover,nav.utama a.aktif{background:rgba(0,0,0,.06);color:var(--utama)}
nav.utama a.kirim{background:var(--utama);color:#fff}nav.utama a.kirim:hover{color:#fff;filter:brightness(1.1)}
section{padding:72px 0}section.rapat{padding:44px 0}
.hero{padding:64px 0 76px;position:relative;overflow:hidden}.hero .wadah{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;align-items:center}
.hero p.misi{font-size:1.18rem;color:var(--redup);max-width:36em}
.tumpukan{position:relative;height:430px}.tumpukan>*{position:absolute;width:230px;aspect-ratio:2/3;object-fit:cover;border-radius:6px;box-shadow:0 22px 44px rgba(0,0,0,.28),0 4px 10px rgba(0,0,0,.12);transition:transform .35s}
.tumpukan>:nth-child(1){left:6%;top:48px;transform:rotate(-8deg)}.tumpukan>:nth-child(2){left:31%;top:6px;z-index:2;transform:rotate(1deg)}.tumpukan>:nth-child(3){left:56%;top:58px;transform:rotate(8deg)}.tumpukan>:only-child{left:28%;transform:rotate(-3deg)}
.tumpukan:hover>:nth-child(1){transform:rotate(-11deg) translateX(-14px)}.tumpukan:hover>:nth-child(3){transform:rotate(11deg) translateX(14px)}
.hiasan-buku{display:flex;align-items:flex-end;padding:22px;color:#fff;font:400 1.5rem/1.1 var(--serif)}
.bulat{position:absolute;border-radius:50%;filter:blur(2px);opacity:.14;z-index:-1}
.rak{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(180px,210px);gap:22px;overflow-x:auto;scroll-snap-type:x mandatory;padding:8px 4px 22px}.rak>*{scroll-snap-align:start}
.grid-buku{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:30px 24px}
.kartu-buku{text-decoration:none;color:var(--tinta);display:block}.kartu-buku .sampul{position:relative;border-radius:6px;overflow:hidden;box-shadow:0 12px 26px rgba(0,0,0,.16);transition:transform .25s,box-shadow .25s;aspect-ratio:2/3;background:#ddd}
.kartu-buku .sampul img{width:100%;height:100%;object-fit:cover}.kartu-buku:hover .sampul{transform:translateY(-6px) rotate(-1deg);box-shadow:0 22px 40px rgba(0,0,0,.22)}
.kartu-buku .pita{position:absolute;top:12px;left:-4px;background:var(--aksen);color:#1b1b1b;font:700 .68rem/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;padding:6px 10px;border-radius:0 4px 4px 0}
.kartu-buku h3{font-size:1.08rem;margin:14px 0 4px;font-family:var(--sans);font-weight:700;line-height:1.3}.kartu-buku .oleh{font-size:.9rem;color:var(--redup)}
.dua-lini{display:grid;grid-template-columns:1fr 1fr;gap:22px}.panel-lini{border-radius:var(--r);padding:40px 36px;color:#fff;position:relative;overflow:hidden;min-height:300px;display:flex;flex-direction:column;justify-content:flex-end}
.panel-lini.akademik{background:linear-gradient(150deg,var(--akademik),color-mix(in srgb,var(--akademik) 60%,#000))}.panel-lini.novel{background:linear-gradient(150deg,var(--novel),color-mix(in srgb,var(--novel) 60%,#000))}
.panel-lini h2{color:#fff}.panel-lini p{color:rgba(255,255,255,.88)}.panel-lini .hiasan{position:absolute;right:-30px;top:-30px;font:400 13rem/1 var(--serif);opacity:.12}
.kutipan{background:var(--utama);color:#fff;text-align:center}.kutipan blockquote{margin:0 auto;max-width:820px;font:italic 400 clamp(1.4rem,2.6vw,2rem)/1.45 'Lora',Georgia,serif}.kutipan cite{display:block;margin-top:18px;font:600 .95rem var(--sans);font-style:normal;color:var(--aksen)}
.langkah{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;counter-reset:l}.langkah>div{background:var(--kartu);border:1px solid var(--garis);border-radius:var(--r);padding:28px}
.langkah>div::before{counter-increment:l;content:counter(l);display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:var(--aksen);color:#1b1b1b;font:400 1.5rem var(--serif);margin-bottom:14px}
.pita-penulis{background:linear-gradient(120deg,var(--utama),color-mix(in srgb,var(--utama) 55%,#000));color:#fff;border-radius:22px;padding:52px 48px;display:grid;grid-template-columns:1.2fr .8fr;gap:30px;align-items:center}.pita-penulis h2{color:#fff}.pita-penulis p{color:rgba(255,255,255,.86)}
.kabar-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}.kabar{background:var(--kartu);border:1px solid var(--garis);border-radius:var(--r);padding:24px;text-decoration:none;color:var(--tinta);display:block;transition:transform .2s}.kabar:hover{transform:translateY(-3px);color:var(--tinta)}.kabar time{font-size:.82rem;color:var(--redup)}.kabar h3{font-size:1.2rem;margin:6px 0}
.statistik{display:flex;gap:40px;flex-wrap:wrap;margin-top:28px}.statistik b{display:block;font:400 2.4rem/1 var(--serif);color:var(--utama)}.statistik span{font-size:.9rem;color:var(--redup)}
.hero-buku{color:#fff;padding:58px 0 64px;background:var(--warna-buku,var(--utama));position:relative;overflow:hidden}
.hero-buku::after{content:'';position:absolute;inset:0;background:radial-gradient(circle at 85% 10%,rgba(255,255,255,.14),transparent 45%);pointer-events:none}
.hero-buku .wadah{display:grid;grid-template-columns:300px 1fr;gap:52px;align-items:center;position:relative;z-index:1}
.hero-buku .sampul{border-radius:6px;box-shadow:0 30px 60px rgba(0,0,0,.45);transform:rotate(-2deg)}.hero-buku h1{color:#fff;margin-bottom:.2em}.hero-buku .sub{font:italic 400 1.3rem/1.4 'Lora',Georgia,serif;color:rgba(255,255,255,.88);margin-bottom:.8em}
.hero-buku .oleh{font-weight:600;font-size:1.08rem;margin-bottom:18px}.hero-buku .harga{font:400 2rem/1 var(--serif);color:var(--aksen);margin:18px 0 6px}.hero-buku .lencana{margin-right:6px}
.isi-buku{display:grid;grid-template-columns:1fr 340px;gap:48px;align-items:start}.isi-buku h2{font-size:1.7rem;margin-top:.4em}
.kotak{background:var(--kartu);border:1px solid var(--garis);border-radius:var(--r);padding:24px;margin-bottom:22px}.kotak h3{font-family:var(--sans);font-weight:700;font-size:1rem;letter-spacing:.06em;text-transform:uppercase;color:var(--redup)}
table.biblio{width:100%;border-collapse:collapse;font-size:.93rem}table.biblio td{padding:7px 0;border-bottom:1px solid var(--garis);vertical-align:top}table.biblio td:first-child{color:var(--redup);width:42%;padding-right:10px}
.kutip{font-size:.93rem;background:rgba(0,0,0,.035);border-radius:10px;padding:14px;margin-bottom:10px;word-break:break-word}.salin{font:600 .86rem var(--sans);border:1px solid var(--garis);background:#fff;border-radius:99px;padding:8px 14px;cursor:pointer}.salin svg{width:16px;height:16px;vertical-align:-3px;margin-right:6px}.bagi{display:inline-flex;align-items:center;color:var(--tinta,#222)}
details.toc{border-top:1px solid var(--garis)}details.toc summary{cursor:pointer;padding:14px 0;font-weight:700}details.toc ol{margin:0 0 18px;padding-left:22px}details.toc li{margin:6px 0}details.toc .bab-kutip{font-size:.86rem;margin:6px 0 4px}details.toc .bab-kutip summary{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border:1px solid var(--garis);border-radius:99px;font-weight:600;font-size:.8rem;color:var(--utama);background:#fff;list-style:none}details.toc .bab-kutip summary::-webkit-details-marker{display:none}details.toc .bab-kutip summary::before{content:'\\201C';font:700 1rem/1 Georgia,serif;color:var(--aksen)}details.toc .bab-kutip[open] summary{background:var(--utama);color:#fff;border-color:var(--utama)}details.toc .bab-kutip .kutip{margin:10px 0 8px}
.orang{display:grid;grid-template-columns:auto 1fr;gap:16px;margin-bottom:20px}.orang .inisial{width:56px;height:56px;border-radius:50%;background:var(--aksen);color:#1b1b1b;display:grid;place-items:center;font:400 1.4rem var(--serif)}
.halaman-kepala{padding:56px 0 30px}.halaman-kepala p{font-size:1.15rem;color:var(--redup);max-width:44em}
.filter{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:30px}.filter button{font:600 .92rem var(--sans);border:1px solid var(--garis);background:var(--kartu);padding:9px 16px;border-radius:99px;cursor:pointer;color:var(--tinta)}.filter button.aktif{background:var(--utama);border-color:var(--utama);color:#fff}
.filter input{font:inherit;padding:9px 16px;border-radius:99px;border:1px solid var(--garis);background:#fff;min-width:240px;margin-left:auto}
.slot{display:grid;gap:14px}.slot .sub{background:var(--kartu);border:1px solid var(--garis);border-radius:var(--r);padding:20px 22px}.slot .sub h3{font-family:var(--sans);font-weight:700;font-size:1.1rem;margin:0 0 4px}
.batang{height:8px;border-radius:9px;background:rgba(0,0,0,.08);overflow:hidden;margin-top:10px}.batang i{display:block;height:100%;background:var(--aksen)}
.jadwal{list-style:none;padding:0;margin:0;border-left:3px solid var(--aksen)}.jadwal li{padding:0 0 16px 18px;position:relative}.jadwal li::before{content:'';position:absolute;left:-8px;top:6px;width:13px;height:13px;border-radius:50%;background:var(--aksen)}
.faq details{background:var(--kartu);border:1px solid var(--garis);border-radius:12px;padding:16px 20px;margin-bottom:10px}.faq summary{cursor:pointer;font-weight:700}
.prosa{max-width:760px}.wadah.prosa{max-width:1160px}.wadah.prosa>*{max-width:760px}.hero-buku .wadah.satu{grid-template-columns:1fr}.prosa p{margin-bottom:1.1em}
footer.situs{background:#14171f;color:#c8ccd4;padding:56px 0 30px;margin-top:40px;font-size:.95rem}footer.situs .wadah{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:34px}footer.situs h3{color:#fff;font-size:1.25rem}footer.situs a{color:#e9ecf2}footer.situs .bawah{grid-column:1/-1;border-top:1px solid rgba(255,255,255,.12);padding-top:20px;font-size:.84rem;color:#8b919c}
.muncul{opacity:0;transform:translateY(18px);transition:opacity .6s ease,transform .6s ease}.muncul.tampak{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}.muncul{opacity:1;transform:none}}
@media(max-width:700px){header.situs .wadah{flex-wrap:wrap;gap:4px 12px;padding-top:10px;padding-bottom:6px}.merek span{white-space:nowrap}nav.utama{width:100%;margin:0 -6px}}
@media(max-width:900px){.hero .wadah,.hero-buku .wadah,.isi-buku,.pita-penulis,.dua-lini,footer.situs .wadah{grid-template-columns:1fr}.langkah,.kabar-grid{grid-template-columns:1fr}.tumpukan{height:330px;max-width:420px}.tumpukan img{width:170px}.hero-buku .wadah{gap:30px}.hero-buku .sampul{max-width:220px}section{padding:52px 0}.filter input{margin-left:0;min-width:0;width:100%}.pita-penulis{padding:36px 26px}}
` + (root.PBLayanan ? root.PBLayanan.css() : '') + (root.PBFlyer ? root.PBFlyer.CSS : '');
  W.js = () => `(function(){
var io='IntersectionObserver' in window?new IntersectionObserver(function(e){e.forEach(function(x){if(x.isIntersecting){x.target.classList.add('tampak');io.unobserve(x.target);}});},{threshold:.12}):null;
document.querySelectorAll('.muncul').forEach(function(el){io?io.observe(el):el.classList.add('tampak');});
document.querySelectorAll('[data-bagikan]').forEach(function(b){b.addEventListener('click',function(){var u=b.dataset.bagikan||location.href;var hp=/Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);if(hp&&navigator.share){navigator.share({title:b.dataset.judul||document.title,url:u}).catch(function(){});return;}(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){b.lastChild.textContent='Tautan tersalin, tempel di Instagram';},function(){prompt('Salin tautan ini lalu tempel di Instagram:',u);});});});
document.querySelectorAll('[data-salin]').forEach(function(b){b.addEventListener('click',function(){var t=document.getElementById(b.dataset.salin).innerText;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){b.textContent='Tersalin';},function(){b.textContent='Salin manual';});});});
var k=document.getElementById('data-kutipan');if(k){try{var a=JSON.parse(k.textContent);if(a.length){var x=a[Math.floor(Math.random()*a.length)];document.getElementById('kutipan-teks').textContent=x.t;var c=document.getElementById('kutipan-sumber');c.textContent=x.s;c.parentNode.href=x.u;}}catch(e){}}
var g=document.getElementById('katalog');if(g){var f='semua',q='',btn=document.querySelectorAll('.filter button'),inp=document.getElementById('cari');
var p=new URLSearchParams(location.search).get('lini');if(p){f=p;}
function jalan(){var n=0;g.querySelectorAll('.kartu-buku').forEach(function(el){var ok=(f==='semua'||el.dataset.lini===f||(f==='segera'&&el.dataset.status==='segera'))&&(!q||el.dataset.cari.indexOf(q)>-1);el.style.display=ok?'':'none';if(ok)n++;});btn.forEach(function(b){b.classList.toggle('aktif',b.dataset.f===f);});document.getElementById('kosong').style.display=n?'none':'';}
btn.forEach(function(b){b.addEventListener('click',function(){f=b.dataset.f;jalan();});});if(inp)inp.addEventListener('input',function(){q=inp.value.toLowerCase().trim();jalan();});jalan();}
})();` + (root.PBLayanan ? '\n' + root.PBLayanan.js() : '');

  // ---------------- kerangka halaman ----------------
  const NAV = [['katalog/', 'Katalog'], ['untuk-penulis/', 'Untuk Penulis'], ['tentang/', 'Tentang'], ['kabar/', 'Kabar'], ['kontak/', 'Kontak']];
  W.halaman = (C, o) => {
    const akar = '../'.repeat((o.path.match(/\//g) || []).length) || './'; const pr = C.profil; const url = C.dasar ? C.dasar + o.path.replace(/index\.html$/, '') : '';
    const og = o.og ? (C.dasar ? C.dasar + o.og : akar + o.og) : (C.dasar ? C.dasar + 'assets/og.jpg' : akar + 'assets/og.jpg');
    const judul = o.judul ? `${o.judul} · ${pr.merek}` : `${pr.merek} · ${C.web.tagline}`;
    const desk = W.ringkas(o.deskripsi || C.web.misi || '', 160);
    const nav = (C.layanan ? [NAV[0], ['layanan/', 'Layanan']].concat(NAV.slice(1)) : NAV).map(([href, t]) => `<a href="${akar}${href}"${o.path.startsWith(href) ? ' class="aktif"' : ''}>${t}</a>`).join('');
    return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(judul)}</title>
<meta name="description" content="${h(desk)}">
${url ? `<link rel="canonical" href="${h(url)}">` : ''}
<meta property="og:site_name" content="${h(pr.merek)}">
<meta property="og:title" content="${h(o.judul || pr.merek)}">
<meta property="og:description" content="${h(desk)}">
<meta property="og:type" content="${o.ogTipe || 'website'}">
<meta property="og:image" content="${h(og)}">
${url ? `<meta property="og:url" content="${h(url)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${h(C.tema.utama)}">
${o.meta || ''}
<link rel="icon" href="${akar}assets/ikon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Lora:ital@1&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${akar}assets/gaya.css">
</head>
<body>
<header class="situs"><div class="wadah"><a class="merek" href="${akar}">${C.adaLogo ? `<img src="${akar}assets/logo.png" alt="${h(pr.merek)}">` : `<span>${h(pr.merek)}</span>`}</a><nav class="utama">${nav}${C.formNaskah ? `<a class="kirim" href="${h(C.formNaskah)}" target="_blank" rel="noopener">Kirim naskah</a>` : ''}</nav></div></header>
<main>
${o.isi}
</main>
${W.kaki(C, akar)}
<script src="${akar}assets/situs.js" defer></script>
</body>
</html>
`;
  };
  W.kaki = (C, akar) => { const pr = C.profil; const wa = PB.waLink(pr.wa || pr.telepon, `Halo ${pr.merek}, saya ingin bertanya.`);
    return `<footer class="situs"><div class="wadah"><div><h3>${h(pr.merek)}</h3><p>${h(C.web.tagline)}</p><p class="kecil">${h(pr.nama_pt)}${pr.nib ? ` · NIB ${h(pr.nib)}` : ''}<br>${h([pr.alamat, pr.kota, pr.provinsi, pr.kode_pos].filter(Boolean).join(', '))}</p></div>
<div><h3>Jelajahi</h3><p><a href="${akar}katalog/">Katalog buku</a><br>${C.layanan ? `<a href="${akar}layanan/">Layanan penerbitan</a><br>` : ''}<a href="${akar}untuk-penulis/">Untuk penulis</a><br><a href="${akar}kebijakan/">Kebijakan editorial</a><br><a href="${akar}kabar/">Kabar</a><br><a href="${akar}tentang/">Tentang kami</a></p></div>
<div><h3>Hubungi</h3><p>${pr.email ? `<a href="mailto:${h(pr.email)}">${h(pr.email)}</a><br>` : ''}${wa ? `<a href="${h(wa)}" target="_blank" rel="noopener">WhatsApp ${h(pr.wa || pr.telepon)}</a><br>` : ''}${C.web.instagram || pr.instagram ? `<a href="https://instagram.com/${h(String(C.web.instagram || pr.instagram).replace(/^@/, ''))}" target="_blank" rel="noopener">Instagram @${h(String(C.web.instagram || pr.instagram).replace(/^@/, ''))}</a>` : ''}</p></div>
<div class="bawah">© ${new Date().getFullYear()} ${h(pr.nama_pt || pr.merek)}. Hak cipta dilindungi.${pr.nama_pt && pr.merek && pr.nama_pt !== pr.merek ? ` ${h(pr.merek)} adalah merek penerbitan ${h(pr.nama_pt)}.` : ''}</div></div></footer>`; };

  // ---------------- kartu buku ----------------
  // Tombol bagikan dengan logo kecil (SVG di dalam halaman, tanpa skrip pihak ketiga)
  const IKON = {
    wa: '<svg viewBox="0 0 24 24" fill="#25D366" aria-hidden="true"><path d="M12 0a12 12 0 0 0-10.4 18L0 24l6.2-1.6A12 12 0 1 0 12 0zm0 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm5.4-7.3c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-1 1.2-.4.2-.7.1a8 8 0 0 1-4-3.5c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.8.4 3.5 3.5 0 0 0-1.1 2.6 6 6 0 0 0 1.3 3.2 13.8 13.8 0 0 0 5.3 4.7c2 .8 2.7.9 3.7.8.6-.1 1.8-.8 2.1-1.5s.3-1.3.2-1.5-.3-.2-.6-.3z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true"><path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4h-3v-3.5h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="#000" aria-hidden="true"><path d="M18.9 1.2h3.7l-8 9.2 9.4 12.4h-7.4l-5.8-7.6-6.6 7.6H.5l8.6-9.8L0 1.2h7.6l5.2 6.9zm-1.3 19.4h2L6.5 3.2H4.3z"/></svg>',
    threads: '<svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M17 8.5C16 5.7 14 4.5 12 4.5 7.9 4.5 5.5 7.6 5.5 12s2.4 7.5 6.5 7.5c3.4 0 5.8-2 5.8-4.8 0-2.4-1.9-3.7-4.5-3.7-2 0-3.4 1-3.4 2.4 0 1.3 1.1 2.1 2.5 2.1 2.6 0 3.4-2.4 3.4-5"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="#E4405F" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#E4405F"/></svg>'
  };
  const tombolBagikan = (judul, url) => {
    const teks = encodeURIComponent(judul); const u = url ? encodeURIComponent(url) : ''; const tw = (url ? `${judul} ${url}` : judul);
    const a = (href, ikon, nama) => `<a class="salin bagi" style="text-decoration:none" href="${h(href)}" target="_blank" rel="noopener">${ikon}<span>${nama}</span></a>`;
    return [a(`https://wa.me/?text=${encodeURIComponent(tw)}`, IKON.wa, 'WhatsApp'), url ? a(`https://www.facebook.com/sharer/sharer.php?u=${u}`, IKON.fb, 'Facebook') : '',
      a(`https://x.com/intent/post?text=${teks}${u ? '&url=' + u : ''}`, IKON.x, 'X'), a(`https://www.threads.net/intent/post?text=${encodeURIComponent(tw)}`, IKON.threads, 'Threads'),
      `<button type="button" class="salin bagi" data-bagikan="${h(url || '')}" data-judul="${h(judul)}">${IKON.ig}<span>Instagram</span></button>`].join('');
  };
  const kartuBuku = (C, b, akar) => `<a class="kartu-buku muncul" href="${akar}buku/${b.slug}/" data-lini="${b.lini}" data-status="${b.segera ? 'segera' : 'terbit'}" data-cari="${h((b.judul + ' ' + b.subjudul + ' ' + b.byline + ' ' + b.kata_kunci.join(' ')).toLowerCase())}"><div class="sampul">${b.adaSampul ? `<img src="${akar}buku/${b.slug}/sampul.jpg" alt="Sampul ${h(b.judul)}" loading="lazy">` : ''}${b.segera ? '<span class="pita">Segera terbit</span>' : ''}</div><h3>${h(b.judul)}</h3><div class="oleh">${h(b.byline)}</div></a>`;

  // ---------------- membangun seluruh situs ----------------
  // opsi: { sampul(p) → dataURL, cuplikan(p) → Blob|null, template(jenis) → Blob, progres(teks) }
  // konteks bersama semua halaman (juga untuk pratinjau cepat laman Layanan)
  W.konteks = (S) => {
    const set = S.set; const pr = set.profil; const web = Object.assign({}, D.WEB_BAWAAN, set.web || {}); if (pr.tagline) web.tagline = pr.tagline;
    const LY = root.PBLayanan; const layanan = !!(LY && set.layanan && LY.tampil(set).laman);
    return { profil: pr, web, tema: W.tema(set), dasar: PB.urlDasar(pr), set, adaLogo: !!pr.logo, formNaskah: pr.form_naskah || '', layanan };
  };
  // laman Layanan Penerbitan (null bila dimatikan atau tidak ada layanan aktif)
  W.halLayanan = (C, cfc, kini) => {
    const isi = C.layanan ? root.PBLayanan.halaman(C, cfc, kini) : null; if (!isi) return null;
    return W.halaman(C, { path: 'layanan/index.html', judul: 'Layanan Penerbitan', deskripsi: `Layanan penerbitan buku digital ${C.profil.merek}: paket penerbitan dan pengembangan naskah, harga, dan alur kerja.`, isi });
  };
  W.bangun = async (S, opsi) => {
    opsi = opsi || {}; const prog = opsi.progres || (() => {}); const C = W.konteks(S); const { set, web, tema, dasar } = C; const pr = C.profil;
    const kamus = Object.fromEntries(S.penulis.map((x) => [x.id, x]));
    const files = {}; const tambah = (path, isi) => { files[path] = isi; };
    const sitemap = [];
    // ---- aset ----
    tambah('assets/gaya.css', { teks: W.css(tema) }); tambah('assets/situs.js', { teks: W.js() });
    if (pr.logo) tambah('assets/logo.png', { data: await keDataPng(pr.logo, 900) });
    tambah('assets/ikon.png', { data: pr.ikon ? await keDataPng(pr.ikon, 192) : await ikon(pr.logo || '', tema, pr.merek) });
    // ---- buku ----
    const daftar = S.proyek.filter(PB.diWebsite).sort((a, b) => (PB.sudahTerbit(a) === PB.sudahTerbit(b) ? (b.metadata.tanggal_terbit || b.dibuat || '').localeCompare(a.metadata.tanggal_terbit || a.dibuat || '') : PB.sudahTerbit(a) ? 1 : -1));
    const buku = [];
    for (const p of daftar) {
      prog(`Menyiapkan "${p.judul}"…`);
      const slug = PB.slugBuku(p); const src = opsi.sampul ? await opsi.sampul(p) : (p.sampul.jadi || p.sampul.mini); const r = PB.penulisProyek(p, kamus);
      const b = { p, slug, judul: p.judul, subjudul: p.subjudul || '', lini: p.lini === 'novel' ? 'novel' : 'akademik', segera: !PB.sudahTerbit(p), byline: PB.bylineSampul(p, kamus), kata_kunci: p.metadata.kata_kunci || [], adaSampul: !!src, r };
      if (src) { tambah(`buku/${slug}/sampul.jpg`, { data: await keDataJpg(src, 800, 0.86) }); const dom = await SP.warnaDominan(src); b.warna = dom ? SP.gelapkan(dom, 7.5) : tema.utama; tambah(`buku/${slug}/og.jpg`, { data: await ogBuku(src, b, pr, tema) }); } else b.warna = tema.utama;
      if (opsi.cuplikan && !b.segera) { try { const blob = await opsi.cuplikan(p); if (blob) { tambah(`buku/${slug}/cuplikan.pdf`, { blob }); b.cuplikan = true; } } catch (e) { console.warn('cuplikan', p.judul, e); } }
      buku.push(b);
    }
    const terbit = buku.filter((b) => !b.segera); const segera = buku.filter((b) => b.segera);
    // ---- halaman buku ----
    for (const b of buku) { tambah(`buku/${b.slug}/index.html`, { teks: halBuku(C, b, kamus) }); sitemap.push(`buku/${b.slug}/`); }
    // ---- call for chapter ----
    const cfc = S.proyek.filter(PB.cfcTerbuka);
    // status bab untuk Google Form otomatis (dibaca skrip formulir setiap jam)
    for (const p of cfc) { const sl = PB.cfcSlot(p); const c = p.cfc; tambah(`call-for-chapter/${PB.slugBuku(p)}/slot.json`, { teks: JSON.stringify({ judul: c.tema || p.judul, model: c.model, buka: !!c.buka, batas: c.jadwal.abstrak || '', diperpanjang: !!(c.perpanjangan || []).length, respon_terbaca: Number(c.respon_terbaca) || 0, diperbarui: new Date().toISOString(), bab: sl.subtema.map((x) => ({ nama: x.nama, kuota: x.kuota, terisi: x.terisi })) }, null, 1) }); }
    for (const p of cfc) { const slug = PB.slugBuku(p); const src = opsi.sampul ? await opsi.sampul(p) : (p.sampul.jadi || p.sampul.mini); const adaSampul = !!src && !!(p.sampul.gambar || p.sampul.jadi); if (adaSampul && !files[`buku/${slug}/sampul.jpg`]) tambah(`call-for-chapter/${slug}/sampul.jpg`, { data: await keDataJpg(src, 700, 0.85) }); tambah(`call-for-chapter/${slug}/index.html`, { teks: halCfc(C, p, kamus, adaSampul ? (files[`buku/${slug}/sampul.jpg`] ? `../../buku/${slug}/sampul.jpg` : 'sampul.jpg') : '') }); sitemap.push(`call-for-chapter/${slug}/`); }
    // ---- kabar (manual + otomatis) ----
    const kabar = W.kabar(S, buku, cfc, C);
    // ---- template naskah ----
    const tpl = {}; const drive = (web.template_drive) || {}; let folderTpl = W.driveFolder(drive.folder) ? drive.folder : ''; for (const j of ['akademik', 'book_chapter', 'novel']) if (drive[j]) { if (W.driveFolder(drive[j])) { folderTpl = folderTpl || drive[j]; continue; } tpl[j] = W.driveUnduh(drive[j]); }
    if (folderTpl) tpl._folder = folderTpl;
    if (opsi.template) for (const j of ['akademik', 'book_chapter', 'novel']) { if (tpl[j]) continue; try { const blob = await opsi.template(j); if (blob) { const nama = `assets/template/${PB.slug(root.PBDocx.TEMPLATE[j].berkas.replace(/\.docx$/, ''))}.docx`; tambah(nama, { blob }); tpl[j] = nama; } } catch (e) { console.warn(e); } }
    // ---- halaman utama ----
    prog('Menyusun halaman…');
    const kutipan = []; buku.forEach((b) => String(b.p.promosi.kutipan_teks || '').split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x && x.length < 320).forEach((t) => kutipan.push({ t, s: `${b.judul}, ${b.byline}`, u: `buku/${b.slug}/` })));
    tambah('index.html', { teks: halBeranda(C, buku, terbit, segera, kutipan, kabar, cfc, S) }); sitemap.push('');
    tambah('katalog/index.html', { teks: halKatalog(C, buku) }); sitemap.push('katalog/');
    const hl = W.halLayanan(C, cfc); if (hl) { tambah('layanan/index.html', { teks: hl }); sitemap.push('layanan/'); }
    tambah('untuk-penulis/index.html', { teks: halPenulis(C, cfc, tpl, kamus) }); sitemap.push('untuk-penulis/');
    tambah('tentang/index.html', { teks: halTentang(C) }); sitemap.push('tentang/');
    tambah('kebijakan/index.html', { teks: halKebijakan(C) }); sitemap.push('kebijakan/');
    tambah('kabar/index.html', { teks: halKabar(C, kabar) }); sitemap.push('kabar/');
    tambah('kontak/index.html', { teks: halKontak(C) }); sitemap.push('kontak/');
    // halaman Kotak Kado (larayabooks.com/kado/): pembuka kado & pembaca; isi kado (kado/k/) dikirim dari menu Kotak Kado
    if (root.PBKado) { try { Object.assign(files, await root.PBKado.berkasSitus(set)); } catch (e) { console.warn('Halaman kado dilewati:', e); } }
    // flyer yang dicentang "Tampilkan di website" → kabar/<slug>/ (gambar, versi story, PDF A4, tombol bagikan)
    if (root.PBFlyer && root.document) { prog('Menggambar flyer…'); const fl = await root.PBFlyer.berkasSitus(C, W); Object.keys(fl).forEach((k) => { if (/index\.html$/.test(k)) sitemap.push(k.replace(/index\.html$/, '')); }); Object.assign(files, fl); }
    tambah('404.html', { teks: W.halaman(C, { path: '404.html', judul: 'Halaman tidak ditemukan', isi: `<section><div class="wadah prosa"><span class="label">404</span><h1>Halaman tidak ditemukan</h1><p class="redup">Mungkin tautannya sudah berubah. Silakan mulai dari katalog.</p><a class="tombol" href="./katalog/">Lihat katalog</a></div></section>` }).replace(/(href|src)="\.\//g, '$1="/') });
    tambah('assets/og.jpg', { data: await ogSitus(C, buku) });
    if (dasar) { tambah('sitemap.xml', { teks: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((u) => `  <url><loc>${h(dasar + u)}</loc></url>`).join('\n')}\n</urlset>\n` }); tambah('robots.txt', { teks: `User-agent: *\nAllow: /\nSitemap: ${dasar}sitemap.xml\n` }); }
    const dom = PB.domain(pr); if (dom && !/github\.io$/i.test(dom) && !/contoh\.id$/.test(dom)) tambah('CNAME', { teks: dom + '\n' });
    tambah('BACA-DULU.txt', { teks: W.petunjuk(pr) });
    return { files, buku, cfc, kabar, peringatan: W.periksa(C, buku, cfc).concat(root.PBLayanan ? root.PBLayanan.periksa(set) : [], root.PBFlyer ? root.PBFlyer.periksaSitus(set) : []) };
  };

  // peringatan sebelum unggah
  W.periksa = (C, buku, cfc) => {
    const w = []; const pr = C.profil;
    if (pr.data_contoh) w.push('Profil penerbit masih data contoh (nama, alamat, logo).');
    if (!PB.domain(pr) || /contoh\.id$/.test(PB.domain(pr))) w.push('Domain website belum diisi di Profil, jadi sitemap, tag Open Graph, dan tautan Google Scholar memakai alamat relatif.');
    if (!pr.wa && !pr.telepon) w.push('Nomor WhatsApp penerbit belum diisi; tombol WhatsApp tidak muncul.');
    if (!pr.form_naskah) w.push('Tautan Google Form kirim naskah belum diisi; tombol "Kirim naskah" tidak muncul.');
    const dr = (C.web && C.web.template_drive) || {}; ['akademik', 'book_chapter', 'novel'].forEach((k) => { if (/docs\.google\.com\/document\/d\//.test(dr[k] || '') && !/rtpof=true/.test(dr[k])) w.push(`Template ${k.replace('_', ' ')} tampaknya berupa Google Dokumen (bukan berkas Word asli). Penomoran bab dan daftar isi otomatis bisa hilang saat diunduh; unggah ulang berkas .docx ke Drive tanpa konversi.`); }); if (!dr.akademik || !dr.novel) w.push('Tautan Google Drive untuk template naskah belum lengkap (Website → Konten); template yang belum ada tautannya diunduh dari berkas di website.');
    if (!buku.length) w.push('Belum ada buku yang ditandai "Tampilkan di website" (tab ISBN & Terbit di setiap proyek).');
    buku.forEach((b) => { if (!b.adaSampul) w.push(`"${b.judul}" belum punya sampul.`); if (!b.p.metadata.sinopsis) w.push(`"${b.judul}" belum punya sinopsis.`); if (!b.segera && !b.p.metadata.url_gplay) w.push(`"${b.judul}" sudah terbit tetapi tautan Google Play belum diisi.`); });
    cfc.forEach((p) => { if (!p.cfc.form_url) w.push(`Call for chapter "${p.judul}" belum punya tautan Google Form.`); if (!p.cfc.subtema.length) w.push(`Call for chapter "${p.judul}" belum punya subtema.`); });
    return w;
  };

  // kabar: manual + otomatis (buku terbit, call for chapter dibuka)
  W.kabar = (S, buku, cfc) => {
    const out = (S.set.kabar || []).filter((k) => k.tampil !== false).map((k) => ({ tanggal: k.tanggal, judul: k.judul, isi: k.isi, tautan: k.tautan || '' }));
    buku.filter((b) => !b.segera).forEach((b) => out.push({ tanggal: b.p.metadata.tanggal_terbit, judul: `Terbit: ${b.judul}`, isi: kalimat(b.p.metadata.sinopsis, 1), tautan: `buku/${b.slug}/`, otomatis: true }));
    cfc.forEach((p) => out.push({ tanggal: p.cfc.tanggal_buka || PB.hariIni(), judul: `Call for chapter: ${p.cfc.tema || p.judul}`, isi: kalimat(p.cfc.deskripsi, 1) || 'Pendaftaran bab dibuka.', tautan: `call-for-chapter/${PB.slugBuku(p)}/`, otomatis: true }));
    if (root.PBFlyer) root.PBFlyer.kabar(S.set).forEach((k) => out.push(k));
    return out.filter((k) => k.judul).sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''));
  };
  const kartuKabar = (k, akar) => `<a class="kabar muncul" href="${k.tautan ? (/^https?:/.test(k.tautan) ? h(k.tautan) : akar + k.tautan) : akar + 'kabar/'}"${/^https?:/.test(k.tautan || '') ? ' target="_blank" rel="noopener"' : ''}>${k.gambar ? `<img src="${akar}${h(k.gambar)}" alt="" loading="lazy" width="540" height="675">` : ''}<time>${h(PB.tanggalID(k.tanggal))}</time><h3>${h(k.judul)}</h3><p class="redup kecil">${h(k.isi || '')}</p></a>`;

  // ---------------- beranda ----------------
  const halBeranda = (C, buku, terbit, segera, kutipan, kabar, cfc, S) => {
    const akar = './'; const web = C.web; const tiga = buku.filter((b) => b.adaSampul).slice(0, 3);
    const jmlPenulis = new Set(); terbit.forEach((b) => (b.r.penulis.concat(b.r.editor)).forEach((o) => jmlPenulis.add(o.id)));
    const statistik = terbit.length >= (Number(web.ambang_statistik) || 10) ? `<div class="statistik"><div><b>${terbit.length}</b><span>judul terbit</span></div><div><b>${jmlPenulis.size}</b><span>penulis</span></div><div><b>${new Set(terbit.map((b) => b.p.lini === 'novel' ? 'n:' + b.p.genre : b.p.bidang)).size}</b><span>bidang & genre</span></div></div>` : '';
    const isi = `<section class="hero"><span class="bulat" style="width:520px;height:520px;right:-140px;top:-160px;background:var(--aksen)"></span><div class="wadah"><div class="muncul"><span class="label">${h(C.profil.identitas || C.profil.merek)}</span><h1>${h(web.tagline)}</h1><p class="misi">${h(web.misi)}</p><div class="tombol-baris"><a class="tombol" href="katalog/">Jelajahi katalog</a><a class="tombol garis" href="untuk-penulis/">Kirim naskah</a></div>${statistik}</div>
<div class="tumpukan muncul" aria-hidden="true">${tiga.length ? tiga.map((b) => `<img src="buku/${b.slug}/sampul.jpg" alt="">`).join('') : `<div class="hiasan-buku" style="background:var(--akademik)">Akademik</div><div class="hiasan-buku" style="background:var(--utama)">${h(C.profil.merek)}</div><div class="hiasan-buku" style="background:var(--novel)">Novel</div>`}</div></div></section>
${buku.length ? `<section class="rapat"><div class="wadah"><div style="display:flex;justify-content:space-between;align-items:end;gap:20px;flex-wrap:wrap"><div><span class="label">Rak terbaru</span><h2>Baru terbit${segera.length ? ' & segera terbit' : ''}</h2></div><a href="katalog/">Semua buku →</a></div><div class="rak">${segera.concat(terbit).slice(0, 12).map((b) => kartuBuku(C, b, akar)).join('')}</div></div></section>` : ''}
<section><div class="wadah dua-lini"><a class="panel-lini akademik muncul" href="katalog/?lini=akademik" style="text-decoration:none"><span class="hiasan">A</span><span class="label" style="color:#fff;opacity:.8">Lini</span><h2>Akademik</h2><p>${h(web.lini_akademik)}</p><span style="color:#fff;font-weight:700">Lihat buku akademik →</span></a><a class="panel-lini novel muncul" href="katalog/?lini=novel" style="text-decoration:none"><span class="hiasan">N</span><span class="label" style="color:#fff;opacity:.8">Lini</span><h2>Novel</h2><p>${h(web.lini_novel)}</p><span style="color:#fff;font-weight:700">Lihat novel →</span></a></div></section>
${kutipan.length ? `<section class="kutipan"><div class="wadah"><span class="label">Dari buku kami</span><blockquote><span id="kutipan-teks">${h(kutipan[0].t)}</span><a href="${kutipan[0].u}" style="text-decoration:none"><cite id="kutipan-sumber">${h(kutipan[0].s)}</cite></a></blockquote><script type="application/json" id="data-kutipan">${JSON.stringify(kutipan).replace(/</g, '\\u003c')}</script></div></section>` : ''}
<section><div class="wadah"><div class="pita-penulis muncul"><div><span class="label">Untuk penulis</span><h2>Punya naskah? Terbitkan bersama kami.</h2><div class="langkah" style="grid-template-columns:1fr;gap:10px;margin-top:18px">${(web.langkah || []).map((x) => `<p style="margin:0">✦ ${h(x)}</p>`).join('')}</div></div><div class="tombol-baris" style="justify-content:flex-start"><a class="tombol emas" href="untuk-penulis/">Panduan & kirim naskah</a>${C.layanan ? '<a class="tombol putih" href="layanan/">Layanan penerbitan</a>' : ''}${cfc.length ? `<a class="tombol putih-garis" href="untuk-penulis/#call-for-chapter">Call for chapter (${cfc.length})</a>` : ''}</div></div></div></section>
${kabar.length ? `<section class="rapat"><div class="wadah"><div style="display:flex;justify-content:space-between;align-items:end"><div><span class="label">Kabar</span><h2>Kabar terbaru</h2></div><a href="kabar/">Semua kabar →</a></div><div class="kabar-grid">${kabar.slice(0, 3).map((k) => kartuKabar(k, akar)).join('')}</div></div></section>` : ''}`;
    return W.halaman(C, { path: 'index.html', isi, meta: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: C.profil.merek, legalName: C.profil.nama_pt, url: C.dasar || undefined, email: C.profil.email || undefined }).replace(/</g, '\\u003c')}</script>` });
  };

  // ---------------- katalog ----------------
  const halKatalog = (C, buku) => W.halaman(C, { path: 'katalog/index.html', judul: 'Katalog buku', deskripsi: `Katalog buku digital ${C.profil.merek}: buku akademik dan novel.`, isi: `<div class="halaman-kepala"><div class="wadah"><span class="label">Katalog</span><h1>Semua buku</h1><p>${buku.length} judul${buku.some((b) => b.segera) ? `, termasuk ${buku.filter((b) => b.segera).length} yang segera terbit` : ''}.</p></div></div>
<section class="rapat" style="padding-top:0"><div class="wadah"><div class="filter"><button data-f="semua" class="aktif">Semua</button><button data-f="akademik">Akademik</button><button data-f="novel">Novel</button>${buku.some((b) => b.segera) ? '<button data-f="segera">Segera terbit</button>' : ''}<input id="cari" type="search" placeholder="Cari judul, penulis, kata kunci"></div>
<div class="grid-buku" id="katalog">${buku.map((b) => kartuBuku(C, b, '../')).join('')}</div><p id="kosong" class="redup" style="display:none">Tidak ada buku yang cocok.</p></div></section>` });

  // ---------------- halaman buku ----------------
  const halBuku = (C, b, kamus) => {
    const p = b.p; const pr = C.profil; const md = p.metadata; const akar = '../../'; const url = C.dasar ? `${C.dasar}buku/${b.slug}/` : '';
    const urlKutip = md.url_web || url; const apa = W.apa(p, kamus, pr, urlKutip);
    const harga = Number(md.harga_jual) || 0; const wa = PB.waLink(pr.wa || pr.telepon, b.segera ? `Halo ${pr.merek}, saya ingin dikabari saat buku "${p.judul}" terbit.` : `Halo ${pr.merek}, saya ingin membeli e-book "${p.judul}"${PB.hargaLangsung(p) ? ` (${PB.rupiah(PB.hargaLangsung(p))})` : ''}.`);
    const lencana = `<span class="lencana ${b.lini}">${b.lini === 'novel' ? 'Novel' : 'Akademik'}</span>${PB.jenis(p).nama.toLowerCase() !== (b.lini === 'novel' ? 'novel' : 'akademik') ? `<span class="lencana lembut" style="background:rgba(255,255,255,.16);color:#fff">${h(PB.jenis(p).nama)}</span>` : ''}${b.segera ? '<span class="lencana">Segera terbit</span>' : ''}`;
    // titik akses ketersediaan (Perpusnas 11/2025 Pasal 5, 18, 19): tombol beli bertingkat Google Play → toko langsung → WhatsApp
    const jalur = []; if (md.url_gplay) jalur.push({ u: md.url_gplay, t: 'Beli di Google Play Books' }); const plat = PB.platformJual(p); plat.forEach((x) => jalur.push({ u: x.url, t: /^toko langsung$/i.test(x.nama) ? 'Beli e-book langsung' : 'Beli di ' + x.nama })); if (wa && (md.akses_wa || !jalur.length)) jalur.push({ u: wa, t: 'Pesan via WhatsApp' });
    const tombol = b.segera ? `${wa ? `<a class="tombol emas" href="${h(wa)}" target="_blank" rel="noopener">Kabari saya via WhatsApp</a>` : ''}` : jalur.map((j, i) => `<a class="tombol ${i === 0 ? 'emas' : 'putih-garis'}" href="${h(j.u)}" target="_blank" rel="noopener">${h(j.t)}</a>`).join('');
    const infoAkses = b.segera ? '<p class="kecil redup" style="margin-top:10px">Buku ini akan tersedia sebagai e-book. Tautan pembelian dipasang di halaman ini setelah terbit.</p>' : `<p class="kecil redup" style="margin-top:10px">${md.url_gplay || plat.length ? `Tersedia sebagai e-book di ${[md.url_gplay ? `<a href="${h(md.url_gplay)}" target="_blank" rel="noopener">Google Play Books</a>` : ''].concat(plat.map((x) => `<a href="${h(x.url)}" target="_blank" rel="noopener">${h(/^toko langsung$/i.test(x.nama) ? pr.merek : x.nama)}</a>`)).filter(Boolean).join(', ')}.` : `Pemesanan e-book melalui WhatsApp ${h(pr.merek)}.`}</p>`;
    // daftar isi
    let toc = '';
    try {
      if (PB.bookChapter(p)) { const aktif = (p.bab_penulis || []).filter((x) => x.status !== 'ditolak' && x.naskah); toc = aktif.map((x, i) => { const rg = ((p.layout && p.layout.rentang_bab) || []).find((r) => r.i === i); const pen = (x.penulis_ids || []).map((id) => PB.namaLengkap(kamus[id])).filter(Boolean).join(', '); return `<li><strong>${h(x.judul)}</strong>${pen ? `<br><span class="redup kecil">${h(pen)}${rg ? ` · hlm. ${rg.dari}–${rg.sampai}` : ''}</span>` : ''}${b.segera ? '' : `<details class="bab-kutip"><summary>Kutip bab ini</summary><div class="kutip" id="kutip-bab-${i + 1}">${W.apaBab(x, p, kamus, pr, rg, urlKutip).html}</div><button type="button" class="salin" data-salin="kutip-bab-${i + 1}">Salin kutipan</button></details>`}</li>`; }).join(''); }
      else { const B = root.PBTata.susunBuku(p, C.set, kamus); toc = B.bab.map((x) => `<li>${h(x.judul)}</li>`).join(''); }
    } catch (e) { toc = ''; }
    const orang = (PB.bookChapter(p) ? b.r.editor : b.r.penulis); const tahun = (md.tanggal_terbit || '').slice(0, 4);
    const biblio = [['Judul', p.judul + (p.subjudul ? ': ' + p.subjudul : '')], [PB.bookChapter(p) ? 'Editor' : 'Penulis', orang.map(PB.namaLengkap).join('; ')], PB.bookChapter(p) ? ['Kontributor', `${b.r.penulis.length} penulis`] : null, ['Penerbit', pr.nama_pt && pr.merek && pr.nama_pt !== pr.merek ? `${pr.nama_pt} (${pr.merek})` : (pr.nama_pt || pr.merek)], ['Jenis', PB.jenis(p).nama], md.tanggal_terbit ? ['Tanggal terbit', PB.tanggalID(md.tanggal_terbit)] : ['Status', 'Segera terbit'], p.isbn.pakai ? (p.isbn.nomor ? ['ISBN', PB.isbnTampil(p.isbn.nomor) + ' (PDF)'] : (p.isbn.diajukan || p.isbn.siap_ajukan) ? ['ISBN', 'Dalam proses pengajuan'] : null) : null, md.harga_jual ? ['Harga', 'Rp' + Number(md.harga_jual).toLocaleString('id-ID')] : null, ['Ketersediaan', b.segera ? 'E-book (segera tersedia)' : [md.url_gplay ? 'Google Play Books' : ''].concat(PB.platformJual(p).map((x) => (/^toko langsung$/i.test(x.nama) ? 'langsung dari ' + pr.merek : x.nama))).concat(!md.url_gplay && !PB.platformJual(p).length ? ['pemesanan via WhatsApp'] : []).filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()).replace(/^/, 'E-book: ')], p.layout && p.layout.halaman_total ? ['Halaman', `${p.layout.halaman_total} halaman`] : null, ['Bahasa', p.bahasa === 'en' ? 'Inggris' : 'Indonesia'], ['Format', `E-book (PDF${p.lini === 'novel' ? '/EPUB' : ''})`], b.kata_kunci.length ? ['Kata kunci', b.kata_kunci.join(', ')] : null].filter(Boolean);
    // v1.19: "Cara mengutip (APA)" dan tag Google Scholar hanya untuk buku akademik; novel dan antologi tidak memakainya
    const akademik = b.lini !== 'novel';
    const scholar = !b.segera && akademik ? [`<meta name="citation_title" content="${h(p.judul + (p.subjudul ? ': ' + p.subjudul : ''))}">`, ...orang.map((o) => `<meta name="citation_author" content="${h(PB.namaLengkap(o))}">`), md.tanggal_terbit ? `<meta name="citation_publication_date" content="${h(md.tanggal_terbit.replace(/-/g, '/'))}">` : '', `<meta name="citation_publisher" content="${h(pr.merek)}">`, p.isbn.nomor ? `<meta name="citation_isbn" content="${h(PB.isbnDigit(p.isbn.nomor))}">` : '', `<meta name="citation_language" content="${p.bahasa}">`, b.kata_kunci.length ? `<meta name="citation_keywords" content="${h(b.kata_kunci.join('; '))}">` : '', b.cuplikan ? `<meta name="citation_pdf_url" content="${h(C.dasar ? url + 'cuplikan.pdf' : 'cuplikan.pdf')}">` : ''].filter(Boolean).join('\n') : '';
    const ld = { '@context': 'https://schema.org', '@type': 'Book', name: p.judul, alternativeHeadline: p.subjudul || undefined, author: orang.map((o) => ({ '@type': 'Person', name: PB.namaLengkap(o) })), publisher: { '@type': 'Organization', name: pr.merek }, datePublished: md.tanggal_terbit || undefined, isbn: p.isbn.nomor ? PB.isbnDigit(p.isbn.nomor) : undefined, inLanguage: p.bahasa, bookFormat: 'https://schema.org/EBook', description: kalimat(md.sinopsis, 3), image: C.dasar && b.adaSampul ? url + 'sampul.jpg' : undefined, url: url || undefined, offers: harga && !b.segera ? { '@type': 'Offer', price: harga, priceCurrency: 'IDR', url: md.url_gplay || (PB.platformJual(p)[0] || {}).url || url || undefined, availability: 'https://schema.org/InStock' } : undefined };
    const isi = `<section class="hero-buku" style="--warna-buku:${h(b.warna)}"><div class="wadah${b.adaSampul ? '' : ' satu'}">${b.adaSampul ? `<img class="sampul muncul" src="sampul.jpg" alt="Sampul ${h(p.judul)}">` : ''}<div class="muncul"><div style="margin-bottom:16px">${lencana}</div><h1>${h(p.judul)}</h1>${p.subjudul ? `<div class="sub">${h(p.subjudul)}</div>` : ''}<div class="oleh">${h(b.byline)}</div>${harga ? `<div class="harga">${PB.rupiah(harga)}</div><div class="kecil" style="opacity:.8;margin-bottom:14px">${b.segera ? 'harga e-book saat terbit' : md.url_gplay ? 'di Google Play Books' : 'harga e-book'}</div>` : ''}<div class="tombol-baris">${tombol}</div>${infoAkses}</div></div></section>
<section><div class="wadah isi-buku"><div><h2>${b.lini === 'novel' ? 'Sinopsis' : 'Tentang buku ini'}</h2><div class="prosa">${W.md(md.sinopsis) || '<p class="redup">Sinopsis segera hadir.</p>'}</div>
${toc ? `<details class="toc"${PB.bookChapter(p) ? ' open' : ''}><summary>${PB.bookChapter(p) ? 'Daftar bab & kontributor' : 'Daftar isi'}</summary><ol>${toc}</ol></details>` : ''}
${b.cuplikan ? `<div class="kotak" style="margin-top:26px"><h3>Cuplikan</h3><p>Baca bagian awal buku ini secara gratis.</p><a class="tombol" href="cuplikan.pdf" download>Unduh cuplikan (PDF)</a></div>` : ''}
${orang.length ? `<h2 style="margin-top:34px">${PB.bookChapter(p) ? 'Editor' : orang.length > 1 ? 'Tentang para penulis' : 'Tentang penulis'}</h2>${orang.map((o) => `<div class="orang"><div class="inisial">${h((o.nama || '?').trim()[0] || '?')}</div><div><strong>${h(PB.namaLengkap(o))}</strong>${o.afiliasi ? `<div class="redup kecil">${h(o.afiliasi)}</div>` : ''}${o.bio ? `<p style="margin-top:6px">${h(o.bio)}</p>` : ''}</div></div>`).join('')}` : ''}</div>
<aside><div class="kotak"><h3>Data buku</h3><table class="biblio">${biblio.map(([k, v]) => `<tr><td>${h(k)}</td><td>${h(v)}</td></tr>`).join('')}</table></div>
${!b.segera && akademik ? `<div class="kotak"><h3>Cara mengutip (APA)</h3><div class="kutip" id="apa">${apa.html}</div><button class="salin" data-salin="apa">Salin kutipan</button></div>` : ''}
<div class="kotak"><h3>Bagikan</h3><div class="tombol-baris">${tombolBagikan(p.judul, url)}</div></div></aside></div></section>`;
    return W.halaman(C, { path: `buku/${b.slug}/index.html`, judul: p.judul, deskripsi: kalimat(md.sinopsis, 2) || `${PB.jenis(p).nama} oleh ${b.byline}`, ogTipe: 'book', og: b.adaSampul ? `buku/${b.slug}/og.jpg` : '', meta: scholar + `\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`, isi });
  };

  W.halBuku = halBuku; // untuk uji tanpa browser

  // ---------------- untuk penulis ----------------
  const halPenulis = (C, cfc, tpl, kamus) => {
    const web = C.web; const pr = C.profil; const wa = PB.waLink(pr.wa || pr.telepon, `Halo ${pr.merek}, saya ingin informasi skema penerbitan.`);
    const isi = `<div class="halaman-kepala"><div class="wadah"><span class="label">Untuk penulis</span><h1>Terbitkan karya Anda bersama ${h(pr.merek)}</h1><p>Kami menerbitkan buku akademik dan novel dalam format digital. Berikut alur, ketentuan naskah, dan cara mengirimkannya.</p><div class="tombol-baris">${C.formNaskah ? `<a class="tombol" href="${h(C.formNaskah)}" target="_blank" rel="noopener">Kirim naskah</a>` : ''}${C.layanan ? '<a class="tombol emas" href="../layanan/">Lihat layanan penerbitan</a>' : ''}${wa ? `<a class="tombol garis" href="${h(wa)}" target="_blank" rel="noopener">Tanya skema via WhatsApp</a>` : ''}</div></div></div>
<section class="rapat"><div class="wadah"><h2>Alur penerbitan</h2><div class="langkah">${(web.langkah || []).map((x) => `<div class="muncul"><p style="margin:0;font-weight:600">${h(x)}</p></div>`).join('')}</div></div></section>
<section class="rapat"><div class="wadah prosa"><h2>Skema penerbitan</h2>${W.md(web.skema)}</div></section>
<section class="rapat"><div class="wadah"><div class="isi-buku" style="grid-template-columns:1fr 1fr"><div><h2>Ketentuan naskah</h2><ul>${(web.standar || []).map((x) => `<li>${h(x)}</li>`).join('')}</ul><p><a href="../kebijakan/">Baca kebijakan editorial →</a></p></div>
<div class="kotak"><h3>Unduh template naskah</h3>${Object.keys(tpl).length ? `<p class="kecil redup">Tulis naskah langsung di template agar tata letak berjalan lancar.</p><div class="tombol-baris">${[['akademik', 'Buku akademik'], ['book_chapter', 'Bab book chapter'], ['novel', 'Novel']].filter(([k]) => tpl[k]).map(([k, n]) => /^https?:/.test(tpl[k]) ? `<a class="tombol garis" href="${h(tpl[k])}" target="_blank" rel="noopener">${n}</a>` : `<a class="tombol garis" href="../${tpl[k]}" download>${n}</a>`).join('')}${tpl._folder ? `<a class="tombol garis" href="${h(tpl._folder)}" target="_blank" rel="noopener">Lihat semua template</a>` : ''}</div>` : '<p class="redup">Template dikirim setelah Anda menghubungi kami.</p>'}</div></div></div></section>
<section class="rapat" id="call-for-chapter"><div class="wadah"><h2>Call for chapter</h2>${cfc.length ? `<div class="kabar-grid">${cfc.map((p) => { const sl = PB.cfcSlot(p); return `<a class="kabar muncul" href="../call-for-chapter/${PB.slugBuku(p)}/"><span class="lencana">Dibuka</span><h3 style="margin-top:12px">${h(p.cfc.tema || p.judul)}</h3><p class="redup kecil">${sl.kuota ? `${sl.sisa} dari ${sl.kuota} slot tersedia` : ''}${p.cfc.jadwal.abstrak ? ` · batas abstrak ${h(PB.tanggalID(p.cfc.jadwal.abstrak))}` : ''}</p></a>`; }).join('')}</div>` : '<p class="redup">Belum ada call for chapter yang dibuka. Ikuti kabar terbaru kami.</p>'}</div></section>
<section class="rapat"><div class="wadah faq"><h2>Pertanyaan umum</h2>${(web.faq || []).map(([q, a]) => `<details><summary>${h(q)}</summary><p style="margin:10px 0 0">${h(a)}</p></details>`).join('')}</div></section>`;
    return W.halaman(C, { path: 'untuk-penulis/index.html', judul: 'Untuk penulis', deskripsi: `Alur, ketentuan naskah, template, dan call for chapter di ${pr.merek}.`, isi });
  };

  // ---------------- call for chapter ----------------
  const halCfc = (C, p, kamus, sampul) => {
    const c = p.cfc; const sl = PB.cfcSlot(p); const pr = C.profil; const r = PB.penulisProyek(p, kamus); const wa = PB.waLink(pr.wa || pr.telepon, `Halo ${pr.merek}, saya ingin bertanya tentang call for chapter "${c.tema || p.judul}".`);
    const pj = (c.perpanjangan || []).length; const jadwal = [[pj ? 'Batas abstrak (diperpanjang)' : 'Batas abstrak', c.jadwal.abstrak], ['Pengumuman abstrak diterima', c.jadwal.pengumuman], ['Batas naskah lengkap', c.jadwal.naskah], ['Perkiraan terbit', c.jadwal.terbit]].filter((x) => x[1]);
    const isi = `<section class="hero-buku" style="--warna-buku:${h(SP.gelapkan(C.tema.utama, 8))}"><div class="wadah${sampul ? '' : ' satu'}">${sampul ? `<img class="sampul muncul" src="${sampul}" alt="">` : ''}<div class="muncul"><div style="margin-bottom:14px"><span class="lencana">${pj && c.jadwal.abstrak ? 'Diperpanjang hingga ' + h(PB.tanggalID(c.jadwal.abstrak)) : 'Call for chapter dibuka'}</span></div><h1>${h(c.tema || p.judul)}</h1><div class="sub">Buku bunga rampai · terbit digital</div>${r.editor.length ? `<div class="oleh">Editor: ${h(r.editor.map(PB.namaLengkap).join(', '))}</div>` : ''}${sl.kuota ? `<p style="opacity:.9">${sl.sisa} dari ${sl.kuota} slot bab masih tersedia.</p>` : ''}<div class="tombol-baris">${c.form_url ? `<a class="tombol emas" href="${h(c.form_url)}" target="_blank" rel="noopener">Daftar & kirim abstrak</a>` : ''}${wa ? `<a class="tombol putih-garis" href="${h(wa)}" target="_blank" rel="noopener">Tanya via WhatsApp</a>` : ''}</div></div></div></section>
<section><div class="wadah isi-buku"><div>${c.deskripsi ? `<h2>Tentang buku ini</h2><div class="prosa">${W.md(c.deskripsi)}</div>` : ''}
<h2 style="margin-top:30px">${c.model === 'tertutup' ? 'Judul bab yang tersedia' : 'Subtema'}</h2><div class="slot">${sl.subtema.map((s) => `<div class="sub muncul"><h3>${h(s.nama)} ${s.kuota && !s.sisa ? `<span class="lencana lembut">${c.model === 'tertutup' ? 'Sudah diambil' : 'Penuh'}</span>` : c.model === 'tertutup' ? '<span class="lencana">Tersedia</span>' : ''}</h3>${s.deskripsi ? `<p class="redup" style="margin:0">${h(s.deskripsi)}</p>` : ''}${s.kuota ? `<div class="batang"><i style="width:${Math.min(100, (s.terisi / s.kuota) * 100).toFixed(0)}%"></i></div><div class="kecil redup" style="margin-top:6px">${c.model === 'tertutup' ? (s.sisa ? 'Belum ada penulis' : 'Sudah ada penulis') : s.sisa ? `${s.sisa} slot tersedia` : 'Slot penuh'}</div>` : ''}</div>`).join('') || '<p class="redup">Subtema segera diumumkan.</p>'}</div>
<h2 style="margin-top:34px">Ketentuan</h2><ul><li>Panjang naskah: ${h(c.panjang || '-')}</li><li>Gaya sitasi: ${h(c.sitasi || '-')}</li><li>Bahasa: ${h(c.bahasa || 'Indonesia')}</li><li>Naskah ditulis dengan template bab book chapter penerbit.</li><li>Naskah asli dan belum pernah diterbitkan.</li></ul>${c.ketentuan ? `<div class="prosa">${W.md(c.ketentuan)}</div>` : ''}</div>
<aside>${jadwal.length ? `<div class="kotak"><h3>Jadwal</h3><ul class="jadwal">${jadwal.map(([k, v]) => `<li><strong>${h(k)}</strong><br><span class="redup">${h(PB.tanggalID(v))}</span></li>`).join('')}</ul></div>` : ''}
<div class="kotak"><h3>Cara mendaftar</h3><ol style="padding-left:20px;margin:0"><li>Pilih subtema yang masih tersedia.</li><li>Kirim abstrak melalui formulir.</li><li>Setelah abstrak diterima, kirim naskah lengkap.</li></ol>${c.form_url ? `<p style="margin-top:14px"><a class="tombol" href="${h(c.form_url)}" target="_blank" rel="noopener">Buka formulir</a></p>` : ''}<p class="kecil redup"><a href="../../untuk-penulis/">Unduh template & ketentuan umum →</a></p></div></aside></div></section>`;
    return W.halaman(C, { path: `call-for-chapter/${PB.slugBuku(p)}/index.html`, judul: `Call for chapter: ${c.tema || p.judul}`, deskripsi: kalimat(c.deskripsi, 2) || `Call for chapter buku bunga rampai ${c.tema || p.judul}.`, isi });
  };

  // ---------------- tentang, kebijakan, kabar, kontak ----------------
  const halTentang = (C) => { const pr = C.profil; const dewan = String(pr.dewan_redaksi || '').split('\n').map((x) => x.trim()).filter(Boolean).map((x) => x.split(/\s*[—–|;]\s*|\s+-\s+/));
    const id = [['Nama perusahaan', pr.nama_pt], ['Merek penerbit', pr.merek], pr.nib ? ['Nomor Induk Berusaha', pr.nib] : null, pr.sertifikat_pt ? ['Sertifikat pendirian', pr.sertifikat_pt] : null, ['Alamat', [pr.alamat, pr.kota, pr.provinsi, pr.kode_pos].filter(Boolean).join(', ')], pr.email ? ['Email', pr.email] : null].filter(Boolean);
    return W.halaman(C, { path: 'tentang/index.html', judul: 'Tentang kami', deskripsi: C.web.tentang, isi: `<div class="halaman-kepala"><div class="wadah"><span class="label">Tentang kami</span><h1>${h(pr.merek)}</h1><p>${h(C.web.misi)}</p></div></div>
<section class="rapat"><div class="wadah isi-buku"><div class="prosa">${W.md(C.web.tentang)}${dewan.length ? `<h2 style="margin-top:30px">Dewan redaksi</h2>${dewan.map((d) => `<div class="orang"><div class="inisial">${h((d[0] || '?').replace(/^(Prof|Dr)\.?\s*/i, '').trim()[0] || '?')}</div><div><strong>${h(d[0] || '')}</strong>${d[1] ? `<div class="redup">${h(d[1])}</div>` : ''}${d[2] ? `<div class="redup kecil">${h(d.slice(2).join(', '))}</div>` : ''}</div></div>`).join('')}` : ''}</div>
<aside><div class="kotak"><h3>Identitas penerbit</h3><table class="biblio">${id.map(([k, v]) => `<tr><td>${h(k)}</td><td>${h(v)}</td></tr>`).join('')}</table></div></aside></div></section>` }); };
  const halKebijakan = (C) => W.halaman(C, { path: 'kebijakan/index.html', judul: 'Kebijakan editorial', deskripsi: `Kebijakan editorial dan etika publikasi ${C.profil.merek}.`, isi: `<div class="halaman-kepala"><div class="wadah"><span class="label">Kebijakan</span><h1>Kebijakan editorial & etika publikasi</h1></div></div><section class="rapat" style="padding-top:0"><div class="wadah prosa">${W.md(C.web.kebijakan)}</div></section>` });
  const halKabar = (C, kabar) => W.halaman(C, { path: 'kabar/index.html', judul: 'Kabar Terbaru', deskripsi: `Kabar terbaru dari ${C.profil.merek}: layanan, buku baru, dan call for chapter.`, isi: `<div class="halaman-kepala"><div class="wadah"><span class="label">Kabar</span><h1>Kabar terbaru</h1></div></div><section class="rapat" style="padding-top:0"><div class="wadah"><div class="kabar-grid">${kabar.map((k) => kartuKabar(k, '../')).join('') || '<p class="redup">Belum ada kabar.</p>'}</div></div></section>` });
  const halKontak = (C) => { const pr = C.profil; const wa = PB.waLink(pr.wa || pr.telepon, `Halo ${pr.merek}, saya ingin bertanya.`);
    return W.halaman(C, { path: 'kontak/index.html', judul: 'Kontak', deskripsi: `Hubungi ${pr.merek}.`, isi: `<div class="halaman-kepala"><div class="wadah"><span class="label">Kontak</span><h1>Hubungi kami</h1><p>Untuk pembelian buku, pertanyaan naskah, atau kerja sama.</p></div></div><section class="rapat" style="padding-top:0"><div class="wadah"><div class="kabar-grid">${wa ? `<a class="kabar" href="${h(wa)}" target="_blank" rel="noopener"><span class="label">WhatsApp</span><h3>${h(pr.wa || pr.telepon)}</h3><p class="redup kecil">Respons pada jam kerja.</p></a>` : ''}${pr.email ? `<a class="kabar" href="mailto:${h(pr.email)}"><span class="label">Email</span><h3>${h(pr.email)}</h3><p class="redup kecil">Untuk surat resmi dan kerja sama.</p></a>` : ''}<div class="kabar"><span class="label">Alamat</span><h3>${h(pr.kota || '')}</h3><p class="redup kecil">${h([pr.alamat, pr.kota, pr.provinsi, pr.kode_pos].filter(Boolean).join(', '))}</p></div>${C.formNaskah ? `<a class="kabar" href="${h(C.formNaskah)}" target="_blank" rel="noopener"><span class="label">Naskah</span><h3>Kirim naskah</h3><p class="redup kecil">Melalui formulir daring.</p></a>` : ''}</div></div></section>` }); };

  // ---------------- gambar ----------------
  const muat = SP._alat.muat;
  const keDataJpg = async (src, maks, q) => { const i = await muat(src); if (!i) return ''; const s = Math.min(1, maks / i.width); const c = document.createElement('canvas'); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q || 0.86); };
  const keDataPng = async (src, maks) => { const i = await muat(src); if (!i) return ''; const s = Math.min(1, maks / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/png'); };
  const ikon = async (src, tema, merek) => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const ctx = c.getContext('2d'); ctx.fillStyle = tema.utama; ctx.beginPath(); ctx.roundRect(0, 0, 128, 128, 26); ctx.fill(); const i = await muat(src); if (i) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(10, 10, 108, 108, 20); ctx.fill(); const s = Math.min(92 / i.width, 92 / i.height); ctx.drawImage(i, 64 - i.width * s / 2, 64 - i.height * s / 2, i.width * s, i.height * s); } else { ctx.fillStyle = tema.aksen; ctx.font = '400 78px "DM Serif Display", Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText(String(merek || 'P').trim()[0] || 'P', 64, 92); } return c.toDataURL('image/png'); };
  const ogBuku = async (src, b, pr, tema) => {
    await SP.siapkanFont(); const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const ctx = c.getContext('2d'); const A = SP._alat;
    ctx.fillStyle = b.warna; ctx.fillRect(0, 0, 1200, 630); ctx.globalAlpha = 0.12; ctx.fillStyle = tema.aksen; ctx.beginPath(); ctx.arc(1120, 40, 300, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    const i = await muat(src); if (i) { const hS = 520; const wS = hS * i.width / i.height; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; ctx.drawImage(i, 80, 55, wS, hS); ctx.restore(); }
    ctx.fillStyle = tema.aksen; ctx.font = '700 22px "Source Sans 3"'; ctx.save(); ctx.letterSpacing = '5px'; ctx.fillText((b.segera ? 'SEGERA TERBIT' : (b.lini === 'novel' ? 'NOVEL' : 'BUKU AKADEMIK')), 520, 150); ctx.restore();
    ctx.fillStyle = '#fff'; const j = A.pas(ctx, b.judul, (u) => `400 ${u}px "DM Serif Display"`, 600, 64, 3, 36); ctx.font = `400 ${j.ukuran}px "DM Serif Display"`; let y = A.tulis(ctx, j.baris, 520, 150 + j.ukuran + 20, j.ukuran * 1.1, 'left');
    ctx.font = '400 26px "Source Sans 3"'; ctx.fillStyle = 'rgba(255,255,255,.88)'; A.tulis(ctx, A.bungkus(ctx, b.byline, 600).slice(0, 2), 520, y + 20, 34, 'left');
    ctx.font = '600 24px "Source Sans 3"'; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText([pr.merek, PB.domain(pr)].filter(Boolean).join('  ·  '), 520, 570);
    return c.toDataURL('image/jpeg', 0.88);
  };
  const ogSitus = async (C, buku) => {
    await SP.siapkanFont(); const t = C.tema; const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const ctx = c.getContext('2d'); const A = SP._alat;
    const g = ctx.createLinearGradient(0, 0, 1200, 630); g.addColorStop(0, t.utama); g.addColorStop(1, SP.gelapkan(t.utama, 12)); ctx.fillStyle = g; ctx.fillRect(0, 0, 1200, 630);
    const sampul = []; for (const b of buku.filter((x) => x.adaSampul).slice(0, 3)) { const i = await muat(b.p.sampul.jadi || b.p.sampul.mini); if (i) sampul.push(i); }
    sampul.forEach((i, k) => { const hS = 380; const wS = hS * i.width / i.height; ctx.save(); ctx.translate(820 + k * 120, 320); ctx.rotate((k - 1) * 0.12); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 30; ctx.drawImage(i, -wS / 2, -hS / 2, wS, hS); ctx.restore(); });
    ctx.fillStyle = t.aksen; ctx.font = '700 22px "Source Sans 3"'; ctx.fillText(String(C.profil.merek || '').toUpperCase(), 80, 170);
    ctx.fillStyle = '#fff'; const j = A.pas(ctx, C.web.tagline, (u) => `400 ${u}px "DM Serif Display"`, sampul.length ? 560 : 1000, 62, 4, 34); ctx.font = `400 ${j.ukuran}px "DM Serif Display"`; A.tulis(ctx, j.baris, 80, 250, j.ukuran * 1.12, 'left');
    ctx.font = '600 24px "Source Sans 3"'; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText(PB.domain(C.profil) || '', 80, 560);
    return c.toDataURL('image/jpeg', 0.88);
  };

  // ---------------- ZIP & pratinjau ----------------
  W.zip = async (hasil) => { const zip = new root.JSZip(); for (const [path, f] of Object.entries(hasil.files)) { if (f.teks != null) zip.file(path, f.teks); else if (f.blob) zip.file(path, f.blob); else if (f.data) zip.file(path, f.data.split(',')[1] || '', { base64: true }); } return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }); };
  // HTML satu berkas untuk pratinjau di iframe: CSS & gambar disisipkan, tautan antarhalaman dikirim ke induk
  W.pratinjau = (hasil, path) => {
    const f = hasil.files[path]; if (!f) return '<p>Halaman tidak ada.</p>'; const dasar = 'https://pratinjau.local/' + path;
    const urai = (rel) => { try { const u = new URL(rel, dasar); let p = decodeURIComponent(u.pathname.slice(1)); if (!p || p.endsWith('/')) p += 'index.html'; return { p, q: u.search }; } catch (e) { return null; } };
    let html = f.teks.replace(/<link rel="stylesheet" href="([^"]+)">/, (m, href) => { const r = urai(href); return r && hasil.files[r.p] ? `<style>${hasil.files[r.p].teks}</style>` : m; });
    html = html.replace(/<script src="([^"]+)" defer><\/script>/, (m, src) => { const r = urai(src); return r && hasil.files[r.p] ? `<script>${hasil.files[r.p].teks}</script>` : m; });
    html = html.replace(/(<img[^>]*?\ssrc=")([^"]+)(")/g, (m, a, src, b) => { if (/^(data:|https?:)/.test(src)) return m; const r = urai(src); return r && hasil.files[r.p] && hasil.files[r.p].data ? a + hasil.files[r.p].data + b : m; });
    html = html.replace(/<link rel="icon" href="[^"]+">/, '');
    const jembatan = `<script>document.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;var h=a.getAttribute('href')||'';if(/^(https?:|mailto:|#)/.test(h)){if(!/^#/.test(h)){e.preventDefault();window.open(h,'_blank');}return;}e.preventDefault();parent.postMessage({pratinjau:h,dari:${JSON.stringify(path)}},'*');});</script>`;
    return html.replace('</body>', jembatan + '</body>');
  };
  W.urai = (dari, href) => { try { const u = new URL(href, 'https://pratinjau.local/' + dari); let p = decodeURIComponent(u.pathname.slice(1)); if (!p || p.endsWith('/')) p += 'index.html'; return { path: p, query: u.search }; } catch (e) { return null; } };

  W.petunjuk = (pr) => `CARA MENGUNGGAH WEBSITE KE GITHUB PAGES
=======================================

Pertama kali:
1. Masuk ke akun GitHub penerbit (bukan akun pribadi).
2. Buat repository baru, misalnya "website". Pilih Public.
3. Buka repository → Add file → Upload files.
4. Ekstrak ZIP ini, lalu seret SEMUA isinya (folder dan berkas, bukan folder induknya) ke halaman unggah. Klik Commit changes.
5. Settings → Pages → Build and deployment: Source "Deploy from a branch", Branch "main", folder "/ (root)". Simpan.
6. Domain sendiri: Settings → Pages → Custom domain, isi ${PB.domain(pr) || 'domain penerbit'}, simpan, lalu centang "Enforce HTTPS" setelah tersedia.
   Di pengelola domain (DNS), buat:
   - 4 catatan A untuk domain utama: 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
   - 1 catatan CNAME "www" yang mengarah ke NAMA-AKUN.github.io
   Perubahan DNS bisa butuh beberapa jam.

Memperbarui (setiap ada buku baru, perubahan status, atau kabar):
1. Di dashboard: Website → Ekspor ZIP.
2. Upload files lagi dengan isi ZIP yang baru. Berkas lama dengan nama sama akan tertimpa.
3. Bila ada buku yang ditarik dari website, hapus foldernya secara manual di GitHub (buku/nama-buku/).

Catatan:
- Berkas CNAME menjaga domain sendiri tetap terpasang. Jangan dihapus.
- ZIP ini hanya berisi konten publik: sampul, sinopsis, cuplikan, profil penerbit, dan template naskah.
`;

  root.PBWeb = W;
})(window);
