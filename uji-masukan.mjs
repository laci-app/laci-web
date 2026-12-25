// node uji-masukan.mjs: kiriman yang benar jadi email, sisanya ditolak. Tanpa jaringan.
import assert from 'node:assert/strict';
import worker from './worker.js';

let surat = [], boleh = true, rusak = false;
const env = { TUJUAN: 'tujuan@contoh.id', BATAS: { limit: async () => ({ success: boleh }) }, SURAT: { send: async (s) => { if (rusak) throw new Error('mati'); surat.push(s); } } };
const kirim = async (isi, { asal = 'https://laci.contoh', method = 'POST', jalan = '/api/masukan', panjang } = {}) => {
  surat = [];
  const body = new URLSearchParams(isi).toString();
  const r = await worker.fetch(new Request('https://laci.contoh' + jalan, { method, headers: { origin: asal, 'content-type': 'application/x-www-form-urlencoded', 'content-length': String(panjang ?? body.length) }, ...(method === 'POST' && { body }) }), env);
  return [r.status, surat.length];
};
const pesan = 'Jendelanya hilang\r\nBcc: orang@lain.id\nsetelah dikecilkan';

assert.deepEqual(await kirim({ macam: 'keluhan', pesan, kontak: 'budi@contoh.id' }), [200, 1]);
assert.equal(surat[0].to, 'tujuan@contoh.id');
assert.equal(surat[0].replyTo, 'budi@contoh.id');
assert.equal(surat[0].subject, '[Keluhan] Jendelanya hilang Bcc: orang@lain.id setelah dikecilkan'); // satu baris, bukan header baru
assert.deepEqual(await kirim({ macam: '__proto__', pesan }), [200, 1]);
assert.ok(surat[0].subject.startsWith('[Lainnya]') && !('replyTo' in surat[0]));
assert.deepEqual(await kirim({ pesan, situs: 'http://spam' }), [200, 0]);
assert.deepEqual(await kirim({ pesan: 'pendek' }), [400, 0]);
assert.deepEqual(await kirim({ pesan: 'a'.repeat(4001) }), [400, 0]);
for (const kontak of ['bukan email', 'a@b', 'a@b.id, c@d.id', 'a@b.id\nBcc: x@y.id']) assert.deepEqual(await kirim({ pesan, kontak }), [400, 0], kontak);
assert.deepEqual(await kirim({ pesan }, { asal: 'https://situs.lain' }), [403, 0]);
assert.deepEqual(await kirim({ pesan }, { panjang: 50000 }), [413, 0]);
assert.deepEqual(await kirim({ pesan }, { method: 'GET' }), [405, 0]);
assert.deepEqual(await kirim({ pesan }, { jalan: '/api/lain' }), [404, 0]);
boleh = false; assert.deepEqual(await kirim({ pesan }), [429, 0]); boleh = true;
rusak = true; const diam = console.error; console.error = () => {}; assert.deepEqual(await kirim({ pesan }), [502, 0]); console.error = diam;
console.log('SEMUA LULUS');
