import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CASES, DISCLAIMER, LEVELS } from "#data/cases.js";
import {
  ACCEPT_ITEMS,
  ADOPT_OPTIONS,
  ATTENTION_CHECK,
  FEATURE_UTILITY_ITEMS,
  FINAL_PREFERENCE_OPTIONS,
  SUS_ITEMS,
  TLX_ITEMS,
} from "#data/surveyItems.js";
import {
  TRACKS,
  TRACK_IDS,
  buildParticipantLink,
  initParticipantContext,
} from "#lib/counterbalance.js";
import { evaluateSession } from "#lib/triageEngine.js";
import {
  CSV_COLUMNS,
  TLX_KEYS,
  buildSessionRow,
  computeScores,
  exportRowsToCsv,
} from "#lib/telemetryAndSync.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STUDY_DIR = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(STUDY_DIR, "..");
const ANALYZE_SCRIPT = path.join(REPO_ROOT, "analysis", "analyze_results.py");

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

/**
 * Extract participant-visible JSX text nodes (stripping JSX comments, tags, and code expressions)
 * plus string literals inside JSX attribute values like aria-label / placeholder.
 */
function extractVisibleJsxText(source) {
  // Remove block comments and JSX comments
  const noComments = source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|\s)\/\/.*$/gm, " ");

  const fragments = [];
  // Text between closing '>' and next '<' (outside JS curly braces)
  const betweenTagsRe = />([^<>{}]+)</g;
  let m;
  while ((m = betweenTagsRe.exec(noComments)) !== null) {
    const cleaned = m[1].replace(/\s+/g, " ").trim();
    if (cleaned) fragments.push(cleaned);
  }
  // Visible string attributes (placeholder, aria-label, title)
  const attrRe = /\b(?:placeholder|aria-label|title)\s*=\s*"([^"]+)"/g;
  while ((m = attrRe.exec(noComments)) !== null) {
    fragments.push(m[1]);
  }
  return fragments.join("\n");
}

console.log("=== MediCheck Study QA Verification Suite ===\n");

// ---------------------------------------------------------------------------
// 1. Standalone Vercel & Codebase Guardrails
// ---------------------------------------------------------------------------
console.log("1. Standalone & Cleanliness Guardrails");

test("ZERO '../' imports or paths anywhere in study/src/ and study/index.html", () => {
  const files = [
    path.join(STUDY_DIR, "index.html"),
    ...collectFiles(path.join(STUDY_DIR, "src")),
  ];
  const violations = [];
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    const lines = text.split("\n");
    lines.forEach((line, idx) => {
      if (line.includes("../")) {
        violations.push(`${path.relative(STUDY_DIR, file)}:${idx + 1}: ${line.trim()}`);
      }
    });
  }
  assert.deepEqual(violations, [], `Found parent-relative '../' references:\n${violations.join("\n")}`);
});

test("ZERO emoji characters across all files in study/src/ and study/index.html", () => {
  const files = [
    path.join(STUDY_DIR, "index.html"),
    ...collectFiles(path.join(STUDY_DIR, "src")),
  ];
  const emojiRe =
    /[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\u20E3\u2600-\u27BF\u{1F000}-\u{1FAFF}]/gu;
  const violations = [];
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    const matches = text.match(emojiRe);
    if (matches) {
      violations.push(`${path.relative(STUDY_DIR, file)}: ${matches.join(" ")}`);
    }
  }
  assert.deepEqual(violations, [], `Found emoji characters:\n${violations.join("\n")}`);
});

