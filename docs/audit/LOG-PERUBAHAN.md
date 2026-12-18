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
