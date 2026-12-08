// Menguji logika skrip Google Form buatan dashboard dengan tiruan FormApp/UrlFetchApp (node tests/uji_skrip_form.js <berkas skrip>)
const fs = require('fs'); const vm = require('vm');
const kode = fs.readFileSync(process.argv[2], 'utf8');
let status = JSON.parse(process.argv[3] || 'null'); const respon = JSON.parse(process.argv[4] || '[]'); const hariIni = process.argv[5] || '2026-12-10';
const prop = {}; const form = { pilihan: [], buka: null, pesan: '', desk: 'Batas pengiriman abstrak: 14 Desember 2026.' };
const item = { getTitle: () => ctx.JUDUL_PILIHAN, asListItem: () => ({ setChoiceValues: (v) => { form.pilihan = v; } }) };
const ctx = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => prop[k] || null, setProperty: (k, v) => { prop[k] = v; } }) },
  FormApp: { openById: () => ({ getResponses: () => respon.map((v) => ({ getItemResponses: () => [{ getItem: () => ({ getTitle: () => ctx.JUDUL_PILIHAN }), getResponse: () => v }] })),
    getItems: () => [item], setAcceptingResponses: (b) => { form.buka = b; }, setCustomClosedFormMessage: (m) => { form.pesan = m; }, getDescription: () => form.desk, setDescription: (d) => { form.desk = d; } }), ItemType: { LIST: 'LIST' } },
  UrlFetchApp: { fetch: () => ({ getResponseCode: () => (status ? 200 : 404), getContentText: () => JSON.stringify(status) }) },
  Utilities: { formatDate: () => hariIni }, Logger: { log: () => {} }, Date, JSON, String, Object
};
vm.createContext(ctx); vm.runInContext(kode + '\nthis.JUDUL_PILIHAN = JUDUL_PILIHAN; this.KONFIG = KONFIG;', ctx);
prop.FORM_ID = 'x'; ctx.sinkron();
console.log(JSON.stringify(form));
