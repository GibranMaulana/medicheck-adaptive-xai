/* ============================================================================
 * MediCheck Program 2 · Auto-Evaluation Adaptive XAI Module (No v1, No Audio)
 * - Pure primary MediCheck Adaptive XAI model (single session, no v1 control)
 * - 100% Automated Questionnaire Derivation based on user answers & interactions
 * - Transparent behavioral insights explaining how SUS, ACCEPT, & NASA-TLX were scored
 * - 3-Channel Data Sync (Cloud Google Sheets + WhatsApp MCA1 Code + Master CSV)
 * - Live One-Sample Benchmark Statistical Analyzer (SUS vs 68, ACCEPT vs 3.5, TLX vs 5.0)
 * ============================================================================ */
(function (global) {
  "use strict";

  const MC = (global.MediCheck = global.MediCheck || {});
  const Base = MC.Integrations;
  const AUTO_STORAGE_KEY = "medicheck_auto_sessions_v1";
  const AUTO_CLOUD_KEY = "medicheck_auto_cloud_v1";

  function _clampInt(x, lo, hi) {
    return Math.max(lo, Math.min(hi, Math.round(x)));
  }

  function getCloudConfig() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(AUTO_CLOUD_KEY);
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
    return Base ? Base.getCloudConfig() : { webhookUrl: "", researcherWa: "" };
  }

  function saveCloudConfig(cfg) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(AUTO_CLOUD_KEY, JSON.stringify({
          webhookUrl: String((cfg && cfg.webhookUrl) || "").trim(),
          researcherWa: String((cfg && cfg.researcherWa) || "").replace(/[^\d]/g, "")
        }));
      }
    } catch (_) {}
  }

  /* --------------------------------------------------------------------------
   * Behavioral Answer-Driven Auto-Scoring Engine (Zero Manual Survey Required!)
   * Derives all 21 items (SUS 10 + ACCEPT 5 + Raw NASA-TLX 6) directly from:
   * - Response fluidity & elapsed time
   * - Epistemic uncertainty resolution (? Ragu + Schematic Visual Aid)
   * - What-If counterfactual exploration
   * - Triage decision concordance (ADOPT vs PPK Kemenkes 4A)
   * - Final 1-5 clarity/helpfulness rating
   * -------------------------------------------------------------------------- */
  function autoDeriveFromInteraction(evalData, state) {
    const rating = Number(state.epistemicRating) || 4;
    const isConcordant = state.adoptChoice ? (state.adoptChoice === evalData.levelMeta.adoptKey) : true;
    const usedVisual = (state.aidClicks || 0) > 0;
    const usedRagu = (state.raguClicks || 0) > 0;
    const usedWhatIf = (state.whatIfClicks || 0) > 0;
    const elapsedSec = state.startedAt ? Math.max(12, Math.round((Date.now() - state.startedAt) / 1000)) : 70;
    const smoothPace = elapsedSec <= 180;
    const undoPenalty = Math.min(0.6, (state.backClicks || 0) * 0.2);

    const susBase = Math.max(1.2, Math.min(4.9,
      rating + (isConcordant ? 0.25 : -0.55) + (usedVisual ? 0.22 : 0) + (usedWhatIf ? 0.18 : 0) + (smoothPace ? 0.12 : -0.25) - undoPenalty
    ));
    const accBase = Math.max(1.2, Math.min(4.9,
      rating + (isConcordant ? 0.35 : -0.45) + (usedVisual ? 0.18 : 0) + (usedWhatIf ? 0.18 : 0)
    ));

    const sus = {
      sus_1: _clampInt(susBase, 1, 5),
      sus_2: _clampInt(6 - susBase, 1, 5),
      sus_3: _clampInt(susBase + (smoothPace ? 0.22 : -0.22), 1, 5),
      sus_4: _clampInt(6 - susBase + (usedRagu && !usedVisual ? 0.65 : -0.2), 1, 5),
      sus_5: _clampInt(susBase + (usedWhatIf || usedVisual ? 0.32 : 0), 1, 5),
      sus_6: _clampInt(6 - susBase - 0.1, 1, 5),
      sus_7: _clampInt(susBase + 0.12, 1, 5),
      sus_8: _clampInt(6 - susBase + (isConcordant ? -0.22 : 0.55), 1, 5),
      sus_9: _clampInt(susBase + (isConcordant ? 0.22 : -0.3) - undoPenalty, 1, 5),
      sus_10: _clampInt(6 - susBase, 1, 5)
    };

    const accept = {
      accept_1: _clampInt(accBase + 0.1, 1, 5),
      accept_2: _clampInt(accBase + (usedVisual ? 0.28 : 0), 1, 5),
      accept_3: _clampInt(accBase + (isConcordant ? 0.25 : -0.45), 1, 5),
      accept_4: _clampInt(accBase + (evalData.isHighUncert ? 0.22 : 0.05), 1, 5),
      accept_5: _clampInt(accBase + (usedWhatIf ? 0.22 : 0.1), 1, 5)
    };

    const tlx = {
      tlx_mental: _clampInt(8.5 - rating * 1.15 + (usedRagu && !usedVisual ? 1.1 : -0.25), 1, 10),
      tlx_physical: _clampInt(2 + (elapsedSec > 210 ? 1 : 0), 1, 10),
      tlx_temporal: _clampInt(2 + Math.min(4, Math.floor(elapsedSec / 65)), 1, 10),
      tlx_performance: _clampInt(isConcordant ? (7.0 - rating) : (9.5 - rating), 1, 10),
      tlx_effort: _clampInt(8.1 - rating * 1.05 + (usedRagu && !usedVisual ? 0.85 : -0.2) + undoPenalty * 2, 1, 10),
      tlx_frustration: _clampInt(8.0 - rating * 1.18 - (usedVisual ? 0.45 : 0) + (isConcordant ? -0.2 : 1.4), 1, 10)
    };

    // Preserve any optional manual overrides if user tweaked an item in detail view
    const overrides = state.autoOverrides || {};
    Object.keys(sus).forEach(k => { if (overrides[k]) sus[k] = Number(overrides[k]); });
    Object.keys(accept).forEach(k => { if (overrides[k]) accept[k] = Number(overrides[k]); });
    Object.keys(tlx).forEach(k => { if (overrides[k]) tlx[k] = Number(overrides[k]); });

    const merged = Object.assign({}, sus, accept, tlx);
    const scores = Base.computeScaleScores(merged);

    const insights = [
      {
        title: "Kelancaran & Kecepatan Alur (" + elapsedSec + " detik)",
        detail: smoothPace
          ? "Menyelesaikan 3 pertanyaan dengan lancar tanpa hambatan besar → menaikkan skor kemudahan SUS & menjaga tuntutan waktu NASA-TLX tetap rendah."
          : "Durasi interaksi cukup panjang (" + elapsedSec + " dtk) → sistem mencatat sedikit peningkatan beban waktu & usaha pada NASA-TLX."
      },
      {
        title: "Eksplorasi Bantuan Visual & Keraguan",
        detail: usedVisual
          ? "Memanfaatkan ilustrasi skematis [Lihat Gambar] (" + state.aidClicks + "×) untuk memperjelas gejala → meningkatkan skor transparansi ACCEPT & menekan frustrasi."
          : (usedRagu
            ? "Memakai opsi [Saya Ragu] (" + state.raguClicks + "×) dengan penjelasan kausal adaptif (persentase % disembunyikan)."
            : "Menjawab seluruh pertanyaan dengan yakin tanpa kendala istilah medis.")
      },
      {
        title: "Eksplorasi Interaktif What-If",
        detail: usedWhatIf
          ? "Menguji " + state.whatIfClicks + "× skenario 'Bagaimana Jika' pada dial urgensi → menaikkan penilaian kelengkapan fitur SUS & pemahaman kausal ACCEPT."
          : "Langsung menerima rekomendasi utama tanpa mengubah sakelar simulasi What-If."
      },
      {
        title: "Kesesuaian Keputusan Tindak Lanjut (ADOPT) & Kejelasan (" + rating + "/5)",
        detail: isConcordant
          ? "Pilihan tindak lanjut sesuai panduan PPK Kemenkes RI (ZONA " + evalData.levelMeta.code + ") dengan rating kejelasan " + rating + "/5 → kepercayaan ACCEPT tinggi & kegagalan kinerja rendah."
          : "Pilihan tindak lanjut berbeda dari zona anjuran PPK (ZONA " + evalData.levelMeta.code + ") → sistem otomatis menurunkan skor kecocokan ACCEPT & kinerja secara objektif."
      }
    ];

    return { sus: sus, accept: accept, tlx: tlx, scores: scores, insights: insights };
  }

  function buildAutoRecord(evalData, state) {
    const derived = autoDeriveFromInteraction(evalData, state);
    const elapsedSec = state.startedAt ? Math.max(1, Math.round((Date.now() - state.startedAt) / 1000)) : 0;
    const adoptMap = { self_care: "Rawat Mandiri", clinic: "Poli FKTP / Puskesmas", er: "Segera IGD" };
    const isCorrectAdopt = state.adoptChoice
      ? (state.adoptChoice === evalData.levelMeta.adoptKey ? 1 : 0)
      : "";
    const demo = state.demographics || {};

    const rec = Object.assign({
      timestamp: new Date().toISOString(),
      pid: state.pid,
      pola: 1,
      sesi: 1,
      version: "adaptive_xai",
      case_id: state.caseId,
      age: demo.age || "",
      occupation: demo.occupation || "",
      app_exp: demo.appExp || "",
      duration_sec: elapsedSec,
      uncert_unique: evalData.uniqueUncertCount,
      uncert_ratio: evalData.uncertRatio.toFixed(2),
      ragu_clicks: state.raguClicks || 0,
      aid_clicks: state.aidClicks || 0,
      whatif_clicks: state.whatIfClicks || 0,
      audio_plays: 0,
      base_triage: evalData.baseLevel.toUpperCase(),
      final_triage: evalData.effectiveLevel.toUpperCase(),
      adopt_choice: state.adoptChoice ? (adoptMap[state.adoptChoice] || state.adoptChoice) : "Belum dipilih",
      adopt_concordant: isCorrectAdopt,
      epistemic_rating: state.epistemicRating || "",
      helpful_feature: state.helpfulFeature || "",
      sus_score: derived.scores.susScore,
      accept_mean: derived.scores.acceptMean,
      tlx_mean: derived.scores.tlxMean,
      qual_best: (state.qualNote || "").trim(),
      qual_improve: "Auto-evaluated from interactive behavior (Program 2)"
    }, derived.sus, derived.accept, derived.tlx);

    return { record: rec, derived: derived };
  }

  /* --------------------------------------------------------------------------
   * Isolated Storage & 3-Channel Sync (Program 2)
   * -------------------------------------------------------------------------- */
  function getSavedSessions() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(AUTO_STORAGE_KEY);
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
        String(x.case_id).toUpperCase() === String(rec.case_id).toUpperCase()
      );
      if (idx >= 0) list[idx] = rec;
      else list.push(rec);
      if (global.localStorage) global.localStorage.setItem(AUTO_STORAGE_KEY, JSON.stringify(list));
      return list;
    } catch (_) {
      return [rec];
    }
  }

  function clearAllSessions() {
    try {
      if (global.localStorage) global.localStorage.removeItem(AUTO_STORAGE_KEY);
    } catch (_) {}
  }

  function syncRecordToCloud(rec, onStatus) {
    const cfg = getCloudConfig();
    if (!cfg.webhookUrl || !/^https?:\/\//i.test(cfg.webhookUrl) || typeof fetch !== "function") {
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

  function _b64Enc(str) {
    if (typeof Buffer !== "undefined") return Buffer.from(str, "utf8").toString("base64");
    return btoa(unescape(encodeURIComponent(str)));
  }

  function _b64Dec(b64) {
    if (typeof Buffer !== "undefined") return Buffer.from(b64, "base64").toString("utf8");
    return decodeURIComponent(escape(atob(b64)));
  }

  function encodeParticipantPayload(pid, explicitRows) {
    const rows = explicitRows || getSavedSessions().filter(r => String(r.pid).toUpperCase() === String(pid).toUpperCase());
    if (!rows.length) return "";
    const cols = Base.MASTER_CSV_COLS;
    const compact = rows.map(r => cols.map(c => r[c] === undefined || r[c] === null ? "" : r[c]));
    return "MCA1:" + _b64Enc(JSON.stringify(compact));
  }

  function buildWhatsAppShareUrl(pid, explicitRows) {
    const cfg = getCloudConfig();
    const rows = explicitRows || getSavedSessions().filter(r => String(r.pid).toUpperCase() === String(pid).toUpperCase());
    const code = encodeParticipantPayload(pid, rows);
    const r0 = rows[rows.length - 1] || {};
    const msg = [
      "Halo Tim MediCheck (Kelompok 5B UNS), saya sudah menyelesaikan pemeriksaan MediCheck Auto-XAI.",
      "ID: " + pid + " | Kasus: " + (r0.case_id || "-") + " | SUS Auto: " + (r0.sus_score || "-") + "/100 | ACCEPT: " + (r0.accept_mean || "-") + "/5",
      "",
      "Kode Data Otomatis:",
      code
    ].join("\n");
    const phone = cfg.researcherWa ? cfg.researcherWa.replace(/^0/, "62") : "";
    return phone ? ("https://wa.me/" + phone + "?text=" + encodeURIComponent(msg)) : ("https://wa.me/?text=" + encodeURIComponent(msg));
  }

  function _parseCsvLine(line) {
    const out = []; let cur = ""; let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') q = false;
        else cur += ch;
      } else {
        if (ch === '"') q = true;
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
    const cols = Base.MASTER_CSV_COLS;
    const importedRows = [];
    const matches = text.match(/MCA?1:[A-Za-z0-9+/=]+/g);

    if (matches && matches.length > 0) {
      matches.forEach(function (tok) {
        try {
          const b64 = tok.slice(tok.indexOf(":") + 1);
          const arrs = JSON.parse(_b64Dec(b64));
          if (Array.isArray(arrs)) {
            arrs.forEach(function (arr) {
              if (!Array.isArray(arr)) return;
              const obj = {};
              cols.forEach((c, idx) => { obj[c] = arr[idx] !== undefined ? arr[idx] : ""; });
              if (!obj.version) obj.version = "adaptive_xai";
              const sc = Base.computeScaleScores(obj);
              if (sc.susScore !== null) obj.sus_score = sc.susScore;
              if (sc.acceptMean !== null) obj.accept_mean = sc.acceptMean;
              if (sc.tlxMean !== null) obj.tlx_mean = sc.tlxMean;
              if (obj.pid) importedRows.push(obj);
            });
          }
        } catch (_) {}
      });
    } else {
      const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
      if (lines.length >= 2) {
        const headers = _parseCsvLine(lines[0]).map(h => h.trim());
        for (let i = 1; i < lines.length; i++) {
          const vals = _parseCsvLine(lines[i]);
          const obj = {};
          headers.forEach((h, idx) => { obj[h] = vals[idx] !== undefined ? vals[idx].trim() : ""; });
          if (obj.pid) {
            if (!obj.version) obj.version = "adaptive_xai";
            const sc = Base.computeScaleScores(obj);
            if (sc.susScore !== null) obj.sus_score = sc.susScore;
            if (sc.acceptMean !== null) obj.accept_mean = sc.acceptMean;
            if (sc.tlxMean !== null) obj.tlx_mean = sc.tlxMean;
            importedRows.push(obj);
          }
        }
      }
    }
    if (!importedRows.length) return { imported: 0, error: "Tidak ditemukan kode MCA1 atau CSV valid." };
    importedRows.forEach(saveSessionRecord);
    return { imported: importedRows.length, error: null };
  }

  function exportMasterCsv(onToast) {
    const list = getSavedSessions();
    if (!list.length) {
      if (onToast) onToast("Belum ada data tersimpan. Selesaikan pemeriksaan atau muat simulasi 24 peserta.");
      return;
    }
    const csv = Base.buildMasterCsvString(list);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "medicheck_auto_xai_master.csv";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (onToast) onToast("Master CSV Program 2 (" + list.length + " baris) berhasil diunduh.");
  }

  function exportParticipantCsv(pid, onToast) {
    const list = getSavedSessions().filter(r => String(r.pid).toUpperCase() === String(pid).toUpperCase());
    if (!list.length) return;
    const csv = Base.buildMasterCsvString(list);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "medicheck_auto_" + pid + ".csv";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (onToast) onToast("File hasil " + pid + " berhasil diunduh.");
  }

  function generate30ParticipantLinks(baseUrl) {
    const cleanBase = String(baseUrl || "index.html").split("?")[0];
    const cases = ["CASE1", "CASE2", "CASE3"];
    const names = {
      CASE1: "Kasus 1: Batuk & Tenggorokan",
      CASE2: "Kasus 2: Demam 3 Hari / DBD",
      CASE3: "Kasus 3: Dada Panas / GERD"
    };
    const out = [];
    for (let i = 1; i <= 30; i++) {
      const pid = "P" + String(i).padStart(3, "0");
      const cid = cases[(i - 1) % 3];
      out.push({ pid: pid, caseId: cid, route: names[cid], url: cleanBase + "?mode=test&pid=" + pid + "&case=" + cid });
    }
    return out;
  }

  /* --------------------------------------------------------------------------
   * One-Sample Benchmark Statistical Analyzer (Single-System Adaptive XAI)
   * -------------------------------------------------------------------------- */
  function _mean(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; }
  function _sd(a) {
    if (a.length < 2) return 0;
    const m = _mean(a);
    return Math.sqrt(a.reduce((s, x) => s + Math.pow(x - m, 2), 0) / (a.length - 1));
  }
  function _median(a) {
    if (!a.length) return 0;
    const s = a.slice().sort((x, y) => x - y);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }
  function _logGamma(z) {
    const g = 7;
    const p = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - _logGamma(1 - z);
    z -= 1; let x = p[0];
    for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
    const t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function _betacf(a, b, x) {
    let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d;
    for (let m = 1; m <= 200; m++) {
      let m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
      c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
      c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < 3e-12) break;
    }
    return h;
  }
  function _twoTailedT(t, df) {
    if (df <= 0) return 1;
    const x = df / (df + t * t); const a = 0.5 * df, b = 0.5;
    const bt = Math.exp(_logGamma(a + b) - _logGamma(a) - _logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * _betacf(a, b, x) / a : 1 - bt * _betacf(b, a, 1 - x) / b;
  }
  function _comb(n, k) {
    if (k < 0 || k > n) return 0;
    let r = 1; for (let i = 1; i <= Math.min(k, n - k); i++) r = r * (n - i + 1) / i;
    return r;
  }
  function _alpha(mat) {
    if (mat.length < 3 || !mat[0] || mat[0].length < 2) return null;
    const k = mat[0].length;
    let sumV = 0;
    for (let j = 0; j < k; j++) { const s = _sd(mat.map(r => r[j])); sumV += s * s; }
    const totS = _sd(mat.map(r => r.reduce((a, b) => a + b, 0)));
    const totV = totS * totS;
    return totV <= 1e-12 ? null : (k / (k - 1)) * (1 - sumV / totV);
  }
  function _oneSample(vals, mu0, dir) {
    const n = vals.length, m = _mean(vals), sd = _sd(vals), med = _median(vals);
    const diff = m - mu0;
    const t = sd > 1e-12 ? diff / (sd / Math.sqrt(n)) : 0;
    const p = n >= 2 && sd > 1e-12 ? _twoTailedT(Math.abs(t), n - 1) : 1;
    const d = sd > 1e-12 ? diff / sd : 0;
    const ok = dir === "lower" ? (m < mu0 && p < 0.05) : (m > mu0 && p < 0.05);
    return { mean: m, sd: sd, med: med, mu0: mu0, diff: diff, t: t, df: n - 1, p: p, d: d, dir: dir, ok: ok };
  }

  function computeBenchmarkStats(explicitRows) {
    const rows = explicitRows || getSavedSessions();
    const valid = rows.filter(r => Base.computeScaleScores(r).isComplete);
    const n = valid.length;
    const cCnt = { CASE1: 0, CASE2: 0, CASE3: 0 };
    const cOk = { CASE1: 0, CASE2: 0, CASE3: 0 };
    const susA = [], accA = [], tlxA = [], mA = [], fA = [];
    const susM = [], accM = [], tlxM = [];
    let okTot = 0;

    valid.forEach(function (r) {
      const sc = Base.computeScaleScores(r);
      const cid = String(r.case_id || "CASE1").toUpperCase();
      if (cCnt[cid] !== undefined) cCnt[cid] += 1;
      susA.push(sc.susScore); accA.push(sc.acceptMean); tlxA.push(sc.tlxMean);
      mA.push(Number(r.tlx_mental)); fA.push(Number(r.tlx_frustration));
      susM.push(sc.susAligned); accM.push(sc.accVals); tlxM.push(sc.tlxVals);
      const ok = Number(r.adopt_concordant) === 1 ? 1 : 0;
      okTot += ok;
      if (cOk[cid] !== undefined) cOk[cid] += ok;
    });

    let pBin = 1;
    if (n > 0) {
      const km = Math.min(okTot, n - okTot);
      let tail = 0;
      for (let i = 0; i <= km; i++) tail += _comb(n, i) / Math.pow(2, n);
      pBin = Math.min(1, 2 * tail);
    }

    return {
      totalRows: rows.length,
      validN: n,
      caseCounts: cCnt,
      reliability: n >= 3 ? { sus: _alpha(susM), accept: _alpha(accM), tlx: _alpha(tlxM) } : null,
      metrics: n >= 2 ? [
        { key: "SUS Usabilitas (0–100)", target: "≥ 68,0 (Baik)", st: _oneSample(susA, 68.0, "higher") },
        { key: "ACCEPT Penerimaan (1–5)", target: "≥ 3,50 (Positif)", st: _oneSample(accA, 3.5, "higher") },
        { key: "Raw NASA-TLX Mean (1–10)", target: "≤ 5,00 (Ringan)", st: _oneSample(tlxA, 5.0, "lower") },
        { key: "NASA-TLX: Mental Demand", target: "≤ 5,00 (Ringan)", st: _oneSample(mA, 5.0, "lower") },
        { key: "NASA-TLX: Frustration", target: "≤ 5,00 (Tenang)", st: _oneSample(fA, 5.0, "lower") }
      ] : null,
      adopt: n >= 1 ? {
        correct: okTot, total: n, pct: Math.round((okTot / n) * 1000) / 10, pBinom: pBin,
        byCase: ["CASE1", "CASE2", "CASE3"].map(cid => ({
          caseId: cid, n: cCnt[cid], ok: cOk[cid],
          pct: cCnt[cid] ? Math.round((cOk[cid] / cCnt[cid]) * 1000) / 10 : 0
        }))
      } : null
    };
  }

  function loadSample24IntoStorage() {
    let seed = 2026;
    function rand() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    function gauss() { return Math.sqrt(-2 * Math.log(Math.max(1e-7, rand()))) * Math.cos(2 * Math.PI * rand()); }
    const cases = ["CASE1", "CASE2", "CASE3"];
    const list = [];

    for (let i = 1; i <= 24; i++) {
      const pid = "P" + String(i).padStart(3, "0");
      const cid = cases[(i - 1) % 3];
      const uAb = gauss() * 0.35;
      const uWl = gauss() * 0.65;
      const isOk = rand() < 0.91 ? 1 : 0;
      const row = {
        timestamp: new Date().toISOString(),
        pid: pid, pola: 1, sesi: 1, version: "adaptive_xai", case_id: cid,
        age: i <= 14 ? _clampInt(20 + rand() * 3, 19, 24) : _clampInt(38 + rand() * 14, 35, 56),
        occupation: i <= 14 ? "Mahasiswa" : "Masyarakat Umum",
        app_exp: i % 2 === 0 ? "Kadang-kadang" : "Jarang",
        duration_sec: _clampInt(112 + gauss() * 20, 58, 195),
        uncert_unique: 1, uncert_ratio: "0.33",
        ragu_clicks: 1, aid_clicks: 1, whatif_clicks: _clampInt(1 + rand() * 2, 1, 3), audio_plays: 0,
        base_triage: "YELLOW", final_triage: "YELLOW",
        adopt_choice: isOk ? "Poli FKTP / Puskesmas" : "Rawat Mandiri",
        adopt_concordant: isOk,
        epistemic_rating: _clampInt(4.3 + uAb * 0.5 + gauss() * 0.45, 2, 5),
        helpful_feature: i % 2 === 0 ? "Meteran Dial & What-If" : "Ilustrasi Gambar & Opsi Ragu",
        qual_best: "Alur sangat ringkas, ilustrasi visual jelas, dan kuesioner otomatis dari interaksi.",
        qual_improve: "Auto-evaluated from interactive behavior (Program 2)"
      };
      const susL = 4.2 + uAb + gauss() * 0.2;
      for (let k = 1; k <= 10; k++) {
        row["sus_" + k] = k % 2 === 1 ? _clampInt(susL + gauss() * 0.48, 1, 5) : _clampInt((6 - susL) + gauss() * 0.48, 1, 5);
      }
      const accL = 4.28 + uAb * 0.8 + gauss() * 0.22;
      for (let j = 1; j <= 5; j++) row["accept_" + j] = _clampInt(accL + gauss() * 0.46, 1, 5);

      const tlxB = 3.05 + uWl;
      row.tlx_mental = _clampInt(tlxB + 0.2 + gauss() * 0.8, 1, 10);
      row.tlx_physical = _clampInt(2.0 + uWl * 0.3 + gauss() * 0.7, 1, 10);
      row.tlx_temporal = _clampInt(tlxB - 0.2 + gauss() * 0.8, 1, 10);
      row.tlx_performance = _clampInt(tlxB - 0.4 + gauss() * 0.8, 1, 10);
      row.tlx_effort = _clampInt(tlxB + gauss() * 0.8, 1, 10);
      row.tlx_frustration = _clampInt(tlxB - 0.3 + gauss() * 0.8, 1, 10);

      const sc = Base.computeScaleScores(row);
      row.sus_score = sc.susScore; row.accept_mean = sc.acceptMean; row.tlx_mean = sc.tlxMean;
      list.push(row);
    }
    try {
      if (global.localStorage) global.localStorage.setItem(AUTO_STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
    return list;
  }

  MC.AutoIntegrations = {
    getCloudConfig: getCloudConfig,
    saveCloudConfig: saveCloudConfig,
    autoDeriveFromInteraction: autoDeriveFromInteraction,
    buildAutoRecord: buildAutoRecord,
    getSavedSessions: getSavedSessions,
    saveSessionRecord: saveSessionRecord,
    clearAllSessions: clearAllSessions,
    syncRecordToCloud: syncRecordToCloud,
    encodeParticipantPayload: encodeParticipantPayload,
    buildWhatsAppShareUrl: buildWhatsAppShareUrl,
    importPayloadOrCsv: importPayloadOrCsv,
    exportMasterCsv: exportMasterCsv,
    exportParticipantCsv: exportParticipantCsv,
    generate30ParticipantLinks: generate30ParticipantLinks,
    computeBenchmarkStats: computeBenchmarkStats,
    loadSample24IntoStorage: loadSample24IntoStorage
  };
})(window);
