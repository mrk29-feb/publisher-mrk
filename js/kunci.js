/* ==========================================================================
   PUBLISHER STUDIO MRK: GERBANG KATA SANDI (sederhana)
   Menghalangi pengunjung iseng. Kode situs tetap publik; data penerbit tetap hanya
   tersimpan di browser Anda sendiri (IndexedDB), tidak di server.
   Mengganti kata sandi: buka alat/ganti-sandi.html di browser, salin baris
   GARAM dan HASH yang dihasilkan ke berkas ini, lalu unggah (commit).
   ========================================================================== */
(function (root) {
  'use strict';
  const GARAM = 'efc7add8527c320177c976d99862db3d';
  const HASH = '10f69f4b3c8a1d03f182b2ce99861e1fded7f2a03f3bcd0ec5444e81755ed116';
  const ULANGAN = 210000;
  const KUNCI_INGAT = 'pub_gerbang';
  let sandiAktif = ''; // disimpan di memori selama tab terbuka: kunci enkripsi token GitHub
  root.PB_SANDI = () => sandiAktif;
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const dariHex = (s) => new Uint8Array(s.match(/../g).map((x) => parseInt(x, 16)));
  async function turunan(sandi) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: dariHex(GARAM), iterations: ULANGAN }, k, 256));
  }
  root.PB_GERBANG = new Promise((selesai) => {
    if (!HASH) return selesai(true);
    let ingat = null; try { ingat = localStorage.getItem(KUNCI_INGAT); } catch (e) { /* abaikan */ }
    const pasang = () => {
      const g = document.createElement('div'); g.id = 'gerbang';
      g.innerHTML = '<form autocomplete="on"><h1>Publisher Studio MRK</h1><p class="kecil">Masukkan kata sandi untuk membuka dashboard.</p><input type="text" name="username" value="penerbit" autocomplete="username" hidden><input type="password" id="gerbang-sandi" autocomplete="current-password" placeholder="Kata sandi" required><label class="cek"><input type="checkbox" id="gerbang-ingat" checked> Ingat di perangkat ini</label><div class="salah" id="gerbang-salah"></div><button class="utama" type="submit">Buka</button></form>';
      document.body.appendChild(g);
      const inp = g.querySelector('#gerbang-sandi'); inp.focus();
      g.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault(); const btn = g.querySelector('button'); btn.disabled = true; btn.textContent = 'Memeriksa…';
        try {
          const h = await turunan(inp.value);
          if (h === HASH) { sandiAktif = inp.value; try { if (g.querySelector('#gerbang-ingat').checked) localStorage.setItem(KUNCI_INGAT, inp.value); } catch (x) { /* abaikan */ } g.remove(); selesai(true); }
          else { g.querySelector('#gerbang-salah').textContent = 'Kata sandi salah.'; inp.select(); }
        } finally { btn.disabled = false; btn.textContent = 'Buka'; }
      });
    };
    const mulai = () => { if (ingat) turunan(ingat).then((h) => { if (h === HASH) { sandiAktif = ingat; selesai(true); } else pasang(); }).catch(pasang); else pasang(); };
    if (document.body) mulai(); else document.addEventListener('DOMContentLoaded', mulai);
  });
  root.PB_GERBANG_KELUAR = () => { try { localStorage.removeItem(KUNCI_INGAT); } catch (e) { /* abaikan */ } location.reload(); };
})(window);
