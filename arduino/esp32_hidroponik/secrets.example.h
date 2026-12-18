// Salin file ini menjadi "secrets.h" (di folder yang sama) lalu isi nilainya.
// secrets.h sudah masuk .gitignore sehingga tidak ikut ter-upload ke GitHub.
#pragma once

const char* WIFI_SSID      = "NAMA_WIFI_ANDA";
const char* WIFI_PASSWORD  = "PASSWORD_WIFI_ANDA";

// Kunci alat: dikirim sebagai header X-Device-Key ke server (perbaikan audit #3).
// Harus SAMA PERSIS dengan DEVICE_API_KEY di Vercel → Settings → Environment Variables.
// Pakai teks acak panjang (min. 32 karakter).
const char* DEVICE_API_KEY = "ISI_DENGAN_KUNCI_ACAK_PANJANG";

// UJI LOKAL (opsional, perbaikan audit ulang R13): hapus "//" di bawah agar ESP32 mengirim ke
// laptop yang menjalankan `npm run dev` (HTTP biasa, tanpa enkripsi). Ganti 192.168.x.x dengan
// IP laptop (cek `ipconfig`), laptop & ESP32 harus satu WiFi. Biarkan tetap dikomentari untuk
// mengirim ke Vercel (HTTPS). Kunci DEVICE_API_KEY di atas harus sama dengan di .env.local.
// #define SERVER_URL_LOKAL "http://192.168.x.x:3000/api/sensor"