test("ZERO study jargon leaks in participant-facing JSX text (ChatView & participant screens)", () => {
  const jargonTerms = [
    "Jiang",
    "Within-Subjects",
    "UNCERT",
    "Kelompok 5",
    "Control",
    "Experiment",
    "PPK Kemenkes",
  ];
  const participantViews = [
    path.join(STUDY_DIR, "src", "components", "ChatView.jsx"),
    path.join(STUDY_DIR, "src", "components", "SurveyView.jsx"),
    path.join(STUDY_DIR, "src", "components", "TriageDial.jsx"),
    path.join(STUDY_DIR, "src", "components", "SymptomIllustrations.jsx"),
    path.join(STUDY_DIR, "src", "App.jsx"),
    path.join(STUDY_DIR, "index.html"),
  ];
  const violations = [];
  for (const file of participantViews) {
    const source = fs.readFileSync(file, "utf8");
    const visibleText = extractVisibleJsxText(source);
    for (const term of jargonTerms) {
      const re = new RegExp(`\\b${term.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "i");
      if (re.test(visibleText)) {
        violations.push(`${path.relative(STUDY_DIR, file)} contains "${term}"`);
      }
    }
  }
  // Also scan participant-visible clinical strings in cases.js & surveyItems.js
  const dataStrings = [
    DISCLAIMER,
    ...Object.values(LEVELS).flatMap((l) => [l.code, l.short, l.badge, l.action]),
    ...Object.values(CASES).flatMap((c) => [
      c.shortTag,
      c.title,
      c.subtitle,
      c.story,
      ...c.facts,
      ...c.diagnoses.flatMap((d) => [d.name, d.desc]),
      ...c.questions.flatMap((q) => [
        q.shortLabel,
        q.v1Text,
        q.text,
        q.hint || "",
        q.safetyTip || "",
        ...q.options.flatMap((o) => [o.label, o.tag]),
        ...(q.raguOptions || []).flatMap((o) => [o.label, o.tag]),
        q.aid ? `${q.aid.title} ${q.aid.caption}` : "",
      ]),
      ...c.whatIf.flatMap((w) => [w.label, w.note]),
    ]),
    ...ADOPT_OPTIONS.flatMap((o) => [o.label, o.description]),
    ...ACCEPT_ITEMS.map((i) => i.text),
    ...SUS_ITEMS.map((i) => i.text),
    ATTENTION_CHECK.text,
    ...TLX_ITEMS.flatMap((i) => [i.label, i.description, i.lowLabel, i.highLabel]),
    ...FINAL_PREFERENCE_OPTIONS.map((o) => o.label),
    ...FEATURE_UTILITY_ITEMS.flatMap((i) => [i.label, i.description]),
  ].join("\n");

  for (const term of jargonTerms) {
    const re = new RegExp(`\\b${term.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "i");
    if (re.test(dataStrings)) {
      violations.push(`data strings contain "${term}"`);
    }
  }

  assert.deepEqual(violations, [], `Study jargon leaked into participant UI:\n${violations.join("\n")}`);
});

test("vercel.json SPA rewrite and webhook COLS schema parity (51 cols; first 48 match dataset)", () => {
  const vercelCfg = JSON.parse(fs.readFileSync(path.join(STUDY_DIR, "vercel.json"), "utf8"));
  assert.ok(Array.isArray(vercelCfg.rewrites) && vercelCfg.rewrites.length >= 1);
  assert.equal(vercelCfg.rewrites[0].source, "/(.*)");
  assert.equal(vercelCfg.rewrites[0].destination, "/index.html");

  const extractCols = (gsText) => {
    const m = gsText.match(/const\s+COLS\s*=\s*\[([\s\S]*?)\];/);
    assert.ok(m, "COLS array not found in webhook script");
    return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  };

  const studyCols = extractCols(
    fs.readFileSync(path.join(STUDY_DIR, "google_sheets_webhook.gs"), "utf8")
  );
  const legacyCols = extractCols(
    fs.readFileSync(path.join(REPO_ROOT, "dataset", "google_sheets_webhook.gs"), "utf8")
  );

  assert.equal(studyCols.length, 51, "study webhook must have 51 columns");
  assert.equal(legacyCols.length, 48, "legacy dataset webhook has 48 columns");
  assert.deepEqual(studyCols, CSV_COLUMNS, "CSV_COLUMNS must match study/google_sheets_webhook.gs COLS");
  assert.deepEqual(
    studyCols.slice(0, 48),
    legacyCols,
    "First 48 columns must match dataset/google_sheets_webhook.gs identically"
  );
  assert.deepEqual(studyCols.slice(48), [
    "attention_check_pass",
    "preferred_bot",
    "feature_ratings",
  ]);
});

test("All <input>, <select>, and <textarea> elements in study/src/ have explicit id & name and valid htmlFor labels", () => {
  const jsxFiles = collectFiles(path.join(STUDY_DIR, "src")).filter((f) =>
    f.endsWith(".jsx")
  );
  const violations = [];
  let totalFields = 0;

  for (const file of jsxFiles) {
    const rel = path.relative(STUDY_DIR, file);
    const source = fs.readFileSync(file, "utf8");
    const idsInFile = new Set();

    // Match opening JSX tags for <input ...>, <select ...>, <textarea ...>
    // Handle braces inside attributes (e.g. onChange={(e) => ...}) safely
    const tagRe = /<(input|select|textarea)\b/g;
    let match;
    while ((match = tagRe.exec(source)) !== null) {
      totalFields += 1;
      const tagName = match[1];
      let idx = match.index + match[0].length;
      let braceDepth = 0;
      let inQuote = null;
      while (idx < source.length) {
        const ch = source[idx];
        if (inQuote) {
          if (ch === "\\" && idx + 1 < source.length) {
            idx += 2;
            continue;
          }
          if (ch === inQuote) inQuote = null;
        } else if (ch === '"' || ch === "'" || ch === "`") {
          inQuote = ch;
        } else if (ch === "{") {
          braceDepth += 1;
        } else if (ch === "}") {
          braceDepth = Math.max(0, braceDepth - 1);
        } else if (ch === ">" && braceDepth === 0) {
          break;
        }
        idx += 1;
      }
      const tagSnippet = source.slice(match.index, idx + 1);
      const idMatch = tagSnippet.match(/\bid\s*=\s*(?:"([^"]+)"|'([^']+)'|\{[^}]+\})/);
      const nameMatch = tagSnippet.match(/\bname\s*=\s*(?:"([^"]+)"|'([^']+)'|\{[^}]+\})/);
      const lineNum = source.slice(0, match.index).split("\n").length;

      if (!idMatch) {
        violations.push(`${rel}:${lineNum} <${tagName}> missing id attribute`);
      } else {
        const idVal = idMatch[1] || idMatch[2];
        if (idVal) {
          if (idsInFile.has(idVal)) {
            violations.push(`${rel}:${lineNum} duplicate id="${idVal}"`);
          }
          idsInFile.add(idVal);
        }
      }
      if (!nameMatch) {
        violations.push(`${rel}:${lineNum} <${tagName}> missing name attribute`);
      }
    }

    // Verify all <label htmlFor="..."> match an id present in the same file
    const labelRe = /\bhtmlFor\s*=\s*"([^"]+)"/g;
    let lm;
    while ((lm = labelRe.exec(source)) !== null) {
      const targetId = lm[1];
      if (!idsInFile.has(targetId)) {
        const lineNum = source.slice(0, lm.index).split("\n").length;
        violations.push(`${rel}:${lineNum} htmlFor="${targetId}" has no matching field id`);
      }
    }
  }

  assert.ok(totalFields >= 8, `Expected at least 8 form fields across study/src, found ${totalFields}`);
  assert.deepEqual(violations, [], `Form field accessibility violations:\n${violations.join("\n")}`);
});

