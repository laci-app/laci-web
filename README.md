# Laci, web

Landing page, docs, dan form feedback untuk [Laci](https://github.com/laci-app/laci-desktop). Buka di [laci.rynds.my.id](https://laci.rynds.my.id).

Astro, CSS biasa, GSAP, dan Lenis. Hasilnya halaman statis, plus satu Worker kecil yang meneruskan form feedback ke email.

## Menjalankan

Perlu Node 22 atau lebih baru.

```sh
npm install
npm run dev      # http://localhost:4321, form-nya belum bisa mengirim di sini
npm run build
```

Untuk mencoba form-nya: `npm run build`, lalu `npx wrangler dev`. Emailnya cuma disimulasikan.

## Struktur

| Folder | Isi |
| --- | --- |
| `src/adegan/` | satu file per bagian landing page |
| `src/gerak.js` | semua animasi dan titik henti scroll. HTML-nya sudah keadaan akhir, jadi tanpa JavaScript halamannya tetap lengkap |
| `src/content/panduan/` | isi docs, satu Markdown per bagian. Urutannya dari angka di nama filenya |
| `src/gaya/` | `dasar.css` dipakai semua halaman |
| `worker.js` | penerima form feedback |

## Tes

```sh
node uji-masukan.mjs       # form feedback, tanpa jaringan
npm run build
node uji.mjs cek 9336      # animasi tiap adegan, butuh Microsoft Edge di Windows
node uji.mjs isi 9337      # pembuka, titik henti, link, docs
node uji.mjs berat 9338    # kelancaran di prosesor yang diperlambat 4 kali, jalankan sendirian
```

## Deploy

Push ke `main` langsung di-deploy oleh Cloudflare. Email tujuan feedback disimpan sebagai secret: `npx wrangler secret put TUJUAN`.

## Lisensi

Kode: [GPL-3.0](LICENSE). Font [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) memakai SIL Open Font License 1.1. GSAP memakai lisensinya sendiri dan tidak ikut di repo ini.
