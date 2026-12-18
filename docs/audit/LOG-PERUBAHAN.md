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

### CP-00 · Audit awal dan aturan kerja  —  18 Des 2026
- Temuan     : —
- Izin dari  : user, "Ya, commit lokal"
- File diubah: `docs/audit/CHECKPOINT-PERBAIKAN.md`, `docs/audit/LOG-PERUBAHAN.md` (baru)
- Apa yang berubah: Audit read-only atas seluruh kode (17 temuan). Tidak ada kode aplikasi yang diubah. Dibuat dua file checkpoint ini.
- Cara dicek : —
- Commit     : commit "docs(audit): CP-00 ..." (lokal, cek dengan `git log -- docs/audit`)
- Status push: belum
