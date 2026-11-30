import { LEVELS } from "#data/cases.js";
import { ATTENTION_CHECK } from "#data/surveyItems.js";

const WEBHOOK_STORAGE_KEY = "medicheck_study_webhook_url_v1";
const BACKUP_STORAGE_KEY = "medicheck_study_backups_v1";

export const TLX_KEYS = [
  "tlx_mental",
  "tlx_physical",
  "tlx_temporal",
  "tlx_performance",
  "tlx_effort",
  "tlx_frustration",
];

/**
 * Exact 51 columns matching google_sheets_webhook.gs COLS.
 * First 48 columns preserve exact compatibility with analysis/analyze_results.py.
 */
export const CSV_COLUMNS = [
  "timestamp", "pid", "pola", "sesi", "version", "case_id",
  "age", "occupation", "app_exp",
  "duration_sec", "uncert_unique", "uncert_ratio", "ragu_clicks", "aid_clicks", "whatif_clicks", "audio_plays",
  "base_triage", "final_triage", "adopt_choice", "adopt_concordant", "epistemic_rating", "helpful_feature",
  "sus_1", "sus_2", "sus_3", "sus_4", "sus_5", "sus_6", "sus_7", "sus_8", "sus_9", "sus_10", "sus_score",
  "accept_1", "accept_2", "accept_3", "accept_4", "accept_5", "accept_mean",
  "tlx_mental", "tlx_physical", "tlx_temporal", "tlx_performance", "tlx_effort", "tlx_frustration", "tlx_mean",
  "qual_best", "qual_improve",
  "attention_check_pass", "preferred_bot", "feature_ratings",
];

const ADOPT_LABELS = {
  self_care: "Rawat Mandiri",
  clinic: "Poli FKTP / Puskesmas",
  er: "Segera IGD",
};

