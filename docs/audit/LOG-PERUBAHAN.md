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
