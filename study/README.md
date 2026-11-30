# MediCheck Study — Panduan Deploy Vercel (Standalone)

Aplikasi ini dirancang berdiri sendiri (*standalone*) di direktori `study/` agar langsung siap di-deploy ke Vercel dengan konfigurasi **Root Directory = `study`**. Seluruh data evaluasi peserta (SUS 10 butir, ACCEPT 5 butir, Raw NASA-TLX 6 dimensi, ADOPT, attention check, dan preferensi akhir) berasal murni dari jawaban peserta dan langsung kompatibel dengan pipeline statistik `analysis/analyze_results.py`.

## Deploy dalam 3 Langkah

### Langkah 1 — Pasang Webhook Google Sheets
1. Buat Google Sheets kosong baru, lalu buka **Extensions -> Apps Script**.
2. Salin seluruh isi [google_sheets_webhook.gs](./google_sheets_webhook.gs) ke editor Apps Script dan simpan (**Save**).
3. Klik **Deploy -> New deployment -> Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Klik **Deploy**, berikan izin akses, lalu salin URL Web App (berakhiran `/exec`).

### Langkah 2 — Deploy ke Vercel
1. Hubungkan repositori ini ke Vercel (**Add New -> Project**).
2. Atur pengaturan proyek:
   - **Root Directory:** `study`
   - **Framework Preset:** `Vite` (otomatis terdeteksi)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Tambahkan **Environment Variable**:
   - Key: `VITE_SHEETS_WEBHOOK_URL`
   - Value: URL `/exec` dari Langkah 1 (lihat `.env.example`)
4. Klik **Deploy**. File `vercel.json` sudah menyiapkan rewrite SPA (`/(.*) -> /index.html`).

### Langkah 3 — Bagikan Tautan Peserta & Kelola Data (`?admin=1`)
1. Buka URL aplikasi dengan menambahkan `?admin=1` di akhir alamat (misal `https://domain-anda.vercel.app/?admin=1`) untuk menampilkan **Panel Peneliti** tersembunyi.
2. Dari Panel Peneliti, Anda dapat:
   - Mengatur atau mengganti URL Webhook Google Sheets secara lokal untuk pengujian.
   - Menyalin tautan peserta yang sudah *counterbalanced* lintas 4 track (`G1`–`G4`), misalnya:
     - `?track=G1&pid=P001`
     - `?track=G2&pid=P002`
     - `?track=G3&pid=P003`
     - `?track=G4&pid=P004`
   - Mengekspor cadangan sesi lokal sebagai CSV siap analisis dengan `python3 analysis/analyze_results.py <file.csv>`.

## Pengembangan Lokal

```bash
cd study
cp .env.example .env.local
npm install
npm run dev
```
