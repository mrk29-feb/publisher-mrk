/* ==========================================================================
   PUBLISHER STUDIO MRK: TERBITKAN WEBSITE LANGSUNG KE GITHUB PAGES
   - Token GitHub (fine-grained, hanya repo website, Contents: Read and write) disimpan
     terenkripsi AES-GCM dengan kunci turunan PBKDF2 dari kata sandi dashboard.
   - Hanya berkas yang berubah yang diunggah; berkas lama yang tidak lagi dibuat dashboard
     dihapus; semuanya masuk dalam SATU commit (Git Data API).
   ========================================================================== */
(function (root) {
  'use strict';
  const G = {};
  const API = 'https://api.github.com';
  const ULANGAN = 210000;
  const keB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const dariB64 = (s) => { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

  // ---------------- enkripsi token ----------------
  const kunci = async (sandi, garam) => {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: garam, iterations: ULANGAN }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  };
  G.enkripsi = async (teks, sandi) => {
    const garam = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await kunci(sandi, garam), new TextEncoder().encode(teks));
    return { v: 1, garam: keB64(garam), iv: keB64(iv), data: keB64(new Uint8Array(data)) };
  };
  G.dekripsi = async (o, sandi) => {
    try { const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dariB64(o.iv) }, await kunci(sandi, dariB64(o.garam)), dariB64(o.data)); return new TextDecoder().decode(d); }
    catch (e) { throw new Error('Token tidak bisa dibuka dengan kata sandi ini. Jika kata sandi dashboard sudah diganti, simpan ulang token.'); }
  };

  // ---------------- isi berkas & SHA blob git ----------------
  G.bita = async (f) => {
    if (f.teks != null) return new TextEncoder().encode(f.teks);
    if (f.blob) return new Uint8Array(await f.blob.arrayBuffer());
    if (f.data) return dariB64(f.data.split(',')[1] || '');
    return new Uint8Array(0);
  };
  G.shaBlob = async (u8) => {
    const kepala = new TextEncoder().encode(`blob ${u8.length}\0`); const g = new Uint8Array(kepala.length + u8.length); g.set(kepala); g.set(u8, kepala.length);
    return hex(await crypto.subtle.digest('SHA-1', g));
  };

  // berkas di repo yang tidak pernah dihapus walau tidak dibuat dashboard (kado/k/: isi Kotak Kado, hanya dihapus lewat menu Kotak Kado)
  G.dilindungi = (path) => /^(CNAME|\.nojekyll|\.git[^/]*|\.github\/.*|README[^/]*|LICEN[CS]E[^/]*|google[0-9a-f]+\.html|BingSiteAuth\.xml|yandex_[0-9a-f]+\.html|_pribadi\/.*|kado\/k\/.*)$/i.test(path);

  G.urai = (repo) => { const m = String(repo || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/, '').match(/^([\w.-]+)\/([\w.-]+)$/); return m ? { pemilik: m[1], nama: m[2] } : null; };

  const minta = async (token, metode, jalur, isi) => {
    const r = await fetch(API + jalur, { method: metode, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(isi ? { 'Content-Type': 'application/json' } : {}) }, body: isi ? JSON.stringify(isi) : undefined });
    if (r.ok) return r.status === 204 ? null : r.json();
    let pesan = ''; try { pesan = (await r.json()).message || ''; } catch (e) { /* abaikan */ }
    const e = new Error(
      r.status === 401 ? 'Token ditolak GitHub (salah, dicabut, atau kedaluwarsa). Buat token baru lalu simpan ulang.'
        : r.status === 403 && /rate limit/i.test(pesan) ? 'Batas permintaan GitHub tercapai. Coba lagi beberapa menit lagi.'
          : r.status === 403 || r.status === 404 ? 'Repo tidak ditemukan atau token tidak punya izin "Contents: Read and write" untuk repo ini. Periksa nama repo dan pengaturan token.'
            : r.status === 409 ? 'Repo masih kosong. Unggah sekali lewat ZIP (atau buat README di GitHub), lalu coba lagi.'
              : r.status === 422 && /reference/i.test(pesan) ? 'Cabang tidak ditemukan atau ada perubahan lain di repo saat proses berjalan. Coba lagi.'
                : `GitHub menjawab ${r.status}${pesan ? ': ' + pesan : ''}`);
    e.status = r.status; throw e;
  };

  // Tahap 1: bandingkan hasil bangun dengan isi repo. Tidak mengubah apa pun.
  G.rencana = async ({ repo, cabang, token, files, progres }) => {
    const rp = G.urai(repo); if (!rp) throw new Error('Nama repo harus berbentuk pemilik/nama-repo, misalnya laraya-mrk/laraya-mrk.github.io.');
    const br = cabang || 'main'; const dasar = `/repos/${rp.pemilik}/${rp.nama}`; const lapor = progres || (() => {});
    lapor('Membaca isi repo…');
    const ref = await minta(token, 'GET', `${dasar}/git/ref/heads/${encodeURIComponent(br)}`);
    const kepala = ref.object.sha; const komit = await minta(token, 'GET', `${dasar}/git/commits/${kepala}`);
    const pohon = await minta(token, 'GET', `${dasar}/git/trees/${komit.tree.sha}?recursive=1`);
    const ada = {}; (pohon.tree || []).forEach((t) => { if (t.type === 'blob') ada[t.path] = t.sha; });
    const ubah = []; const baru = []; let sama = 0; const jalur = Object.keys(files); let i = 0;
    for (const p of jalur) {
      if (++i % 20 === 0) lapor(`Membandingkan berkas ${i}/${jalur.length}…`);
      const u8 = await G.bita(files[p]); const sha = await G.shaBlob(u8);
      if (!ada[p]) baru.push({ path: p, u8, ukuran: u8.length }); else if (ada[p] !== sha) ubah.push({ path: p, u8, ukuran: u8.length }); else sama++;
    }
    const hapus = pohon.truncated ? [] : Object.keys(ada).filter((p) => !files[p] && !G.dilindungi(p)).sort();
    return { rp, br, dasar, kepala, pohonDasar: komit.tree.sha, ada, ubah, baru, hapus, sama, terpotong: !!pohon.truncated, kosong: !ubah.length && !baru.length && !hapus.length };
  };

  // Tahap 2: unggah blob yang berubah, buat satu tree + satu commit, majukan cabang.
  G.jalankan = async (r, { token, pesan, progres }) => {
    const lapor = progres || (() => {}); const kirim = r.ubah.concat(r.baru); const entri = []; let selesai = 0;
    const antre = kirim.slice(); const pekerja = async () => {
      while (antre.length) {
        const f = antre.shift(); const b = await minta(token, 'POST', `${r.dasar}/git/blobs`, { content: keB64(f.u8), encoding: 'base64' });
        entri.push({ path: f.path, mode: '100644', type: 'blob', sha: b.sha }); selesai++; lapor(`Mengunggah ${selesai}/${kirim.length} berkas…`);
      }
    };
    await Promise.all([pekerja(), pekerja(), pekerja(), pekerja()]);
    r.hapus.forEach((p) => entri.push({ path: p, mode: '100644', type: 'blob', sha: null }));
    lapor('Membuat commit…');
    const pohon = await minta(token, 'POST', `${r.dasar}/git/trees`, { base_tree: r.pohonDasar, tree: entri });
    const komit = await minta(token, 'POST', `${r.dasar}/git/commits`, { message: pesan, tree: pohon.sha, parents: [r.kepala] });
    await minta(token, 'PATCH', `${r.dasar}/git/refs/heads/${encodeURIComponent(r.br)}`, { sha: komit.sha, force: false });
    return { sha: komit.sha, url: `https://github.com/${r.rp.pemilik}/${r.rp.nama}/commit/${komit.sha}` };
  };

  G.pesanKomit = (r, buku) => {
    const bagian = []; if (r.baru.length) bagian.push(`${r.baru.length} baru`); if (r.ubah.length) bagian.push(`${r.ubah.length} diperbarui`); if (r.hapus.length) bagian.push(`${r.hapus.length} dihapus`);
    const tgl = new Date(); const t = `${tgl.getFullYear()}-${String(tgl.getMonth() + 1).padStart(2, '0')}-${String(tgl.getDate()).padStart(2, '0')}`;
    return `Pembaruan website ${t}: ${bagian.join(', ')}\n\n${buku != null ? `Katalog: ${buku} buku.\n` : ''}Diterbitkan dari Publisher Studio MRK.`;
  };

  // pengingat masa berlaku token
  G.sisaHari = (tgl) => { if (!tgl) return null; const d = new Date(tgl + 'T23:59:59'); if (isNaN(d)) return null; return Math.floor((d - new Date()) / 86400000); };

  root.PBGitHub = G;
})(typeof window !== 'undefined' ? window : globalThis);
