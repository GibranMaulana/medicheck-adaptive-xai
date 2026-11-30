/**
 * MediCheck Study · Google Apps Script Webhook (Standalone)
 * Pengumpulan data evaluasi otomatis langsung ke Google Sheets tanpa login peserta.
 *
 * Cara pasang (2 menit, gratis):
 * 1. Buat Google Sheets baru -> buka menu Extensions -> Apps Script.
 * 2. Hapus isi awal, tempel seluruh skrip ini, lalu klik Save.
 * 3. Klik Deploy -> New deployment -> pilih Type: Web app.
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Klik Deploy, salin Web app URL (berakhiran /exec), lalu set sebagai
 *    environment variable VITE_SHEETS_WEBHOOK_URL di Vercel atau tempel di
 *    panel peneliti (?admin=1).
 */
const COLS = [
  "timestamp", "pid", "pola", "sesi", "version", "case_id",
  "age", "occupation", "app_exp",
  "duration_sec", "uncert_unique", "uncert_ratio", "ragu_clicks", "aid_clicks", "whatif_clicks", "audio_plays",
  "base_triage", "final_triage", "adopt_choice", "adopt_concordant", "epistemic_rating", "helpful_feature",
  "sus_1", "sus_2", "sus_3", "sus_4", "sus_5", "sus_6", "sus_7", "sus_8", "sus_9", "sus_10", "sus_score",
  "accept_1", "accept_2", "accept_3", "accept_4", "accept_5", "accept_mean",
  "tlx_mental", "tlx_physical", "tlx_temporal", "tlx_performance", "tlx_effort", "tlx_frustration", "tlx_mean",
  "qual_best", "qual_improve",
  "attention_check_pass", "preferred_bot", "feature_ratings"
];

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({
      status: "ok",
      service: "medicheck-study-webhook",
      columns: COLS.length
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(COLS);
    }
    const payload = JSON.parse(e.postData.contents);
    const items = Array.isArray(payload) ? payload : [payload];
    items.forEach(function (row) {
      sheet.appendRow(COLS.map(function (c) {
        return row[c] === undefined || row[c] === null ? "" : row[c];
      }));
    });
    return ContentService
      .createTextOutput(JSON.stringify({ status: "ok", inserted: items.length }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
