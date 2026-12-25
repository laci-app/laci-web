---
judul: Memasang Laci
kelompok: Mulai
---

1. Unduh [laci-setup.exe](https://github.com/laci-app/laci-desktop/releases/latest/download/laci-setup.exe).
2. Klik dua kali, lalu **Pasang**. Tidak perlu admin.
3. Buka dari menu Start: ketik "Laci".

Kalau Windows menampilkan "Windows protected your PC", baca bagian di bawah ini dulu.

### Kenapa Windows memperingatkan?

Karena `laci-setup.exe` belum ditandatangani dengan sertifikat berbayar. Kalau ragu, cocokkan SHA-256 file yang kamu unduh dengan yang tertulis di [halaman rilis](https://github.com/laci-app/laci-desktop/releases/latest). Di PowerShell: `Get-FileHash laci-setup.exe`. Kalau tidak sama, jangan dibuka.

### Mencopot Laci

Buka **Pengaturan** Windows, **Aplikasi**, cari Laci, lalu **Copot pemasangan**. Setelanmu di `%APPDATA%\Laci` tetap ada. Hapus folder itu juga kalau mau bersih total.
