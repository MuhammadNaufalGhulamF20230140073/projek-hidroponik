/*
 ==============================================================================
 PROJEK HIDROPONIK IOT: ESP32 + SENSOR TDS + RELAY POMPA + VERCEL API
 ==============================================================================
 LOGIKA KONTROL POMPA NUTRISI:
 1. Mode OTOMATIS (AUTO):
    - Jika PPM < Batas Min (default 560 PPM), pompa MENYALA.
    - Pompa TERUS MENYALA sampai nutrisi larut mencapai Batas Max (default 840 PPM).
    - Begitu target tercapai, pompa MATI dan masa COOLDOWN (misal 60 Menit)
      dihitung SEJAK SIKLUS MULAI (Rate Limiter).
    - Selama masa cooldown, pompa DIKUNCI MATI (maksimal 1x siklus per durasi)
      agar tidak over-nutrisi!
    - Cooldown TIDAK AKAN di-reset saat pompa mati, hidup, atau saat user mengubah angka!
    - Dosing hanya dimulai jika sensor TDS terbaca stabil >= 10 detik; jika sensor
      tidak terbaca (probe lepas/kering), pompa ditahan / dimatikan.
    - Setelah ESP32 menyala ulang, dosing menunggu balasan server pertama (status
      cooldown asli). Jika server tak terjangkau, dosing offline baru diizinkan
      setelah ESP32 menyala selama 1 masa jeda (bawaan 60 menit).
 2. Mode MANUAL:
    - Saklar pompa mengikuti tombol ON / OFF di Web Dashboard secara realtime.
    - Pengaman: pompa mati sendiri setelah 10 menit menyala, atau jika 30 detik
      tidak ada balasan server. Setelah itu (dan setelah ESP32 baru menyala),
      perintah ON lama diabaikan sampai web mengirim OFF lalu ON lagi.
    - Relay Pin 23: HIGH = MENYALA (ON), LOW = MATI (OFF).
 ==============================================================================
*/

#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>

// ============================================================================
// 1. PENGATURAN WIFI & URL API VERCEL
// ============================================================================
// Kredensial WiFi & kunci alat (DEVICE_API_KEY) disimpan di secrets.h (TIDAK di-commit ke Git).
// Salin secrets.example.h menjadi secrets.h lalu isi nilainya.
#include "secrets.h"

// URL API (perbaikan audit ulang R13):
// - Normal: server Vercel resmi lewat HTTPS + cek sertifikat.
// - Uji lokal: jika secrets.h berisi  #define SERVER_URL_LOKAL "http://192.168.x.x:3000/api/sensor"
//   data dikirim ke laptop (npm run dev) lewat HTTP biasa TANPA enkripsi.
//   Hapus baris itu dari secrets.h sebelum alat dipasang permanen.
#ifdef SERVER_URL_LOKAL
const char* SERVER_URL = SERVER_URL_LOKAL;
#else
const char* SERVER_URL = "https://projek-hidroponik.vercel.app/api/sensor";
#endif

