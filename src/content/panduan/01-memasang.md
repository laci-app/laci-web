---
judul: Install Laci
kelompok: Mulai
---

1. Download [laci-setup.exe](https://github.com/laci-app/laci-desktop/releases/latest/download/laci-setup.exe).
2. Klik dua kali, lalu **Install**. Tidak perlu akses admin.
3. Buka dari menu Start: ketik "Laci".

Kalau Windows menampilkan "Windows protected your PC", baca bagian di bawah ini dulu.

### Kenapa ada warning dari Windows?

Karena `laci-setup.exe` belum pakai sertifikat berbayar. Kalau ragu, cocokkan SHA-256 file yang kamu download dengan yang tertulis di [halaman release](https://github.com/laci-app/laci-desktop/releases/latest). Di PowerShell: `Get-FileHash laci-setup.exe`. Kalau beda, jangan dibuka.

### Update dan uninstall

Untuk update, download `laci-setup.exe` yang baru lalu buka. Pengaturanmu tetap ada.

Untuk uninstall, buka **Settings** Windows, **Apps**, cari Laci, lalu **Uninstall**. Pengaturanmu masih tersimpan di `%APPDATA%\Laci`. Hapus juga folder itu kalau mau bersih total.
