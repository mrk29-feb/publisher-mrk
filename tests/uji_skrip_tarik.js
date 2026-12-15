// Menguji skrip Apps Script "tarik jawaban" buatan dashboard dengan tiruan FormApp (node tests/uji_skrip_tarik.js <berkas skrip> <kunci>)
const fs = require('fs'); const vm = require('vm');
const kode = fs.readFileSync(process.argv[2], 'utf8'); const kunci = process.argv[3];
const T = { SECTION_HEADER: 'S', PAGE_BREAK: 'P', IMAGE: 'I', VIDEO: 'V', TEXT: 'T', FILE_UPLOAD: 'F', CHECKBOX: 'C' };
const butir = [['Nama lengkap dengan gelar', T.TEXT, 1], ['Bagian 2', T.SECTION_HEADER, 2], ['Email', T.TEXT, 3], ['Jenis buku', T.CHECKBOX, 4], ['Judul naskah', T.TEXT, 5], ['Unggah naskah', T.FILE_UPLOAD, 6]]
  .map(([t, ty, id]) => ({ getTitle: () => t, getType: () => ty, getId: () => id }));
const jawab = (id, v) => ({ getItem: () => butir.find((b) => b.getId() === id), getResponse: () => v });
const respon = [{ getTimestamp: () => new Date('2026-12-15T09:00:00+08:00'), getRespondentEmail: () => '', getItemResponses: () => [jawab(1, 'Dr. Rina, M.Si.'), jawab(3, 'rina@x.id'), jawab(4, ['Monograf']), jawab(5, 'Ekonomi Biru'), jawab(6, ['FILE1', 'FILE2'])] }];
let keluar = null;
const ctx = { FormApp: { ItemType: T, getActiveForm: () => ({ getItems: () => butir, getResponses: () => respon, collectsEmail: () => false, getTitle: () => 'Kirim naskah' }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => { keluar = JSON.parse(t); return { setMimeType: () => ({}) }; } },
  Session: { getScriptTimeZone: () => 'Asia/Makassar' }, Utilities: { formatDate: (d) => '15/12/2026 09:00:00' }, JSON, String, Array, Date };
vm.createContext(ctx); vm.runInContext(kode, ctx);
const hasil = {};
ctx.doGet({ parameter: { kunci: 'salah' } }); hasil.ditolak = !!(keluar && keluar.galat);
ctx.doGet({ parameter: { kunci } }); hasil.data = keluar;
console.log(JSON.stringify(hasil));