// Sertifikat akar (root CA) untuk memverifikasi server HTTPS Vercel (perbaikan audit #13).
// Sertifikat akar bersifat publik, aman ditaruh di kode.
//  - GTS Root R1  (Google Trust Services) : dipakai *.vercel.app saat ini, berlaku s/d 22 Jun 2036
//    SHA-256 D9:47:43:2A:BD:E7:B7:FA:90:FC:2E:6B:59:10:1B:12:80:E0:E1:C7:E4:E4:0F:A3:C6:88:7F:FF:57:A7:F4:CF
//  - ISRG Root X1 (Let's Encrypt)         : cadangan jika Vercel pindah penerbit, berlaku s/d 4 Jun 2035
//    SHA-256 96:BC:EC:06:26:49:76:F3:74:60:77:9A:CF:28:C5:A7:CF:E8:A3:C0:AA:E1:1A:8F:FC:EE:05:C0:BD:DF:08:C6
// Jika suatu saat Vercel memakai penerbit lain, ESP32 gagal kirim data (Serial: "Sertifikat server ditolak")
// sampai sertifikat akar barunya ditambahkan di sini.
const char* ROOT_CA_VERCEL =
  "-----BEGIN CERTIFICATE-----\n"
  "MIIFVzCCAz+gAwIBAgINAgPlk28xsBNJiGuiFzANBgkqhkiG9w0BAQwFADBHMQsw\n"
  "CQYDVQQGEwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2VzIExMQzEU\n"
  "MBIGA1UEAxMLR1RTIFJvb3QgUjEwHhcNMTYwNjIyMDAwMDAwWhcNMzYwNjIyMDAw\n"
  "MDAwWjBHMQswCQYDVQQGEwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZp\n"
  "Y2VzIExMQzEUMBIGA1UEAxMLR1RTIFJvb3QgUjEwggIiMA0GCSqGSIb3DQEBAQUA\n"
  "A4ICDwAwggIKAoICAQC2EQKLHuOhd5s73L+UPreVp0A8of2C+X0yBoJx9vaMf/vo\n"
  "27xqLpeXo4xL+Sv2sfnOhB2x+cWX3u+58qPpvBKJXqeqUqv4IyfLpLGcY9vXmX7w\n"
  "Cl7raKb0xlpHDU0QM+NOsROjyBhsS+z8CZDfnWQpJSMHobTSPS5g4M/SCYe7zUjw\n"
  "TcLCeoiKu7rPWRnWr4+wB7CeMfGCwcDfLqZtbBkOtdh+JhpFAz2weaSUKK0Pfybl\n"
  "qAj+lug8aJRT7oM6iCsVlgmy4HqMLnXWnOunVmSPlk9orj2XwoSPwLxAwAtcvfaH\n"
  "szVsrBhQf4TgTM2S0yDpM7xSma8ytSmzJSq0SPly4cpk9+aCEI3oncKKiPo4Zor8\n"
  "Y/kB+Xj9e1x3+naH+uzfsQ55lVe0vSbv1gHR6xYKu44LtcXFilWr06zqkUspzBmk\n"
  "MiVOKvFlRNACzqrOSbTqn3yDsEB750Orp2yjj32JgfpMpf/VjsPOS+C12LOORc92\n"
  "wO1AK/1TD7Cn1TsNsYqiA94xrcx36m97PtbfkSIS5r762DL8EGMUUXLeXdYWk70p\n"
  "aDPvOmbsB4om3xPXV2V4J95eSRQAogB/mqghtqmxlbCluQ0WEdrHbEg8QOB+DVrN\n"
  "VjzRlwW5y0vtOUucxD/SVRNuJLDWcfr0wbrM7Rv1/oFB2ACYPTrIrnqYNxgFlQID\n"
  "AQABo0IwQDAOBgNVHQ8BAf8EBAMCAYYwDwYDVR0TAQH/BAUwAwEB/zAdBgNVHQ4E\n"
  "FgQU5K8rJnEaK0gnhS9SZizv8IkTcT4wDQYJKoZIhvcNAQEMBQADggIBAJ+qQibb\n"
  "C5u+/x6Wki4+omVKapi6Ist9wTrYggoGxval3sBOh2Z5ofmmWJyq+bXmYOfg6LEe\n"
  "QkEzCzc9zolwFcq1JKjPa7XSQCGYzyI0zzvFIoTgxQ6KfF2I5DUkzps+GlQebtuy\n"
  "h6f88/qBVRRiClmpIgUxPoLW7ttXNLwzldMXG+gnoot7TiYaelpkttGsN/H9oPM4\n"
  "7HLwEXWdyzRSjeZ2axfG34arJ45JK3VmgRAhpuo+9K4l/3wV3s6MJT/KYnAK9y8J\n"
  "ZgfIPxz88NtFMN9iiMG1D53Dn0reWVlHxYciNuaCp+0KueIHoI17eko8cdLiA6Ef\n"
  "MgfdG+RCzgwARWGAtQsgWSl4vflVy2PFPEz0tv/bal8xa5meLMFrUKTX5hgUvYU/\n"
  "Z6tGn6D/Qqc6f1zLXbBwHSs09dR2CQzreExZBfMzQsNhFRAbd03OIozUhfJFfbdT\n"
  "6u9AWpQKXCBfTkBdYiJ23//OYb2MI3jSNwLgjt7RETeJ9r/tSQdirpLsQBqvFAnZ\n"
  "0E6yove+7u7Y/9waLd64NnHi/Hm3lCXRSHNboTXns5lndcEZOitHTtNCjv0xyBZm\n"
  "2tIMPNuzjsmhDYAPexZ3FL//2wmUspO8IFgV6dtxQ/PeEMMA3KgqlbbC1j+Qa3bb\n"
  "bP6MvPJwNQzcmRk13NfIRmPVNnGuV/u3gm3c\n"
  "-----END CERTIFICATE-----\n"
  "-----BEGIN CERTIFICATE-----\n"
  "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\n"
  "-----END CERTIFICATE-----\n"
  ;

// ============================================================================
// 2. DEFINISI PIN HARDWARE ESP32
// ============================================================================
#define TDS_PIN   34
#define RELAY_PIN 23

// ============================================================================
// 3. PENGATURAN KALIBRASI (SESUAI KODE ACUAN ASLI)
// ============================================================================
float calibrationFactor = 0.9344;
float temperature       = 25.0;

float calibrationSlope  = 0.9200;
float calibrationOffset = 68.50;

// ============================================================================
// 4. PENGATURAN FILTER EMA & SAMPLE ADC
// ============================================================================
const int JUMLAH_SAMPLE = 10;
const float EMA_ALPHA   = 0.20;

