// Salin file ini menjadi "secrets.h" (di folder yang sama) lalu isi nilainya.
// secrets.h sudah masuk .gitignore sehingga tidak ikut ter-upload ke GitHub.
#pragma once

const char* WIFI_SSID      = "NAMA_WIFI_ANDA";
const char* WIFI_PASSWORD  = "PASSWORD_WIFI_ANDA";

// Kunci alat: dikirim sebagai header X-Device-Key ke server (perbaikan audit #3).
// Harus SAMA PERSIS dengan DEVICE_API_KEY di Vercel → Settings → Environment Variables.
// Pakai teks acak panjang (min. 32 karakter).
const char* DEVICE_API_KEY = "ISI_DENGAN_KUNCI_ACAK_PANJANG";
