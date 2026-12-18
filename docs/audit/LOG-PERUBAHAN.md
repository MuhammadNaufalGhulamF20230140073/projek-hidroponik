# 📝 Log Perubahan (Checkpoint)

Catatan setiap perubahan yang dibuat Claude di proyek ini, dari yang terbaru di atas.
Setiap entri = satu commit lokal di `rafa/dev` yang **belum di-push**.

Cara membatalkan satu checkpoint: `git revert <hash>`
Cara melihat isi satu checkpoint: `git show <hash>`

---

## Template entri

```
### CP-XX · <judul singkat>  —  <tanggal>
- Temuan     : #<nomor> di CHECKPOINT-PERBAIKAN.md
- Izin dari  : user, "<kutipan singkat persetujuan>"
- File diubah: <daftar file>
- Apa yang berubah: <1–3 kalimat sederhana>
- Cara dicek : <lint / build / dicoba di browser / dicoba di alat>
- Commit     : <hash> (lokal, belum push)
- Status push: belum
```

---

### CP-39 · Pencatatan uji alat lokal + temuan R15, R16  —  18 Des 2026
- Temuan     : R15, R16 (baru, dari uji alat); hasil uji di bagian "🔌 Uji alat lokal" CHECKPOINT
- Izin dari  : user, "Ya, gas uji relay manual" → "Siap, mulai" → "Ya, catat"
- File diubah: `docs/audit/CHECKPOINT-PERBAIKAN.md`, `docs/audit/LOG-PERUBAHAN.md`
- Apa yang berubah: Hasil uji di alat ESP32 asli dicatat (koneksi, R11, R12, relay manual, pengaman 30 detik, kunci pengaman: semua lulus; uji TDS/dosing dan 10 menit dilewati). Dua temuan kecil baru: R15 batas login menghitung login sukses, R16 `saved_id` mockDB tetap 101. Tidak ada kode aplikasi yang diubah.
- Cara dicek : Serial Monitor COM3 dibaca langsung (skrip PowerShell), perintah web lewat `/api/control` sebagai admin uji; user mengonfirmasi pompa mati saat hotspot dimatikan.
- Di luar git: `secrets.h` WiFi diganti ke hotspot uji dan `SERVER_URL_LOKAL` → IP laptop di hotspot (10.125.143.198).
- Commit     : commit "docs(audit): CP-39 ..." (lokal)
- Status push: belum

---

### CP-38 · Firmware: saklar uji lokal (HTTP ke laptop)  —  18 Des 2026
- Temuan     : R13 (audit ulang ke-2)
- Izin dari  : user, "Ya, usulkan R13" → "Ya, kerjakan R13" → "Ya, commit lokal"
- File diubah: `arduino/esp32_hidroponik/esp32_hidroponik.ino`, `arduino/esp32_hidroponik/secrets.example.h`
- Di luar git (file lokal user): `secrets.h` ditambah `#define SERVER_URL_LOKAL "http://192.168.100.197:3000/api/sensor"`; `DEVICE_API_KEY` di `.env.local` disamakan dengan `secrets.h` (kunci uji lama tertimpa).
- Apa yang berubah: Jika `SERVER_URL_LOKAL` didefinisikan di `secrets.h`, firmware mengirim lewat HTTP biasa (`WiFiClient`) ke alamat itu dan menampilkan peringatan `[MODE UJI LOKAL]` di Serial; jika tidak, tetap ke Vercel lewat HTTPS + cek sertifikat. Pesan bantuan saat kiriman lokal gagal. Contoh baris di `secrets.example.h`.
- Cara dicek : Server uji lokal (`next start` port 3107): kunci `secrets.h` → 200 lewat localhost dan IP LAN 192.168.100.197; kunci salah → 401. Firmware **belum di-compile**.
- Cara uji alat: `npm run dev` (melayani 0.0.0.0:3000; izinkan Windows Firewall untuk jaringan Private) → Verify & upload firmware → Serial harus menampilkan `[MODE UJI LOKAL]` dan `[HTTP] Sukses (200)`; dashboard di `http://localhost:3000`. IP laptop bisa berubah (cek `ipconfig`).
- Wajib setelah uji: hapus/komentari `SERVER_URL_LOKAL` di `secrets.h` lalu upload ulang, agar alat kembali ke Vercel (HTTPS).
- Commit     : commit "feat(firmware): CP-38 ..." (lokal)
- Status push: belum

---

### CP-37 · Firmware: dosing menunggu data server setelah menyala ulang  —  18 Des 2026
- Temuan     : R12 (audit ulang ke-2)
- Izin dari  : user, "Ya, usulkan R12" → "ok ususlan A" → "Ya, commit lokal"
- File diubah: `arduino/esp32_hidroponik/esp32_hidroponik.ino`
- Apa yang berubah: Tanda baru `sudahSinkron` (true setelah balasan 200 pertama sejak menyala). Dosing otomatis baru boleh mulai setelah sinkron; jika server tak terjangkau, dosing offline diizinkan setelah ESP32 menyala selama `cooldownMinutes` (bawaan 60 menit). Pesan baru di Serial Monitor. Server, mode manual, dan cooldown tidak berubah (usulan B — server ikut menolak dosing saat jatah habis — tidak dipilih).
- Cara dicek : **Belum di-compile**; diff dibaca ulang. User perlu Verify & upload, lalu uji di alat (mode Auto, PPM < min): (1) picu 1 siklus sampai cooldown, cabut-colok listrik ESP32 → Serial "Menunggu data server" lalu "[SINKRON]" + status Cooldown, pompa tetap mati; (2) router mati + restart ESP32 → pompa tetap mati sampai 60 menit.
- Batasan   : restart tepat saat dosing → siklus itu tidak terhitung di server, sehingga 1 dosing lagi bisa terjadi (masih dalam aturan jatah). Jeda offline memakai nilai bawaan 60 menit, bukan nilai web.
- Commit     : commit "fix(firmware): CP-37 ..." (lokal)
- Status push: belum

---

### CP-36 · Firmware: dosing ditahan saat sensor tidak terbaca  —  18 Des 2026
- Temuan     : R11 (audit ulang ke-2)
- Izin dari  : user, "Ya, usulkan R11" → "Ya, kerjakan R11" → "Ya, commit lokal"
- File diubah: `arduino/esp32_hidroponik/esp32_hidroponik.ino`
- Apa yang berubah: Rata-rata ADC < 40 (≈0,03 V) dianggap "sensor tidak terbaca". Dosing otomatis baru boleh mulai setelah sensor terbaca terus-menerus 10 detik (sejak ESP32 menyala / sensor tersambung lagi). Jika sensor hilang saat dosing, pompa dimatikan dan dosing dilaporkan selesai (masuk cooldown). Pesan baru di Serial Monitor. Mode manual, kalibrasi, dan cooldown tidak berubah.
- Cara dicek : **Belum di-compile** (arduino-cli / kompiler C++ tidak ada); diff dibaca ulang. User perlu Verify & upload, lalu uji di alat (mode Auto): (1) angkat probe → pompa tetap mati, Serial "Tidak terbaca"; (2) celup lagi → "Sensor terbaca", ±10 detik kemudian "Siap Siklus Baru"; (3) angkat probe saat dosing → pompa langsung mati lalu cooldown.
- Batasan   : kabel sinyal dicabut total bisa membuat pin mengambang (angka acak) dan tidak selalu tertangkap; saran resistor 100 kΩ pin 34 → GND.
- Commit     : commit "fix(firmware): CP-36 ..." (lokal)
- Status push: belum