float ppmFiltered = 0;
bool filterReady  = false;

// Pengaman sensor tidak terbaca (perbaikan audit ulang R11):
// Probe terlepas / kering / belum dicelup memberi tegangan ~0 V. Rumus kalibrasi tetap menambah
// offset 68,5 sehingga terbaca ~68,5 PPM (< batas min) dan dulu langsung memicu dosing otomatis.
// - Rata-rata ADC di bawah BATAS_ADC_SENSOR_MIN dianggap "sensor tidak terbaca".
//   (ADC ESP32 sudah menunjukkan 0 di bawah ~0,15 V; air keran biasa ~150 PPM masih di atasnya.)
// - Dosing otomatis baru boleh MULAI setelah sensor terbaca terus-menerus selama SENSOR_STABIL_MS
//   (setelah ESP32 menyala & setiap kali sensor tersambung lagi).
// - Jika sensor hilang saat dosing, pompa dimatikan dan siklus dilaporkan selesai (masuk cooldown).
// Batasan: kabel sinyal dicabut total membuat pin "mengambang" (angka acak) dan tidak selalu
// tertangkap; pasang resistor 100 kOhm dari pin TDS ke GND untuk mencegahnya.
const float BATAS_ADC_SENSOR_MIN       = 40.0;   // ~0,03 V dari 4095
const unsigned long SENSOR_STABIL_MS   = 10000;  // 10 detik
bool sensorSah                  = false;  // Bacaan terakhir sah (ADC >= batas)
unsigned long waktuSensorSahMulai = 0;    // millis saat sensor mulai terbaca sah terus-menerus

// ============================================================================
// 5. PENGATURAN MODE, AMBANG BATAS & COOLDOWN (SYNC DARI WEB)
// ============================================================================
String modeOperasi          = "auto"; // "auto" (threshold + cooldown) atau "manual" (web)
float targetPpmMin          = 560.0;  // Pompa mulai ON saat PPM < targetPpmMin
float targetPpmMax          = 840.0;  // Pompa selesai & OFF saat PPM >= targetPpmMax
int cooldownMinutes         = 60;     // Maksimal siklus per 60 menit (1 Jam)
bool cooldownEnabled        = true;   // Status katup fitur cooldown dari web (true = aktif, false = bebas aturan)

bool pompaAktif             = false;
bool sedangDosing            = false; // Sedang dalam siklus memompa nutrisi hingga target tercapai
unsigned long waktuMulaiSiklus = 0;   // Timestamp millis saat siklus pemompaan DIMULAI (Rate Limiter)
bool serverInCooldown       = false; // Status cooldown dari server Vercel
int serverCooldownRemaining = 0;     // Sisa detik cooldown dari server Vercel

// Pengaman setelah ESP32 menyala ulang (perbaikan audit ulang R12):
// Setelah restart, ESP32 belum tahu mode, ambang, dan status cooldown dari server. Dulu ia bisa
// langsung dosing di putaran pertama walau server masih dalam masa jeda (cooldown terlewati).
// - Dosing otomatis baru boleh MULAI setelah ada balasan 200 pertama dari server sejak menyala.
// - Cadangan jika server tak bisa dihubungi: setelah ESP32 menyala selama cooldownMinutes
//   (bawaan 60 menit) tanpa sinkron, dosing offline diizinkan (siklus sebelum restart pasti
//   sudah lewat minimal satu masa jeda).
bool sudahSinkron           = false; // true setelah balasan 200 pertama sejak ESP32 menyala

bool laporanMulaiDosing     = false; // Flag lapor ke Vercel: siklus baru saja mulai
bool laporanDosingSelesai    = false; // Flag lapor ke Vercel: target tercapai, pompa mati

// Pengaman mode MANUAL (perbaikan audit #4):
// - Pompa manual dimatikan otomatis setelah BATAS_MANUAL_ON_MS.
// - Pompa manual dimatikan jika tidak ada balasan server selama BATAS_TANPA_BALASAN_MS.
// - Setelah dimatikan pengaman (atau setelah ESP32 baru menyala), perintah ON lama
//   diabaikan sampai web mengirim OFF dulu, lalu ON lagi.
const unsigned long BATAS_MANUAL_ON_MS     = 10UL * 60UL * 1000UL; // 10 menit
const unsigned long BATAS_TANPA_BALASAN_MS = 30UL * 1000UL;        // 30 detik
unsigned long waktuManualOn       = 0;    // millis saat pompa dinyalakan dari saklar web
unsigned long waktuBalasanTerakhir = 0;   // millis saat terakhir dapat balasan sah (HTTP 200)
bool manualTerkunci               = true; // true = abaikan ON sampai web mengirim OFF (aktif sejak boot)

unsigned long waktuKirim    = 0;
const unsigned long INTERVAL_KIRIM_AUTO   = 4000; // Kirim data setiap 4 detik saat AUTO
const unsigned long INTERVAL_KIRIM_MANUAL = 2000; // Kirim data setiap 2 detik saat MANUAL agar sat-set!