// ---------------------------------------------------------------------------
// 2. counterbalance.js Tests
// ---------------------------------------------------------------------------
console.log("\n2. Counterbalance Logic (counterbalance.js)");

test("All 4 tracks G1-G4 produce valid paired (v1, v2) rounds with distinct CASE1/CASE2 & single-blind labels", () => {
  assert.deepEqual(TRACK_IDS, ["G1", "G2", "G3", "G4"]);

  const v1FirstCount = { v1: 0, v2: 0 };
  const c1FirstCount = { CASE1: 0, CASE2: 0 };
  const comboCounts = new Map();

  TRACK_IDS.forEach((tid, idx) => {
    const t = TRACKS[tid];
    assert.ok(t, `Track ${tid} missing`);
    assert.equal(t.id, tid);
    assert.equal(t.pola, idx + 1);
    assert.equal(t.rounds.length, 2);

    const [r1, r2] = t.rounds;
    assert.equal(r1.sesi, 1);
    assert.equal(r2.sesi, 2);
    assert.equal(r1.botLabel, "Asisten Medis A");
    assert.equal(r2.botLabel, "Asisten Medis B");

    // Distinct versions covering {v1, v2}
    assert.deepEqual([r1.version, r2.version].sort(), ["v1", "v2"]);
    // Distinct cases covering {CASE1, CASE2}
    assert.deepEqual([r1.caseId, r2.caseId].sort(), ["CASE1", "CASE2"]);

    v1FirstCount[r1.version] += 1;
    c1FirstCount[r1.caseId] += 1;
    for (const r of [r1, r2]) {
      const k = `${r.version}:${r.caseId}`;
      comboCounts.set(k, (comboCounts.get(k) || 0) + 1);
    }
  });

  // Strict 2x2 Latin-square balance
  assert.equal(v1FirstCount.v1, 2);
  assert.equal(v1FirstCount.v2, 2);
  assert.equal(c1FirstCount.CASE1, 2);
  assert.equal(c1FirstCount.CASE2, 2);
  for (const k of ["v1:CASE1", "v1:CASE2", "v2:CASE1", "v2:CASE2"]) {
    assert.equal(comboCounts.get(k), 2, `Combo ${k} should occur exactly twice across G1-G4`);
  }
});