---

### CP-35 · Pencatatan audit ulang ke-2 (R11–R14)  —  18 Des 2026
- Temuan     : R11–R14 (bagian "🔁 Audit ulang ke-2" di CHECKPOINT-PERBAIKAN.md)
- Izin dari  : user, "Ya, catat dulu"
- File diubah: `docs/audit/CHECKPOINT-PERBAIKAN.md`, `docs/audit/LOG-PERUBAHAN.md`
- Apa yang berubah: Audit ulang read-only sebelum uji alat lokal (4 temuan, 2 penting di firmware). Tidak ada kode aplikasi yang diubah.
- Cara dicek : `tsc` 0 error; `npm run lint` 0 error (6 peringatan); `npm test` 16/16; `next build` lolos; `npm audit --omit=dev` 0 celah. Simulasi ESP32 (curl) ke server uji lokal port 3107: alur manual/auto/cooldown benar; kunci dari `secrets.h` ditolak 401.
- Commit     : commit "docs(audit): CP-35 ..." (lokal)
- Status push: belum

---

### CP-34 · ESLint mengabaikan folder .preview-v2  —  18 Des 2026
- Temuan     : R10 (audit ulang)
- Izin dari  : user, "Ya, kerjakan R10" → "Ya, commit lokal"
- File diubah: `eslint.config.mjs`
- Apa yang berubah: `".preview-v2/**"` ditambahkan ke daftar abaikan ESLint. Folder itu milik sesi lain (sudah diabaikan git lewat `.git/info/exclude`) dan tidak disentuh.
- Cara dicek : `npm run lint` selesai dengan 0 error, 6 peringatan (dulu gagal, 511 error).
- Commit     : commit "chore(lint): CP-34 ..." (lokal)
- Status push: belum

---

### CP-33 · Hapus kode dan file yang tidak dipakai  —  18 Des 2026
- Temuan     : R9 (audit ulang)
- Izin dari  : user, "Ya, kerjakan R9" → "Ya, commit lokal"
- File diubah:
  - Dihapus: `src/components/dashboard/DashboardHeader.tsx`, `TDSMetricCard.tsx`, `VoltageCard.tsx`, `src/components/ui/Button.tsx`, `src/lib/utils/hydroCalc.ts`, `src/lib/utils/error.ts`, `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`
  - Diubah: `src/lib/types/hidroponik.ts` (tipe `DashboardData`, `SolutionStatus`, `CalibrationParams` dihapus), `src/components/control/UnsavedChangesModal.tsx` + `src/app/page.tsx` (prop `targetTabName` dihapus)
- Apa yang berubah: Hanya kode yang tidak di-import / tidak dipakai di mana pun yang dihapus. Tampilan dan perilaku web tidak berubah. `Badge.tsx` dan `Card.tsx` tetap (masih dipakai).
- Cara dicek : pencarian ulang di `src`, `tests`, `arduino`, `next.config.ts` (tidak ada pemakai); `tsc` bersih; lint `src` 0 error (peringatan 7 → 6); `npm test` 16 lulus; `next build` lolos.
- Catatan     : README masih menyebut file yang dihapus (README usang, sengaja belum dirapikan). Prop `onDiscardAndLeave` di `UnsavedChangesModal` juga tidak dipakai di dalam pop-up, belum dihapus (di luar usulan).
- Commit     : commit "chore: CP-33 ..." (lokal)
- Status push: belum

---

### CP-32 · handleRouteError meneruskan error internal Next.js  —  18 Des 2026
- Temuan     : R8 (audit ulang)
- Izin dari  : user, "Ya, kerjakan R8" → "Ya, commit lokal"
- File diubah: `src/lib/security/http.ts`
- Apa yang berubah: `handleRouteError` memanggil `unstable_rethrow(error)` (dari `next/navigation`, sesuai dokumentasi Next 16) sebelum memproses error. Error milik Next.js (mis. sinyal "jalankan saat ada request") diteruskan ke Next; error aplikasi tetap dicatat dan dijawab 500.
- Cara dicek : `tsc` bersih; lint `src` 0 error; `npm test` 16 lulus; `next build` lolos tanpa log error palsu `[GET /api/history] ... bail out of prerendering`; route API tetap dinamis (ƒ), `/` tetap statis. `unstable_rethrow(new Error(...))` tidak meneruskan error aplikasi.
- Commit     : commit "fix(api): CP-32 ..." (lokal)
- Status push: belum

---

### CP-31 · Sesi admin: AUTH_SECRET wajib, ganti password = sesi lama batal  —  18 Des 2026
- Temuan     : R7 (audit ulang)
- Izin dari  : user, "Ya, kerjakan R7" → "Ya, commit lokal"
- File diubah: `src/lib/security/auth.ts`, `src/app/api/auth/login/route.ts`
- Apa yang berubah: Di production, kunci tanda tangan cookie sesi hanya dari `AUTH_SECRET` (dulu memakai password admin bila kosong). Tanpa `AUTH_SECRET`, login dan kontrol menjawab 503 "Kunci sesi belum dikonfigurasi di server (AUTH_SECRET)". Sidik (hash) `ADMIN_PASSWORD` ikut masuk kunci, jadi mengganti password membatalkan semua sesi lama. Di komputer lokal password tetap boleh jadi cadangan. Tombol Keluar tetap hanya menghapus cookie di browser itu (pembatalan per-token butuh tabel sesi — sengaja tidak dibuat).
- Cara dicek : `tsc` bersih; lint `src` 0 error; `next build` lolos; `npm test` 16 lulus. Skrip uji 6 skenario: production tanpa AUTH_SECRET → 503; production lengkap → sesi sah; password diganti → sesi lama 401; cookie bentuk lama → ditolak; lokal tanpa AUTH_SECRET → bisa login; lokal tanpa password → terbuka.
- Dampak deploy: `AUTH_SECRET` wajib diisi di Vercel sebelum deploy; admin yang sedang login perlu masuk ulang sekali.
- Commit     : commit "fix(security): CP-31 ..." (lokal)
- Status push: belum

---

### CP-30 · Laporan sensor: satu simpanan cooldown, tanpa baca ulang  —  18 Des 2026
- Temuan     : R6 (audit ulang)
- Izin dari  : user, "Ya, kerjakan R6" → "Ya, commit lokal"
- File diubah: `src/app/api/sensor/route.ts`, `src/lib/db/queries.ts`
- Apa yang berubah: Perubahan cooldown dari satu laporan ESP32 digabung jadi satu simpanan (nilai akhir tiap kolom sama dengan menyimpan berurutan). `updatePumpControl` boleh menerima pengaturan yang baru dibaca sehingga tidak membaca database lagi; pemanggil lain tidak berubah. Logika `cooldown.ts` tidak berubah.
- Cara dicek : `tsc` bersih; lint `src` 0 error; `next build` lolos; `npm test` 16 lulus. Uji route dengan driver Neon palsu: laporan biasa 2 query (+1 pembersihan per jam), dosing selesai 3 query dengan SET hanya `cycle_count` & `last_dosing_at`, balasan ke ESP32 siklus 1 + cooldown. Dulu hingga ±8 query. Belum dicoba di database asli.
- Commit     : commit "perf(db): CP-30 ..." (lokal)
- Status push: belum

