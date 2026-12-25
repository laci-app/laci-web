# Laci, web

Halaman depan, panduan, dan formulir masukan untuk [Laci](https://github.com/laci-app/laci-desktop). Buka di [laci.rynds.my.id](https://laci.rynds.my.id).

Astro, CSS biasa, GSAP, dan Lenis. Hasilnya halaman statis. Satu Worker kecil hanya meneruskan formulir masukan sebagai email.

## Menjalankan

Perlu Node 22 atau lebih baru.

```sh
npm install
npm run dev      # http://localhost:4321, formulirnya belum bisa mengirim di sini
npm run build
```

Formulirnya dicoba dengan `npx wrangler dev` setelah `npm run build`. Emailnya hanya disimulasikan.

## Letak

| Folder | Isi |
| --- | --- |
| `src/adegan/` | satu file per bagian halaman depan |
| `src/gerak.js` | semua gerak. HTML-nya adalah keadaan akhir, jadi tanpa skrip halamannya tetap lengkap |
| `src/content/panduan/` | panduan, satu Markdown per bagian. Urutannya dari angka di nama filenya |
| `src/gaya/` | `dasar.css` dipakai semua halaman |
| `worker.js` | penerima formulir masukan |

## Menguji

```sh
node uji-masukan.mjs       # formulir masukan, tanpa jaringan
npm run build
node uji.mjs cek 9336      # gerak tiap adegan, butuh Microsoft Edge di Windows
node uji.mjs isi 9337      # pembuka, tautan, panduan
node uji.mjs berat 9338    # kelancaran di prosesor yang diperlambat 4 kali, jalankan sendirian
```

## Menerbitkan

Push ke `main` langsung diterbitkan oleh Cloudflare. Alamat email tujuan masukan disimpan sebagai rahasia: `npx wrangler secret put TUJUAN`.

## Lisensi

Kode: [GPL-3.0](LICENSE). Huruf [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) memakai SIL Open Font License 1.1. GSAP memakai lisensinya sendiri dan tidak ikut di repo ini.