test("initParticipantContext parses ?track, ?pola, ?pid, ?admin and balances omitted track", () => {
  const c1 = initParticipantContext("?track=G3&pid=P012");
  assert.equal(c1.pid, "P012");
  assert.equal(c1.trackId, "G3");
  assert.equal(c1.pola, 3);
  assert.equal(c1.isAdmin, false);
  assert.equal(c1.rounds[0].version, "v1");
  assert.equal(c1.rounds[0].caseId, "CASE2");
  assert.equal(c1.rounds[1].version, "v2");
  assert.equal(c1.rounds[1].caseId, "CASE1");

  const cAdmin = initParticipantContext("?pola=2&pid=P002&admin=1");
  assert.equal(cAdmin.trackId, "G2");
  assert.equal(cAdmin.pola, 2);
  assert.equal(cAdmin.isAdmin, true);

  const cAuto = initParticipantContext("");
  assert.match(cAuto.pid, /^P-[A-Z0-9]{4}$/);
  assert.ok(TRACK_IDS.includes(cAuto.trackId));
  assert.equal(cAuto.isAdmin, false);

  // Deterministic numeric PID balancing across G1..G4
  assert.deepEqual(
    ["P001", "P002", "P003", "P004"].map((pid) => initParticipantContext(`?pid=${pid}`).trackId),
    ["G1", "G2", "G3", "G4"]
  );

  const link = buildParticipantLink("https://example.vercel.app/?old=1", "G4", "P008");
  assert.equal(link, "https://example.vercel.app/?track=G4&pid=P008");
});

// ---------------------------------------------------------------------------
// 3. triageEngine.js Tests
// ---------------------------------------------------------------------------
console.log("\n3. Triage & Adaptive XAI Engine (triageEngine.js)");

test("Deterministic scoring & normalized probabilities always summing to 100.0% across all case paths", () => {
  for (const caseId of ["CASE1", "CASE2"]) {
    const c = CASES[caseId];
    const [q1, q2, q3] = c.questions;
    const q2AllOpts = [...q2.options, ...(q2.raguOptions || [])];

    for (const o1 of q1.options) {
      for (const o2 of q2AllOpts) {
        for (const o3 of q3.options) {
          const run1 = evaluateSession({
            caseId,
            version: "v2",
            answers: [o1, o2, o3],
          });
          const run2 = evaluateSession({
            caseId,
            version: "v2",
            answers: [o1, o2, o3],
          });
          assert.deepEqual(run1, run2, "Scoring must be strictly deterministic");
          assert.equal(run1.probabilities.length, 3);
          const sum = run1.probabilities.reduce((acc, p) => acc + p.pct, 0);
          assert.ok(
            Math.abs(sum - 100) < 1e-9,
            `${caseId} probabilities summed to ${sum} instead of 100.0`
          );
          assert.ok(
            run1.probabilities[0].pct >= run1.probabilities[1].pct &&
              run1.probabilities[1].pct >= run1.probabilities[2].pct,
            "Probabilities must be sorted descending"
          );
          assert.equal(run1.topDiag.key, run1.probabilities[0].key);
        }
      }
    }
  }
});

