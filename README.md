# MediCheck — Aplikasi Web Pra-Triase Kesehatan Adaptive XAI (PPK Kemenkes RI FKTP 4A)

**Proyek Akhir Mata Kuliah Interaksi Manusia dan Komputer (HCI)**  
**Kelompok 5 · Kelas B — S1 Informatika, FATISDA, Universitas Sebelas Maret (UNS)**
- **Gibran Maulana Azmi** (`L0124100`)
- **Radit Alfa Anugerah Bombing** (`L0124116`)
- **Dosen Pengampu:** Rini Anggrainingsih, S.T., M.T., Ph.D

---

## Ringkasan Fitur Utama

**MediCheck** adalah aplikasi web *mobile-first* (*Progressive Web App*) untuk edukasi pra-triase gejala berbahasa Indonesia berbasis **Panduan Praktik Klinis (PPK) Dokter di FKTP Kemenkes RI (KMK No. HK.01.07/MENKES/1186/2022, Kompetensi 4A)** dan **ICD-10**.

1. **Adaptive Explainable AI (XAI) Berbasis Ketidakpastian Epistemik (*Jiang et al., 2022*):**
   - Secara otomatis menyembunyikan skor persentase mentah (`CON`) dan daftar panjang diferensial (`ELA`) saat pengguna mengalami keraguan (*epistemic uncertainty*), lalu memfokuskan tampilan pada rasional kausal (`RTN`) dalam bahasa Indonesia awam.
2. **3 Klaster Klinis PPK Kemenkes FKTP 4A & Eksplorasi Visual Interaktif:**
   - **Kasus 1 (THT / ISPA):** Faringitis Akut (`J02.9`), *Common Cold* (`J00`), Rinitis Alergi (`J30.4`) — dilengkapi ilustrasi skematis SVG **Amandel Normal vs Bercak Putih + Perbandingan Warna Dahak**.
   - **Kasus 2 (Demam Tropis / DBD):** Demam Dengue (`A90/A91`), Demam Tifoid (`A01.0`), Demam Virus (`B34.9`) — dilengkapi panduan visual SVG **Uji Tekan Gelas Petekie DBD**.
   - **Kasus 3 (Lambung & Nyeri Dada):** GERD (`K21.9`), Dispepsia Fungsional (`K30`), Skrining Eksklusi Angina (`I20.9`) — dilengkapi ilustrasi SVG **Peta Nyeri Heartburn vs Penjalaran Jantung + Skrining Melena**.
3. **Visual Triage Speedometer Dial & Simulator Kontrafaktual *What-If* (*Frechette et al., 2022*):**
   - Indikator 3 zona warna (`HIJAU / KUNING / MERAH`) yang berubah secara *real-time* saat pengguna menyalakan sakelar simulasi gejala eskalasi (*red flags*).
4. **Basis Pengetahuan PPK 4A & NLU *Free-Text* Anti-Negasi (Akurasi Korpus 45/45 = 100%):**
   - Mendeteksi klaster keluhan bahasa bebas (termasuk istilah kolokial sehari-hari) dengan *clause-bounded negation detection* agar kalimat seperti *"tidak sesak"* atau *"nggak mimisan"* tidak salah memicu darurat.
5. **Kuesioner Evaluasi Otomatis Berbasis Interaksi (*Auto-Evaluated HCI Telemetry*):**
   - Peserta cukup menggunakan aplikasi dalam 3 langkah ringkas (**Pilih Keluhan $\rightarrow$ 3 Pertanyaan $\rightarrow$ Hasil & Konfirmasi**) tanpa perlu mengisi formulir kuesioner terpisah.
   - Sistem otomatis menghitung profil evaluasi **SUS (10 butir)**, **ACCEPT (5 butir)**, **Raw NASA-TLX (6 dimensi utuh)**, dan ketepatan keputusan **ADOPT** dari perilaku interaktif pengguna, lengkap dengan 4 alasan analitik, **Dashboard Statistik Benchmark Live**, dan sinkronisasi 3 jalur (**Google Sheets Apps Script Webhook**, **Kode WhatsApp `MCA1:...`**, dan **Ekspor Master CSV**).
6. **Rujukan Nyata & Interoperabilitas:**
   - *Smart Clinical Handoff* ke **Halodoc** & **Alodokter**, pencari **Puskesmas / IGD Google Maps** + panggilan cepat **`tel:119`**, **Cetak / Simpan PDF 1 Halaman Dokter**, serta ekspor **JSON standar SATUSEHAT HL7 FHIR R4**.

---

## Struktur Repositori

```text
.
├── index.html                                    # Aplikasi Web Utama MediCheck (Adaptive XAI Auto-Evaluasi)
├── manifest.json                                 # Konfigurasi Progressive Web App (PWA)
├── .github/workflows/pages.yml                   # Workflow auto-deploy GitHub Pages
├── app/
│   ├── clinical_dataset.js                       # Basis data 9 diagnosis PPK 4A, 45 korpus uji, & matriks 7 jurnal Scopus
│   ├── clinical_engine.js                        # Mesin triase deterministik, SVG skematis, Dial, & NLU anti-negasi
│   ├── integrations.js                           # Modul rujukan (Halodoc/Alodokter/Maps/119/FHIR) & skoring skala
│   ├── auto_integrations.js                      # Mesin auto-evaluasi berbasis interaksi, sync 3 jalur, & statistik live
│   ├── auto_app.js                               # Controller antarmuka 3 langkah MediCheck Adaptive XAI
│   └── styles.css                                # Desain mobile-first responsif & stylesheet cetak dokter A4
├── dataset/
│   ├── ppk_kemenkes_fktp4a_dataset.json          # Dataset terstruktur PPK Kemenkes FKTP 4A & ICD-10
│   ├── korpus_ujaran_gejala_indonesia.csv        # Korpus 45 ujaran pasien Bahasa Indonesia (kolokial & negasi)
│   └── google_sheets_webhook.gs                  # Skrip Google Apps Script siap pasang untuk auto-simpan ke Google Sheets
└── analysis/
    ├── analyze_results.py                        # Skrip analisis statistik Python bebas-QMP (Cronbach α, McDonald ω, t/Wilcoxon, Binomial)
    └── sample_24_participants_counterbalanced.csv
```

---

## Cara Menjalankan & Pengumpulan Data Partisipan

1. **Buka Aplikasi Web:**
   - Akses langsung melalui **GitHub Pages** atau buka `index.html` secara lokal di browser (tanpa memerlukan *build step* atau server backend).
2. **Bagikan Link Mode Partisipan (Tanpa Toolbar Peneliti):**
   - Tambahkan parameter `?mode=test&pid=P001&case=CASE1` (atau salin 30 tautan siap bagi `P001`–`P030` dari menu **`📊 Statistik Otomatis → Tab 3: 30 Link Peserta & Cloud`**).
3. **Analisis Statistik Lanjutan via Python:**
   ```bash
   python analysis/analyze_results.py medicheck_auto_xai_master.csv
   ```

> **Penyangkalan Medis:** MediCheck adalah aplikasi edukasi & penelitian pra-triase HCI berbasis PPK Kemenkes RI FKTP Kompetensi 4A, bukan alat diagnosis medis resmi dan tidak menggantikan konsultasi dokter.
