# Rancangan Rombak UI — Bagasi Hidroponik (18 Des 2026)

## Tujuan & alasan
Tampilan HP (fokus utama) dibuat rapi dan profesional: navigasi mudah dijangkau jempol, header satu baris yang tidak sesak.
Di desktop, lebar layar dipakai maksimal dengan sidebar tetap dan grid 12 kolom.

## Bukan tujuan
- Tidak menyentuh backend: `src/app/api/**`, `src/lib/**`, `database/**`, `arduino/**`.
- Tidak mengubah logika: polling, state, alur pop-up (manual/unsaved/offline/login), hak admin vs pelihat.
- Bagian "badge unlock Figma" dibuang atas permintaan user.

## Anti-tujuan (gagal walau terlihat bagus)
Tombol kontrol pompa, banner mode manual, banner server bermasalah, pop-up offline, atau login admin hilang/berubah perilaku.

## Pendekatan (dipilih user: A + B + C, dibagi per ukuran layar)
| Layar | Navigasi utama | Drawer |
|---|---|---|
| HP `< 768px` | **A** bilah bawah 3 menu (aman untuk safe area iPhone) | **B** menu sekunder dari tombol ☰: status alat + jeda, admin, perbarui |
| Tablet `768–1023px` | **C** tab segmented menempel di bawah header | sama |
| Desktop `≥ 1024px` | Sidebar tetap kiri (264px) berisi merek, menu, status, admin | tidak dipakai |

Alternatif yang ditimbang: hanya drawer (2 ketukan, jauh dari jempol) dan hanya tab atas (header jadi tebal). Keduanya tetap dipakai, tetapi masing-masing hanya di ukuran layar yang cocok.

## Keputusan pembangun (keputusan Claude)
- Komponen baru di `src/components/layout/`: `navItems.ts`, `AppHeader.tsx`, `BottomNav.tsx`, `TabletTabs.tsx`, `DesktopSidebar.tsx`. Drawer tetap di `src/components/Sidebar.tsx`.
- Semua state tetap di `page.tsx`; komponen baru hanya menerima props.
- Chip jeda di header tampil mulai tablet; di HP dipindah ke drawer + kartu TDS (sudah ada).
- Font Geist dipakai (sebelumnya tertimpa Arial). Animasi `animate-in` yang tidak berfungsi (paket tidak terpasang) diganti keyframes sendiri di `globals.css`, menghormati `prefers-reduced-motion`.
- Dashboard desktop: grid 12 kolom, kartu TDS 7 kolom + sensor 5 kolom, grafik selebar konten; konten maks `max-w-7xl`.