test("Unique-question UNCERT capped at <= 1.0 and isHighUncert triggers accurately", () => {
  const c1 = CASES.CASE1;
  const baseAnswers = [
    c1.questions[0].options[2], // green
    c1.questions[1].options[1], // green
    c1.questions[2].options[0], // safe
  ];

  // Zero uncertainty
  const low = evaluateSession({
    caseId: "CASE1",
    version: "v2",
    answers: baseAnswers,
    raguSeen: { c1_q2: false },
    aidSeen: {},
  });
  assert.equal(low.uniqueUncertCount, 0);
  assert.equal(low.uncertRatio, 0);
  assert.equal(low.isHighUncert, false);

  // Same question in both raguSeen & aidSeen must deduplicate to 1/3
  const dedup = evaluateSession({
    caseId: "CASE1",
    version: "v2",
    answers: baseAnswers,
    raguSeen: { c1_q2: true },
    aidSeen: { c1_q2: true },
  });
  assert.equal(dedup.uniqueUncertCount, 1);
  assert.ok(Math.abs(dedup.uncertRatio - 1 / 3) < 1e-9);
  assert.equal(dedup.isHighUncert, true);

  // Overflow unique keys must still cap uncertRatio <= 1.0
  const capped = evaluateSession({
    caseId: "CASE1",
    version: "v2",
    answers: baseAnswers,
    raguSeen: new Set(["c1_q1", "c1_q2", "c1_q3", "extra_q4", "extra_q5"]),
    aidSeen: ["c1_q2", "extra_q6"],
  });
  assert.equal(capped.uncertRatio, 1);
  assert.ok(capped.uncertRatio <= 1.0);
  assert.equal(capped.isHighUncert, true);
});

test("What-If escalation (green -> yellow -> red) updates effectiveLevel & causalReasons ONLY in v2", () => {
  for (const caseId of ["CASE1", "CASE2"]) {
    const c = CASES[caseId];
    // Pick green answers (bump=0, no redFlag)
    const greenAnswers = [
      c.questions[0].options[2],
      c.questions[1].options[1],
      c.questions[2].options[0],
    ];
    const yellowWf = c.whatIf.find((w) => w.target === "yellow");
    const redWf = c.whatIf.find((w) => w.target === "red");
    assert.ok(yellowWf && redWf);

    // Base green
    const v2Base = evaluateSession({ caseId, version: "v2", answers: greenAnswers });
    assert.equal(v2Base.baseLevel, "green");
    assert.equal(v2Base.effectiveLevel, "green");
    assert.equal(v2Base.activeWhatIf.length, 0);

    // v2 green -> yellow
    const v2Yellow = evaluateSession({
      caseId,
      version: "v2",
      answers: greenAnswers,
      whatIf: { [yellowWf.id]: true },
    });
    assert.equal(v2Yellow.baseLevel, "green");
    assert.equal(v2Yellow.effectiveLevel, "yellow");
    assert.equal(v2Yellow.levelMeta.key, "yellow");
    assert.equal(v2Yellow.activeWhatIf.length, 1);
    assert.ok(
      v2Yellow.causalReasons.some((r) => r.includes(yellowWf.note)),
      `${caseId} v2 yellow causalReasons must include What-If note`
    );

    // v2 green -> yellow -> red
    const v2Red = evaluateSession({
      caseId,
      version: "v2",
      answers: greenAnswers,
      whatIf: { [yellowWf.id]: true, [redWf.id]: true },
    });
    assert.equal(v2Red.baseLevel, "green");
    assert.equal(v2Red.effectiveLevel, "red");
    assert.equal(v2Red.levelMeta.key, "red");
    assert.equal(v2Red.activeWhatIf.length, 2);
    assert.ok(
      v2Red.causalReasons.some((r) => r.includes(redWf.note)),
      `${caseId} v2 red causalReasons must include red What-If note`
    );

    // v1 must IGNORE What-If completely
    const v1Ignored = evaluateSession({
      caseId,
      version: "v1",
      answers: greenAnswers,
      whatIf: { [yellowWf.id]: true, [redWf.id]: true },
    });
    assert.equal(v1Ignored.baseLevel, "green");
    assert.equal(v1Ignored.effectiveLevel, "green");
    assert.equal(v1Ignored.activeWhatIf.length, 0);
    assert.ok(
      !v1Ignored.causalReasons.some((r) => r.includes("Simulasi aktif")),
      `${caseId} v1 must never emit simulated causal reasons`
    );
  }
});

// ---------------------------------------------------------------------------
// 4. telemetryAndSync.js & End-to-End Python Statistical Pipeline
// ---------------------------------------------------------------------------
console.log("\n4. Telemetry Scoring & Python Statistical Pipeline (telemetryAndSync.js)");

