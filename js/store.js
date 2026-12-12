/* PUBLISHER STUDIO MRK: penyimpanan lokal (IndexedDB, cadangan localStorage)
   Koleksi: proyek (buku), penulis (kontak), keu (transaksi keuangan), hki (berkas pencatatan hak cipta),
   hki_ktp (PDF gabungan KTP pencipta: HANYA di perangkat ini, tidak ikut cadangan), setelan (profil, harga, lini, dll.) */
(function (root) {
  'use strict';
  const NAMA_DB = 'publisher_studio_mrk';
  const KOLEKSI = ['proyek', 'penulis', 'keu', 'hki']; // ikut cadangan
  const KOLEKSI_LOKAL = ['hki_ktp']; // tidak pernah ikut cadangan, website, atau GitHub
  const Store = { db: null, mode: 'idb' };

  Store.buka = () => new Promise((resolve) => {
    try {
      const req = indexedDB.open(NAMA_DB, 2);
      req.onupgradeneeded = () => {
        const db = req.result;
        KOLEKSI.concat(KOLEKSI_LOKAL).forEach((k) => { if (!db.objectStoreNames.contains(k)) db.createObjectStore(k, { keyPath: 'id' }); });
        if (!db.objectStoreNames.contains('setelan')) db.createObjectStore('setelan');
      };
      req.onsuccess = () => { Store.db = req.result; Store.mode = 'idb'; resolve(Store); };
      req.onerror = () => { Store.mode = 'ls'; resolve(Store); };
    } catch (e) { Store.mode = 'ls'; resolve(Store); }
  });

  const tx = (nama, mode, fn) => new Promise((resolve, reject) => {
    const t = Store.db.transaction(nama, mode); const s = t.objectStore(nama); const r = fn(s);
    t.oncomplete = () => resolve(r && r.result !== undefined ? r.result : undefined);
    t.onerror = () => reject(t.error); t.onabort = () => reject(t.error);
  });
  const salin = (o) => JSON.parse(JSON.stringify(o));

  Store.semua = async (kol) => {
    if (Store.mode === 'ls') return Object.keys(localStorage).filter((k) => k.startsWith(`pb_${kol}_`)).map((k) => JSON.parse(localStorage.getItem(k)));
    return new Promise((resolve, reject) => { const r = Store.db.transaction(kol).objectStore(kol).getAll(); r.onsuccess = () => resolve(r.result || []); r.onerror = () => reject(r.error); });
  };
  Store.simpanItem = async (kol, o) => {
    o.diubah = new Date().toISOString();
    if (Store.mode === 'ls') { localStorage.setItem(`pb_${kol}_${o.id}`, JSON.stringify(o)); return; }
    await tx(kol, 'readwrite', (s) => s.put(salin(o)));
  };
  Store.hapusItem = async (kol, id) => {
    if (Store.mode === 'ls') { localStorage.removeItem(`pb_${kol}_${id}`); return; }
    await tx(kol, 'readwrite', (s) => s.delete(id));
  };
  Store.ambil = async (k, bawaan) => {
    if (Store.mode === 'ls') { const v = localStorage.getItem('pb_set_' + k); return v == null ? bawaan : JSON.parse(v); }
    return new Promise((resolve) => { const r = Store.db.transaction('setelan').objectStore('setelan').get(k); r.onsuccess = () => resolve(r.result === undefined ? bawaan : r.result); r.onerror = () => resolve(bawaan); });
  };
  Store.simpan = async (k, v) => {
    if (Store.mode === 'ls') { localStorage.setItem('pb_set_' + k, JSON.stringify(v)); return; }
    await tx('setelan', 'readwrite', (s) => s.put(salin(v), k));
  };
  Store.semuaSetelan = async () => {
    if (Store.mode === 'ls') { const o = {}; Object.keys(localStorage).filter((k) => k.startsWith('pb_set_')).forEach((k) => { o[k.slice(7)] = JSON.parse(localStorage.getItem(k)); }); return o; }
    return new Promise((resolve, reject) => {
      const t = Store.db.transaction('setelan'); const s = t.objectStore('setelan'); const o = {};
      const r = s.openCursor(); r.onsuccess = () => { const c = r.result; if (c) { o[c.key] = c.value; c.continue(); } else resolve(o); }; r.onerror = () => reject(r.error);
    });
  };

  // Cadangan lengkap: semua koleksi + setelan, satu berkas JSON (KTP tidak ikut)
  Store.ekspor = async () => {
    const out = { aplikasi: 'publisher-studio-mrk', versi_data: 1, dibuat: new Date().toISOString(), setelan: await Store.semuaSetelan() };
    for (const k of KOLEKSI) out[k] = await Store.semua(k);
    return out;
  };
  // mode 'ganti' menghapus data lama; 'gabung' menimpa id yang sama dan mempertahankan sisanya
  Store.impor = async (data, mode) => {
    if (!data || data.aplikasi !== 'publisher-studio-mrk') throw new Error('Berkas ini bukan cadangan Publisher Studio MRK.');
    if (data.terenkripsi) throw new Error('Cadangan masih terkunci. Buka dulu dengan kata sandi.');
    for (const k of KOLEKSI) {
      if (mode === 'ganti') for (const x of await Store.semua(k)) await Store.hapusItem(k, x.id);
      for (const x of data[k] || []) {
        if (Store.mode === 'ls') localStorage.setItem(`pb_${k}_${x.id}`, JSON.stringify(x)); else await tx(k, 'readwrite', (s) => s.put(x));
      }
    }
    for (const [k, v] of Object.entries(data.setelan || {})) await Store.simpan(k, v);
  };

  // Cadangan terkunci: isi JSON dienkripsi AES-GCM dengan kunci turunan PBKDF2 dari kata sandi dashboard
  Store.kunciCadangan = async (data, sandi) => {
    if (!sandi) throw new Error('Kata sandi dashboard belum tersedia. Kunci lalu buka lagi dashboard, kemudian ulangi.');
    const isi = await root.PBGitHub.enkripsi(JSON.stringify(data), sandi);
    return { aplikasi: 'publisher-studio-mrk', terenkripsi: true, versi_data: data.versi_data, dibuat: data.dibuat, ...isi };
  };
  Store.bukaCadangan = async (o, sandi) => {
    try { return JSON.parse(await root.PBGitHub.dekripsi(o, sandi)); }
    catch (e) { throw new Error('Cadangan tidak bisa dibuka dengan kata sandi ini.'); }
  };

  root.PBStore = Store;
})(window);
