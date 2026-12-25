// Halamannya statis. Yang lewat sini hanya kiriman dari /masukan, diteruskan sebagai email. Tidak ada yang disimpan.
const MACAM = { keluhan: 'Keluhan', ide: 'Ide fitur', lain: 'Lainnya' };
const jawab = (teks, status = 200) => new Response(teks, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/api/masukan') return jawab('Halaman ini tidak ada.', 404);
    if (req.method !== 'POST') return jawab('Kirim lewat formulir di halaman masukan.', 405);
    if (req.headers.get('origin') !== url.origin) return jawab('Kirim lewat formulir di halaman masukan.', 403);
    if (!(Number(req.headers.get('content-length')) <= 40000)) return jawab('Tulisannya terlalu panjang.', 413);
    // ponytail: batas per alamat IP dan satu kolom jebakan. Kalau spam tetap masuk, tambah Turnstile.
    if (!(await env.BATAS.limit({ key: req.headers.get('cf-connecting-ip') ?? '' })).success) return jawab('Terlalu sering. Coba lagi semenit lagi.', 429);

    let isi;
    try { isi = await req.formData(); } catch { return jawab('Kirimannya tidak terbaca. Coba lagi.', 400); }
    const ambil = (nama) => { const v = isi.get(nama); return typeof v === 'string' ? v.trim() : ''; };
    if (ambil('situs')) return jawab('Terkirim. Makasih!'); // hanya robot yang mengisi kolom ini
    const macam = Object.hasOwn(MACAM, ambil('macam')) ? MACAM[ambil('macam')] : MACAM.lain, pesan = ambil('pesan'), kontak = ambil('kontak');
    if (pesan.length < 10) return jawab('Ceritakan sedikit lagi, minimal 10 huruf.', 400);
    if (pesan.length > 4000) return jawab('Tulisannya terlalu panjang. Paling banyak 4.000 huruf.', 400);
    if (kontak && (kontak.length > 200 || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(kontak))) return jawab('Alamat emailnya belum benar. Boleh juga dikosongkan.', 400);

    try {
      await env.SURAT.send({
        from: { email: 'laci@rynds.my.id', name: 'Masukan Laci' },
        to: env.TUJUAN,
        ...(kontak && { replyTo: kontak }),
        subject: `[${macam}] ${pesan.replace(/[\s\p{Cc}]+/gu, ' ').slice(0, 70)}`,
        text: `${pesan}\n\nMacam: ${macam}\nBalas ke: ${kontak || 'tidak diisi'}`,
      });
    } catch (galat) {
      console.error('masukan gagal dikirim', galat.code, galat.message);
      return jawab('Belum terkirim, ada gangguan di sini. Coba lagi nanti, atau email ke laci@rynds.my.id.', 502);
    }
    return jawab(kontak ? 'Terkirim. Makasih! Kalau perlu, dibalas ke emailmu.' : 'Terkirim. Makasih!');
  },
};