---

### CP-29 · Database hanya lewat driver Neon (tanpa query diulang)  —  18 Des 2026
- Temuan     : R5 (audit ulang)
- Izin dari  : user, "Ya, kerjakan R5" → "Ya, commit lokal"
- File diubah: `src/lib/db/queries.ts`, `src/lib/db/client.ts`, `package.json`, `package-lock.json`
- Apa yang berubah: Semua query memakai satu Pool driver Neon (`@neondatabase/serverless`). Dulu query dicoba lewat `@vercel/postgres` lalu diulang lewat Neon bila gagal, sehingga data yang sebenarnya sudah tersimpan bisa tersimpan dua kali. Paket `@vercel/postgres` dicopot. Jika server tidak punya WebSocket bawaan (Node.js < 22), koneksi gagal dengan pesan jelas.
- Cara dicek : `tsc` bersih; lint `src` 0 error; `next build` lolos; `npm test` 16 lulus; `npm audit --omit=dev` 0 celah. Uji driver Neon palsu: simpan log gagal = 1 query lalu error (tidak diulang); simpan log sukses = 1 insert + pembersihan. Belum dicoba di database Neon asli.
- Wajib sebelum deploy: pastikan **Vercel → Settings → Node.js Version = 22.x atau lebih baru** (tidak bisa dicek dari sini).
- Catatan     : `npm audit` lengkap menemukan 8 celah (7 sedang, 1 kritis) di paket pengembangan `@typescript-eslint` (bukan dari perubahan ini, tidak ikut ke server). Belum dicatat sebagai temuan.
- Commit     : commit "fix(db): CP-29 ..." (lokal)
- Status push: belum

---

### CP-28 · Database error tampil sebagai "server bermasalah", bukan "alat offline"  —  18 Des 2026
- Temuan     : R4 (audit ulang)
- Izin dari  : user, "Ya, kerjakan R4" → "Ya, commit lokal"
- File diubah: `src/lib/db/queries.ts`, `src/app/api/sensor/route.ts`, `src/app/page.tsx`, `src/components/Sidebar.tsx`, `src/components/control/PumpControlPanel.tsx`
- Apa yang berubah:
  - Backend: `getLatestSensorLog` dan `getSensorLogs` tidak lagi menyembunyikan error database (dulu dianggap "belum ada data"); `/api/sensor` dan `/api/history` membalas 500 dengan pesan umum. `GET /api/sensor` membaca pengaturan pompa lebih dulu agar tabel dibuat sendiri di database yang masih kosong.
  - Frontend: jika `/api/sensor` gagal, header menampilkan "SERVER BERMASALAH" (kuning, klik = coba lagi), muncul banner dengan tombol Coba Lagi, dan pop-up / banner "alat offline, periksa alat fisik" serta tulisan "Alat Terputus" di sidebar tidak ditampilkan. Kontrol pompa tetap terkunci. Angka dan riwayat terakhir tetap tampil.
- Cara dicek : `tsc` bersih; lint `src` 0 error; `next build` lolos; `npm test` 16 lulus. Di browser (server uji `next start` port 3107, mode simulasi, balasan 500 palsu untuk `/api/sensor` & `/api/history`): banner + "Server Bermasalah" muncul, tab Pengaturan Pompa tanpa pop-up/banner offline, angka terakhir tetap; setelah server normal banner hilang. Belum dicoba dengan error database asli.
- Commit     : commit "fix(ui): CP-28 ..." (lokal)
- Status push: belum

---

### CP-27 · Header anti-clickjacking dan tanpa X-Powered-By  —  18 Des 2026
- Temuan     : R3 (audit ulang)
- Izin dari  : user, "Ya, kerjakan R3" → "Ya, commit lokal"
- File diubah: `next.config.ts`
- Apa yang berubah: Semua halaman dan API mengirim `X-Frame-Options: DENY` dan `Content-Security-Policy: frame-ancestors 'none'`, sehingga web tidak bisa ditampilkan di `<iframe>` situs lain (admin tidak bisa ditipu menekan tombol pompa). Header `X-Powered-By: Next.js` dimatikan.
- Cara dicek : `tsc` bersih; lint `next.config.ts` bersih; `next build` lolos, route tetap sama; `.next/routes-manifest.json` berisi aturan header untuk `/:path*` dan `poweredByHeader: false`. Belum dicek di server yang berjalan (port 3000 dipakai dev server sesi lain). Setelah deploy bisa dicek dengan `curl -I https://projek-hidroponik-capstone2.vercel.app/`.
- Commit     : commit "fix(security): CP-27 ..." (lokal)
- Status push: belum

---

### CP-26 · Firmware: tanda dosing dihapus setelah balasan 200  —  18 Des 2026
- Temuan     : R2 (audit ulang)
- Izin dari  : user, "Ya, kerjakan R2" → "Ya, commit lokal"
- File diubah: `arduino/esp32_hidroponik/esp32_hidroponik.ino`
- Apa yang berubah: Tanda "dosing mulai" dan "dosing selesai" tidak lagi dihapus sebelum kiriman, tetapi setelah server membalas HTTP 200. Kiriman yang gagal membuat laporan ikut terkirim lagi, sehingga siklus tetap terhitung dan pompa tidak langsung dosing lagi. Jika balasan hilang padahal server sudah menyimpan, siklus bisa terhitung 2x (pompa terkunci lebih lama, arah aman).
- Cara dicek : **Belum di-compile** (arduino-cli tidak ada). Logika server dicek dengan skrip `planCooldownOnReport`: "mulai"+"selesai" terkirim bersamaan → 1 siklus, terkunci 3600 detik; "selesai" dobel → 2 siklus, tetap terkunci. User perlu Verify di Arduino IDE dan uji di alat: putus WiFi tepat sebelum target PPM tercapai → sambung lagi → dashboard menunjukkan 1x siklus dan pompa terkunci.
- Commit     : commit "fix(firmware): CP-26 ..." (lokal)
- Status push: belum

---

### CP-25 · Firmware: abaikan balasan server selain 200  —  18 Des 2026
- Temuan     : R1 (audit ulang)
- Izin dari  : user, "Catat lalu mulai R1" → "Ya, commit lokal"
- File diubah: `arduino/esp32_hidroponik/esp32_hidroponik.ino`
- Apa yang berubah: Perintah kontrol (mode, target PPM, cooldown, saklar manual) hanya dibaca dari balasan HTTP 200. Dulu balasan error (401/429/500) terbaca sebagai "web mengirim OFF" sehingga kunci pengaman manual terbuka dan pompa bisa menyala lagi sendiri. Pengaman 30 detik tanpa balasan 200 tetap mematikan pompa manual jika server terus error.
- Cara dicek : **Belum di-compile** (arduino-cli tidak ada); kurung kurawal seimbang. User perlu Verify di Arduino IDE dan uji di alat: pompa manual dimatikan pengaman 10 menit → server membalas error sekali (mis. DEVICE_API_KEY salah sebentar) → pompa tetap mati sampai web mengirim OFF lalu ON.
- Commit     : commit "fix(firmware): CP-25 ..." (lokal)
- Status push: belum

