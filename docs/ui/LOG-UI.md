# 📝 Log Rombak UI

Satu entri = satu commit lokal di `rafa/ui` (belum di-push). Terbaru di atas.
Batalkan: `git revert <hash>` · Lihat: `git show <hash>`

---

### UI-01 · Dasar tampilan — 18 Des 2026
- Izin dari  : user, "kerjaksan semua gas" (izin borongan UI-00..UI-10)
- File diubah: `src/app/globals.css`, `src/app/layout.tsx`
- Apa yang berubah: Font Geist kini benar-benar dipakai (dulu tertimpa Arial). Token warna merek, breakpoint xs, utilitas safe area iPhone, dan animasi ringan untuk kelas animate-in yang dulu tidak berfungsi; menghormati prefers-reduced-motion. lang halaman jadi id.
- Cara dicek : lint 0 error; dilihat di browser 375px (font Geist terbaca di computed style)
- Status push: belum

### UI-00 · Branch & dokumen — 18 Des 2026
- Izin dari  : user, "a,b,c kerjakan tapi tetap profesional" → "kerjaksan semua gas"
- File diubah: `docs/ui/RANCANGAN-UI.md`, `docs/ui/CHECKPOINT-UI.md`, `docs/ui/LOG-UI.md`
- Apa yang berubah: Branch `rafa/ui` dibuat dari `origin/main` (dd6d1fe). Rancangan dan aturan checkpoint UI ditulis. Belum ada kode yang diubah.
- Status push: belum
