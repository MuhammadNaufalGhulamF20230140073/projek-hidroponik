// Salin file ini menjadi "secrets.h" (di folder yang sama) lalu isi nilainya.
// secrets.h sudah masuk .gitignore sehingga tidak ikut ter-upload ke GitHub.
#pragma once

const char* WIFI_SSID      = "NAMA_WIFI_ANDA";
const char* WIFI_PASSWORD  = "PASSWORD_WIFI_ANDA";

// Kunci alat (belum dipakai firmware; disiapkan untuk perbaikan #3).
// Nantinya harus sama persis dengan DEVICE_API_KEY di Environment Variables Vercel.
const char* DEVICE_API_KEY = "ISI_DENGAN_KUNCI_ACAK_PANJANG";
