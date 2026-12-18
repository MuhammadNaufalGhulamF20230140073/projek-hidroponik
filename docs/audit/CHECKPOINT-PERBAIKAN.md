# ✅ Checkpoint Perbaikan — Audit 18 Des 2026

Daftar semua temuan audit. Centang `[x]` hanya setelah perbaikan selesai, sudah dicek, dan sudah jadi commit lokal.
Riwayat detail tiap perubahan ada di [LOG-PERUBAHAN.md](LOG-PERUBAHAN.md).

## 📜 Aturan kerja

1. **Tanya dulu.** Claude wajib menjelaskan apa yang akan diubah dan menunggu izin sebelum mengubah file apa pun. Izin untuk satu perbaikan tidak berlaku untuk perbaikan lain.
2. **Tidak ada push.** Semua perubahan tetap di branch lokal `rafa/dev`. Tidak ada `git push`, deploy, atau PR kecuali diminta langsung.
3. **Satu perbaikan = satu checkpoint.** Setiap perbaikan dijadikan satu commit lokal (setelah diizinkan), lalu dicatat di LOG-PERUBAHAN.md dan dicentang di sini.
4. **Bisa dibatalkan.** Setiap checkpoint bisa dikembalikan dengan `git revert <hash>`.

Status: `[ ]` belum · `[~]` sedang dikerjakan · `[x]` selesai · `[-]` diputuskan tidak dikerjakan

Bagian: **FE** = Frontend · **BE** = Backend (API/database) · **FW** = Firmware ESP32

---

## 🔴 Wajib diperbaiki