test("Exact SUS (0-100), ACCEPT (1-5), and Raw NASA-TLX (1-10) formulas on known inputs", () => {
  // Max SUS = 100
  const maxScores = computeScores({
    sus: [5, 1, 5, 1, 5, 1, 5, 1, 5, 1],
    accept: [5, 5, 5, 5, 5],
    tlx: [1, 1, 1, 1, 1, 1],
  });
  assert.deepEqual(maxScores, {
    susScore: 100,
    acceptMean: 5,
    tlxMean: 1,
    isComplete: true,
  });

  // Min SUS = 0
  const minScores = computeScores({
    sus: [1, 5, 1, 5, 1, 5, 1, 5, 1, 5],
    accept: [1, 1, 1, 1, 1],
    tlx: [10, 10, 10, 10, 10, 10],
  });
  assert.deepEqual(minScores, {
    susScore: 0,
    acceptMean: 1,
    tlxMean: 10,
    isComplete: true,
  });

  // Neutral SUS = 50
  const midScores = computeScores({
    sus: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
    accept: [3, 3, 3, 3, 3],
    tlx: [5, 5, 5, 5, 5, 5],
  });
  assert.deepEqual(midScores, {
    susScore: 50,
    acceptMean: 3,
    tlxMean: 5,
    isComplete: true,
  });

  // Mixed object-keyed inputs
  // SUS odd: (4-1)+(5-1)+(4-1)+(4-1)+(5-1) = 17; even: (5-2)+(5-1)+(5-2)+(5-2)+(5-2) = 16; 33*2.5 = 82.5
  // ACCEPT: (4+5+4+3+5)/5 = 4.2
  // TLX: (4+2+3+2+5+3)/6 = 19/6 = 3.17
  const mixed = computeScores({
    sus: {
      sus_1: 4, sus_2: 2, sus_3: 5, sus_4: 1, sus_5: 4,
      sus_6: 2, sus_7: 4, sus_8: 2, sus_9: 5, sus_10: 2,
    },
    accept: { accept_1: 4, accept_2: 5, accept_3: 4, accept_4: 3, accept_5: 5 },
    tlx: {
      tlx_mental: 4,
      tlx_physical: 2,
      tlx_temporal: 3,
      tlx_performance: 2,
      tlx_effort: 5,
      tlx_frustration: 3,
    },
  });
  assert.deepEqual(mixed, {
    susScore: 82.5,
    acceptMean: 4.2,
    tlxMean: 3.17,
    isComplete: true,
  });
});

test("ZERO auto-synthesized fake scores when survey inputs are missing or invalid", () => {
  const empty = computeScores({});
  assert.deepEqual(empty, {
    susScore: null,
    acceptMean: null,
    tlxMean: null,
    isComplete: false,
  });

  const partial = computeScores({
    sus: { sus_1: 4, sus_2: 2 }, // missing 8 items
    accept: { accept_1: 4, accept_2: 4, accept_3: 4, accept_4: 4 }, // missing 1
    tlx: { tlx_mental: 3, tlx_physical: 2, tlx_temporal: 3, tlx_performance: 2, tlx_effort: 3 }, // missing 1
  });
  assert.deepEqual(partial, {
    susScore: null,
    acceptMean: null,
    tlxMean: null,
    isComplete: false,
  });

  const outOfRange = computeScores({
    sus: [6, 1, 5, 1, 5, 1, 5, 1, 5, 1],
    accept: [0, 4, 4, 4, 4],
    tlx: [1, 2, 3, 4, 5, 11],
  });
  assert.deepEqual(outOfRange, {
    susScore: null,
    acceptMean: null,
    tlxMean: null,
    isComplete: false,
  });

  const row = buildSessionRow({
    context: initParticipantContext("?track=G1&pid=P999"),
    roundConfig: TRACKS.G1.rounds[0],
    demographics: { age: 21, occupation: "Mahasiswa / Pelajar", appExp: "Pernah sesekali (1–3 kali)" },
    telemetry: { durationSec: 45, raguClicks: 0, aidClicks: 0, whatIfClicks: 0 },
    evalData: evaluateSession({ caseId: "CASE1", version: "v1" }),
    survey: {},
    finalFeedback: {},
  });
  assert.equal(row.sus_score, "");
  assert.equal(row.accept_mean, "");
  assert.equal(row.tlx_mean, "");
  assert.equal(row.adopt_choice, "");
  assert.equal(row.adopt_concordant, "");
  assert.equal(row.epistemic_rating, "");
  assert.equal(row.attention_check_pass, "");
  assert.equal(row.audio_plays, 0);
  for (let i = 1; i <= 10; i += 1) assert.equal(row[`sus_${i}`], "");
  for (let j = 1; j <= 5; j += 1) assert.equal(row[`accept_${j}`], "");
  for (const k of TLX_KEYS) assert.equal(row[k], "");
});

