# 📝 Log Rombak UI

Satu entri = satu commit lokal di `rafa/ui` (sudah di-push ke `main` 18 Des 2026). Terbaru di atas.
Batalkan: `git revert <hash>` · Lihat: `git show <hash>`

---

### V3-01 · Layout server + warna & font lokal — 19 Des 2026
- Izin dari  : user, "gw suka pewarnaan nya dan font local ini, tapi gw suka layout dan bentukan segala macem yg di server sekarang. bisa ngga kau padukan jadi satu ke local ini"
- Branch     : `rafa/ui-v3` dari `origin/main` 83b8f93
- File diubah: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/components/layout/NavPanel.tsx`, `src/components/layout/AppHeader.tsx`, `src/components/control/ControlSummary.tsx`, `src/components/dashboard/SensorChart.tsx`
- Apa yang berubah: Struktur, layout, dan bentuk dari server tidak diubah. Token warna diganti ke palet lokal: brand = hijau hutan, accent (dulu emas) = amber khusus peringatan, danger (dulu #932520) = rose, latar gradien = canvas polos. Pemakaian emas yang hanya hiasan (cincin logo, menu aktif, garis header, kartu sensor, kartu database) dipindah ke hijau daun / putih. Font Plus Jakarta Sans & JetBrains Mono diganti kembali ke Geist & Geist Mono. Warna grafik kembali ke versi lokal (perubahan rekan di grafik hanya warna).
- Cara dicek : lint 0 error, test lulus, build berhasil; 375px & 1440px dilihat
- Status push: sudah, ke `main` (19 Des 2026, atas permintaan user "push perubahan ui ini ke main, gas")

### UI-10 · Pemeriksaan akhir — 18 Des 2026
- Izin dari  : user, "kerjaksan semua gas" (izin borongan UI-00..UI-10)
- File diubah: `docs/ui/CHECKPOINT-UI.md`, `docs/ui/LOG-UI.md`
- Apa yang berubah: Hasil cek akhir dicatat (lint, test, build, 5 ukuran layar, pop-up offline & login, backend tidak berubah). Tidak ada kode yang diubah.
- Cara dicek : lihat tabel Hasil pemeriksaan akhir di CHECKPOINT-UI.md
- Status push: sudah, ke `main` (18 Des 2026, atas permintaan user "gas langsung push main")

### UI-09 · Desktop halaman Pompa & Riwayat — 18 Des 2026
- Izin dari  : user, "kerjaksan semua gas" (izin borongan UI-00..UI-10)
- File diubah: `src/components/control/ControlSummary.tsx` (baru), `src/app/page.tsx`
- Apa yang berubah: Pompa (≥ 1024px): panel pompa 8 kolom + ringkasan kanan 4 kolom yang menempel (PPM saat ini, skala target min–max, mode, pompa, jeda) — hanya tampilan, tidak ada tombol baru. Riwayat (≥ 1280px): tabel 8 kolom + kartu status database 4 kolom, kalibrasi selebar penuh di bawah; tinggi tabel mengikuti layar. Urutan di HP tetap sama seperti sebelumnya.
- Cara dicek : lint 0 error, tsc lolos; 1440px: Pompa & Riwayat dilihat; pop-up offline tetap muncul saat membuka Pompa dengan alat offline
- Status push: sudah, ke `main` (18 Des 2026, atas permintaan user "gas langsung push main")

### UI-08 · Dashboard grid 12 kolom — 18 Des 2026
- Izin dari  : user, "kerjaksan semua gas" (izin borongan UI-00..UI-10)
- File diubah: `src/app/page.tsx`
- Apa yang berubah: Lebar konten maksimal naik dari max-w-5xl ke max-w-7xl dengan jarak tepi desktop lebih lega. Kartu dashboard memakai grid 12 kolom: di layar ≥ 1280px kartu TDS 7 kolom + kartu sensor 5 kolom, grafik selebar konten; di bawah itu kartu ditumpuk (di 1024px berdampingan terlalu sempit). Garis tepi kartu dibuat lebih halus.
- Cara dicek : lint 0 error, tsc lolos; dilihat 1024px & 1440px, tidak ada scroll ke samping
- Status push: sudah, ke `main` (18 Des 2026, atas permintaan user "gas langsung push main")

### UI-07 · Sidebar tetap desktop — 18 Des 2026
- Izin dari  : user, "kerjaksan semua gas" (izin borongan UI-00..UI-10)
- File diubah: `src/components/layout/DesktopSidebar.tsx` (baru), `src/app/page.tsx`
- Apa yang berubah: Di layar ≥ 1024px sidebar putih 264px menetap di kiri (setinggi layar, tidak ikut scroll): merek, menu halaman, status alat + jeda, akun admin. Tombol ☰ dan logo di header otomatis hilang di desktop.
- Cara dicek : lint 0 error, tsc lolos; 1440px: sidebar tampil, drawer/bilah bawah/tab tablet tersembunyi
- Status push: sudah, ke `main` (18 Des 2026, atas permintaan user "gas langsung push main")

### UI-06 · Tab segmented tablet (C) — 18 Des 2026
- Izin dari  : user, "kerjaksan semua gas" (izin borongan UI-00..UI-10)
- File diubah: `src/components/layout/TabletTabs.tsx` (baru), `src/app/page.tsx`
- Apa yang berubah: Di layar 768–1023px ada tab segmented 3 menu yang menempel tepat di bawah header saat di-scroll. Bilah bawah HP tidak tampil di ukuran ini. Pindah tab tetap lewat handleSelectTab.
- Cara dicek : lint 0 error, tsc lolos; 768px: tab menempel saat scroll, bilah bawah tersembunyi
- Status push: sudah, ke `main` (18 Des 2026, atas permintaan user "gas langsung push main")

### UI-05 · Drawer jadi menu sekunder (B) — 18 Des 2026
- Izin dari  : user, "kerjaksan semua gas" (izin borongan UI-00..UI-10)
- File diubah: `src/components/layout/NavPanel.tsx` (baru), `src/components/Sidebar.tsx`, `src/app/page.tsx`
- Apa yang berubah: Drawer (tombol ☰, HP & tablet) dirombak jadi panel putih rapi: merek, menu halaman, status alat (ketuk = panduan offline / coba ulang server), jeda + jumlah nyala, akun Pelihat/Admin dengan tombol Masuk/Keluar, dan Perbarui data. Fokus awal ke tombol tutup, Escape menutup, scroll belakang dikunci. Disembunyikan di desktop.
- Cara dicek : lint 0 error, tsc lolos; 375px: drawer terbuka penuh, status offline tampil
- Status push: sudah, ke `main` (18 Des 2026, atas permintaan user "gas langsung push main")

### UI-04 · Bilah bawah HP (A) — 18 Des 2026
- Izin dari  : user, "kerjaksan semua gas" (izin borongan UI-00..UI-10)
- File diubah: `src/components/layout/BottomNav.tsx` (baru), `src/app/page.tsx`
- Apa yang berubah: Di layar < 768px ada bilah bawah 3 menu (Ringkasan, Pompa, Riwayat) dengan jarak aman garis home iPhone. Pindah menu tetap lewat handleSelectTab, jadi pop-up belum-disimpan / mode manual / offline tetap muncul. Titik merah di menu Pompa saat mode manual. Konten diberi ruang bawah agar tidak tertutup bilah.
- Cara dicek : lint 0 error, tsc lolos; 375px: klik Riwayat → aria-current pindah, konten tidak tertutup
- Status push: sudah, ke `main` (18 Des 2026, atas permintaan user "gas langsung push main")

### UI-03 · Header baru (termasuk UI-02) — 18 Des 2026
- Izin dari  : user, "kerjaksan semua gas" (izin borongan UI-00..UI-10)
- File diubah: `src/components/layout/navItems.ts` (baru), `src/components/layout/AppHeader.tsx` (baru), `src/app/page.tsx`
- Apa yang berubah: Header dipindah ke komponen sendiri dan dibuat satu baris setinggi 56px: tombol menu, logo, judul halaman, pil status (Online/Offline/Server), tombol perbarui. Chip jeda dan tombol admin tampil mulai tablet; di HP pindah ke drawer (UI-05). Klik pil status tetap membuka panduan offline / mencoba ulang server seperti sebelumnya.
- Cara dicek : lint 0 error, tsc lolos; dilihat 375px & 768px
- Status push: sudah, ke `main` (18 Des 2026, atas permintaan user "gas langsung push main")

### UI-01 · Dasar tampilan — 18 Des 2026
- Izin dari  : user, "kerjaksan semua gas" (izin borongan UI-00..UI-10)
- File diubah: `src/app/globals.css`, `src/app/layout.tsx`
- Apa yang berubah: Font Geist kini benar-benar dipakai (dulu tertimpa Arial). Token warna merek, breakpoint xs, utilitas safe area iPhone, dan animasi ringan untuk kelas animate-in yang dulu tidak berfungsi; menghormati prefers-reduced-motion. lang halaman jadi id.
- Cara dicek : lint 0 error; dilihat di browser 375px (font Geist terbaca di computed style)
- Status push: sudah, ke `main` (18 Des 2026, atas permintaan user "gas langsung push main")

### UI-00 · Branch & dokumen — 18 Des 2026
- Izin dari  : user, "a,b,c kerjakan tapi tetap profesional" → "kerjaksan semua gas"
- File diubah: `docs/ui/RANCANGAN-UI.md`, `docs/ui/CHECKPOINT-UI.md`, `docs/ui/LOG-UI.md`
- Apa yang berubah: Branch `rafa/ui` dibuat dari `origin/main` (dd6d1fe). Rancangan dan aturan checkpoint UI ditulis. Belum ada kode yang diubah.
- Status push: sudah, ke `main` (18 Des 2026, atas permintaan user "gas langsung push main")