---

### CP-24 · Pencatatan audit ulang (R1–R10)  —  18 Des 2026
- Temuan     : R1–R10 (bagian "🔁 Audit ulang" di CHECKPOINT-PERBAIKAN.md)
- Izin dari  : user, "Catat lalu mulai R1" → "Ya, commit lokal"
- File diubah: `docs/audit/CHECKPOINT-PERBAIKAN.md`, `docs/audit/LOG-PERUBAHAN.md`
- Apa yang berubah: Audit ulang read-only setelah CP-23 (10 temuan baru, 2 penting di firmware). Tidak ada kode aplikasi yang diubah.
- Cara dicek : `tsc`, `next build`, `npm test` 16/16 lolos; `npm audit --omit=dev` 0 celah; lint `src` 0 error (7 peringatan).
- Commit     : commit "docs(audit): CP-24 ..." (lokal)
- Status push: belum

---

### CP-23 · Tanpa setState langsung di useEffect (3 error lint react-hooks)  —  18 Des 2026
- Temuan     : — (permintaan tambahan user, di luar 17 temuan audit)
- Izin dari  : user, "lanjut perbaiki 3 error tsb" → "Ya, kerjakan" → "Ya, commit lokal"
- File diubah: `src/components/control/PumpControlPanel.tsx`, `src/components/control/DeviceOfflineModal.tsx`
- Apa yang berubah: Penyelarasan state dengan props dipindah dari `setState` di `useEffect` ke pola resmi React "sesuaikan saat render" (tanpa render ganda). PumpControlPanel: isian disalin ulang dari server saat nilai tersimpan / status "sedang diedit" berubah. DeviceOfflineModal: status pop-up diatur saat dibuka / status online berubah; efek samping (kabari halaman + tutup otomatis) tetap di `useEffect` tanpa setState, dengan penanda agar "alat normal" tidak terkirim dua kali.
- Cara dicek : `tsc` bersih; lint `src` 0 error (sebelumnya 3); `npm test` 16 lulus. Di browser (dev server lokal, data sensor palsu + login admin uji dari `.env.local`): pop-up offline "siap cek" → klik cek saat offline "Alat Masih Belum Terhubung" → alat online: "berhasil", notifikasi "alat normal" 1 kali lalu hilang ±4,5 detik. Isian: server 560→600 saat tidak diedit → isian ikut; saat Max diketik 900 dan server diubah 620/850 → isian tetap 600/900; BATAL → kembali 620/850.
- Setelah uji: pengaturan server lokal dikembalikan ke 560/840, sesi admin keluar, data palsu dihentikan (±60 log palsu 700 PPM tetap di memori dev server sampai dimatikan).
- Commit     : commit "fix(ui): CP-23 ..." (lokal)
- Status push: belum

---

### CP-22 · Tipe aman menggantikan `any`  —  18 Des 2026
- Temuan     : #17
- Izin dari  : user, "Ya, kerjakan" lalu "Ya, commit lokal"
- File diubah: `src/lib/db/queries.ts`, `src/lib/db/client.ts`, `src/components/control/PumpControlPanel.tsx`, `src/app/page.tsx`
- Apa yang berubah: `catch (err: any)` → `catch (err: unknown)` (11 tempat; pesan diambil lewat `errorMessage()` / `err instanceof Error`), `executeQuery` memakai `Record<string, unknown>` dan `unknown[]`, `mockDB.logs` bertipe `SensorLog[]`, `Promise<any>` → `Promise<unknown>`. Teks pesan error tidak berubah.
- Cara dicek : `tsc` bersih. Lint `src`: `no-explicit-any` 16 → 0 (total error `src` tinggal 3, semuanya `react-hooks/set-state-in-effect` di luar temuan audit). `npm test` 16 lulus. Skenario cooldown 34 langkah identik dengan CP-20. Pengecekan driver palsu CP-10 / CP-12 / CP-13 memberi hasil sama. Dashboard di browser tanpa error.
- Batasan  : Angka "26 error" di audit kini 16 karena sebagian `any` sudah hilang di perbaikan sebelumnya. `npm run lint` di komputer ini ikut memeriksa folder lokal `.preview-v2` (bukan bagian repo) sehingga tetap menampilkan banyak error.
- Commit     : commit "refactor(types): CP-22 ..." (lokal)
- Status push: belum

---