test("Regression: adopt_concordant evaluates against base_triage even when v2 red-flag What-If escalates final_triage to RED", () => {
  for (const caseId of ["CASE1", "CASE2"]) {
    const c = CASES[caseId];
    const yellowAnswers = [
      c.questions[0].options[1],
      c.questions[1].raguOptions[1],
      c.questions[2].options[0],
    ];
    const redWf = c.whatIf.find((w) => w.target === "red");
    assert.ok(redWf, `${caseId} missing red What-If`);

    const evalData = evaluateSession({
      caseId,
      version: "v2",
      answers: yellowAnswers,
      whatIf: { [redWf.id]: true },
      raguSeen: { [c.questions[1].id]: true },
    });
    assert.equal(evalData.baseLevel, "yellow");
    assert.equal(evalData.effectiveLevel, "red");
    assert.equal(evalData.levelMeta.adoptKey, "er");

    const ctx = initParticipantContext("?track=G1&pid=P777");
    const roundConfig = { sesi: 2, version: "v2", caseId, botLabel: "Asisten Medis B" };

    // Participant chooses "clinic" (correct for actual YELLOW scenario) -> MUST be concordant (1)
    const rowClinic = buildSessionRow({
      context: ctx,
      roundConfig,
      telemetry: { durationSec: 55, whatIfClicks: 1 },
      evalData,
      survey: { adoptChoice: "clinic" },
    });
    assert.equal(rowClinic.base_triage, "YELLOW");
    assert.equal(rowClinic.final_triage, "RED");
    assert.equal(rowClinic.adopt_concordant, 1, `${caseId}: clinic choice must be concordant with base YELLOW despite RED What-If`);

    // Participant chooses "er" or "self_care" -> MUST NOT be concordant with base YELLOW (0)
    const rowEr = buildSessionRow({
      context: ctx,
      roundConfig,
      telemetry: { durationSec: 55, whatIfClicks: 1 },
      evalData,
      survey: { adoptChoice: "er" },
    });
    assert.equal(rowEr.adopt_concordant, 0);

    const rowSelfCare = buildSessionRow({
      context: ctx,
      roundConfig,
      telemetry: { durationSec: 55, whatIfClicks: 1 },
      evalData,
      survey: { adoptChoice: "self_care" },
    });
    assert.equal(rowSelfCare.adopt_concordant, 0);
  }

  // Fallback when baseLevel is omitted: falls back to evalData.levelMeta.adoptKey
  const fallbackRow = buildSessionRow({
    context: initParticipantContext("?track=G2&pid=P778"),
    roundConfig: TRACKS.G2.rounds[0],
    evalData: { levelMeta: LEVELS.red },
    survey: { adoptChoice: "er" },
  });
  assert.equal(fallbackRow.adopt_concordant, 1);
});

