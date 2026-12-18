# ✅ Checkpoint Rombak UI — Des 2026

Rancangan: [RANCANGAN-UI.md](RANCANGAN-UI.md) · Riwayat detail: [LOG-UI.md](LOG-UI.md)

## 📜 Aturan kerja
1. **Tanya dulu.** Perubahan di luar daftar ini wajib izin user. Untuk UI-00..UI-10 user memberi izin borongan ("kerjakan semua gas", 18 Des 2026).
2. **Tidak ada push.** Semua commit lokal di branch `rafa/ui` (dibuat dari `origin/main` dd6d1fe). Tidak ada `git push`, deploy, atau PR kecuali diminta. **UI-00..UI-10 sudah di-push langsung ke `main` atas permintaan user ("gas langsung push main", 18 Des 2026).**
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
| UI-05 | [x] | **B** Drawer jadi menu sekunder |
| UI-06 | [x] | **C** Tab segmented tablet |
| UI-07 | [x] | Sidebar tetap desktop |
| UI-08 | [x] | Dashboard grid 12 kolom |
| UI-09 | [x] | Desktop Pompa & Riwayat |
| UI-10 | [x] | Pemeriksaan akhir semua ukuran + semua pop-up |

## 🔍 Hasil pemeriksaan akhir (UI-10)
| Cek | Hasil |
|-----|-------|
| `npm run lint` | 0 error (6 peringatan lama `<img>`) |
| `npm test` | lulus, 0 gagal |
| `npm run build` | berhasil |
| Backend tidak tersentuh | `git diff origin/main -- src/app/api src/lib database arduino` kosong |
| 375px | bilah bawah, drawer, pindah halaman, tidak ada scroll ke samping |
| 768px | tab segmented menempel saat scroll, bilah bawah tersembunyi |
| 1024 / 1280 / 1440px | sidebar tetap, grid 12 kolom, Pompa + ringkasan, Riwayat + status DB |
| Pop-up offline | tetap muncul saat membuka Pompa dengan alat offline |
| Pop-up login | terbuka dari drawer (HP) dan header/sidebar (desktop) |

**Belum bisa dicek di sini:** banner mode manual, pop-up "pindah halaman saat manual", dan pop-up "pengaturan belum disimpan". Semuanya butuh login admin dan alat online. Logikanya tidak diubah karena pindah halaman tetap lewat `handleSelectTab`, tetapi tetap perlu dicoba manual.

**Catatan lama (bukan dari rombak ini):** pop-up offline tidak tertutup dengan tombol Escape.

---

## 🧩 Tahap 3 — Layout server + warna & font lokal (19 Des 2026)

Branch lokal **`rafa/ui-v3`** dari `origin/main` (83b8f93: layout v1 + gaya rekan dengan palet #004029/#F6B800/#932520 dan font Plus Jakarta Sans).
Permintaan user: suka warna & font versi lokal (v2), tapi suka layout & bentuk versi server. **Sudah di-push ke `main` 19 Des 2026 atas permintaan user.**

| CP | Status | Isi |
|----|--------|-----|
| V3-01 | [x] | Layout & bentuk server dipertahankan; warna diganti ke palet lokal (hijau hutan, hijau daun, amber peringatan, rose bahaya, latar canvas polos); font kembali ke Geist / Geist Mono; grafik kembali ke warna lokal |

Cek: lint 0 error, test lulus, build berhasil, backend tidak berubah; dilihat 375px & 1440px.
Branch `rafa/ui-v2` (gaya referensi penuh) tetap ada dan tidak diubah.