// ============================================================================
// 6. PENGATURAN POLARITAS RELAY
// ============================================================================
// Active HIGH: relay MENYALA saat pin HIGH, MATI saat pin LOW
const bool RELAY_ACTIVE_HIGH = true;

void kontrolPompa(bool status) {
  pompaAktif = status;
  bool pinLevel = RELAY_ACTIVE_HIGH ? status : !status;
  digitalWrite(RELAY_PIN, pinLevel ? HIGH : LOW);
  Serial.printf("[POMPA] Status: %s | Pin %d: %s\n", 
                status ? "MENYALA (ON)" : "MATI (OFF)", 
                RELAY_PIN, 
                pinLevel ? "HIGH" : "LOW");
}

// ============================================================================
// FUNGSI MENGHITUNG PPM TDS
// ============================================================================
float hitungPPM(float tegangan) {
  float compensationCoefficient = 1.0 + 0.02 * (temperature - 25.0);
  float compensationVoltage     = tegangan / compensationCoefficient;

  float tdsRaw = (133.42 * compensationVoltage * compensationVoltage * compensationVoltage
                - 255.86 * compensationVoltage * compensationVoltage
                + 857.39 * compensationVoltage) * 0.5;

  float ppmAwal = tdsRaw * calibrationFactor;
  float ppm     = (calibrationSlope * ppmAwal) + calibrationOffset;

  return ppm;
}

// ============================================================================
// FUNGSI SINKRONISASI KE VERCEL (HTTPS) & MENERIMA PERINTAH KONTROL
// ============================================================================
void kirimDataKeVercel(int adcRaw, float teganganRaw, float ppmRaw, float ppmStabil, bool statusPompa) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WIFI] Sedang menunggu koneksi WiFi...");
    return;
  }

#ifdef SERVER_URL_LOKAL
  WiFiClient client;                // Uji lokal: HTTP biasa ke laptop (R13)
#else
  WiFiClientSecure client;
  client.setCACert(ROOT_CA_VERCEL); // Verifikasi sertifikat server (dulu setInsecure, audit #13)
