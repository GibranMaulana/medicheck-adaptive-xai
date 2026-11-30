import { CASES, LEVELS } from "#data/cases.js";

const LEVEL_RANK = { green: 0, yellow: 1, red: 2 };
const RANK_TO_LEVEL = ["green", "yellow", "red"];

function collectSeenKeys(source, targetSet) {
  if (!source) return;
  if (source instanceof Set) {
    source.forEach((k) => {
      if (k) targetSet.add(String(k));
    });
    return;
  }
  if (Array.isArray(source)) {
    source.forEach((k) => {
      if (k) targetSet.add(String(k));
    });
    return;
  }
  if (typeof source === "object") {
    Object.entries(source).forEach(([k, v]) => {
      if (v) targetSet.add(String(k));
    });
  }
}

/**
 * Deterministic triage scoring and adaptive explanation evaluation.
 * Guarantees probabilities sum to 100.0%, unique-question uncertainty capped at 1.0,
 * and 100% consistency between effectiveLevel, activeWhatIf, and causalReasons.
 */
export function evaluateSession({
  caseId = "CASE1",
  version = "v2",
  answers = [],
  whatIf = {},
  raguSeen = {},
  aidSeen = {},
} = {}) {
  const caseData = CASES[caseId] || CASES.CASE1;
  const normalizedVersion = String(version || "v2").toLowerCase();
  const answerList = Array.isArray(answers)
    ? answers.filter(Boolean)
    : Object.values(answers || {}).filter(Boolean);
  const wfState = whatIf && typeof whatIf === "object" ? whatIf : {};

  // 1. Aggregate clinical scores across differential diagnoses (Laplace baseline = 1)
  const rawScores = {};
  caseData.diagnoses.forEach((d) => {
    rawScores[d.key] = 1;
  });

  let bump = 0;
  let baseRed = false;
  const confirmedTags = [];
  const uncertainTags = [];

  answerList.forEach((ans) => {
    if (ans.redFlag) baseRed = true;
    if (Number.isFinite(ans.bump)) bump += ans.bump;
    if (ans.scores && typeof ans.scores === "object") {
      Object.entries(ans.scores).forEach(([k, val]) => {
        if (Number.isFinite(val)) {
          rawScores[k] = (rawScores[k] || 1) + val;
        }
      });
    }
    if (ans.tag) {
      if (ans.unsure) {
        uncertainTags.push(ans.tag);
      } else {
        confirmedTags.push(ans.tag);
      }
    }
  });

  let baseLevel = caseData.targetLevel;
  if (answerList.length > 0) {
    if (baseRed) {
      baseLevel = "red";
    } else if (bump >= 1) {
      baseLevel = "yellow";
    } else {
      baseLevel = "green";
    }
  } else {
    confirmedTags.push(caseData.facts[0]);
    uncertainTags.push(`${caseData.uncertaintyFocus} (belum dipastikan secara langsung)`);
    rawScores[caseData.diagnoses[0].key] += 5;
    rawScores[caseData.diagnoses[1].key] += 2;
    rawScores[caseData.diagnoses[2].key] += 1;
  }

  // 2. Apply What-If counterfactual escalation strictly in v2
  const matchedWhatIf = caseData.whatIf.filter((w) => Boolean(wfState[w.id]));
  const activeWhatIf = normalizedVersion === "v2" ? matchedWhatIf : [];
  let effectiveLevel = baseLevel;

  if (normalizedVersion === "v2" && activeWhatIf.length > 0) {
    let lvlIdx = LEVEL_RANK[baseLevel] ?? 0;
    activeWhatIf.forEach((w) => {
      const targetIdx = LEVEL_RANK[w.target] ?? 0;
      lvlIdx = Math.max(lvlIdx, targetIdx);
    });
    effectiveLevel = RANK_TO_LEVEL[lvlIdx];
  }

  // 3. Normalize probabilities to sum cleanly to 100.0% while preserving descending order
  // Uses Hamilton / largest-remainder allocation in integer tenths (1000 = 100.0%).
  const totalScore =
    Object.values(rawScores).reduce((sum, val) => sum + val, 0) || 1;
  const sortedEntries = caseData.diagnoses
    .map((d, index) => {
      const score = rawScores[d.key] ?? 0;
      const exactTenths = (score / totalScore) * 1000;
      const floorTenths = Math.floor(exactTenths);
      return {
        key: d.key,
        name: d.name,
        icd: d.icd,
        desc: d.desc,
        _score: score,
        _order: index,
        _tenths: floorTenths,
        _rem: exactTenths - floorTenths,
      };
    })
    .sort((a, b) => (b._score !== a._score ? b._score - a._score : a._order - b._order));

  const allocatedTenths = sortedEntries.reduce((acc, item) => acc + item._tenths, 0);
  const remainingTenths = 1000 - allocatedTenths;
  if (remainingTenths > 0) {
    const byRemainder = sortedEntries
      .map((item, rank) => ({ item, rank }))
      .sort((a, b) => {
        const diff = b.item._rem - a.item._rem;
        if (Math.abs(diff) > 1e-12) return diff;
        return a.rank - b.rank;
      });
    for (let i = 0; i < remainingTenths && i < byRemainder.length; i += 1) {
      byRemainder[i].item._tenths += 1;
    }
  }

  const probabilities = sortedEntries.map(({ _score, _order, _tenths, _rem, ...item }) => ({
    ...item,
    pct: _tenths / 10,
  }));

  const topDiag = probabilities[0];
  const levelMeta = LEVELS[effectiveLevel];

  // 4. Unique-question uncertainty calculation (capped at <= 1.0)
  const uniqueUncertIds = new Set();
  collectSeenKeys(raguSeen, uniqueUncertIds);
  collectSeenKeys(aidSeen, uniqueUncertIds);

  const totalQ = caseData.questions.length;
  const uniqueUncertCount = uniqueUncertIds.size;
  const uncertRatio = totalQ > 0 ? Math.min(1, uniqueUncertCount / totalQ) : 0;
  const isHighUncert = uniqueUncertCount >= 1;

  // 5. Dynamic causal rationale (always consistent with effectiveLevel & activeWhatIf)
  const causalReasons = [];
  if (effectiveLevel === "red") {
    const redWfs = activeWhatIf.filter((w) => w.target === "red");
    if (redWfs.length > 0) {
      causalReasons.push(`Simulasi aktif: ${redWfs[0].note}`);
    } else {
      causalReasons.push(
        "Anda melaporkan tanda bahaya klinis yang berisiko memburuk cepat apabila ditunda."
      );
    }
    causalReasons.push(
      "Kondisi ini memerlukan evaluasi gawat darurat langsung di IGD terdekat atau melalui layanan darurat 119."
    );
  } else if (effectiveLevel === "yellow") {
    causalReasons.push(
      `Pola gejala saat ini paling mengarah pada ${topDiag.name} (${topDiag.icd}) yang perlu pemeriksaan langsung dokter.`
    );
    if (uncertainTags.length > 0 || isHighUncert) {
      causalReasons.push(
        `Terdapat ciri gejala yang belum dapat dipastikan sendiri (${caseData.uncertaintyFocus}), sehingga pemeriksaan fisik di Puskesmas atau dokter sangat membantu.`
      );
    }
    if (activeWhatIf.length > 0) {
      causalReasons.push(
        `Simulasi aktif: ${activeWhatIf[activeWhatIf.length - 1].note}`
      );
    }
    causalReasons.push(
      "Mengapa bukan darurat IGD? Tidak ditemukan tanda bahaya darurat pada skrining terakhir, sehingga aman dijadwalkan ke Poli Puskesmas atau dokter dalam 1–2 hari."
    );
  } else {
    causalReasons.push(
      `Pola keluhan saat ini tergolong ringan dan selaras dengan ${topDiag.name} (${topDiag.icd}) tanpa tanda bahaya.`
    );
    causalReasons.push(
      "Mengapa bukan darurat IGD? Tidak ditemukan demam tinggi berkepanjangan maupun tanda bahaya pada skrining terakhir."
    );
    causalReasons.push(
      "Pantau keluhan 3–5 hari ke depan; aktifkan simulasi 'Bagaimana Jika' di bawah untuk mengenali perubahan gejala yang memerlukan pemeriksaan dokter."
    );
  }

  const focusText =
    effectiveLevel === "red"
      ? `Risiko Kegawatdaruratan — Evaluasi IGD Segera (${topDiag.icd})`
      : effectiveLevel === "yellow"
        ? `Dugaan ${topDiag.name} — Perlu Evaluasi Poli / Dokter`
        : `Pola Ringan (${topDiag.name}) — Dapat Dipantau Mandiri`;

  return {
    caseData,
    baseLevel,
    effectiveLevel,
    levelMeta,
    probabilities,
    topDiag,
    uniqueUncertCount,
    totalQ,
    uncertRatio,
    isHighUncert,
    confirmedTags,
    uncertainTags,
    causalReasons,
    activeWhatIf,
    focusText,
  };
}
