/* ============================================================================
 * MediCheck · External Integrations, In-App Zero-QMP Survey Engine,
 * 3-Channel Data Collection & Live In-Browser Statistical Analyzer (Sesi 4-10)
 *
 * 1. Smart Clinical Handoff -> Halodoc & Alodokter (Clipboard + Deep-Link)
 * 2. Faskes & Emergency -> Google Maps (Puskesmas / IGD) + PSC 119 (tel:119)
 * 3. Printable Doctor Summary Sheet + SATUSEHAT HL7 FHIR R4 JSON Exporter
 * 4. In-App Zero-QMP Questionnaire (SUS 10 ID, ACCEPT 5, Raw NASA-TLX 6)
 * 5. Triple-Redundancy Data Sync (Cloud Webhook + WhatsApp MC1 Code + Local CSV)
 * 6. Live In-Browser Paired Statistics (Cronbach alpha, Paired t, Wilcoxon, McNemar)
 * ============================================================================ */
(function (global) {
  "use strict";

  const MC = (global.MediCheck = global.MediCheck || {});
  const STORAGE_KEY = "medicheck_sessions_v2";
  const CLOUD_CFG_KEY = "medicheck_cloud_cfg_v1";
  const GFORM_CFG_KEY = "medicheck_gform_cfg_v1";

  /* 6 Counterbalanced Patterns across 3 clinical cases (24-30 participants, 4-5 per pattern) */
  const PATTERNS = {
    1: { id: 1, s1: { version: "v1", caseId: "CASE1" }, s2: { version: "v2", caseId: "CASE2" } },
    2: { id: 2, s1: { version: "v2", caseId: "CASE1" }, s2: { version: "v1", caseId: "CASE2" } },
    3: { id: 3, s1: { version: "v1", caseId: "CASE2" }, s2: { version: "v2", caseId: "CASE3" } },
    4: { id: 4, s1: { version: "v2", caseId: "CASE2" }, s2: { version: "v1", caseId: "CASE3" } },
    5: { id: 5, s1: { version: "v1", caseId: "CASE3" }, s2: { version: "v2", caseId: "CASE1" } },
    6: { id: 6, s1: { version: "v2", caseId: "CASE3" }, s2: { version: "v1", caseId: "CASE1" } }
  };

  /* Exact Zero-QMP Instruments (04_Instrumen_Evaluasi_Bebas_QMP.md) */
  const QUESTIONNAIRE = {
    SUS_ITEMS: [
      { id: "sus_1", num: 1, polarity: "+", text: "Saya berpikir akan menggunakan sistem ini lagi." },
      { id: "sus_2", num: 2, polarity: "-", text: "Saya merasa sistem ini rumit untuk digunakan." },
      { id: "sus_3", num: 3, polarity: "+", text: "Saya merasa sistem ini mudah digunakan." },
      { id: "sus_4", num: 4, polarity: "-", text: "Saya membutuhkan bantuan dari orang lain atau teknisi dalam menggunakan sistem ini." },
      { id: "sus_5", num: 5, polarity: "+", text: "Saya merasa fitur-fitur sistem ini berjalan dengan semestinya." },
      { id: "sus_6", num: 6, polarity: "-", text: "Saya merasa ada banyak hal yang tidak konsisten (tidak serasi) pada sistem ini." },
      { id: "sus_7", num: 7, polarity: "+", text: "Saya merasa orang lain akan memahami cara menggunakan sistem ini dengan cepat." },
      { id: "sus_8", num: 8, polarity: "-", text: "Saya merasa sistem ini membingungkan." },
      { id: "sus_9", num: 9, polarity: "+", text: "Saya merasa tidak ada hambatan dalam menggunakan sistem ini." },
      { id: "sus_10", num: 10, polarity: "-", text: "Saya perlu membiasakan diri terlebih dahulu sebelum menggunakan sistem ini." }
    ],
    ACCEPT_ITEMS: [
      { id: "accept_1", num: 1, text: "Penjelasan hasil yang diberikan chatbot ini masuk akal bagi saya." },
      { id: "accept_2", num: 2, text: "Saya merasa alasan di balik saran chatbot ini transparan dan mudah dipahami." },
      { id: "accept_3", num: 3, text: "Saya memercayai rekomendasi tindak lanjut yang diberikan oleh chatbot ini." },
      { id: "accept_4", num: 4, text: "Penjelasan yang disajikan membantu saya memahami kondisi gejala saya dengan lebih tenang." },
      { id: "accept_5", num: 5, text: "Saya bersedia mempertimbangkan saran chatbot ini sebagai persiapan sebelum ke dokter." }
    ],
    TLX_ITEMS: [
      { id: "tlx_mental", label: "Tuntutan Mental (Mental Demand)", desc: "Seberapa besar aktivitas berpikir & konsentrasi yang dibutuhkan untuk memahami pertanyaan dan hasil?", low: "1 · Sangat Ringan", high: "10 · Sangat Berat" },
      { id: "tlx_physical", label: "Tuntutan Fisik (Physical Demand)", desc: "Seberapa besar usaha fisik (menggulir/mengetuk layar) yang dibutuhkan?", low: "1 · Sangat Ringan", high: "10 · Sangat Berat" },
      { id: "tlx_temporal", label: "Tuntutan Waktu (Temporal Demand)", desc: "Seberapa terburu-buru atau tertekan waktu yang Anda rasakan selama memakai chatbot?", low: "1 · Sangat Santai", high: "10 · Sangat Terburu" },
      { id: "tlx_performance", label: "Kegagalan Kinerja (Performance)", desc: "Seberapa tidak berhasil / tidak puas Anda dalam menyelesaikan pemeriksaan gejala ini?", low: "1 · Sangat Berhasil", high: "10 · Sangat Gagal" },
      { id: "tlx_effort", label: "Usaha (Effort)", desc: "Seberapa keras Anda harus berusaha memahami istilah medis dan alasan rekomendasi chatbot?", low: "1 · Sangat Mudah", high: "10 · Sangat Sulit" },
      { id: "tlx_frustration", label: "Tingkat Frustrasi (Frustration)", desc: "Seberapa bingung, cemas, atau frustrasi Anda selama menggunakan chatbot ini?", low: "1 · Sangat Tenang", high: "10 · Sangat Frustrasi" }
    ]
  };

  /* Master CSV columns — 100% compatible with analysis/analyze_results.py */
  const MASTER_CSV_COLS = [
    "timestamp", "pid", "pola", "sesi", "version", "case_id",
    "age", "occupation", "app_exp",
    "duration_sec", "uncert_unique", "uncert_ratio", "ragu_clicks", "aid_clicks", "whatif_clicks", "audio_plays",
    "base_triage", "final_triage", "adopt_choice", "adopt_concordant", "epistemic_rating", "helpful_feature",
    "sus_1", "sus_2", "sus_3", "sus_4", "sus_5", "sus_6", "sus_7", "sus_8", "sus_9", "sus_10", "sus_score",
    "accept_1", "accept_2", "accept_3", "accept_4", "accept_5", "accept_mean",
    "tlx_mental", "tlx_physical", "tlx_temporal", "tlx_performance", "tlx_effort", "tlx_frustration", "tlx_mean",
    "qual_best", "qual_improve"
  ];

  const DEFAULT_CLOUD_CFG = {
    webhookUrl: "",
    researcherWa: ""
  };

  const DEFAULT_GFORM_CFG = {
    baseUrl: "https://docs.google.com/forms/d/e/1FAIpQLSf_GANTI_DENGAN_ID_FORM_ASLI/viewform",
    entries: {
      pid: "entry.100001", pola: "entry.100002", sesi: "entry.100003", version: "entry.100004",
      caseId: "entry.100005", uncertRatio: "entry.100006", triage: "entry.100007", adopt: "entry.100008"
    }
  };

  /* --------------------------------------------------------------------------
   * Config & Clipboard Helpers
   * -------------------------------------------------------------------------- */
  function getCloudConfig() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(CLOUD_CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            webhookUrl: String(parsed.webhookUrl || ""),
            researcherWa: String(parsed.researcherWa || "")
          };
        }
      }
    } catch (_) {}
    return { webhookUrl: DEFAULT_CLOUD_CFG.webhookUrl, researcherWa: DEFAULT_CLOUD_CFG.researcherWa };
  }

  function saveCloudConfig(cfg) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify({
          webhookUrl: String((cfg && cfg.webhookUrl) || "").trim(),
          researcherWa: String((cfg && cfg.researcherWa) || "").replace(/[^\d]/g, "")
        }));
      }
    } catch (_) {}
  }

  function getGFormConfig() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(GFORM_CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.baseUrl && parsed.entries) return parsed;
      }
    } catch (_) {}
    return JSON.parse(JSON.stringify(DEFAULT_GFORM_CFG));
  }

  function saveGFormConfig(cfg) {
    try {
      if (global.localStorage) global.localStorage.setItem(GFORM_CFG_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  function copyToClipboard(text) {
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      if (typeof document === "undefined") return false;
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch (_) {
      return false;
    }
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* --------------------------------------------------------------------------
   * 1. Smart Clinical Handoff Text + Halodoc / Alodokter Deep-Link
   * -------------------------------------------------------------------------- */
  function buildClinicalSummaryText(evalData, state) {
    const ds = evalData.doctorSummary;
    const nowStr = new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
    const lines = [
      "=== RINGKASAN PRA-TRIASE MEDICHECK (PPK KEMENKES FKTP 4A) ===",
      "Waktu: " + nowStr + " | ID Sesi: " + state.pid + " (" + state.version + ")",
      "Klaster Keluhan: " + ds.caseTitle,
      "Tingkat Urgensi: ZONA " + ds.triageCode + " — " + ds.triageAction,
      "Referensi ICD-10: " + ds.icdReference,
      "",
      "Gejala Terkonfirmasi:",
      ...ds.confirmed.map(x => "- " + x),
      "",
      "Perlu Pemeriksaan Fisik / Klarifikasi Dokter (Poin Ragu):",
      ...ds.needsPhysicalCheck.map(x => "- " + x)
    ];
    if (state.freeTextNote) {
      lines.push("", "Catatan Awal Pasien:", '"' + state.freeTextNote + '"');
    }
    if (ds.whatIfSimulated.length > 0) {
      lines.push("", "Simulasi What-If Diuji:", ...ds.whatIfSimulated.map(x => "- " + x));
    }
    lines.push("", "Catatan: Ringkasan ini merupakan hasil simulasi pra-triase edukatif MediCheck (bukan diagnosis resmi dokter).");
    return lines.join("\n");
  }

  function handoffToHalodoc(evalData, state, onToast) {
    const summary = buildClinicalSummaryText(evalData, state);
    copyToClipboard(summary).then(function () {
      if (onToast) onToast("Ringkasan keluhan tersalin! Tempel (Paste) langsung di chat Dokter Halodoc.");
    });
    global.open("https://www.halodoc.com/tanya-dokter", "_blank", "noopener,noreferrer");
  }

  function handoffToAlodokter(evalData, state, onToast) {
    const summary = buildClinicalSummaryText(evalData, state);
    copyToClipboard(summary).then(function () {
      if (onToast) onToast("Ringkasan keluhan tersalin! Membuka layanan Chat Dokter Alodokter.");
    });
    global.open("https://www.alodokter.com/cari-dokter", "_blank", "noopener,noreferrer");
  }

  /* --------------------------------------------------------------------------
   * 2. Google Maps Faskes / IGD Finder (with Geolocation)
   * -------------------------------------------------------------------------- */
  function openNearestFaskes(level, onToast) {
    const query = level === "red"
      ? "IGD Rumah Sakit terdekat"
      : "Puskesmas atau Klinik Pratama terdekat";
    const fallbackUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      if (onToast) onToast("Membuka pencarian " + query + " di Google Maps...");
      let opened = false;
      const timer = setTimeout(function () {
        if (!opened) {
          opened = true;
          global.open(fallbackUrl, "_blank", "noopener,noreferrer");
        }
      }, 1500);

      navigator.geolocation.getCurrentPosition(
        function (pos) {
          if (opened) return;
          opened = true;
          clearTimeout(timer);
          const lat = pos.coords.latitude.toFixed(5);
          const lng = pos.coords.longitude.toFixed(5);
          const geoUrl = "https://www.google.com/maps/search/" + encodeURIComponent(query) + "/@" + lat + "," + lng + ",14z";
          global.open(geoUrl, "_blank", "noopener,noreferrer");
        },
        function () {
          if (opened) return;
          opened = true;
          clearTimeout(timer);
          global.open(fallbackUrl, "_blank", "noopener,noreferrer");
        },
        { timeout: 1400, maximumAge: 60000 }
      );
    } else {
      global.open(fallbackUrl, "_blank", "noopener,noreferrer");
    }
  }

  /* --------------------------------------------------------------------------
   * 3. SATUSEHAT HL7 FHIR R4 Bundle JSON Exporter
   * -------------------------------------------------------------------------- */
  function buildFhirBundle(evalData, state) {
    const nowIso = new Date().toISOString();
    const ds = evalData.doctorSummary;
    const top = evalData.topDiag;
    return {
      resourceType: "Bundle",
      id: "medicheck-" + state.pid.toLowerCase() + "-" + state.caseId.toLowerCase(),
      type: "collection",
      timestamp: nowIso,
      meta: {
        profile: ["https://fhir.kemkes.go.id/r4/StructureDefinition/PreTriageBundlePoC"],
        tag: [{ system: "https://medicheck.uns.ac.id/hci", code: "adaptive-xai-pretriage", display: "MediCheck Adaptive XAI PoC" }]
      },
      entry: [
        {
          resource: {
            resourceType: "QuestionnaireResponse",
            status: "completed",
            authored: nowIso,
            subject: { display: "Peserta Simulasi " + state.pid },
            item: (state.answers || []).map(function (a, i) {
              const q = evalData.caseData.questions[i];
              return {
                linkId: q ? q.id : "q" + (i + 1),
                text: q ? q.text : "",
                answer: [{ valueString: a ? a.label : "Belum dijawab" }]
              };
            })
          }
        },
        {
          resource: {
            resourceType: "Condition",
            clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: "active" }] },
            verificationStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-ver-status", code: "provisional" }] },
            code: {
              coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: top.icd, display: top.name }],
              text: ds.caseTitle
            },
            note: ds.needsPhysicalCheck.map(function (n) { return { text: "Perlu klarifikasi fisik: " + n }; })
          }
        },
        {
          resource: {
            resourceType: "RiskAssessment",
            status: "final",
            occurrenceDateTime: nowIso,
            prediction: [
              {
                outcome: { text: "ZONA " + ds.triageCode + " — " + ds.triageAction },
                qualitativeRisk: { coding: [{ code: evalData.effectiveLevel, display: ds.triageCode }] }
              }
            ],
            note: evalData.causalReasons.map(function (r) { return { text: r }; })
          }
        }
      ]
    };
  }

  function downloadFhirJson(evalData, state, onToast) {
    const bundle = buildFhirBundle(evalData, state);
    const fname = "medicheck_fhir_" + state.pid + "_" + state.caseId + ".json";
    downloadFile(fname, JSON.stringify(bundle, null, 2), "application/json;charset=utf-8");
    if (onToast) onToast("File standar HL7 FHIR (" + fname + ") berhasil diunduh.");
  }

  /* --------------------------------------------------------------------------
   * 4. Scale Scoring (Exact Match with analysis/analyze_results.py)
   * -------------------------------------------------------------------------- */
  function computeScaleScores(row) {
    let susComplete = true;
    let susSum = 0;
    const susAligned = [];
    for (let i = 1; i <= 10; i++) {
      const v = Number(row["sus_" + i]);
      if (!v || v < 1 || v > 5) {
        susComplete = false;
      } else {
        const aligned = i % 2 === 1 ? (v - 1) : (5 - v);
        susSum += aligned;
        susAligned.push(aligned);
      }
    }
    const susScore = susComplete ? Math.round(susSum * 2.5 * 100) / 100 : null;

    let accComplete = true;
    let accSum = 0;
    const accVals = [];
    for (let j = 1; j <= 5; j++) {
      const v = Number(row["accept_" + j]);
      if (!v || v < 1 || v > 5) {
        accComplete = false;
      } else {
        accSum += v;
        accVals.push(v);
      }
    }
    const acceptMean = accComplete ? Math.round((accSum / 5) * 100) / 100 : null;

    let tlxComplete = true;
    let tlxSum = 0;
    const tlxVals = [];
    QUESTIONNAIRE.TLX_ITEMS.forEach(function (item) {
      const v = Number(row[item.id]);
      if (!v || v < 1 || v > 10) {
        tlxComplete = false;
      } else {
        tlxSum += v;
        tlxVals.push(v);
      }
    });
    const tlxMean = tlxComplete ? Math.round((tlxSum / 6) * 100) / 100 : null;

    return {
      susScore: susScore,
      susAligned: susAligned,
      acceptMean: acceptMean,
      accVals: accVals,
      tlxMean: tlxMean,
      tlxVals: tlxVals,
      isComplete: susComplete && accComplete && tlxComplete
    };
  }

  /* --------------------------------------------------------------------------
   * 5. Unified Telemetry + Manual Questionnaire Record & Storage (Program 1)
   * -------------------------------------------------------------------------- */
  function buildTelemetryRecord(evalData, state) {
    const elapsedSec = state.startedAt ? Math.max(1, Math.round((Date.now() - state.startedAt) / 1000)) : 0;
    const adoptMap = { self_care: "Rawat Mandiri", clinic: "Poli FKTP / Puskesmas", er: "Segera IGD" };
    const isCorrectAdopt = state.adoptChoice
      ? (state.adoptChoice === evalData.levelMeta.adoptKey ? 1 : 0)
      : "";
    const demo = state.demographics || {};
    const surv = state.survey || { sus: {}, accept: {}, tlx: {} };

    const rec = {
      timestamp: new Date().toISOString(),
      pid: state.pid,
      pola: state.pola,
      sesi: state.sesi,
      version: state.version,
      case_id: state.caseId,
      age: demo.age || "",
      occupation: demo.occupation || "",
      app_exp: demo.appExp || "",
      duration_sec: elapsedSec,
      uncert_unique: evalData.uniqueUncertCount,
      uncert_ratio: evalData.uncertRatio.toFixed(2),
      ragu_clicks: state.raguClicks,
      aid_clicks: state.aidClicks,
      whatif_clicks: state.whatIfClicks,
      audio_plays: state.audioPlays,
      base_triage: evalData.baseLevel.toUpperCase(),
      final_triage: evalData.effectiveLevel.toUpperCase(),
      adopt_choice: state.adoptChoice ? (adoptMap[state.adoptChoice] || state.adoptChoice) : "Belum dipilih",
      adopt_concordant: isCorrectAdopt,
      epistemic_rating: state.epistemicRating || "",
      helpful_feature: state.helpfulFeature || "",
      qual_best: (surv.qualBest || "").trim(),
      qual_improve: (surv.qualImprove || "").trim()
    };

    for (let i = 1; i <= 10; i++) rec["sus_" + i] = surv.sus && surv.sus["sus_" + i] ? Number(surv.sus["sus_" + i]) : "";
    for (let j = 1; j <= 5; j++) rec["accept_" + j] = surv.accept && surv.accept["accept_" + j] ? Number(surv.accept["accept_" + j]) : "";
    QUESTIONNAIRE.TLX_ITEMS.forEach(function (it) {
      rec[it.id] = surv.tlx && surv.tlx[it.id] ? Number(surv.tlx[it.id]) : "";
    });

    const scores = computeScaleScores(rec);
    rec.sus_score = scores.susScore !== null ? scores.susScore : "";
    rec.accept_mean = scores.acceptMean !== null ? scores.acceptMean : "";
    rec.tlx_mean = scores.tlxMean !== null ? scores.tlxMean : "";
    return rec;
  }

  function getSavedSessions() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveSessionRecord(rec) {
    try {
      const list = getSavedSessions();
      const idx = list.findIndex(x =>
        String(x.pid).toUpperCase() === String(rec.pid).toUpperCase() &&
        Number(x.sesi) === Number(rec.sesi) &&
        String(x.version).toLowerCase() === String(rec.version).toLowerCase()
      );
      if (idx >= 0) list[idx] = rec;
      else list.push(rec);
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return list;
    } catch (_) {
      return [rec];
    }
  }

  function clearAllSessions() {
    try {
      if (global.localStorage) global.localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  }

  /* Channel A: Cloud Google Sheets Webhook Sync */
  function syncRecordToCloud(rec, onStatus) {
    const cfg = getCloudConfig();
    if (!cfg.webhookUrl || !/^https?:\/\//i.test(cfg.webhookUrl)) {
      if (onStatus) onStatus("local_only");
      return Promise.resolve(false);
    }
    if (typeof fetch !== "function") {
      if (onStatus) onStatus("local_only");
      return Promise.resolve(false);
    }
    return fetch(cfg.webhookUrl, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(rec)
    }).then(function () {
      if (onStatus) onStatus("synced");
      return true;
    }).catch(function () {
      if (onStatus) onStatus("failed");
      return false;
    });
  }

  /* Channel B: Compact Participant Share Code (MC1:...) + WhatsApp Handoff */
  function _b64EncodeUtf8(str) {
    if (typeof Buffer !== "undefined") return Buffer.from(str, "utf8").toString("base64");
    return btoa(unescape(encodeURIComponent(str)));
  }

  function _b64DecodeUtf8(b64) {
    if (typeof Buffer !== "undefined") return Buffer.from(b64, "base64").toString("utf8");
    return decodeURIComponent(escape(atob(b64)));
  }

  function encodeParticipantPayload(pid, explicitRows) {
    const rows = explicitRows || getSavedSessions().filter(r => String(r.pid).toUpperCase() === String(pid).toUpperCase());
    if (!rows.length) return "";
    // Compact row array by MASTER_CSV_COLS order to keep WhatsApp message short
    const compact = rows.map(function (r) {
      return MASTER_CSV_COLS.map(function (c) { return r[c] === undefined || r[c] === null ? "" : r[c]; });
    });
    return "MC1:" + _b64EncodeUtf8(JSON.stringify(compact));
  }

  function buildWhatsAppShareUrl(pid, explicitRows) {
    const cfg = getCloudConfig();
    const rows = explicitRows || getSavedSessions().filter(r => String(r.pid).toUpperCase() === String(pid).toUpperCase());
    const code = encodeParticipantPayload(pid, rows);
    const summaryLines = [
      "Halo Tim MediCheck (Kelompok 5B UNS), saya sudah menyelesaikan evaluasi Sesi 1 & 2.",
      "ID Partisipan: " + pid + " (" + rows.length + " sesi tercatat)",
      "",
      "Kode Data Otomatis (salin ke Dashboard Peneliti):",
      code
    ];
    const text = encodeURIComponent(summaryLines.join("\n"));
    const phone = cfg.researcherWa ? cfg.researcherWa.replace(/^0/, "62") : "";
    return phone ? ("https://wa.me/" + phone + "?text=" + text) : ("https://wa.me/?text=" + text);
  }

  function _parseCsvLine(line) {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else cur += ch;
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === ",") { out.push(cur); cur = ""; }
        else cur += ch;
      }
    }
    out.push(cur);
    return out;
  }

  function importPayloadOrCsv(rawText) {
    const text = String(rawText || "").trim();
    if (!text) return { imported: 0, error: "Input kosong." };
    const importedRows = [];

    // 1. Detect one or more MC1:<base64> codes (works even if pasted directly from WhatsApp chat!)
    const mcMatches = text.match(/MC1:[A-Za-z0-9+/=]+/g);
    if (mcMatches && mcMatches.length > 0) {
      mcMatches.forEach(function (token) {
        try {
          const decoded = JSON.parse(_b64DecodeUtf8(token.slice(4)));
          if (Array.isArray(decoded)) {
            decoded.forEach(function (arr) {
              if (Array.isArray(arr)) {
                const obj = {};
                MASTER_CSV_COLS.forEach(function (c, i) { obj[c] = arr[i] !== undefined ? arr[i] : ""; });
                const sc = computeScaleScores(obj);
                if (sc.susScore !== null) obj.sus_score = sc.susScore;
                if (sc.acceptMean !== null) obj.accept_mean = sc.acceptMean;
                if (sc.tlxMean !== null) obj.tlx_mean = sc.tlxMean;
                if (obj.pid && obj.version) importedRows.push(obj);
              }
            });
          }
        } catch (_) {}
      });
    } else if (text[0] === "[" || text[0] === "{") {
      // 2. JSON array or object
      try {
        const parsed = JSON.parse(text);
        const list = Array.isArray(parsed) ? parsed : [parsed];
        list.forEach(function (obj) {
          if (obj && obj.pid && obj.version) {
            const sc = computeScaleScores(obj);
            if (sc.susScore !== null) obj.sus_score = sc.susScore;
            if (sc.acceptMean !== null) obj.accept_mean = sc.acceptMean;
            if (sc.tlxMean !== null) obj.tlx_mean = sc.tlxMean;
            importedRows.push(obj);
          }
        });
      } catch (err) {
        return { imported: 0, error: "Format JSON tidak valid." };
      }
    } else {
      // 3. CSV text
      const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
      if (lines.length >= 2) {
        const headers = _parseCsvLine(lines[0]).map(h => h.trim());
        for (let i = 1; i < lines.length; i++) {
          const vals = _parseCsvLine(lines[i]);
          const obj = {};
          headers.forEach(function (h, idx) { obj[h] = vals[idx] !== undefined ? vals[idx].trim() : ""; });
          if (obj.pid && obj.version) {
            const sc = computeScaleScores(obj);
            if (sc.susScore !== null) obj.sus_score = sc.susScore;
            if (sc.acceptMean !== null) obj.accept_mean = sc.acceptMean;
            if (sc.tlxMean !== null) obj.tlx_mean = sc.tlxMean;
            importedRows.push(obj);
          }
        }
      }
    }

    if (!importedRows.length) {
      return { imported: 0, error: "Tidak ditemukan baris data valid (kode MC1, JSON, atau CSV)." };
    }
    importedRows.forEach(saveSessionRecord);
    return { imported: importedRows.length, error: null };
  }

  function buildMasterCsvString(rows) {
    const csvEscape = function (val) {
      const s = String(val === undefined || val === null ? "" : val);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return [MASTER_CSV_COLS.join(",")].concat(
      rows.map(row => MASTER_CSV_COLS.map(c => csvEscape(row[c])).join(","))
    ).join("\n");
  }

  function exportSessionsCsv(onToast) {
    const list = getSavedSessions();
    if (!list.length) {
      if (onToast) onToast("Belum ada sesi tersimpan. Selesaikan minimal 1 sesi atau muat simulasi terlebih dahulu.");
      return;
    }
    downloadFile("medicheck_master_evaluation.csv", buildMasterCsvString(list), "text/csv;charset=utf-8");
    if (onToast) onToast("Berhasil mengekspor " + list.length + " baris lengkap (siap untuk analyze_results.py & JASP).");
  }

  function exportParticipantCsv(pid, onToast) {
    const list = getSavedSessions().filter(r => String(r.pid).toUpperCase() === String(pid).toUpperCase());
    if (!list.length) {
      if (onToast) onToast("Data partisipan belum tersimpan.");
      return;
    }
    downloadFile("medicheck_" + pid + ".csv", buildMasterCsvString(list), "text/csv;charset=utf-8");
    if (onToast) onToast("File hasil " + pid + " berhasil diunduh.");
  }

  function buildGoogleFormUrl(rec) {
    const cfg = getGFormConfig();
    const params = new URLSearchParams();
    params.set("usp", "pp_url");
    params.set(cfg.entries.pid, rec.pid);
    params.set(cfg.entries.pola, "Pola " + rec.pola);
    params.set(cfg.entries.sesi, "Sesi " + rec.sesi);
    params.set(cfg.entries.version, rec.version === "v1" ? "MediCheck v1" : "MediCheck v2");
    params.set(cfg.entries.caseId, rec.case_id);
    params.set(cfg.entries.uncertRatio, rec.uncert_ratio + " (" + rec.uncert_unique + "/3)");
    params.set(cfg.entries.triage, rec.final_triage);
    params.set(cfg.entries.adopt, rec.adopt_choice);
    return cfg.baseUrl + "?" + params.toString();
  }

  /* 30 Balanced Single-Blind Participant Links (P001-P030 across Pola 1-6) */
  function generate30ParticipantLinks(baseUrl) {
    const cleanBase = String(baseUrl || "index.html").split("?")[0];
    const links = [];
    for (let i = 1; i <= 30; i++) {
      const pid = "P" + String(i).padStart(3, "0");
      const pola = ((i - 1) % 6) + 1;
      const p = PATTERNS[pola];
      links.push({
        pid: pid,
        pola: pola,
        route: p.s1.version + " (" + p.s1.caseId + ") → " + p.s2.version + " (" + p.s2.caseId + ")",
        url: cleanBase + "?mode=test&pid=" + pid + "&pola=" + pola + "&sesi=1"
      });
    }
    return links;
  }

  /* --------------------------------------------------------------------------
   * 6. Live In-Browser Statistical Analyzer (Zero-QMP: Cronbach alpha, Paired t,
   *    Cohen's dz, Wilcoxon Signed-Rank, Exact Binomial McNemar)
   * -------------------------------------------------------------------------- */
  function _mean(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0; }
  function _sd(arr) {
    if (arr.length < 2) return 0;
    const m = _mean(arr);
    const v = arr.reduce((acc, x) => acc + Math.pow(x - m, 2), 0) / (arr.length - 1);
    return Math.sqrt(v);
  }
  function _median(arr) {
    if (!arr.length) return 0;
    const s = arr.slice().sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }
  function _logGamma(z) {
    const g = 7;
    const p = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - _logGamma(1 - z);
    z -= 1;
    let x = p[0];
    for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
    const t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function _betacf(a, b, x) {
    let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 200; m++) {
      let m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
      c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
      c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 3e-12) break;
    }
    return h;
  }
  function _twoTailedT(t, df) {
    if (df <= 0) return 1;
    const x = df / (df + t * t);
    const a = 0.5 * df, b = 0.5;
    const bt = Math.exp(_logGamma(a + b) - _logGamma(a) - _logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * _betacf(a, b, x) / a;
    return 1 - bt * _betacf(b, a, 1 - x) / b;
  }
  function _comb(n, k) {
    if (k < 0 || k > n) return 0;
    let res = 1;
    for (let i = 1; i <= Math.min(k, n - k); i++) res = res * (n - i + 1) / i;
    return res;
  }
  function _cronbachAlpha(matrix) {
    if (matrix.length < 3 || !matrix[0] || matrix[0].length < 2) return null;
    const k = matrix[0].length;
    const itemVars = [];
    for (let j = 0; j < k; j++) {
      const col = matrix.map(r => r[j]);
      const s = _sd(col);
      itemVars.push(s * s);
    }
    const totals = matrix.map(r => r.reduce((a, b) => a + b, 0));
    const totS = _sd(totals);
    const totVar = totS * totS;
    if (totVar <= 1e-12) return null;
    const sumItemVar = itemVars.reduce((a, b) => a + b, 0);
    return (k / (k - 1)) * (1 - sumItemVar / totVar);
  }
  function _pairedStats(x1, x2) {
    const diffs = x1.map((a, i) => x2[i] - a);
    const n = diffs.length;
    const m1 = _mean(x1), sd1 = _sd(x1), med1 = _median(x1);
    const m2 = _mean(x2), sd2 = _sd(x2), med2 = _median(x2);
    const md = _mean(diffs), sdd = _sd(diffs);
    const t = sdd > 1e-12 ? md / (sdd / Math.sqrt(n)) : 0;
    const p = n >= 2 && sdd > 1e-12 ? _twoTailedT(Math.abs(t), n - 1) : 1;
    const dz = sdd > 1e-12 ? md / sdd : 0;

    // Wilcoxon signed-rank + rank-biserial r
    const nz = diffs.filter(d => Math.abs(d) > 1e-12).map(d => ({ abs: Math.abs(d), d: d })).sort((a, b) => a.abs - b.abs);
    let wPos = 0, wNeg = 0, i = 0;
    while (i < nz.length) {
      let j = i;
      while (j + 1 < nz.length && Math.abs(nz[j + 1].abs - nz[i].abs) < 1e-12) j++;
      const avgRank = 0.5 * ((i + 1) + (j + 1));
      for (let k = i; k <= j; k++) {
        if (nz[k].d > 0) wPos += avgRank; else wNeg += avgRank;
      }
      i = j + 1;
    }
    const totRank = nz.length * (nz.length + 1) / 2;
    const rRb = totRank > 0 ? (wPos - wNeg) / totRank : 0;
    return {
      m1: m1, sd1: sd1, med1: med1,
      m2: m2, sd2: sd2, med2: med2,
      delta: md, t: t, df: n - 1, p: p, dz: dz,
      w: Math.min(wPos, wNeg), rRb: rRb
    };
  }

  function computeLiveStats(explicitRows) {
    const rows = explicitRows || getSavedSessions();
    const byPid = {};
    const polaMap = { 1: {}, 2: {}, 3: {}, 4: {}, 5: {}, 6: {} };

    rows.forEach(function (r) {
      const pid = String(r.pid || "").toUpperCase();
      const ver = String(r.version || "").toLowerCase();
      if (!pid || (ver !== "v1" && ver !== "v2")) return;
      byPid[pid] = byPid[pid] || {};
      byPid[pid][ver] = r;
      if (polaMap[r.pola]) polaMap[r.pola][pid] = true;
    });

    const pairedPids = Object.keys(byPid).filter(function (pid) {
      if (!byPid[pid].v1 || !byPid[pid].v2) return false;
      return computeScaleScores(byPid[pid].v1).isComplete && computeScaleScores(byPid[pid].v2).isComplete;
    }).sort();

    const result = {
      totalRows: rows.length,
      uniquePids: Object.keys(byPid).length,
      pairedN: pairedPids.length,
      polaCounts: Object.keys(polaMap).map(k => ({ pola: Number(k), n: Object.keys(polaMap[k]).length })),
      reliability: null,
      metrics: null,
      adopt: null
    };

    if (pairedPids.length < 2) return result;

    const v1Sus = [], v2Sus = [], v1Acc = [], v2Acc = [], v1Tlx = [], v2Tlx = [];
    const v1Mental = [], v2Mental = [], v1Frust = [], v2Frust = [];
    const mat = { v1: { sus: [], acc: [], tlx: [] }, v2: { sus: [], acc: [], tlx: [] } };
    let v1Ok = 0, v2Ok = 0, bGain = 0, cLoss = 0;

    pairedPids.forEach(function (pid) {
      const r1 = byPid[pid].v1, r2 = byPid[pid].v2;
      const s1 = computeScaleScores(r1), s2 = computeScaleScores(r2);
      v1Sus.push(s1.susScore); v2Sus.push(s2.susScore);
      v1Acc.push(s1.acceptMean); v2Acc.push(s2.acceptMean);
      v1Tlx.push(s1.tlxMean); v2Tlx.push(s2.tlxMean);
      v1Mental.push(Number(r1.tlx_mental)); v2Mental.push(Number(r2.tlx_mental));
      v1Frust.push(Number(r1.tlx_frustration)); v2Frust.push(Number(r2.tlx_frustration));

      mat.v1.sus.push(s1.susAligned); mat.v2.sus.push(s2.susAligned);
      mat.v1.acc.push(s1.accVals); mat.v2.acc.push(s2.accVals);
      mat.v1.tlx.push(s1.tlxVals); mat.v2.tlx.push(s2.tlxVals);

      const a1 = Number(r1.adopt_concordant) === 1 ? 1 : 0;
      const a2 = Number(r2.adopt_concordant) === 1 ? 1 : 0;
      v1Ok += a1; v2Ok += a2;
      if (a1 === 0 && a2 === 1) bGain += 1;
      if (a1 === 1 && a2 === 0) cLoss += 1;
    });

    const m = bGain + cLoss;
    let pMc = 1.0;
    if (m > 0) {
      const k = Math.min(bGain, cLoss);
      let tail = 0;
      for (let i = 0; i <= k; i++) tail += _comb(m, i) / Math.pow(2, m);
      pMc = Math.min(1.0, 2 * tail);
    }

    result.reliability = {
      sus: { v1: _cronbachAlpha(mat.v1.sus), v2: _cronbachAlpha(mat.v2.sus) },
      accept: { v1: _cronbachAlpha(mat.v1.acc), v2: _cronbachAlpha(mat.v2.acc) },
      tlx: { v1: _cronbachAlpha(mat.v1.tlx), v2: _cronbachAlpha(mat.v2.tlx) }
    };
    result.metrics = [
      { key: "SUS (0–100)", st: _pairedStats(v1Sus, v2Sus) },
      { key: "ACCEPT (1–5)", st: _pairedStats(v1Acc, v2Acc) },
      { key: "Raw NASA-TLX Mean (1–10)", st: _pairedStats(v1Tlx, v2Tlx) },
      { key: "NASA-TLX: Mental Demand", st: _pairedStats(v1Mental, v2Mental) },
      { key: "NASA-TLX: Frustration", st: _pairedStats(v1Frust, v2Frust) }
    ];
    result.adopt = {
      v1Correct: v1Ok, v1Pct: Math.round((v1Ok / pairedPids.length) * 1000) / 10,
      v2Correct: v2Ok, v2Pct: Math.round((v2Ok / pairedPids.length) * 1000) / 10,
      bGain: bGain, cLoss: cLoss, p: pMc
    };
    return result;
  }

  /* Deterministic 24-Participant Paired Demo Seed (Program 1: v1 vs v2) */
  function loadSample24IntoStorage() {
    let seed = 2026;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }
    function gauss() {
      const u = Math.max(1e-7, rand()), v = rand();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(x))); }

    const list = [];
    for (let i = 1; i <= 24; i++) {
      const pid = "P" + String(i).padStart(3, "0");
      const pola = ((i - 1) % 6) + 1;
      const p = PATTERNS[pola];
      const uAb = gauss() * 0.32;
      const uWl = gauss() * 0.65;
      const age = i <= 14 ? clamp(20 + rand() * 3, 19, 24) : clamp(38 + rand() * 14, 35, 56);
      const occ = i <= 14 ? "Mahasiswa" : "Masyarakat Umum";

      [1, 2].forEach(function (sesi) {
        const slot = sesi === 1 ? p.s1 : p.s2;
        const isV2 = slot.version === "v2";
        const row = {
          timestamp: new Date().toISOString(),
          pid: pid, pola: pola, sesi: sesi, version: slot.version, case_id: slot.caseId,
          age: age, occupation: occ, app_exp: i % 2 === 0 ? "Kadang-kadang" : "Jarang",
          duration_sec: clamp((isV2 ? 128 : 104) + gauss() * 20, 65, 240),
          uncert_unique: isV2 ? 1 : 0, uncert_ratio: isV2 ? "0.33" : "0.00",
          ragu_clicks: isV2 ? 1 : 0, aid_clicks: isV2 ? 1 : 0, whatif_clicks: isV2 ? 2 : 0, audio_plays: isV2 ? 1 : 0,
          base_triage: "YELLOW", final_triage: "YELLOW",
          adopt_choice: (rand() < (isV2 ? 0.90 : 0.56)) ? "Poli FKTP / Puskesmas" : "Rawat Mandiri",
          adopt_concordant: 0,
          epistemic_rating: clamp((isV2 ? 4.3 : 3.1) + uAb * 0.5 + gauss() * 0.5, 1, 5),
          helpful_feature: isV2 ? "Meteran Dial & What-If" : "Penjelasan Alasan & Teks",
          qual_best: isV2 ? "Dial warna & ilustrasi gambar sangat menenangkan" : "Ringkas namun terlalu banyak istilah medis",
          qual_improve: isV2 ? "Tambah lebih banyak jenis keluhan" : "Sederhanakan istilah medis dan beri gambar"
        };
        row.adopt_concordant = row.adopt_choice === "Poli FKTP / Puskesmas" ? 1 : 0;

        const susLat = (isV2 ? 4.18 : 3.18) + uAb + gauss() * 0.2;
        for (let k = 1; k <= 10; k++) {
          row["sus_" + k] = k % 2 === 1
            ? clamp(susLat + gauss() * 0.52, 1, 5)
            : clamp((6 - susLat) + gauss() * 0.52, 1, 5);
        }
        const accLat = (isV2 ? 4.25 : 3.22) + uAb * 0.8 + gauss() * 0.22;
        for (let j = 1; j <= 5; j++) row["accept_" + j] = clamp(accLat + gauss() * 0.48, 1, 5);

        const tlxBase = (isV2 ? 3.2 : 5.6) + uWl;
        row.tlx_mental = clamp(tlxBase + (isV2 ? 0.2 : 1.1) + gauss() * 0.85, 1, 10);
        row.tlx_physical = clamp(2.2 + uWl * 0.3 + gauss() * 0.75, 1, 10);
        row.tlx_temporal = clamp(tlxBase - 0.2 + gauss() * 0.85, 1, 10);
        row.tlx_performance = clamp(tlxBase - (isV2 ? 0.4 : 0) + gauss() * 0.85, 1, 10);
        row.tlx_effort = clamp(tlxBase + (isV2 ? 0 : 0.6) + gauss() * 0.85, 1, 10);
        row.tlx_frustration = clamp(tlxBase + (isV2 ? -0.2 : 1.2) + gauss() * 0.85, 1, 10);

        const sc = computeScaleScores(row);
        row.sus_score = sc.susScore;
        row.accept_mean = sc.acceptMean;
        row.tlx_mean = sc.tlxMean;
        list.push(row);
      });
    }
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
    return list;
  }

  MC.Integrations = {
    PATTERNS: PATTERNS,
    QUESTIONNAIRE: QUESTIONNAIRE,
    MASTER_CSV_COLS: MASTER_CSV_COLS,
    getCloudConfig: getCloudConfig,
    saveCloudConfig: saveCloudConfig,
    getGFormConfig: getGFormConfig,
    saveGFormConfig: saveGFormConfig,
    copyToClipboard: copyToClipboard,
    buildClinicalSummaryText: buildClinicalSummaryText,
    handoffToHalodoc: handoffToHalodoc,
    handoffToAlodokter: handoffToAlodokter,
    openNearestFaskes: openNearestFaskes,
    buildFhirBundle: buildFhirBundle,
    downloadFhirJson: downloadFhirJson,
    computeScaleScores: computeScaleScores,
    buildTelemetryRecord: buildTelemetryRecord,
    getSavedSessions: getSavedSessions,
    saveSessionRecord: saveSessionRecord,
    clearAllSessions: clearAllSessions,
    syncRecordToCloud: syncRecordToCloud,
    encodeParticipantPayload: encodeParticipantPayload,
    buildWhatsAppShareUrl: buildWhatsAppShareUrl,
    importPayloadOrCsv: importPayloadOrCsv,
    buildMasterCsvString: buildMasterCsvString,
    exportSessionsCsv: exportSessionsCsv,
    exportParticipantCsv: exportParticipantCsv,
    buildGoogleFormUrl: buildGoogleFormUrl,
    generate30ParticipantLinks: generate30ParticipantLinks,
    computeLiveStats: computeLiveStats,
    loadSample24IntoStorage: loadSample24IntoStorage
  };
})(window);