#endif

  HTTPClient http;
  if (!http.begin(client, SERVER_URL)) {
    Serial.println("[HTTP] Gagal inisialisasi koneksi ke server");
    return;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_API_KEY); // Kunci alat dari secrets.h (perbaikan audit #3)

  // Format JSON payload
  String jsonPayload = "{";
  jsonPayload += "\"adcRaw\":" + String(adcRaw) + ",";
  jsonPayload += "\"teganganRaw\":" + String(teganganRaw, 3) + ",";
  jsonPayload += "\"ppmRaw\":" + String(ppmRaw, 1) + ",";
  jsonPayload += "\"ppmStabil\":" + String(ppmStabil, 1) + ",";
  jsonPayload += "\"pompaAktif\":" + String(statusPompa ? "true" : "false") + ",";
  jsonPayload += "\"dosingStarted\":" + String(laporanMulaiDosing ? "true" : "false") + ",";
  jsonPayload += "\"dosingCompleted\":" + String(laporanDosingSelesai ? "true" : "false");
  jsonPayload += "}";

  // Tanda dosing TIDAK dihapus di sini, tetapi setelah server membalas 200 (perbaikan audit ulang R2).
  // Dulu tanda dihapus sebelum kiriman pasti sukses: jika kiriman gagal, laporan "dosing selesai"
  // hilang, siklus tidak terhitung di server, dan pompa bisa langsung dosing lagi.

  Serial.println("[HTTP] Mengirim telemetri ke server...");
  int httpCode = http.POST(jsonPayload);

  if (httpCode > 0) {
    String response = http.getString();
    Serial.printf("[HTTP] Sukses (%d): %s\n", httpCode, response.c_str());
    if (httpCode == 200) {
      waktuBalasanTerakhir = millis(); // Server membalas normal (dipakai pengaman putus koneksi)
    } else if (httpCode == 401) {
      Serial.println("[KEAMANAN] Kunci alat ditolak server! Cek DEVICE_API_KEY di secrets.h sama dengan di Vercel.");
    }

    // Hanya balasan 200 yang berisi perintah kontrol sah (perbaikan audit ulang R1).
    // Balasan error (401/429/500) tidak berisi "state":true, sehingga dulu terbaca sebagai
    // "web mengirim OFF" dan membuka kunci pengaman manual. Pompa tidak diubah di sini;
    // jika server terus error, pengaman 30 detik tanpa balasan tetap mematikan pompa manual.
    if (httpCode != 200) {
      Serial.println("[HTTP] Balasan bukan 200 -> perintah kontrol diabaikan.");
      http.end();
      return;
    }

    // Server sudah menerima laporan dosing (R2). Jika balasan ini hilang padahal server sudah
    // menyimpan, laporan terkirim ulang: siklus bisa terhitung 2x (pompa terkunci lebih lama, arah aman).
    laporanMulaiDosing = false;
    laporanDosingSelesai = false;

    // 1. Parsing Mode Operasi ('auto' vs 'manual')
    if (response.indexOf("\"mode\":\"manual\"") != -1) {
      if (modeOperasi != "manual") {
        Serial.println("[MODE] Mode berganti ke MANUAL");
        modeOperasi = "manual";
        sedangDosing = false;
        waktuManualOn = millis(); // Batas waktu manual dihitung mulai dari pergantian mode
      }
    } else if (response.indexOf("\"mode\":\"auto\"") != -1) {
      if (modeOperasi != "auto") {
        Serial.println("[MODE] Mode berganti ke AUTO");
        modeOperasi = "auto";
        sedangDosing = false;
        kontrolPompa(false); // Pastikan pompa mati dulu saat transisi dari Manual -> Auto
      }
    }

    // 2. Parsing Ambang Batas Nutrisi (target_ppm_min & target_ppm_max) dari Web
    int idxMin = response.indexOf("\"target_ppm_min\":");
    if (idxMin != -1) {
      int startIdx = idxMin + 17;
      int endIdx = response.indexOf(",", startIdx);
      if (endIdx == -1) endIdx = response.indexOf("}", startIdx);
      if (endIdx != -1) {
        float val = response.substring(startIdx, endIdx).toFloat();
        if (val > 0) {
          if (val != targetPpmMin) {
            Serial.printf("[CONFIG] Ambang Batas Min Berubah: %.0f -> %.0f PPM\n", targetPpmMin, val);
            // Cooldown TIDAK direset agar siklus tetap aman!
          }
          targetPpmMin = val;
        }
      }
    }

    int idxMax = response.indexOf("\"target_ppm_max\":");
    if (idxMax != -1) {
      int startIdx = idxMax + 17;
      int endIdx = response.indexOf(",", startIdx);
      if (endIdx == -1) endIdx = response.indexOf("}", startIdx);
      if (endIdx != -1) {
        float val = response.substring(startIdx, endIdx).toFloat();
        if (val > 0) {
          if (val != targetPpmMax) {
            Serial.printf("[CONFIG] Ambang Batas Max Berubah: %.0f -> %.0f PPM\n", targetPpmMax, val);
          }
          targetPpmMax = val;
        }
      }
    }

    // 3. Parsing Jeda Cooldown (Menit) dari Web
    int idxCd = response.indexOf("\"cooldown_minutes\":");
    if (idxCd != -1) {
      int startIdx = idxCd + 19;
      int endIdx = response.indexOf(",", startIdx);
      if (endIdx == -1) endIdx = response.indexOf("}", startIdx);
      if (endIdx != -1) {
        int val = response.substring(startIdx, endIdx).toInt();
        if (val > 0) cooldownMinutes = val;
      }
    }

    // 4. Parsing Status Cooldown & Sisa Detik dari Server (Rate Limiter Sync)
    if (response.indexOf("\"cooldown_enabled\":false") != -1) {
      cooldownEnabled = false;
      serverInCooldown = false;
      serverCooldownRemaining = 0;
      if (!sedangDosing) waktuMulaiSiklus = 0;
    } else if (response.indexOf("\"cooldown_enabled\":true") != -1) {
      cooldownEnabled = true;
    }

    if (cooldownEnabled && response.indexOf("\"in_cooldown\":true") != -1) {
      serverInCooldown = true;
    } else if (response.indexOf("\"in_cooldown\":false") != -1) {
      serverInCooldown = false;
    }

    int idxRem = response.indexOf("\"cooldown_remaining_seconds\":");
    if (idxRem != -1) {
      int startIdx = idxRem + 29;
      int endIdx = response.indexOf(",", startIdx);
      if (endIdx == -1) endIdx = response.indexOf("}", startIdx);
      if (endIdx != -1) {
        serverCooldownRemaining = response.substring(startIdx, endIdx).toInt();
        // Sinkronisasi timer lokal dengan sisa waktu di server
        if (serverInCooldown && serverCooldownRemaining > 0) {
          unsigned long cdTotalMs = (unsigned long)cooldownMinutes * 60UL * 1000UL;
          unsigned long sisaMs = (unsigned long)serverCooldownRemaining * 1000UL;
          if (cdTotalMs >= sisaMs) {
            waktuMulaiSiklus = millis() - (cdTotalMs - sisaMs);
          }
        } else if (!serverInCooldown) {
          if (!sedangDosing) {
            waktuMulaiSiklus = 0;
          }
        }
      }
    }

    // Mode, ambang, dan status cooldown sudah diketahui dari server (R12)
    if (!sudahSinkron) {
      sudahSinkron = true;
      Serial.println("[SINKRON] Data server diterima. Dosing otomatis diizinkan.");
    }

    // 5. Jika mode MANUAL: Eksekusi tombol Saklar Web langsung & cetek seketika!
    if (modeOperasi == "manual") {
      bool serverPumpState = (response.indexOf("\"state\":true") != -1);
      if (!serverPumpState) {
        if (manualTerkunci) Serial.println("[SAFETY] Web mengirim OFF -> kunci pengaman manual dilepas.");
        manualTerkunci = false;        // Web sudah OFF -> ON berikutnya boleh dijalankan
      } else if (manualTerkunci) {
        serverPumpState = false;       // Abaikan perintah ON lama (tekan OFF lalu ON di web)
      }
      if (serverPumpState && !pompaAktif) {
        waktuManualOn = millis();      // Mulai hitung batas waktu menyala manual
      }
      if (pompaAktif != serverPumpState) {
        Serial.printf("[KONTROL MANUAL] Saklar Web Berubah! Pompa -> %s\n", serverPumpState ? "ON (AKTIF)" : "OFF (MATI)");
        kontrolPompa(serverPumpState);
      }
    }
  } else {
    Serial.printf("[HTTP] Gagal kirim (%s)\n", http.errorToString(httpCode).c_str());
#ifdef SERVER_URL_LOKAL
    Serial.println("[MODE UJI LOKAL] Cek: laptop & ESP32 satu WiFi, npm run dev berjalan, IP di SERVER_URL_LOKAL benar, firewall mengizinkan port 3000.");
#else
    char tlsError[100];
    if (client.lastError(tlsError, sizeof(tlsError)) != 0) {
      // Contoh: sertifikat server tidak cocok dengan ROOT_CA_VERCEL (server palsu / Vercel ganti penerbit)
      Serial.printf("[KEAMANAN] Sertifikat server ditolak / TLS gagal: %s\n", tlsError);
    }
#endif
  }

  http.end();
}