### CP-21 · schema.sql sesuai skema terbaru + hapus import tak terpakai  —  18 Des 2026
- Temuan     : #16 (bagian file `.ino` duplikat sudah selesai di CP-01)
- Izin dari  : user, "Kerjakan #16 saja" lalu "Ya, commit lokal"
- File diubah: `database/schema.sql`, `src/app/page.tsx`, `src/components/control/ManualSafetyAlertModal.tsx`, `src/components/control/PumpControlPanel.tsx`, `src/components/control/UnsavedChangesModal.tsx`, `src/components/dashboard/DashboardHeader.tsx`, `src/components/dashboard/SensorChart.tsx`, `src/lib/db/client.ts`
- Apa yang berubah: `schema.sql` disamakan dengan `ensureSchemaUpdated()` (6 kolom cooldown, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` untuk database lama, baris default lengkap). 12 import tak terpakai dihapus (`Badge`, ikon lucide yang tidak dipakai, `neon`). Tidak ada perubahan perilaku.
- Cara dicek : `tsc` bersih; peringatan lint `no-unused-vars` 13 → 1 (sisa `targetTabName`, parameter); jenis lint lain tidak berubah. `npm test` 16 lulus. Di browser, dashboard dan tab Riwayat tampil normal tanpa error baru.
- Batasan  : `schema.sql` belum dijalankan di Postgres asli (isinya disalin dari perintah yang sudah dipakai aplikasi). README masih menyebut path firmware lama & `/api/init-db` sebagai GET (tidak dikerjakan, sesuai pilihan user).
- Commit     : commit "chore: CP-21 ..." (lokal)
- Status push: belum

---

### CP-20 · Sisa waktu cooldown penuh saat "mulai" tidak diterima  —  18 Des 2026
- Temuan     : 15a (ditemukan lewat test CP-19)
- Izin dari  : user, "Perbaiki 15a" lalu "Ya, commit lokal"
- File diubah: `src/lib/cooldown.ts`, `tests/cooldown.test.mjs`
- Apa yang berubah: Jika laporan "dosing selesai" datang tanpa laporan "dosing mulai" sebelumnya, periode cooldown dianggap mulai saat itu, sehingga sisa waktu yang dikirim ke ESP32 penuh (mis. 3600 detik), bukan 0. Isi database tidak berubah (periode memang sudah dicatat mulai saat itu). Test todo diganti test sungguhan.
- Cara dicek : Test baru gagal sebelum perbaikan (diharapkan 3600, ternyata 0). Setelah perbaikan `npm test` 16 lulus, 0 gagal, 0 todo. Skenario 34 langkah vs perilaku lama: hanya langkah S3 yang berubah (sisa 0 → 3600), lainnya identik. `tsc` bersih; lint kedua file bersih.
- Commit     : commit "fix(cooldown): CP-20 ..." (lokal)
- Status push: belum

---

### CP-19 · Logika cooldown dipisah + test otomatis  —  18 Des 2026
- Temuan     : #15
- Izin dari  : user, "Lanjut ke #15" → pilih "Node bawaan, tanpa paket" → "Ya, commit lokal"
- File diubah: `src/lib/cooldown.ts` (baru), `src/app/api/sensor/route.ts`, `tests/cooldown.test.mjs` (baru), `package.json`
- Apa yang berubah: Perhitungan cooldown / jatah siklus dipindah dari route `/api/sensor` ke `src/lib/cooldown.ts` (tanpa import & tanpa database): `getCooldownSettings`, `getCooldownStatus` (dashboard/GET), `planCooldownOnReport` (laporan ESP32/POST). Route tetap menyimpan hasilnya ke database dengan urutan yang sama. Ditambah 15 test + skrip `npm test` (`node --test`, bawaan Node, tanpa paket baru; butuh Node 22.18+).
- Cara dicek : Route lama vs baru dijalankan dengan jam palsu melalui 34 langkah (8 skenario: 1 & 2 siklus, reset periode, pompa masih nyala, mode manual, cooldown mati, data lama, periode berjalan): hasil identik, termasuk isi database dan jawaban ke ESP32/dashboard. `npm test`: 15 lulus, 0 gagal, 1 todo. Tiga kesalahan yang sengaja dibuat di salinan sementara semuanya tertangkap test. `tsc` bersih; lint ketiga file bersih.
- Temuan baru (belum diperbaiki, dicatat sebagai test todo): jika laporan "dosing selesai" datang tanpa laporan "dosing mulai" sebelumnya, jawaban ke ESP32 berisi `in_cooldown: true` tetapi sisa waktu 0 detik (dashboard menunjukkan 60 menit). Dampak kecil: ESP32 tetap terkunci selama server bilang in_cooldown, dan kiriman berikutnya sudah benar.
- Commit     : commit "test(cooldown): CP-19 ..." (lokal)
- Status push: belum

---

### CP-18 · Jawaban /api/init-db tanpa daftar nama env var  —  18 Des 2026
- Temuan     : #14 (sisa terakhir; bagian lain sudah di CP-06 & CP-08)
- Izin dari  : user, "Ya, kerjakan" lalu "Ya, commit lokal"
- File diubah: `src/lib/db/queries.ts`
- Apa yang berubah: `initDatabase` tidak lagi mengirim `detectedVars` (daftar nama variabel lingkungan server) ke browser. Pesan "berhasil" dan "mode simulasi" tidak berubah. Dashboard memang tidak memakai field itu.
- Cara dicek : `tsc` bersih; lint sama dengan sebelumnya (11 error lama, 0 baru); `detectedVars` tidak dipakai di mana pun. `initDatabase` dijalankan di mode simulasi: jawaban hanya `status` + `message`.
- Commit     : commit "fix(security): CP-18 ..." (lokal)
- Status push: belum

---

### CP-17 · Firmware: periksa sertifikat HTTPS server  —  18 Des 2026
- Temuan     : #13
- Izin dari  : user, "Ya, pasang sertifikat" lalu "Ya, commit lokal"
- File diubah: `arduino/esp32_hidroponik/esp32_hidroponik.ino`
- Apa yang berubah: `client.setInsecure()` diganti `client.setCACert(ROOT_CA_VERCEL)`. Konstanta baru `ROOT_CA_VERCEL` berisi dua sertifikat akar publik: GTS Root R1 (dipakai *.vercel.app saat ini, s/d 2036) dan ISRG Root X1 (cadangan Let's Encrypt, s/d 2035). Jika kiriman gagal karena TLS, Serial Monitor menampilkan "[KEAMANAN] Sertifikat server ditolak / TLS gagal: …".
- Cara dicek : Teks sertifikat di firmware identik byte per byte dengan sumbernya (CA bundle bawaan Git); sidik jari SHA-256 cocok dengan yang resmi. `openssl s_client` ke `projek-hidroponik-capstone2.vercel.app` hanya dengan dua akar itu: lolos (`Verify return code: 0`); dengan akar yang salah: gagal.
- Batasan  : **Belum di-compile** (arduino-cli tidak ada). User perlu Verify + upload di Arduino IDE dan memastikan Serial Monitor menampilkan `[HTTP] Sukses (200)`. Jika Vercel pindah ke penerbit sertifikat lain, ESP32 gagal kirim data sampai sertifikat akarnya ditambahkan (mode auto tetap jalan di alat, mode manual mati sendiri dalam 30 detik).
- Commit     : commit "feat(firmware): CP-17 ..." (lokal)
- Status push: belum

---

### CP-16 · Polling dashboard hemat  —  18 Des 2026
- Temuan     : #12
- Izin dari  : user, "Ya, kerjakan" lalu "Ya, commit lokal"
- File diubah: `src/app/page.tsx`
- Apa yang berubah: Polling berhenti saat tab tidak dilihat dan langsung menyegarkan data saat tab dibuka lagi. `/api/control` tidak lagi ikut di-poll karena jawaban `/api/sensor` sudah berisi data kontrol yang sama (3 → 2 request dan 4 → 3 query DB per putaran). Putaran dilewati bila putaran sebelumnya belum selesai. Jeda 2 detik (manual) / 3,5 detik (auto), tombol Perbarui, dan tombol kontrol tidak berubah.
- Cara dicek : `tsc` bersih; lint `page.tsx` berkurang 1 error (10 → 9). Di browser (dev server lokal, mode auto): tab terlihat 10,6 detik = 6 request (hanya `/api/sensor` + `/api/history`); tab tersembunyi 10,6 detik = 0 request; tab dibuka lagi = langsung 2 request. Kondisi tersembunyi disimulasikan lewat `document.visibilityState` + event `visibilitychange` karena tab di panel browser selalu dianggap terlihat. Console bersih setelah muat ulang.
- Commit     : commit "perf(ui): CP-16 ..." (lokal)
- Status push: belum

---

### CP-15 · Nama mitra jadi "Bagasi Hidroponik"  —  18 Des 2026
- Temuan     : — (permintaan tambahan user, bukan temuan audit)
- Izin dari  : user, "nama mitra ... harusnya Bagasi Hidroponik, ya lanjut kerjakan" lalu "Ya, commit lokal"
- File diubah: `src/app/page.tsx`, `src/components/Sidebar.tsx`, `src/app/layout.tsx`
- Apa yang berubah: Teks "Bagas Hidroponik" diganti "Bagasi Hidroponik" di semua tempat yang terlihat: kiri atas samping tombol MENU, sidebar, footer sidebar, teks alt logo, dan judul tab browser. Nama file gambar logo (`Bagas Hidrponik.jpg`) tidak diubah.
- Cara dicek : `tsc` bersih; lint sama dengan sebelumnya. Di browser (dev server lokal), header menampilkan "Bagasi Hidroponik" dan judul tab "Bagasi Hidroponik - Pemantauan Nutrisi & Pompa Otomatis".
- Commit     : commit "feat(ui): CP-15 ..." (lokal)
- Status push: belum

---

### CP-14 · Dashboard tanpa angka & log palsu  —  18 Des 2026
- Temuan     : #11
- Izin dari  : user, "ya lanjut kerjakan" lalu "Ya, commit lokal"
- File diubah: `src/app/page.tsx`
- Apa yang berubah: Nilai awal contoh (630,5 PPM, 1,176 V, ADC 1450) dihapus; sebelum data asli pertama datang, kartu menampilkan "—" dan banner "Menunggu data pertama dari alat…". 3 log contoh "18 Nov" dihapus; riwayat kosong dari server = tabel kosong dengan baris "Belum ada data dari alat.". Klik ON/OFF tidak lagi menambah baris log buatan ke riwayat. Suhu acuan 25 °C, mode simulasi `mockDB`, dan nilai terakhir saat alat offline tidak berubah.
- Cara dicek : `tsc` bersih; lint sama dengan sebelumnya (0 masalah baru). HTML halaman dari dev server lokal: tidak ada "630.5"/"18 Nov", pesan "Menunggu data pertama" ada. Console browser tanpa error.
- Batasan  : Tampilan "Belum ada data" di tabel dan klik ON/OFF belum dicoba di browser (dev server milik sesi lain hanya dibaca). Di lokal tanpa database, angka 630,5 tetap muncul setelah halaman memuat karena berasal dari data simulasi server (`mockDB`), bukan dari halaman. Label tetap "SENSOR AKTIF", "Normal & Terkalibrasi", "Stabil (Tersaring)" tidak diubah.
- Commit     : commit "fix(ui): CP-14 ..." (lokal)
- Status push: belum

---

### CP-13 · Satu Pool koneksi database bersama  —  18 Des 2026
- Temuan     : #10
- Izin dari  : user, "Ya, kerjakan" lalu "Ya, commit lokal"
- File diubah: `src/lib/db/queries.ts`
- Apa yang berubah: `executeQuery` tidak lagi membuat `new Pool()` di setiap query (yang tidak pernah ditutup). Fungsi baru `getSharedPool` membuat satu Pool per instance server dan memakainya ulang; jika connection string berubah, Pool lama ditutup. Pool diberi penangan `error` agar koneksi menganggur yang diputus Neon tidak membuat proses crash. Jalur `@vercel/postgres`, isi query, dan mode simulasi tidak berubah.
- Cara dicek : `tsc` bersih; lint sama dengan sebelumnya (11 error lama, 0 baru). Kode asli dijalankan dengan driver palsu yang menghitung Pool: 30 query → kode lama 31 Pool dibuat & 0 ditutup, kode baru 1 Pool; ganti connection string → Pool lama ditutup.
- Batasan  : Belum dicoba di database Neon asli. Catatan terpisah (tidak diubah): jika `@vercel/postgres` gagal, query yang sama diulang lewat Neon Pool, sehingga dalam kasus jarang satu log sensor bisa tersimpan dobel.
- Commit     : commit "fix(db): CP-13 ..." (lokal)
- Status push: belum

---

### CP-12 · Pembersihan otomatis log sensor lebih dari 30 hari  —  18 Des 2026
- Temuan     : #9
- Izin dari  : user, "Lanjut ke #9" → pilih "Simpan 30 hari" → "Ya, commit lokal"
- File diubah: `src/lib/db/queries.ts`
- Apa yang berubah: Fungsi baru `cleanupOldSensorLogs` dipanggil setiap data ESP32 disimpan. Log `sensor_logs` yang lebih tua dari 30 hari dihapus permanen, maksimal 5.000 baris sekali jalan, paling sering 1× per jam per instance server. Jika batch penuh (masih ada tumpukan lama), pembersihan lanjut di kiriman berikutnya. Jika pembersihan gagal, data sensor tetap tersimpan (hanya peringatan di log server). Mode simulasi tidak berubah.
- Cara dicek : `tsc` bersih; lint sama dengan sebelumnya (11 error lama, 0 baru). Kode asli dijalankan dengan driver database palsu: batch penuh → lanjut di kiriman berikutnya; tumpukan habis → menunggu 1 jam; DB error → data tetap tersimpan.
- Batasan  : Query DELETE belum dijalankan di Postgres/Neon asli. Setelah deploy, cek log Vercel untuk pesan "Pembersihan sensor_logs".
- ⚠️ Perhatian: setelah deploy, log lebih tua dari 30 hari di database asli terhapus permanen. Ekspor dulu dari Neon jika masih dibutuhkan. Batas simpan diatur di konstanta `SENSOR_LOG_RETENTION_DAYS`.
- Commit     : commit "feat(db): CP-12 ..." (lokal)
- Status push: belum

---

### CP-11 · Pindah Manual → Auto tidak lagi dihitung 1 siklus  —  18 Des 2026
- Temuan     : #8
- Izin dari  : user, "Ya, kerjakan" lalu "Ya, commit lokal"
- File diubah: `src/app/api/sensor/route.ts`
- Apa yang berubah: Siklus dosing hanya dihitung dari tanda resmi ESP32 (`dosingStarted` / `dosingCompleted`) saat mode `auto`. Tebakan dari perubahan status pompa ON → OFF dihapus, karena itu yang membuat pindah Manual → Auto saat pompa menyala terhitung 1 siklus dan langsung mengunci cooldown. Pembacaan log sebelumnya yang jadi tidak terpakai ikut dihapus (1 query lebih sedikit per laporan ESP32).
- Cara dicek : `tsc` bersih; lint file ini bersih. Handler `/api/sensor` asli dijalankan dengan laporan ESP32 palsu (mode simulasi). Kode lama: Manual ON → Auto → siklus 1 + cooldown terkunci. Kode baru: siklus 0, tidak terkunci; dosing otomatis sungguhan tetap terhitung 1 siklus dan mengunci cooldown.
- Batasan  : Mengandalkan firmware yang mengirim tanda dosing (semua versi sejak commit `3a32813`, termasuk firmware di repo). Belum dicoba di alat asli.
- Commit     : commit "fix(api): CP-11 ..." (lokal)
- Status push: belum

---

### CP-10 · Simpan pengaturan pompa tanpa saling menimpa  —  18 Des 2026
- Temuan     : #7
- Izin dari  : user, "Ya, kerjakan" lalu "Ya, commit lokal"
- File diubah: `src/lib/db/queries.ts`
- Apa yang berubah: `updatePumpControl` hanya menulis ulang kolom yang dikirim pemanggil. Contoh: klik OFF di web hanya mengubah `pump_state`, dan data sensor ESP32 hanya mengubah hitungan siklus/waktu dosing. Jadi klik OFF tidak lagi bisa tertimpa data sensor yang datang bersamaan. Nilai `null` yang dikirim sengaja sekarang benar-benar mengosongkan kolom (dulu tertahan `COALESCE`, sehingga reset periode cooldown dari sensor tidak tercatat).
- Cara dicek : `tsc` bersih; lint sama dengan sebelumnya (11 error lama, 0 baru). Kode asli dijalankan dengan driver database palsu yang mencatat SQL: klik OFF → `pump_state` saja; simpan pengaturan → 5 kolom pengaturan saja; siklus sensor selesai → `cycle_count` + `last_dosing_at` saja; reset cooldown → 3 kolom cooldown.
- Batasan  : Belum dicoba di database Neon/Vercel asli (tidak ada koneksi DB di komputer lokal).
- Commit     : commit "fix(db): CP-10 ..." (lokal)
- Status push: belum

---

### CP-09 · Firmware: kirim kunci alat  —  18 Des 2026
- Temuan     : #3 (bagian firmware)
- Izin dari  : user, "Ya, kerjakan"
- File diubah: `arduino/esp32_hidroponik/esp32_hidroponik.ino`, `arduino/esp32_hidroponik/secrets.example.h`
- Apa yang berubah: Setiap kiriman data menyertakan header `X-Device-Key` berisi `DEVICE_API_KEY` dari `secrets.h`. Jika server membalas 401, Serial Monitor menampilkan peringatan kunci ditolak (pompa manual tetap mati sendiri dalam 30 detik karena pengaman CP-02).
- Cara dicek : **Belum di-compile** (arduino-cli tidak ada). User perlu Verify di Arduino IDE.
- Commit     : commit "feat(firmware): CP-09 ..." (lokal)
- Status push: belum

### CP-08 · Backend: kunci alat ESP32 + validasi data sensor  —  18 Des 2026
- Temuan     : #3 (bagian backend), sisa #14
- Izin dari  : user, "Ya, kerjakan"
- File diubah: `src/lib/security/auth.ts` (+`checkDevice`), `src/lib/security/validate.ts` (+`parseSensorInput`, `parseHistoryLimit`), `src/app/api/sensor/route.ts`, `src/app/api/history/route.ts`, `.env.example`
- Apa yang berubah: `POST /api/sensor` mengecek kunci alat (`X-Device-Key` = `DEVICE_API_KEY`). Masa transisi: `DEVICE_KEY_REQUIRED=false` → tanpa kunci diterima, kunci salah ditolak; `true` → kunci wajib. Data sensor divalidasi (ADC bulat 0–4095, tegangan 0–5 V, PPM 0–10000), maks 90 kiriman/menit per IP. Error internal `/api/sensor` & `/api/history` tidak lagi dikirim ke browser. Batas waktu manual di sisi server dari branch backup sengaja TIDAK dipakai (bentrok dengan aturan 10 menit di firmware).
- Cara dicek : `tsc` + lint 0 masalah. `curl`: tanpa kunci (transisi) 200, kunci salah 401, kunci benar 200, ADC 99999 → 400, PPM teks → 400, JSON rusak → 400, `history?limit=abc` → 400, `limit=5` → 5 data, GET publik 200, kiriman ke-91/menit → 429. Uji fungsi di scratchpad untuk mode wajib: tanpa kunci ditolak, kunci salah ditolak, kunci benar diterima, `DEVICE_API_KEY` kosong ditolak. Dashboard tetap normal.
- 📋 Urutan deploy:
  1. Vercel: `DEVICE_API_KEY` = nilai yang **sama persis** dengan `secrets.h`, `DEVICE_KEY_REQUIRED=false` → deploy.
  2. Upload firmware CP-09 ke ESP32.
  3. Pastikan dashboard "ALAT TERHUBUNG".
  4. Vercel: `DEVICE_KEY_REQUIRED=true` → **redeploy**.
- Commit     : commit "feat(security): CP-08 ..." (lokal)
- Status push: belum

---

### CP-07 · Web: mode pelihat & login admin  —  18 Des 2026
- Temuan     : #2 (bagian frontend)
- Izin dari  : user, "ya kerjakan" (tampilan: terkunci + banner; sesi 12 jam; password bisa dilihat saat diisi)
- File diubah: `src/app/page.tsx`, `src/components/control/PumpControlPanel.tsx`, `src/components/control/AdminLoginModal.tsx` (baru, dari branch backup + tombol lihat/sembunyikan password)
- Apa yang berubah:
  - Header: tombol **Masuk** (pelihat) / **Admin · Keluar** (admin). Pop-up login dengan ikon mata untuk melihat password.
  - Pelihat: banner biru **MODE PELIHAT** + tombol "Masuk sebagai Admin"; semua tombol & isian kontrol dikunci (`fieldset disabled`), teks status tetap jelas. Pelihat tidak mendapat peringatan "pompa manual" saat pindah menu/menutup tab.
  - Aksi yang ditolak server (401/400) mengembalikan tampilan ke kondisi semula; 401 memunculkan pop-up login. Pesan detail validasi server ditampilkan.
  - Tombol "Periksa Tabel" memakai `POST /api/init-db`.
- Cara dicek : `tsc` bersih; lint `page.tsx` + `PumpControlPanel.tsx` tetap 15 masalah lama, file baru 0 masalah. Diuji di browser: pelihat terkunci + banner; ikon mata mengubah isian jadi terlihat; password salah → "Password salah."; password benar → kontrol terbuka; simpan Max 840 berhasil; Keluar → kembali terkunci. Console bersih setelah reload.
- Commit     : commit "feat(ui): CP-07 ..." (lokal)
- Status push: belum

### CP-06 · Backend: kunci API untuk admin  —  18 Des 2026
- Temuan     : #2 (bagian backend), sebagian #14
- Izin dari  : user, "ya kerjakan"
- File diubah:
  - baru: `src/lib/security/auth.ts` (admin saja; kunci alat menyusul di #3), `http.ts`, `rateLimit.ts`, `validate.ts` (batas sama dengan CP-04), `src/lib/utils/error.ts`, `src/app/api/auth/{login,logout,session}/route.ts`
  - diubah: `src/app/api/control/route.ts` (POST wajib admin + validasi), `src/app/api/init-db/route.ts` (GET publik → POST admin), `.env.example`
- Apa yang berubah: Tanpa login admin, `POST /api/control` dan `POST /api/init-db` ditolak 401. Login = password `ADMIN_PASSWORD` → cookie HMAC 12 jam (httpOnly, SameSite=Strict). Maks 5 password salah per 15 menit per IP. JSON rusak → 400, request dari situs lain → 403, error internal tidak dikirim ke browser. Server menolak PPM di luar 100–1500, selisih < 50, jeda/jatah tidak valid, dan ON di mode auto.
- Cara dicek : 13 uji `curl` lulus (tanpa login 401, GET init-db 405, password salah 401, login benar → cookie, PPM 8400 → 400, ON di auto → 400, JSON rusak → 400, origin lain → 403, valid → 200, GET publik tetap 200) + percobaan ke-6 password salah → 429.
- ⚠️ Sebelum deploy: isi `ADMIN_PASSWORD` (panjang) dan `AUTH_SECRET` (≥ 32 karakter acak) di Vercel. Tanpa itu, di production tidak ada yang bisa mengubah pompa (sengaja terkunci). CP-06 & CP-07 harus di-deploy bersamaan.
- Commit     : commit "feat(security): CP-06 ..." (lokal)
- Status push: belum

---

### CP-05 · Jangan pakai data simulasi saat database gagal  —  18 Des 2026
- Temuan     : #5
- Izin dari  : user, "Ya, kerjakan"
- File diubah: `src/lib/db/queries.ts` (backend, 3 baris)
- Apa yang berubah: Jika membaca pengaturan dari database gagal dua kali, `getSystemControl` sekarang melapor gagal (error) dan tidak lagi mengembalikan data simulasi (auto, 560/840, 60 menit). Akibatnya pengaturan di database tidak tertimpa default, dan ESP32 mendapat error 500 lalu tetap memakai pengaturan terakhir. Mode simulasi lokal (tanpa database) tidak berubah.
- Cara dicek : Uji di scratchpad dengan database palsu yang pasti gagal. **Sebelum**: fungsi mengembalikan `auto, 560/840`. **Sesudah**: fungsi melapor "Gagal membaca pengaturan pompa dari database". Mode simulasi tetap mengembalikan data normal. `tsc` bersih; lint `queries.ts` sama dengan sebelumnya (11 masalah lama `no-explicit-any`, 0 baru). `/api/control` dan `/api/sensor` di server lokal tetap normal.
- Efek samping: Saat database gangguan, dashboard sementara tampil offline/gagal dan tombol simpan menampilkan pesan gagal. Siklus pompa auto yang selesai tepat saat gangguan bisa tidak terhitung.
- Commit     : commit "fix(db): CP-05 ..." (lokal)
- Status push: belum

---

### CP-04 · Batas wajar isian pengaturan pompa  —  18 Des 2026
- Temuan     : #6 (bagian frontend)
- Izin dari  : user, "Ya, kerjakan" (rentang dipilih: 100–1500 PPM, selisih minimal 50 PPM)
- File diubah: `src/components/control/PumpControlPanel.tsx`
- Apa yang berubah: Sebelum disimpan, isian dicek: Target Min/Max 100–1500 PPM, Max − Min ≥ 50 PPM, jeda bilangan bulat 1–1440 menit, jatah nyala bilangan bulat 1–10. Jika salah, muncul pesan jelas dan tidak ada data terkirim. Kotak isian diberi batas `min`/`max`. Angka jeda hanya dikirim jika fitur jeda dipakai.
- Cara dicek : `tsc` bersih; lint sama dengan sebelumnya (0 masalah baru). Diuji di browser: 8400 ditolak, selisih 20 PPM ditolak, jeda 1.5 ditolak (tanpa request terkirim); 560/900 + jeda 30 menit tersimpan.
- Batasan  : Validasi hanya di web. API `/api/control` masih menerima angka apa saja sampai backend diperbaiki (#2).
- Commit     : commit "feat(ui): CP-04 ..." (lokal)
- Status push: belum

---

### CP-03 · Web: tanda "dimatikan alat" + tombol aman saat offline  —  18 Des 2026
- Temuan     : #4 (bagian frontend)
- Izin dari  : user, "Ya, kerjakan" (batas 10 menit: "mungkin buat 10 menit")
- File diubah: `src/app/page.tsx`, `src/components/control/PumpControlPanel.tsx`
- Apa yang berubah:
  - Web membandingkan saklar web (ON) dengan status asli dari riwayat alat. Jika 2 laporan terakhir alat = MATI, panel menampilkan "DIMATIKAN ALAT (PENGAMAN)" dengan tombol **Nyalakan Lagi (10 menit)** (kirim OFF, tunggu 6 detik, kirim ON) dan **Matikan Saja**. Kartu dashboard ikut menampilkan pompa standby.
  - Saat alat offline: tombol **Matikan Pompa** dan **Otomatis (Sensor)** tetap bisa dipakai; menyalakan pompa, masuk mode manual, dan simpan pengaturan tetap terkunci. Teks banner offline disesuaikan.
- Cara dicek : `tsc` bersih; lint sama dengan sebelum perubahan (15 masalah lama, 0 baru). Diuji di browser (mode simulasi + ESP32 palsu ke localhost): tanda muncul, "Nyalakan Lagi" mengirim OFF→ON, tombol Matikan & Otomatis jalan saat offline.
- Commit     : commit "feat(ui): CP-03 ..." (lokal)
- Status push: belum

### CP-02 · Firmware: pengaman pompa mode manual  —  18 Des 2026
- Temuan     : #4 (bagian firmware)
- Izin dari  : user, "Ya, kerjakan"
- File diubah: `arduino/esp32_hidroponik/esp32_hidroponik.ino`
- Apa yang berubah: Di mode manual, pompa mati sendiri setelah 10 menit menyala, atau setelah 30 detik tanpa balasan HTTP 200 dari server. Setelah itu, dan sejak ESP32 baru menyala, perintah ON lama diabaikan sampai web mengirim OFF lalu ON. Mode otomatis tidak berubah.
- Cara dicek : **Belum di-compile** (arduino-cli tidak ada). User perlu Verify di Arduino IDE dan uji di alat: (1) ON manual → mati sendiri setelah 10 menit; (2) cabut WiFi saat ON → mati dalam ±30 detik; (3) restart ESP32 saat web ON → pompa tetap mati.
- Commit     : commit "feat(firmware): CP-02 ..." (lokal)
- Status push: belum

---

### CP-01 · Pindahkan password WiFi ke secrets.h  —  18 Des 2026
- Temuan     : #1 di CHECKPOINT-PERBAIKAN.md
- Izin dari  : user, "Ya, kerjakan"
- File diubah:
  - `.gitignore`: tambah `arduino/**/secrets.h`
  - `arduino/esp32_hidroponik/secrets.example.h` (baru, isian contoh)
  - `arduino/esp32_hidroponik/esp32_hidroponik.ino`: SSID/password diganti `#include "secrets.h"`
  - `arduino/esp32_hidroponik.ino` (dihapus, salinan identik yang berisi password)
- Apa yang berubah: Password WiFi tidak lagi tertulis di kode. Firmware membacanya dari `secrets.h` yang diabaikan git. Logika firmware tidak berubah.
- Cara dicek : `git check-ignore` memastikan secrets.h diabaikan; tidak ada `WIFI_PASSWORD = "..."` tersisa di file yang di-track. Firmware **belum** di-compile (perlu Verify di Arduino IDE oleh user).
- Commit     : commit "fix(firmware): CP-01 ..." (lokal, cek dengan `git log -- docs/audit`)
- Status push: belum
- Masih perlu: **1a — user ganti password WiFi router**, isi password baru di `secrets.h`, lalu upload ulang firmware. Password lama tetap ada di riwayat git GitHub.

---

### CP-00 · Audit awal dan aturan kerja  —  18 Des 2026
- Temuan     : —
- Izin dari  : user, "Ya, commit lokal"
- File diubah: `docs/audit/CHECKPOINT-PERBAIKAN.md`, `docs/audit/LOG-PERUBAHAN.md` (baru)
- Apa yang berubah: Audit read-only atas seluruh kode (17 temuan). Tidak ada kode aplikasi yang diubah. Dibuat dua file checkpoint ini.
- Cara dicek : —
- Commit     : commit "docs(audit): CP-00 ..." (lokal, cek dengan `git log -- docs/audit`)
- Status push: belum
