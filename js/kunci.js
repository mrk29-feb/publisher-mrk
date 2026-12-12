/* ==========================================================================
   PUBLISHER STUDIO MRK: GERBANG KATA SANDI (sederhana)
   Menghalangi pengunjung iseng. Kode situs tetap publik; data penerbit tetap hanya
   tersimpan di browser Anda sendiri (IndexedDB), tidak di server.
   Mengganti kata sandi: buka alat/ganti-sandi.html di browser, salin baris
   GARAM dan HASH yang dihasilkan ke berkas ini, lalu unggah (commit).
   ========================================================================== */
(function (root) {
  'use strict';
  const GARAM = '47e4e2a00a036c4c52e19850722a5a53';
  const HASH = 'ec7c0c4c310b1362efc74a42b96e7ea1e67912e9ea292e82ee9014327f8f3846';
  const ULANGAN = 210000;
  // v1.8: kata sandi diminta setiap kali dashboard dibuka (tidak ada lagi "ingat di perangkat ini").
  // Sandi lama yang pernah tersimpan di localStorage dihapus.
  try { localStorage.removeItem('pub_gerbang'); } catch (e) { /* abaikan */ }
  let sandiAktif = ''; // hanya di memori selama tab terbuka: kunci enkripsi token GitHub dan berkas cadangan
  root.PB_SANDI = () => sandiAktif;
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const dariHex = (s) => new Uint8Array(s.match(/../g).map((x) => parseInt(x, 16)));
  async function turunan(sandi) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: dariHex(GARAM), iterations: ULANGAN }, k, 256));
  }
  root.PB_GERBANG = new Promise((selesai) => {
    if (!HASH) return selesai(true);
    const pasang = () => {
      const g = document.createElement('div'); g.id = 'gerbang';
      g.innerHTML = '<form autocomplete="on"><h1>Publisher Studio MRK</h1><p class="kecil">Masukkan kata sandi untuk membuka dashboard.</p><input type="text" name="username" value="penerbit" autocomplete="username" hidden><input type="password" id="gerbang-sandi" autocomplete="current-password" placeholder="Kata sandi" required><p class="kecil">Kata sandi diminta setiap kali dashboard dibuka.</p><div class="salah" id="gerbang-salah"></div><button class="utama" type="submit">Buka</button></form>';
      document.body.appendChild(g);
      const inp = g.querySelector('#gerbang-sandi'); inp.focus();
      g.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault(); const btn = g.querySelector('button'); btn.disabled = true; btn.textContent = 'Memeriksa…';
        try {
          const h = await turunan(inp.value);
          if (h === HASH) { sandiAktif = inp.value; g.remove(); selesai(true); }
          else { g.querySelector('#gerbang-salah').textContent = 'Kata sandi salah.'; inp.select(); }
        } finally { btn.disabled = false; btn.textContent = 'Buka'; }
      });
    };
    if (document.body) pasang(); else document.addEventListener('DOMContentLoaded', pasang);
  });
  root.PB_GERBANG_KELUAR = () => { sandiAktif = ''; location.reload(); };
})(window);