// ============================================================================
// SETUP
// ============================================================================
void setup() {
  Serial.begin(115200);
  delay(1000);

  // 1. Konfigurasi ADC ESP32
  analogReadResolution(12);
  analogSetPinAttenuation(TDS_PIN, ADC_11db);

  // 2. Konfigurasi Relay Pompa
  pinMode(RELAY_PIN, OUTPUT);
  kontrolPompa(false);

  Serial.println();
  Serial.println("=========================================");
  Serial.println("   SISTEM MONITORING HIDROPONIK ESP32    ");
  Serial.println("=========================================");
#ifdef SERVER_URL_LOKAL
  Serial.printf("[MODE UJI LOKAL] Kirim ke %s tanpa enkripsi -- hapus SERVER_URL_LOKAL dari secrets.h sebelum dipasang permanen.\n", SERVER_URL);
#else
  Serial.printf("[SERVER] %s (HTTPS)\n", SERVER_URL);
#endif
  Serial.printf("Menghubungkan ke WiFi: %s\n", WIFI_SSID);

  // 3. Konfigurasi WiFi
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.persistent(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempt = 0;
  while (WiFi.status() != WL_CONNECTED && attempt < 40) {
    delay(500);
    Serial.print(".");
    attempt++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WIFI] ALHAMDULILLAH TERHUBUNG!");
    Serial.print("[WIFI] IP ESP32: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n[WIFI] Belum terhubung. Pastikan WiFi 2.4 GHz dan SSID/Password benar.");
  }
}

