# ✅ Checkpoint Rombak UI — Des 2026

Rancangan: [RANCANGAN-UI.md](RANCANGAN-UI.md) · Riwayat detail: [LOG-UI.md](LOG-UI.md)

## 📜 Aturan kerja
1. **Tanya dulu.** Perubahan di luar daftar ini wajib izin user. Untuk UI-00..UI-10 user memberi izin borongan ("kerjakan semua gas", 18 Des 2026).
2. **Tidak ada push.** Semua commit lokal di branch `rafa/ui` (dibuat dari `origin/main` dd6d1fe). Tidak ada `git push`, deploy, atau PR kecuali diminta.
3. **Satu checkpoint = satu commit**, dicatat di LOG-UI.md dan dicentang di sini.
4. **Backend tidak disentuh** (`src/app/api`, `src/lib`, `database`, `arduino`).
5. **Bisa dibatalkan** dengan `git revert <hash>`.
6. Tiap checkpoint dicek: `npm run lint`, `npm test`, `npm run build`, lalu dilihat di browser (375 / 768 / 1440 px).

Status: `[ ]` belum · `[~]` dikerjakan · `[x]` selesai · `[-]` tidak dikerjakan

| CP | Status | Isi |
|----|--------|-----|
| UI-00 | [x] | Branch `rafa/ui` + dokumen rancangan & checkpoint |
| UI-01 | [x] | Dasar tampilan: font Geist, safe area, token warna, animasi |
| UI-02 | [x] | Header dipindah ke `AppHeader.tsx` (digabung dengan UI-03 dalam satu commit karena markup lama langsung diganti) |
| UI-03 | [x] | Header baru satu baris; chip jeda hanya tablet ke atas |
| UI-04 | [x] | **A** Bilah bawah HP |
| UI-05 | [ ] | **B** Drawer jadi menu sekunder |
| UI-06 | [ ] | **C** Tab segmented tablet |
| UI-07 | [ ] | Sidebar tetap desktop |
| UI-08 | [ ] | Dashboard grid 12 kolom |
| UI-09 | [ ] | Desktop Pompa & Riwayat |
| UI-10 | [ ] | Pemeriksaan akhir semua ukuran + semua pop-up |