function hasLocalStorage() {
  try {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

function readScaleValue(container, key, index) {
  if (!container) return null;
  const raw = Array.isArray(container) ? container[index] : container[key];
  if (raw === undefined || raw === null || raw === "") return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

/**
 * Compute real psychometric scale scores strictly from participant answers.
 * Never synthesizes missing values — returns null for any incomplete scale.
 *
 * - SUS (0-100): odd items (v - 1), even items (5 - v), sum * 2.5
 * - ACCEPT (1-5): arithmetic mean of 5 items
 * - Raw NASA-TLX (1-10): arithmetic mean of 6 dimensions
 */
export function computeScores({ sus, accept, tlx } = {}) {
  let susComplete = true;
  let susSum = 0;
  for (let i = 1; i <= 10; i += 1) {
    const val = readScaleValue(sus, `sus_${i}`, i - 1);
    if (val === null || val < 1 || val > 5) {
      susComplete = false;
    } else {
      susSum += i % 2 === 1 ? val - 1 : 5 - val;
    }
  }
  const susScore = susComplete ? Math.round(susSum * 2.5 * 100) / 100 : null;

  let acceptComplete = true;
  let acceptSum = 0;
  for (let j = 1; j <= 5; j += 1) {
    const val = readScaleValue(accept, `accept_${j}`, j - 1);
    if (val === null || val < 1 || val > 5) {
      acceptComplete = false;
    } else {
      acceptSum += val;
    }
  }
  const acceptMean = acceptComplete
    ? Math.round((acceptSum / 5) * 100) / 100
    : null;

  let tlxComplete = true;
  let tlxSum = 0;
  TLX_KEYS.forEach((key, idx) => {
    const val = readScaleValue(tlx, key, idx);
    if (val === null || val < 1 || val > 10) {
      tlxComplete = false;
    } else {
      tlxSum += val;
    }
  });
  const tlxMean = tlxComplete ? Math.round((tlxSum / 6) * 100) / 100 : null;

  return {
    susScore,
    acceptMean,
    tlxMean,
    isComplete: susComplete && acceptComplete && tlxComplete,
  };
}

/**
 * Build one flat session row matching google_sheets_webhook.gs COLS and
 * analysis/analyze_results.py schema. Zero auto-synthesized questionnaire values.
 */
export function buildSessionRow({
  context = {},
  roundConfig = {},
  demographics = {},
  telemetry = {},
  evalData = {},
  survey = {},
  finalFeedback = {},
} = {}) {
  const durationSec = Number.isFinite(telemetry.durationSec)
    ? Math.max(0, Math.round(telemetry.durationSec))
    : telemetry.startedAt
      ? Math.max(1, Math.round((Date.now() - telemetry.startedAt) / 1000))
      : 0;

  const baseLevel = String(evalData.baseLevel || "").toLowerCase();
  const effectiveLevel = String(evalData.effectiveLevel || baseLevel || "").toLowerCase();
  const expectedAdoptKey =
    (baseLevel && LEVELS[baseLevel] && LEVELS[baseLevel].adoptKey) ||
    (evalData.levelMeta && evalData.levelMeta.adoptKey) ||
    (LEVELS[effectiveLevel] && LEVELS[effectiveLevel].adoptKey) ||
    "";

  const adoptChoiceKey = survey.adoptChoice || "";
  const adoptConcordant =
    adoptChoiceKey && expectedAdoptKey
      ? adoptChoiceKey === expectedAdoptKey
        ? 1
        : 0
      : "";

  const scores = computeScores({
    sus: survey.sus,
    accept: survey.accept,
    tlx: survey.tlx,
  });

  let attentionCheckPass = "";
  if (
    survey.attentionCheck !== undefined &&
    survey.attentionCheck !== null &&
    survey.attentionCheck !== ""
  ) {
    attentionCheckPass =
      Number(survey.attentionCheck) === ATTENTION_CHECK.expectedValue ? 1 : 0;
  }

  let featureRatingsStr = "";
  if (
    finalFeedback.featureRatings &&
    typeof finalFeedback.featureRatings === "object" &&
    Object.keys(finalFeedback.featureRatings).length > 0
  ) {
    featureRatingsStr = JSON.stringify(finalFeedback.featureRatings);
  }

  const row = {
    timestamp: new Date().toISOString(),
    pid: context.pid || "",
    pola: context.pola ?? "",
    sesi: roundConfig.sesi ?? "",
    version: roundConfig.version || "",
    case_id: roundConfig.caseId || "",
    age: demographics.age ?? "",
    occupation: demographics.occupation || "",
    app_exp: demographics.appExp ?? demographics.app_exp ?? "",
    duration_sec: durationSec,
    uncert_unique: Number.isFinite(evalData.uniqueUncertCount)
      ? evalData.uniqueUncertCount
      : 0,
    uncert_ratio: Number.isFinite(evalData.uncertRatio)
      ? evalData.uncertRatio.toFixed(2)
      : "0.00",
    ragu_clicks: Number.isFinite(telemetry.raguClicks) ? telemetry.raguClicks : 0,
    aid_clicks: Number.isFinite(telemetry.aidClicks) ? telemetry.aidClicks : 0,
    whatif_clicks: Number.isFinite(telemetry.whatIfClicks)
      ? telemetry.whatIfClicks
      : 0,
    audio_plays: 0,
    base_triage: baseLevel ? baseLevel.toUpperCase() : "",
    final_triage: effectiveLevel ? effectiveLevel.toUpperCase() : "",
    adopt_choice: adoptChoiceKey
      ? ADOPT_LABELS[adoptChoiceKey] || adoptChoiceKey
      : "",
    adopt_concordant: adoptConcordant,
    epistemic_rating:
      survey.epistemicRating !== undefined &&
      survey.epistemicRating !== null &&
      survey.epistemicRating !== ""
        ? Number(survey.epistemicRating)
        : "",
    helpful_feature:
      finalFeedback.helpfulFeature || survey.helpfulFeature || "",
    sus_score: scores.susScore !== null ? scores.susScore : "",
    accept_mean: scores.acceptMean !== null ? scores.acceptMean : "",
    tlx_mean: scores.tlxMean !== null ? scores.tlxMean : "",
    qual_best: String(finalFeedback.qualBest ?? survey.qualBest ?? "").trim(),
    qual_improve: String(
      finalFeedback.qualImprove ?? survey.qualImprove ?? ""
    ).trim(),
    attention_check_pass: attentionCheckPass,
    preferred_bot: finalFeedback.preferredBot || "",
    feature_ratings: featureRatingsStr,
  };

  for (let i = 1; i <= 10; i += 1) {
    const val = readScaleValue(survey.sus, `sus_${i}`, i - 1);
    row[`sus_${i}`] = val !== null ? val : "";
  }
  for (let j = 1; j <= 5; j += 1) {
    const val = readScaleValue(survey.accept, `accept_${j}`, j - 1);
    row[`accept_${j}`] = val !== null ? val : "";
  }
  TLX_KEYS.forEach((key, idx) => {
    const val = readScaleValue(survey.tlx, key, idx);
    row[key] = val !== null ? val : "";
  });

  return row;
}

/**
 * Resolve Google Sheets webhook URL (AdminDrawer localStorage override > Vite env var).
 */
export function getWebhookUrl() {
  if (hasLocalStorage()) {
    try {
      const override = window.localStorage.getItem(WEBHOOK_STORAGE_KEY);
      if (override && override.trim()) {
        return override.trim();
      }
    } catch {
      // Ignore storage access errors
    }
  }
  const envUrl =
    typeof import.meta !== "undefined" &&
    import.meta.env &&
    typeof import.meta.env.VITE_SHEETS_WEBHOOK_URL === "string"
      ? import.meta.env.VITE_SHEETS_WEBHOOK_URL.trim()
      : "";
  return envUrl;
}

export function saveWebhookUrl(url) {
  const clean = String(url || "").trim();
  if (!hasLocalStorage()) return clean;
  try {
    if (clean) {
      window.localStorage.setItem(WEBHOOK_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(WEBHOOK_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
  return clean;
}

/**
 * Submit one or more session rows to Google Apps Script webhook with graceful
 * no-cors fallback for Apps Script 302 redirects.
 */
export async function submitToGoogleSheets(rows, webhookUrl) {
  const targetUrl = String(webhookUrl || getWebhookUrl() || "").trim();
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    return {
      ok: false,
      mode: "local_only",
      error: "Webhook URL belum dikonfigurasi.",
    };
  }
  if (typeof fetch !== "function") {
    return {
      ok: false,
      mode: "unsupported",
      error: "Fetch API tidak tersedia pada lingkungan ini.",
    };
  }

  const payload = Array.isArray(rows) ? rows : [rows];
  const body = JSON.stringify(payload);

  try {
    const res = await fetch(targetUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
    });
    if (res.ok) {
      return { ok: true, mode: "cors", error: null };
    }
    return {
      ok: false,
      mode: "cors",
      error: `Server mengembalikan status ${res.status}`,
    };
  } catch {
    // Google Apps Script often blocks reading CORS response after 302 redirect; retry with no-cors.
    try {
      await fetch(targetUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body,
      });
      return { ok: true, mode: "no-cors", error: null };
    } catch (fallbackErr) {
      return {
        ok: false,
        mode: "offline",
        error: String(
          (fallbackErr && fallbackErr.message) || fallbackErr || "Gagal mengirim data."
        ),
      };
    }
  }
}

export function getLocalBackups() {
  if (!hasLocalStorage()) return [];
  try {
    const raw = window.localStorage.getItem(BACKUP_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalBackup(rows) {
  const incoming = Array.isArray(rows) ? rows : [rows];
  const existing = getLocalBackups();
  const merged = [...existing];

  incoming.forEach((rec) => {
    if (!rec || typeof rec !== "object") return;
    const idx = merged.findIndex(
      (item) =>
        String(item.pid).toUpperCase() === String(rec.pid).toUpperCase() &&
        Number(item.sesi) === Number(rec.sesi) &&
        String(item.version).toLowerCase() === String(rec.version).toLowerCase()
    );
    if (idx >= 0) {
      merged[idx] = rec;
    } else {
      merged.push(rec);
    }
  });

  if (hasLocalStorage()) {
    try {
      window.localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota errors
    }
  }
  return merged;
}

export function clearLocalBackups() {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.removeItem(BACKUP_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function escapeCsvCell(value) {
  if (value === undefined || value === null) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Serialize session rows into an RFC 4180 CSV string with exact CSV_COLUMNS order.
 */
export function exportRowsToCsv(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const header = CSV_COLUMNS.join(",");
  const lines = list.map((row) =>
    CSV_COLUMNS.map((col) => escapeCsvCell(row ? row[col] : "")).join(",")
  );
  return [header, ...lines].join("\n");
}

/**
 * Trigger browser CSV download for offline backup or AdminDrawer export.
 */
export function downloadCsv(rows, filename = "medicheck_study_data.csv") {
  if (typeof document === "undefined" || typeof Blob === "undefined") return;
  const csv = exportRowsToCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