// ============================================================================
// LOOP UTAMA
// ============================================================================
void loop() {
  // 1. Pembacaan ADC instan
  int adcRaw = analogRead(TDS_PIN);
  float teganganRaw = adcRaw * (3.3 / 4095.0);

  // 2. Perhitungan PPM instan (RAW)
  float ppmRaw = hitungPPM(teganganRaw);

  // 3. Mengambil 10 sampel ADC untuk averaging (Cepat & Responsif)
  long totalADC = 0;
  for (int i = 0; i < JUMLAH_SAMPLE; i++) {
    totalADC += analogRead(TDS_PIN);
    delay(10); // 10ms per sampel (total hanya 100ms)
  }
  float adcAverage = totalADC / (float)JUMLAH_SAMPLE;

  // 4. Tegangan rata-rata
  float teganganAverage = adcAverage * (3.3 / 4095.0);

  // 5. PPM rata-rata
  float ppmAverage = hitungPPM(teganganAverage);

  // 6. Filter EMA
  if (!filterReady) {
    ppmFiltered = ppmAverage;
    filterReady = true;
  } else {
    ppmFiltered = (EMA_ALPHA * ppmAverage) + ((1.0 - EMA_ALPHA) * ppmFiltered);
  }

  // 6b. Cek sensor terbaca (perbaikan audit ulang R11)
  bool sensorSahSekarang = (adcAverage >= BATAS_ADC_SENSOR_MIN);
  if (sensorSahSekarang && !sensorSah) {
    waktuSensorSahMulai = millis(); // Mulai hitung masa stabil
    Serial.println("[SENSOR] Sensor terbaca. Dosing otomatis diizinkan setelah 10 detik stabil.");
  } else if (!sensorSahSekarang && sensorSah) {
    Serial.println("[SENSOR] Tidak terbaca! Cek kabel/probe. Dosing ditahan.");
  }
  sensorSah = sensorSahSekarang;
  bool sensorSiap = sensorSah && (millis() - waktuSensorSahMulai >= SENSOR_STABIL_MS);

  // 6c. Sudah sinkron dengan server, atau cadangan offline setelah satu masa jeda sejak menyala (R12)
  bool cadanganOffline = (millis() >= (unsigned long)cooldownMinutes * 60UL * 1000UL);
  bool sinkronSiap = sudahSinkron || cadanganOffline;

  // 7. KONTROL POMPA NUTRISI OTOMATIS:
  //    Rate Limiter: Maksimal 1 siklus pemompaan per periode cooldown (misal 60 menit)
  float batasTargetMax = (targetPpmMax > targetPpmMin) ? targetPpmMax : targetPpmMin;

  if (modeOperasi == "auto") {
    unsigned long cooldownMs = (unsigned long)cooldownMinutes * 60UL * 1000UL;
    unsigned long sekarangMs = millis();

    // Evaluasi apakah sistem sedang dalam masa cooldown
    bool masihCooldown = false;
    if (!cooldownEnabled) {
      masihCooldown = false;
      if (!sedangDosing) waktuMulaiSiklus = 0;
    } else {
      masihCooldown = serverInCooldown;
      if (waktuMulaiSiklus > 0) {
        if (sekarangMs - waktuMulaiSiklus < cooldownMs) {
          masihCooldown = true;
        } else {
          if (!serverInCooldown) {
            waktuMulaiSiklus = 0;
            masihCooldown = false;
          }
        }
      }
    }

    if (sedangDosing) {
      // SEDANG DALAM SIKLUS PEMOMPAAN:
      // Pompa terus jalan hingga larutan nutrisi merata mencapai batas max
      const unsigned long BATAS_MAX_DOSING_MS = 5UL * 60UL * 1000UL; // Safety timeout 5 menit

      if (!sensorSah) {
        // Sensor hilang saat dosing (R11): PPM tidak bisa dipercaya -> hentikan & hitung sebagai siklus
        Serial.println("[SAFETY] Sensor tidak terbaca saat dosing! Mematikan pompa untuk keamanan.");
        kontrolPompa(false);
        sedangDosing = false;
        laporanDosingSelesai = true;
      } else if (ppmFiltered >= batasTargetMax) {
        Serial.printf("[AUTO] TARGET TERCAPAI! PPM (%.1f) >= Batas Max (%.1f) -> Matikan Pompa (OFF)!\n", ppmFiltered, batasTargetMax);
        kontrolPompa(false);
        sedangDosing = false;
        laporanDosingSelesai = true;
        // waktuMulaiSiklus TIDAK DIRESET! Cooldown tetap terhitung dari awal siklus mulai.
      } else if (sekarangMs - waktuMulaiSiklus > BATAS_MAX_DOSING_MS) {
        Serial.println("[SAFETY] Waktu dosing maksimum (5 menit) tercapai! Mematikan pompa untuk keamanan.");
        kontrolPompa(false);
        sedangDosing = false;
        laporanDosingSelesai = true;
      } else {
        if (!pompaAktif) {
          kontrolPompa(true);
        }
      }
    } else {
      // TIDAK SEDANG DOSING:
      if (masihCooldown) {
        // SEDANG COOLDOWN: Pompa dikunci MATI (maks 1x siklus per durasi cooldown)
        if (pompaAktif) {
          Serial.println("[AUTO] Cooldown Aktif! Mengunci pompa MATI (OFF) agar tidak over-nutrisi.");
          kontrolPompa(false);
        }
      } else {
        // COOLDOWN SELESAI / SIAP SIKLUS:
        if (!sensorSiap || !sinkronSiap) {
          // Sensor tidak terbaca / belum stabil 10 detik (R11), atau belum ada data server sejak
          // menyala (R12): jangan mulai dosing, pompa tetap mati
          if (pompaAktif) {
            kontrolPompa(false);
          }
        } else if (ppmFiltered < targetPpmMin) {
          // PPM di bawah ambang minimum -> Nyalakan pompa dan mulai siklus baru!
          Serial.printf("[AUTO] PPM (%.1f) < Batas Min (%.1f) -> MULAI SIKLUS DOSING (ON)!\n", ppmFiltered, targetPpmMin);
          waktuMulaiSiklus = millis(); // Kunci awal siklus (Rate limiting aktif sejak detik ini!)
          sedangDosing = true;
          laporanMulaiDosing = true;
          kontrolPompa(true);
        } else {
          // PPM sudah aman di atas minimum -> Pompa tetap mati (standby)
          if (pompaAktif) {
            kontrolPompa(false);
          }
        }
      }
    }
  }
  // Catatan: Jika mode MANUAL, saklar pompa mengikuti tombol dari Web Vercel,
  // dengan pengaman batas waktu menyala dan pengaman putus koneksi.
  if (modeOperasi == "manual" && pompaAktif) {
    unsigned long sekarangManual = millis();
    if (sekarangManual - waktuManualOn > BATAS_MANUAL_ON_MS) {
      Serial.println("[SAFETY] Pompa manual menyala > 10 menit! Dimatikan otomatis. Tekan OFF lalu ON di web untuk menyalakan lagi.");
      kontrolPompa(false);
      manualTerkunci = true;
    } else if (sekarangManual - waktuBalasanTerakhir > BATAS_TANPA_BALASAN_MS) {
      Serial.println("[SAFETY] Tidak ada balasan server > 30 detik! Pompa manual dimatikan untuk keamanan.");
      kontrolPompa(false);
      manualTerkunci = true;
    }
  }

  // 8. Tampilkan data ke Serial Monitor
  Serial.print("[SENSOR] ADC: ");
  Serial.print(adcRaw);
  Serial.print(" | Volt: ");
  Serial.print(teganganRaw, 3);
  Serial.print("V | PPM RAW: ");
  Serial.print(ppmRaw, 1);
  Serial.print(" | PPM STABIL: ");
  Serial.print(ppmFiltered, 1);
  Serial.print(" ppm | Pompa: ");
  Serial.print(pompaAktif ? "ON" : "OFF");
  Serial.print(" | Mode: ");
  Serial.print(modeOperasi);
  Serial.printf(" [Target: %.0f-%.0f]", targetPpmMin, targetPpmMax);

  if (modeOperasi == "auto") {
    unsigned long cooldownMs = (unsigned long)cooldownMinutes * 60UL * 1000UL;
    unsigned long sekarangMs = millis();
    bool masihCooldown = cooldownEnabled && (serverInCooldown || ((waktuMulaiSiklus > 0) && (sekarangMs - waktuMulaiSiklus < cooldownMs)));

    if (sedangDosing) {
      Serial.printf(" [Dosing Aktif -> Target: %.0f PPM]", batasTargetMax);
    } else if (!cooldownEnabled) {
      if (!sensorSah) {
        Serial.print(" [SENSOR TIDAK TERBACA -> Dosing Ditahan]");
      } else if (!sensorSiap) {
        Serial.print(" [Sensor Stabilisasi 10 dtk -> Dosing Ditahan]");
      } else if (!sinkronSiap) {
        Serial.print(" [Menunggu data server -> Dosing Ditahan]");
      } else {
        Serial.printf(" [Cooldown: NONAKTIF | Siap jika < %.0f PPM]", targetPpmMin);
      }
    } else if (masihCooldown) {
      unsigned long sisaDetik = 0;
      if (waktuMulaiSiklus > 0 && sekarangMs - waktuMulaiSiklus < cooldownMs) {
        sisaDetik = (cooldownMs - (sekarangMs - waktuMulaiSiklus)) / 1000UL;
      } else if (serverCooldownRemaining > 0) {
        sisaDetik = serverCooldownRemaining;
      }
      unsigned long sisaMnt = sisaDetik / 60UL;
      unsigned long sisaDtk = sisaDetik % 60UL;
      Serial.printf(" [Cooldown: %lum %02lus (Maks 1x/periode)]", sisaMnt, sisaDtk);
    } else if (!sensorSah) {
      Serial.print(" [SENSOR TIDAK TERBACA -> Dosing Ditahan]");
    } else if (!sensorSiap) {
      Serial.print(" [Sensor Stabilisasi 10 dtk -> Dosing Ditahan]");
    } else if (!sinkronSiap) {
      Serial.print(" [Menunggu data server -> Dosing Ditahan]");
    } else {
      Serial.printf(" [Siap Siklus Baru jika < %.0f PPM]", targetPpmMin);
    }
  }
  Serial.println();

  // 9. Kirim data telemetri ke API Vercel (2 detik saat MANUAL agar sat-set, 4 detik saat AUTO)
  unsigned long intervalAktif = (modeOperasi == "manual") ? INTERVAL_KIRIM_MANUAL : INTERVAL_KIRIM_AUTO;
  unsigned long sekarang = millis();
  if (sekarang - waktuKirim >= intervalAktif) {
    waktuKirim = sekarang;
    kirimDataKeVercel(adcRaw, teganganAverage, ppmRaw, ppmFiltered, pompaAktif);
  }

  delay(25); // Loop ringan dan responsif
}