test("12-participant (24-row) CSV via exportRowsToCsv() runs 100% cleanly in analysis/analyze_results.py", () => {
  // Deterministic PRNG for reproducible test data
  let seed = 42026;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const clamp = (val, lo, hi) => Math.max(lo, Math.min(hi, Math.round(val)));

  const rows = [];
  for (let idx = 1; idx <= 12; idx += 1) {
    const pid = `P${String(idx).padStart(3, "0")}`;
    const trackId = TRACK_IDS[(idx - 1) % 4];
    const ctx = initParticipantContext(`?track=${trackId}&pid=${pid}`);
    const demographics = {
      age: 19 + (idx % 12),
      occupation: "Mahasiswa / Pelajar",
      appExp: "Pernah sesekali (1–3 kali)",
    };

    ctx.rounds.forEach((roundConfig) => {
      const isV2 = roundConfig.version === "v2";
      const c = CASES[roundConfig.caseId];
      // Typical realistic scenario answers -> yellow (clinic)
      const answers = isV2
        ? [c.questions[0].options[1], c.questions[1].raguOptions[1], c.questions[2].options[0]]
        : [c.questions[0].options[1], c.questions[1].options[0], c.questions[2].options[0]];

      const evalData = evaluateSession({
        caseId: roundConfig.caseId,
        version: roundConfig.version,
        answers,
        whatIf: {},
        raguSeen: isV2 ? { [c.questions[1].id]: true } : {},
        aidSeen: isV2 && idx % 2 === 0 ? { [c.questions[1].id]: true } : {},
      });

      const sus = {};
      const baseSus = isV2 ? 4.2 : 3.0;
      for (let i = 1; i <= 10; i += 1) {
        const jitter = (rand() - 0.5) * 1.4;
        sus[`sus_${i}`] = i % 2 === 1 ? clamp(baseSus + jitter, 1, 5) : clamp(6 - baseSus + jitter, 1, 5);
      }

      const accept = {};
      const baseAcc = isV2 ? 4.3 : 3.1;
      for (let j = 1; j <= 5; j += 1) {
        accept[`accept_${j}`] = clamp(baseAcc + (rand() - 0.5) * 1.2, 1, 5);
      }

      const tlxBase = isV2 ? 3.2 : 6.1;
      const tlx = {};
      TLX_KEYS.forEach((k) => {
        tlx[k] = clamp(tlxBase + (rand() - 0.5) * 2.4, 1, 10);
      });

      const adoptChoice = isV2
        ? idx <= 11
          ? "clinic"
          : "self_care"
        : idx <= 6
          ? "clinic"
          : "self_care";

      const isRound2 = roundConfig.sesi === 2;
      const row = buildSessionRow({
        context: ctx,
        roundConfig,
        demographics,
        telemetry: {
          durationSec: isV2 ? 65 + idx : 50 + idx,
          raguClicks: isV2 ? 1 : 0,
          aidClicks: isV2 && idx % 2 === 0 ? 1 : 0,
          whatIfClicks: isV2 ? 2 : 0,
        },
        evalData,
        survey: {
          adoptChoice,
          epistemicRating: clamp((isV2 ? 4.4 : 3.0) + (rand() - 0.5), 1, 5),
          attentionCheck: isRound2 ? undefined : 4,
          sus,
          accept,
          tlx,
          qualBest: isV2 ? "Penjelasan visual sangat jelas, mudah dipahami" : "Cukup ringkas",
          qualImprove: isV2 ? "Sudah baik" : "Persentase agak membingungkan, istilah medis berat",
        },
        finalFeedback: isRound2
          ? {
              preferredBot: roundConfig.version === "v2" ? "bot_b" : "bot_a",
              helpfulFeature: "Indikator visual tingkat urgensi",
              featureRatings: {
                adaptive_ragu: 5,
                triage_dial: 5,
                what_if: 4,
                schematic_aid: 4,
              },
            }
          : {},
      });

      assert.equal(Object.keys(row).length, 51);
      if (!isRound2) assert.equal(row.attention_check_pass, 1);
      rows.push(row);
    });
  }

  assert.equal(rows.length, 24);
  const csv = exportRowsToCsv(rows);
  const csvLines = csv.split("\n");
  assert.equal(csvLines.length, 25, "Header + 24 data rows");
  assert.equal(csvLines[0], CSV_COLUMNS.join(","));

  const tmpPath = path.join(os.tmpdir(), `medicheck_verify_${Date.now()}.csv`);
  try {
    fs.writeFileSync(tmpPath, csv, "utf8");
    const output = execFileSync("python3", [ANALYZE_SCRIPT, tmpPath], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });

    assert.match(output, /Total baris\s*:\s*24 \| Partisipan berpasangan \(v1 & v2\): N = 12/);
    assert.match(output, /Pola 1: 3, Pola 2: 3, Pola 3: 3, Pola 4: 3/);
    assert.match(output, /1\. RELIABILITAS INSTRUMEN/);
    assert.match(output, /2\. UJI PERBANDINGAN BERPASANGAN WITHIN-SUBJECTS/);
    assert.match(output, /3\. KESESUAIAN KEPUTUSAN TRIASE \(ADOPT/);
    assert.ok(!/\bnan\b/i.test(output), `Unexpected NaN in statistical report:\n${output}`);
  } finally {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  }
});

console.log(`\nAll ${passed} verification suites passed!`);