| # | Status | Bagian | Temuan | Lokasi | Commit |
|---|--------|--------|--------|--------|--------|
| 1 | [x] | FW | Password WiFi asli ada di repo GitHub publik; `secrets.h` belum masuk `.gitignore` | `arduino/esp32_hidroponik.ino:27-28` (+ salinannya) | CP-01 |
| 1a | [ ] | — | **Tugas manual user:** ganti password WiFi di router | — | — |
| 2 | [x] | BE | Siapa saja bisa mengendalikan pompa (`POST /api/control` tanpa login) | `src/app/api/control/route.ts:24` | CP-06, CP-07 (wajib isi `ADMIN_PASSWORD` & `AUTH_SECRET` di Vercel sebelum deploy) |
| 3 | [x] | BE+FW | Siapa saja bisa mengirim data sensor palsu (`POST /api/sensor` tanpa kunci alat) | `src/app/api/sensor/route.ts:81` | CP-08, CP-09 (ikuti urutan deploy di LOG; ubah `DEVICE_KEY_REQUIRED=true` setelah firmware baru jalan) |
| 4 | [x] | FW+FE | Pompa manual bisa menyala terus tanpa batas waktu; tombol OFF ikut terkunci saat alat offline | `esp32_hidroponik.ino:243-250`, `src/app/page.tsx:367` | CP-02, CP-03 (firmware perlu diuji di alat) |
| 5 | [x] | BE | Pengaturan kembali ke default tanpa peringatan saat DB gangguan (fallback ke `mockDB`) | `src/lib/db/queries.ts:291-300` | CP-05 |
| 6 | [x] | FE(+BE) | Input belum punya batas wajar (PPM negatif/raksasa, cooldown 0) | `src/components/control/PumpControlPanel.tsx:156-169` | CP-04 (FE saja; validasi BE masih ikut #2) |

## 🟡 Sebaiknya diperbaiki

| # | Status | Bagian | Temuan | Lokasi | Commit |
|---|--------|--------|--------|--------|--------|
| 7 | [x] | BE | Klik OFF/simpan bisa tertimpa karena semua kolom ditulis ulang | `src/lib/db/queries.ts:316-342` | CP-10 (belum dicoba di DB asli) |
| 8 | [x] | BE | Pindah Manual → Auto dihitung 1 siklus dan bisa mengunci cooldown | `src/app/api/sensor/route.ts:136-138` | CP-11 (belum dicoba di alat asli) |
| 9 | [x] | BE | Tabel `sensor_logs` terus membesar (~21.600 baris/hari) | `src/lib/db/queries.ts` | CP-12 (simpan 30 hari; ekspor data lama sebelum deploy jika perlu; SQL belum dicoba di DB asli) |
| 10 | [x] | BE | Koneksi DB bocor (`new Pool()` di setiap query) | `src/lib/db/queries.ts:23` | CP-13 (belum dicoba di DB asli) |
| 11 | [x] | FE | Dashboard menampilkan angka palsu (630,5 PPM, log "18 Nov") | `src/app/page.tsx:152-182, 410-426` | CP-14 |
| 12 | [x] | FE | Polling boros: 3 request tiap 2–3,5 detik dan tetap jalan saat tab tidak dilihat | `src/app/page.tsx:189-193, 300-307` | CP-16 |
| 13 | [x] | FW | ESP32 tidak memeriksa sertifikat HTTPS (`setInsecure`) | `esp32_hidroponik.ino:118` | CP-17 (firmware perlu Verify & upload, cek `[HTTP] Sukses (200)` di Serial Monitor) |
| 14 | [x] | BE | Detail error mentah dikirim ke browser; `/api/init-db` terbuka untuk publik | `src/app/api/*`, `src/lib/db/queries.ts:105` | CP-06 (`/api/control`, `/api/init-db` khusus admin) + CP-08 (`/api/sensor`, `/api/history`) + CP-18 (daftar nama env var dihapus dari respons `initDatabase`) |
| 15 | [x] | BE | Logika cooldown/siklus belum punya test | `src/app/api/sensor/route.ts` | CP-19 (`npm test`; 1 temuan baru dicatat di bawah) |
| 15a | [x] | BE | **Temuan baru dari test:** "dosing selesai" tanpa "dosing mulai" → ESP32 menerima `in_cooldown: true` dengan sisa 0 detik | `src/lib/cooldown.ts` (`planCooldownOnReport`) | CP-20 |

## 🟢 Nice to have (merapikan)

| # | Status | Bagian | Temuan | Lokasi | Commit |
|---|--------|--------|--------|--------|--------|
| 16 | [x] | FW/BE | File `.ino` duplikat (identik), `schema.sql` tidak sesuai skema terbaru, import tidak dipakai | `arduino/`, `database/schema.sql` | CP-01 (duplikat dihapus) + CP-21 (schema.sql, 12 import) |
| 17 | [x] | BE | Lint gagal (26 error `no-explicit-any`) | `src/lib/db/*` | CP-22 (`no-explicit-any` di `src` = 0; sisa 3 error lint `react-hooks/set-state-in-effect` di luar audit) |

---

## 🔁 Audit ulang — 18 Des 2026 (setelah CP-23)

Hasil pengecekan: `tsc`, `next build`, `npm test` (16/16) lolos; `npm audit --omit=dev` 0 celah; lint `src` 0 error (7 peringatan).

| # | Status | Bagian | Temuan | Lokasi | Commit |
|---|--------|--------|--------|--------|--------|
| R1 | [x] | FW | 🔴 Balasan server error (401/429/500) dibaca sebagai "web OFF" → kunci pengaman manual terbuka, pompa bisa menyala lagi sendiri setelah dimatikan pengaman 10 menit | `esp32_hidroponik.ino:246-357` | CP-25 (firmware perlu Verify & upload, uji di alat) |
| R2 | [x] | FW | 🔴 Tanda "dosing mulai/selesai" dihapus sebelum kiriman pasti sukses → siklus tidak terhitung, pompa bisa langsung dosing lagi | `esp32_hidroponik.ino:231-232` | CP-26 (firmware perlu Verify & upload, uji di alat) |
| R3 | [x] | BE | 🟡 Tanpa header anti-clickjacking (`X-Frame-Options` / CSP `frame-ancestors`); `X-Powered-By` terkirim | `next.config.ts` | CP-27 (dicek lewat hasil build, belum di server berjalan) |
| R4 | [x] | BE+FE | 🟡 Error baca database disembunyikan → web menampilkan "alat offline" & riwayat kosong | `src/lib/db/queries.ts:236, 259`  | CP-28 (belum dicoba dengan error database asli) |
| R5 | [x] | BE | 🟡 Fallback `@vercel/postgres` → Neon Pool bisa menyimpan data dobel | `src/lib/db/queries.ts:18-25` | CP-29 (wajib Node.js 22+ di Vercel; belum dicoba di DB asli) |
| R6 | [x] | BE | 🟡 Satu laporan sensor memicu ±8 query (tiap update membaca ulang pengaturan) | `src/lib/db/queries.ts`, `src/app/api/sensor/route.ts` | CP-30 (kini 2–3 query; belum dicoba di DB asli) |
| R7 | [x] | BE | 🟡 Kunci sesi memakai password admin bila `AUTH_SECRET` kosong; logout tidak membatalkan token (12 jam) | `src/lib/security/auth.ts:23-25` | CP-31 (`AUTH_SECRET` wajib di Vercel; ganti password = semua sesi keluar; logout per-token tetap hanya hapus cookie) |
| R8 | [x] | BE | 🟡 `handleRouteError` ikut menangkap error internal Next (`NEXT_PRERENDER_INTERRUPTED` di log build) | `src/lib/security/http.ts:25` | CP-32 |
| R9 | [x] | FE | 🟢 Kode tidak terpakai: `DashboardHeader`, `TDSMetricCard`, `VoltageCard`, `ui/Button`, `lib/utils/hydroCalc.ts`, `lib/utils/error.ts`, 3 tipe, 5 svg template, prop `targetTabName` | `src/`, `public/` | CP-33 (README masih menyebut file lama; prop `onDiscardAndLeave` belum dihapus) |
| R10 | [x] | — | 🟢 `npm run lint` gagal (511 error) karena folder `.preview-v2/` tidak diabaikan ESLint | `eslint.config.mjs` | CP-34 (`npm run lint` 0 error) |

Catatan kecil (belum dijadikan temuan): `lang="en"` padahal konten bahasa Indonesia; `maximumScale: 1` membuat halaman tidak bisa di-zoom di HP.

---

## 🔁 Audit ulang ke-2 — 18 Des 2026 (setelah CP-34, sebelum uji alat lokal)

Hasil pengecekan: `tsc` 0 error, `npm run lint` 0 error (6 peringatan), `npm test` 16/16, `next build` lolos, `npm audit --omit=dev` 0 celah. Simulasi alat ke server uji lokal (port 3107, mockDB): login admin → manual ON → pindah Auto → dosing mulai/selesai → cooldown 60 menit; semuanya benar dan mockDB terbagi antar-route.

| # | Status | Bagian | Temuan | Lokasi | Commit |
|---|--------|--------|--------|--------|--------|
| R11 | [x] | FW | 🔴 Sensor TDS terlepas / belum dicelup (0 V) terbaca ±68,5 PPM (< batas min) → mode Auto langsung dosing 5 menit | `esp32_hidroponik.ino:185-197, 514` | CP-36 (firmware belum di-compile; perlu Verify & upload, uji angkat probe di alat) |
| R12 | [x] | FW+BE | 🔴 ESP32 menyala ulang di tengah cooldown → bisa mulai dosing sebelum balasan server pertama; saat dosing firmware tidak cek cooldown dan server tidak mengunci selama pompa menyala → cooldown terlewati | `esp32_hidroponik.ino:483-503`, `src/lib/cooldown.ts` | CP-37 (usulan A, hanya firmware; belum di-compile; uji cabut-colok listrik di alat) |
| R13 | [x] | FW | 🟡 Firmware tidak bisa ke web lokal: URL tertanam ke Vercel + HTTPS (`WiFiClientSecure`); `DEVICE_API_KEY` di `secrets.h` beda dengan `.env.local` → server lokal menjawab 401 | `esp32_hidroponik.ino:35, 208-212`, `secrets.h`, `.env.local` | CP-38 (saklar `SERVER_URL_LOKAL`; secrets.h & .env.local disesuaikan di lokal; belum di-compile) |
| R14 | [ ] | — | 🟡 Vercel production masih kode `main` (35 commit di belakang `rafa/dev`) → uji firmware baru ke Vercel = menguji server lama | `main` vs `rafa/dev` | |
| R15 | [ ] | BE | 🟢 Batas login admin (5×/15 menit per IP) ikut menghitung login yang **berhasil** → admin yang login berkali-kali / dari beberapa perangkat bisa terkunci 15 menit (ditemukan saat uji alat: login ke-6 → 429) | `src/app/api/auth/login/route.ts:26` | |
| R16 | [ ] | BE | 🟢 Mode simulasi lokal (mockDB): `saved_id` selalu 101 setelah 100 log (id = jumlah log + 1); hanya di server lokal tanpa database | `src/lib/db/queries.ts:152-161` | |

Catatan kecil (belum dijadikan temuan): saat server lokal baru menyala, dashboard ±15 detik menampilkan "ALAT TERHUBUNG" dengan data contoh 630,5 (seed mockDB); data lokal hilang saat server mati / file diubah (`next dev`); pindah Auto → Manual saat dosing membuat siklus itu tidak terhitung; firmware mengirim `teganganRaw` berisi nilai rata-rata sedangkan `ppmRaw` dari satu bacaan; `npm audit` lengkap: 8 celah di paket pengembangan `@typescript-eslint` (tidak ikut ke server).

### 🔌 Uji alat lokal — 18 Des 2026 (CP-39)

ESP32 asli (COM3) + server lokal `next` port 3000 (mockDB), lewat hotspot HP 2,4 GHz. Firmware `cae3bb3` (mode uji lokal) di-compile & upload dengan arduino-cli bawaan Arduino IDE (core esp32 3.3.4); varian Vercel/HTTPS juga lolos compile.

| Status | Uji | Hasil |
|--------|-----|-------|
| [x] | Compile & upload firmware | 73% flash (lokal), 80% (HTTPS); hash terverifikasi |
| [x] | WiFi + kirim ke server, kunci alat | Terhubung; semua balasan 200 |
| [x] | R11 sensor tidak terbaca | ADC 0 → 68,5 PPM, pompa OFF, "Dosing Ditahan" |
| [x] | R12 sinkron setelah menyala | `[SINKRON]` muncul setelah balasan 200 pertama |
| [x] | Mode Manual ↔ Auto dari web | Diikuti ESP32 ±2–4 detik |
| [x] | Relay manual ON/OFF | Pin 23 HIGH/LOW ±2 detik setelah tombol web; dikonfirmasi user di alat |
| [x] | Pengaman 30 detik tanpa balasan | Hotspot dimatikan → pompa OFF tepat ±30 detik setelah balasan 200 terakhir |
| [x] | Kunci pengaman manual | Setelah tersambung lagi, web masih ON tetapi pompa tetap OFF; OFF→ON dari web membuka kunci |
| [ ] | Dosing Auto dengan sensor TDS | Dilewati (sudah diuji user di mitra dengan server; selisih ±50 PPM dengan alat ukur mitra — calon kalibrasi offset) |
| [ ] | Pengaman manual 10 menit | Dilewati |

Status setelah uji: pompa OFF; `secrets.h` masih mode uji lokal + WiFi hotspot uji — sebelum dipasang di mitra, isi WiFi mitra dan hapus `SERVER_URL_LOKAL`, lalu upload ulang.

---

## ➕ Permintaan tambahan (di luar audit)

| Status | Permintaan | Commit |
|--------|------------|--------|
| [x] | Nama mitra di kiri atas (dan sidebar, footer, judul tab) jadi "Bagasi Hidroponik" | CP-15 |
| [x] | 3 error lint `react-hooks/set-state-in-effect` (DeviceOfflineModal, PumpControlPanel) — lint `src` kini 0 error | CP-23 |
| [ ] | README usang (path firmware, `/api/init-db` kini POST khusus admin, env var baru, `npm test`) — sengaja belum dikerjakan | |

---

## 📌 Catatan

- Perbaikan keamanan lama (login admin, kunci alat, validasi, pompa manual mati otomatis 5 menit) ada di commit `f9a355f`, branch `backup/rafa-dev-sebelum-reset`. Commit itu belum diaudit dan bisa dipakai sebagai bahan untuk nomor 2, 3, 4, 6, 10, 14, dan 17.
- ⚠️ Repo GitHub ini **publik**. Jangan push file ini sebelum nomor 1–3 selesai, karena isinya menjelaskan celah yang masih terbuka.
