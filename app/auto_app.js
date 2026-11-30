/* ============================================================================
 * MediCheck Program 2 · Adaptive XAI Auto-Evaluation Controller
 * - Pure primary MediCheck Adaptive XAI model (NO v1 control, NO repeat sessions)
 * - ZERO voice/audio TTS controls (clean visual SVG + plain-Indonesian text only)
 * - 100% Automated Questionnaire generated from user answers & interactive behavior
 * - 3 Simple Steps: 1. Pilih Keluhan -> 2. Tanya Jawab (3) -> 3. Hasil & Selesai
 * ============================================================================ */
(function (global) {
  "use strict";

  const Engine = global.MediCheck && global.MediCheck.Engine;
  const BaseIntg = global.MediCheck && global.MediCheck.Integrations;
  const Auto = global.MediCheck && global.MediCheck.AutoIntegrations;
  const Dataset = global.MediCheck && global.MediCheck.Dataset;

  if (!Engine || !BaseIntg || !Auto) {
    console.error("MediCheck Program 2 modules missing.");
    return;
  }

  const state = {
    mode: "demo",          // "demo" | "test"
    pid: "P001",
    version: "v2",         // ALWAYS primary Adaptive XAI model!
    caseId: "CASE1",
    screen: "home",        // "home" | "chat" | "result" | "done"
    freeTextOpen: false,
    qIndex: 0,
    answers: [],
    raguOpen: false,
    aidOpen: false,
    storyOpen: false,
    raguSeen: {},
    aidSeen: {},
    raguClicks: 0,
    aidClicks: 0,
    whatIf: {},
    whatIfClicks: 0,
    backClicks: 0,
    audioPlays: 0,         // Always 0 (audio removed in Program 2)
    uncertOverride: null,
    adoptChoice: "",
    epistemicRating: "",
    helpfulFeature: "",
    qualNote: "",
    demographics: {
      consent: false,
      age: "",
      occupation: "Mahasiswa",
      appExp: "Kadang-kadang"
    },
    autoOverrides: {},
    detailOpen: false,
    cloudSyncStatus: "",
    datasetTab: "benchmark",
    statsTab: "live",
    freeTextNote: "",
    freeTextResult: null,
    startedAt: null,
    lastRecord: null,
    lastDerived: null
  };

  let toastTimer = null;

  function esc(str) {
    return String(str === undefined || str === null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3400);
  }

  function updateClock() {
    const el = document.getElementById("status-time");
    if (!el) return;
    const d = new Date();
    el.textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function resetSession() {
    state.qIndex = 0;
    state.answers = [];
    state.raguOpen = false;
    state.aidOpen = false;
    state.storyOpen = false;
    state.raguSeen = {};
    state.aidSeen = {};
    state.raguClicks = 0;
    state.aidClicks = 0;
    state.whatIf = {};
    state.whatIfClicks = 0;
    state.backClicks = 0;
    state.adoptChoice = "";
    state.epistemicRating = "";
    state.helpfulFeature = "";
    state.qualNote = "";
    state.autoOverrides = {};
    state.detailOpen = false;
    state.cloudSyncStatus = "";
    state.startedAt = null;
    state.lastRecord = null;
    state.lastDerived = null;
  }

  function startQuestions() {
    resetSession();
    state.startedAt = Date.now();
    state.screen = "chat";
    render();
    scrollTopBody();
  }

  function scrollTopBody() {
    setTimeout(function () {
      const b = document.getElementById("app-body");
      if (b) b.scrollTop = 0;
    }, 20);
  }

  function selectAnswer(optIdx, fromRagu) {
    const c = Engine.CASES[state.caseId] || Engine.CASES.CASE1;
    const q = c.questions[state.qIndex];
    if (!q) return;
    const pool = fromRagu && q.raguOptions ? q.raguOptions : q.options;
    const chosen = pool[optIdx];
    if (!chosen) return;

    state.answers[state.qIndex] = chosen;
    state.raguOpen = false;
    state.aidOpen = false;

    if (state.qIndex + 1 < c.questions.length) {
      state.qIndex += 1;
      render();
      scrollTopBody();
    } else {
      state.screen = "result";
      render();
      scrollTopBody();
    }
  }

  function finishAutoEvaluation() {
    if (!state.adoptChoice) {
      showToast("Ketuk 1 pilihan langkah tindak lanjut yang akan kamu ambil terlebih dahulu.");
      return;
    }
    if (!state.epistemicRating) {
      showToast("Ketuk skor kejelasan 1–5 terlebih dahulu untuk menghitung evaluasi otomatis.");
      return;
    }
    const evalData = Engine.evaluateSession(state);
    const built = Auto.buildAutoRecord(evalData, state);
    Auto.saveSessionRecord(built.record);
    state.lastRecord = built.record;
    state.lastDerived = built.derived;
    state.cloudSyncStatus = "syncing";
    state.screen = "done";
    render();
    scrollTopBody();

    Auto.syncRecordToCloud(built.record, function (st) {
      state.cloudSyncStatus = st;
      if (state.screen === "done") render();
    });
    showToast("Selesai! Kuesioner (SUS " + built.record.sus_score + ") otomatis dihitung dari interaksimu.");
  }

  function triggerPrintSummary() {
    const evalData = Engine.evaluateSession(state);
    const ds = evalData.doctorSummary;
    const nowStr = new Date().toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" });
    const el = document.getElementById("print-sheet");
    if (!el) return;

    el.innerHTML =
      '<div class="ps-header">' +
      '  <div>' +
      '    <h1 class="ps-title">RINGKASAN PRA-TRIASE MEDICHECK (ADAPTIVE XAI)</h1>' +
      '    <p class="ps-sub">Berbasis PPK Kemenkes RI FKTP Kompetensi 4A · Kelompok 5 Kelas B (S1 Informatika UNS)</p>' +
      '    <p class="ps-sub">Waktu Cetak: ' + esc(nowStr) + ' | ID Peserta: ' + esc(state.pid) + '</p>' +
      '  </div>' +
      '  <div class="ps-badge ' + esc(evalData.effectiveLevel) + '">ZONA ' + esc(ds.triageCode) + '</div>' +
      '</div>' +
      '<div class="ps-section">' +
      '  <h3>1. Ringkasan Klaster & Urgensi</h3>' +
      '  <p><strong>Klaster Keluhan:</strong> ' + esc(ds.caseTitle) + '</p>' +
      '  <p><strong>Rekomendasi Tindak Lanjut:</strong> ' + esc(ds.triageAction) + '</p>' +
      '  <p><strong>Referensi Kode ICD-10 (FKTP 4A):</strong> ' + esc(ds.icdReference) + '</p>' +
      '  <p><strong>Alasan Klinis Utama:</strong> ' + esc(evalData.causalReasons.join(" ")) + '</p>' +
      '</div>' +
      '<div class="ps-section">' +
      '  <h3>2. Gejala Terkonfirmasi Pasien</h3>' +
      '  <ul>' + ds.confirmed.map(x => "<li>" + esc(x) + "</li>").join("") + '</ul>' +
      '</div>' +
      '<div class="ps-section">' +
      '  <h3>3. Poin Ragu / Perlu Pemeriksaan Fisik Dokter</h3>' +
      '  <ul>' + ds.needsPhysicalCheck.map(x => "<li>" + esc(x) + "</li>").join("") + '</ul>' +
      (state.freeTextNote ? '<p style="margin-top:8px;"><strong>Catatan Keluhan Pasien:</strong> "' + esc(state.freeTextNote) + '"</p>' : '') +
      (ds.whatIfSimulated.length ? '<p style="margin-top:6px;"><strong>Simulasi What-If Aktif:</strong> ' + esc(ds.whatIfSimulated.join("; ")) + '</p>' : '') +
      '</div>' +
      '<div class="ps-section">' +
      '  <h3>4. Saran Sementara Sebelum Konsultasi</h3>' +
      '  <p>' + esc(ds.temporaryAdvice) + '</p>' +
      '</div>' +
      '<div class="ps-footer"><strong>Penyangkalan Medis:</strong> ' + esc(Engine.DISCLAIMER) + '</div>';

    global.print();
  }

  /* --------------------------------------------------------------------------
   * Render: Clean Single-Row Top Bar (Hidden automatically in ?mode=test)
   * -------------------------------------------------------------------------- */
  function renderTopBar() {
    const bar = document.getElementById("demo-bar");
    if (!bar) return;
    if (state.mode === "test") {
      bar.innerHTML = "";
      return;
    }
    const savedCount = Auto.getSavedSessions().length;
    bar.innerHTML =
      '<div class="demo-group">' +
      '  <span class="demo-brand"><span class="demo-dot"></span>MediCheck · Adaptive XAI</span>' +
      '</div>' +
      '<div class="demo-group">' +
      '  <button class="d-btn" data-act="open-dataset">📚 Dataset & 7 Jurnal</button>' +
      '  <button class="d-btn gold" data-act="open-stats">📊 Statistik Otomatis (' + savedCount + ')</button>' +
      '  <button class="d-btn" data-act="copy-test-link">🔗 Salin Link Peserta</button>' +
      '</div>';
  }

  function renderHeader() {
    const hdr = document.getElementById("app-header");
    if (!hdr) return;
    const subMap = {
      home: "Asisten Pra-Triase Gejala · Adaptive XAI",
      chat: "Tanya Jawab Gejala · Pertanyaan " + (state.qIndex + 1) + "/3",
      result: "Hasil Urgensi & Panduan Langkah Aman",
      done: "Selesai · Evaluasi Otomatis Tercatat"
    };
    const showBack = state.screen !== "home";
    hdr.innerHTML =
      '<div class="hdr-left">' +
      (showBack ? '<button class="hdr-back" data-act="go-back" aria-label="Kembali">←</button>' : '') +
      '  <div class="hdr-title-wrap">' +
      '    <div class="hdr-title">MediCheck</div>' +
      '    <div class="hdr-sub">' + esc(subMap[state.screen] || "") + '</div>' +
      '  </div>' +
      '</div>' +
      '<div class="hdr-actions">' +
      '  <span class="hdr-chip static">' + (state.mode === "test" ? esc(state.pid) : "Adaptive XAI") + '</span>' +
      '</div>';
  }

  function renderJourneyBar() {
    const el = document.getElementById("journey-bar");
    if (!el) return;
    const cur = state.screen === "home" ? 1 : state.screen === "chat" ? 2 : 3;
    const canJump = state.mode !== "test";
    const steps = [
      { n: 1, label: "1. Pilih Keluhan", target: "home" },
      { n: 2, label: "2. Tanya Jawab (3)", target: "chat" },
      { n: 3, label: "3. Hasil & Selesai", target: "result" }
    ];
    el.innerHTML = steps.map(s => {
      const cls = s.n < cur ? "done" : (s.n === cur ? "active" : "");
      return '<button type="button" class="journey-step ' + cls + (canJump ? " clickable" : "") + '"' +
        (canJump ? ' data-act="nav" data-val="' + s.target + '"' : '') + '>' +
        (s.n < cur ? "✓ " : "") + s.label +
        '</button>';
    }).join("");
  }

  /* --------------------------------------------------------------------------
   * Screen 1: Warm Home (3 Clear Cases + Inline Story + Optional Free-Text)
   * -------------------------------------------------------------------------- */
  function renderHome() {
    const c = Engine.CASES[state.caseId] || Engine.CASES.CASE1;
    const isTest = state.mode === "test";
    const caseIcons = { CASE1: "🤒", CASE2: "🦟", CASE3: "🔥" };
    const caseSub = {
      CASE1: "Tenggorokan sakit menelan, batuk, badan meriang",
      CASE2: "Demam tinggi 3 hari, pegal, muncul bintik merah di lengan",
      CASE3: "Dada terasa panas naik & ulu hati perih usai makan pedas"
    };

    if (isTest) {
      return {
        body:
          '<div class="hero-card">' +
          '  <div class="hero-kicker">Evaluasi Interaktif MediCheck · 1 Kali Pakai</div>' +
          '  <h2 class="hero-title">Halo! Cek Kondisi Kesehatanmu dalam 3 Pertanyaan</h2>' +
          '  <p class="hero-text">Kamu cukup mencoba pemeriksaan gejala seperti biasa. <strong>Tidak perlu mengisi formulir kuesioner panjang</strong> — hasil evaluasi otomatis dihitung dari interaksimu!</p>' +
          '</div>' +
          '<div class="card">' +
          '  <div class="card-title">Persetujuan Singkat <span class="badge badge-teal">' + esc(state.pid) + '</span></div>' +
          '  <label class="consent-check">' +
          '    <input type="checkbox" id="consent-cb" ' + (state.demographics.consent ? "checked" : "") + ' />' +
          '    <span>Saya memahami ini adalah simulasi edukasi pra-triase (bukan diagnosis dokter resmi) dan bersedia berpartisipasi secara sukarela.</span>' +
          '  </label>' +
          '  <div class="demo-form-grid">' +
          '    <div class="form-field"><label for="demo-age">Usia (thn)</label><input id="demo-age" type="number" min="15" max="85" placeholder="21" value="' + esc(state.demographics.age) + '" /></div>' +
          '    <div class="form-field"><label for="demo-occ">Status</label><select id="demo-occ">' +
                ["Mahasiswa", "Pekerja / Profesional", "Masyarakat Umum (35+)"].map(o => '<option value="' + esc(o) + '" ' + (state.demographics.occupation === o ? "selected" : "") + '>' + esc(o) + '</option>').join("") +
          '    </select></div>' +
          '  </div>' +
          '</div>' +
          '<div class="card">' +
          '  <div class="card-title">' + caseIcons[state.caseId] + ' Skenario Keluhan Kamu</div>' +
          '  <div style="font-size:14px;font-weight:800;color:var(--navy);margin-bottom:5px;">' + esc(c.title) + '</div>' +
          '  <p class="story-preview-text">' + esc(c.story) + '</p>' +
          '</div>',
        footer:
          '<button class="btn btn-primary" data-act="start-participant">Mulai 3 Pertanyaan Gejala →</button>'
      };
    }

    const caseCards = ["CASE1", "CASE2", "CASE3"].map(function (cid) {
      const item = Engine.CASES[cid];
      const isSel = state.caseId === cid;
      return (
        '<button type="button" class="case-card ' + (isSel ? "selected" : "") + '" data-act="select-case" data-val="' + cid + '">' +
        '  <div class="case-row">' +
        '    <div class="case-icon">' + caseIcons[cid] + '</div>' +
        '    <div style="flex:1;min-width:0;">' +
        '      <div class="case-card-title">' + esc(item.title) + '</div>' +
        '      <div class="case-card-sub">' + esc(caseSub[cid]) + '</div>' +
        '    </div>' +
        '    <span class="badge ' + (isSel ? "badge-navy" : "badge-cyan") + '">' + (isSel ? "✓ Dipilih" : "Pilih") + '</span>' +
        '  </div>' +
        '</button>'
      );
    }).join("");

    let nlpHtml = "";
    if (state.freeTextResult) {
      const r = state.freeTextResult;
      const hasRed = r.redFlagsDetected && r.redFlagsDetected.length > 0;
      const hasNeg = r.negatedRedFlags && r.negatedRedFlags.length > 0;
      nlpHtml =
        '<div class="nlp-result ' + (hasRed ? "alert-red" : "") + '">' +
        (hasRed ? '<div><strong>⚠ Tanda Bahaya Terdeteksi:</strong> <em>' + esc(r.redFlagsDetected.join(", ")) + '</em>. Jika kondisi nyata, segera ke IGD atau hubungi <strong>119</strong>.</div>' : '') +
        (hasNeg ? '<div class="neg-pill">✓ Aman: mengenali kamu tidak mengalami ' + esc(r.negatedRedFlags.join(", ")) + '</div>' : '') +
        '<div style="margin-top:' + (hasRed || hasNeg ? "6px" : "0") + ';"><strong>Paling Cocok:</strong> ' + esc(r.caseTitle) + ' <span class="badge badge-cyan">' + r.confidencePct + '%</span></div>' +
        '<div class="btn-row" style="margin-top:8px;">' +
        '  <button class="btn btn-primary btn-sm" data-act="start-detected" data-val="' + esc(r.caseId) + '">Cek Keluhan Ini →</button>' +
        (hasRed ? '  <a class="btn btn-danger btn-sm" href="tel:119">📞 Hubungi 119</a>' : '  <button class="btn btn-secondary btn-sm" data-act="clear-freetext">Reset</button>') +
        '</div>' +
        '</div>';
    }

    const samples = [
      { label: "Tenggorokan (tidak sesak)", text: "Amandel sakit waktu nelan, badan greges tapi nggak sesak" },
      { label: "Demam 3 hari + bintik", text: "Panas 3 hari mulai turun tapi badan makin lemas dan muncul bintik merah di lengan" },
      { label: "Dada panas (GERD)", text: "Dada terasa panas naik dari ulu hati setelah makan pedas lalu rebahan, tidak menjalar ke lengan kiri" },
      { label: "Uji Darurat (BAB hitam)", text: "Ulu hati perih lama lalu hari ini BAB hitam pekat lengket seperti aspal" }
    ];

    return {
      body:
        '<div class="hero-card">' +
        '  <div class="hero-kicker">MediCheck · Adaptive XAI + Auto-Evaluasi</div>' +
        '  <h2 class="hero-title">Halo! Cek Tingkat Urgensi Keluhanmu</h2>' +
        '  <p class="hero-text">Jawab <strong>3 pertanyaan singkat</strong> dengan bantuan ilustrasi visual. Penilaian evaluasi otomatis dihitung dari cara kamu menjawab — <strong>tanpa perlu mengisi kuesioner terpisah</strong>.</p>' +
        '</div>' +
        '<div class="card">' +
        '  <div class="card-title">Pilih Keluhan yang Ingin Diperiksa</div>' +
        '  <div class="case-list">' + caseCards + '</div>' +
        '  <div class="story-preview">' +
        '    <div class="story-preview-title">📖 Cerita Kondisi (' + esc(c.title) + '):</div>' +
        '    <p class="story-preview-text">' + esc(c.story) + '</p>' +
        '  </div>' +
        '</div>' +
        '<div class="card">' +
        '  <button type="button" class="collapse-toggle" data-act="toggle-freetext">' +
        '    <span>💬 Atau ketik keluhan dengan kalimatmu sendiri</span>' +
        '    <span style="font-size:12px;color:var(--cyan);">' + (state.freeTextOpen ? "Tutup ▲" : "Buka ▾") + '</span>' +
        '  </button>' +
        (state.freeTextOpen
          ? '<div class="freetext-box" style="margin-top:10px;">' +
            '  <textarea id="freetext-input" class="freetext-input" placeholder="Contoh: Amandel sakit buat nelan tapi nggak sesak...">' + esc(state.freeTextNote) + '</textarea>' +
            '  <div class="sample-chips">' + samples.map(sp => '<button class="sample-chip" data-act="fill-sample" data-val="' + esc(sp.text) + '">✦ ' + esc(sp.label) + '</button>').join("") + '</div>' +
            '  <button class="btn btn-teal btn-sm" data-act="analyze-freetext">Deteksi Gejala Sekarang</button>' +
               nlpHtml +
            '</div>'
          : '') +
        '</div>' +
        '<div class="disclaimer-box"><strong>Bukan Diagnosis Dokter:</strong> ' + esc(Engine.DISCLAIMER) + '</div>',
      footer:
        '<button class="btn btn-primary" data-act="start-chat">Mulai Cek Keluhan Ini (3 Pertanyaan) →</button>'
    };
  }

  /* --------------------------------------------------------------------------
   * Screen 2: Focused Question Card (Adaptive XAI Visual Aid ONLY — NO Audio!)
   * -------------------------------------------------------------------------- */
  function renderChat() {
    const c = Engine.CASES[state.caseId] || Engine.CASES.CASE1;
    const q = c.questions[state.qIndex] || c.questions[0];
    state.startedAt = state.startedAt || Date.now();

    const scenarioPin =
      '<div class="scenario-pin">' +
      '  <div class="scenario-pin-head" data-act="toggle-story">' +
      '    <span>📖 Pengingat Kondisi Kamu (' + esc(c.title) + ')</span>' +
      '    <span style="font-size:11px;">' + (state.storyOpen ? "Sembunyikan ▲" : "Lihat Cerita ▾") + '</span>' +
      '  </div>' +
      (state.storyOpen ? '<div style="margin-top:6px;">' + esc(c.story) + '</div>' : '') +
      '</div>';

    const answered = state.answers.slice(0, state.qIndex).map((ans, idx) =>
      ans ? '<div class="answered-pill"><span><strong>✓ Pertanyaan ' + (idx + 1) + ':</strong> ' + esc(ans.label) + '</span></div>' : ""
    ).filter(Boolean).join("");

    const safetyTip = q.safetyTip
      ? '<div class="safety-tip" style="margin-bottom:12px;"><strong>Tips Cek Cepat:</strong> ' + esc(q.safetyTip) + '</div>'
      : "";

    let helperBlock = "";
    if (q.isAmbiguous) {
      helperBlock =
        '<div class="helper-callout">' +
        '  <div class="helper-callout-title">Bingung membedakan gejalanya atau belum sempat cek? Kami bantu:</div>' +
        '  <div class="helper-btn-stack">' +
        '    <button type="button" class="epi-btn aid" style="width:100%;padding:9px 11px;font-size:12.2px;" data-act="open-aid">🖼 Lihat Ilustrasi Gambar Perbandingan</button>' +
        '    <button type="button" class="epi-btn ragu ' + (state.raguOpen ? "open" : "") + '" style="width:100%;padding:9px 11px;font-size:12.2px;" data-act="toggle-ragu">' +
              (state.raguOpen ? "✓ Kembali ke Pilihan Utama" : "🤔 Saya Masih Ragu / Belum Sempat Cek Sendiri") +
        '    </button>' +
        '  </div>' +
        (state.raguOpen && q.hint
          ? '<div class="hint-box" style="margin-top:9px;"><strong>Kenapa ini ditanyakan?</strong>' + esc(q.hint) + '</div>'
          : '') +
        '</div>';
    }

    const activeOpts = (state.raguOpen && q.raguOptions) ? q.raguOptions : q.options;
    const optBtns = activeOpts.map(function (opt, idx) {
      const cls = opt.redFlag ? "red-opt" : (state.raguOpen ? "ragu-opt" : "");
      const prefix = opt.redFlag ? "⚠" : (state.raguOpen ? "🤔" : "●");
      return (
        '<button type="button" class="opt-btn-lg ' + cls + '" data-act="answer" data-idx="' + idx + '" data-ragu="' + (state.raguOpen ? "1" : "0") + '">' +
        '  <span class="opt-prefix">' + prefix + '</span>' +
        '  <span>' + esc(opt.label) + '</span>' +
        '</button>'
      );
    }).join("");

    const cleanQ = q.text.replace(/^\d\/\d:\s*/, "");

    return {
      body:
        scenarioPin +
        (answered ? '<div class="answered-stack">' + answered + '</div>' : '') +
        '<div class="q-focus-card">' +
        '  <div class="q-focus-kicker">Pertanyaan ' + (state.qIndex + 1) + ' dari ' + c.questions.length + ' · ' + esc(q.shortLabel) + '</div>' +
        '  <h3 class="q-focus-title">' + esc(cleanQ) + '</h3>' +
           safetyTip +
           helperBlock +
        '  <div style="font-size:11.5px;font-weight:700;color:var(--text-light);margin-bottom:8px;">' +
            (state.raguOpen ? "Pilih kondisi yang paling mendekati keadaanmu:" : "Ketuk satu jawaban yang paling sesuai:") +
        '  </div>' +
        '  <div class="option-stack">' + optBtns + '</div>' +
        (state.qIndex > 0 ? '<div style="margin-top:8px;"><button type="button" class="subtle-link" data-act="prev-question">← Ubah jawaban pertanyaan sebelumnya</button></div>' : '') +
        '</div>',
      footer: ""
    };
  }

  /* --------------------------------------------------------------------------
   * Screen 3: Adaptive XAI Result (NO Audio!) + Live Auto-Evaluated Preview
   * -------------------------------------------------------------------------- */
  function renderResult() {
    const evalData = Engine.evaluateSession(state);
    const c = evalData.caseData;
    const lvl = evalData.effectiveLevel;
    const ds = evalData.doctorSummary;
    const preview = Auto.autoDeriveFromInteraction(evalData, state);

    const adaptiveBanner = evalData.isHighUncert
      ? '<div class="adaptive-note">' +
        '  <span style="font-size:15px;">✦</span>' +
        '  <div><strong>Penjelasan Adaptif Aktif:</strong> Karena ada gejala yang belum dipastikan (' + esc(c.uncertaintyFocus) + '), angka persentase (%) sengaja disembunyikan agar kamu tetap tenang dan fokus pada langkah aman.</div>' +
        '</div>'
      : '<div class="adaptive-note" style="background:#EFF6FF;border-color:#BFDBFE;color:#1E3A8A;">' +
        '  <span style="font-size:15px;">✦</span>' +
        '  <div><strong>Input Yakin:</strong> Semua gejala dijawab pasti, sehingga perbandingan klinis ringkas turut ditampilkan di bawah.</div>' +
        '</div>';

    const lowUncertCard = !evalData.isHighUncert
      ? '<div class="card">' +
        '  <div class="card-title">Perbandingan Klinis Ringkas <span class="badge badge-cyan">Keyakinan Tinggi</span></div>' +
        '  <div class="prob-list">' +
            evalData.probabilities.map(p =>
              '<div class="prob-item">' +
              '  <div class="prob-head"><span>' + esc(p.name) + ' (' + esc(p.icd) + ')</span><span class="prob-pct">' + p.pct.toFixed(1) + '%</span></div>' +
              '  <div class="prob-bar"><div class="prob-fill" style="width:' + Math.max(4, p.pct) + '%"></div></div>' +
              '</div>'
            ).join("") +
        '  </div>' +
        '</div>'
      : "";

    const whatIfItems = c.whatIf.map(w => {
      const isOn = !!state.whatIf[w.id];
      return (
        '<div class="wf-item ' + (isOn ? "on " : "") + (w.target === "red" ? "wf-red" : "") + '" role="switch" aria-checked="' + isOn + '" tabindex="0" data-act="toggle-whatif" data-val="' + esc(w.id) + '">' +
        '  <div>' +
        '    <div class="wf-label">' + esc(w.label) + '</div>' +
        '    <span class="wf-tag ' + esc(w.target) + '">' + (w.target === "red" ? "Naik ke ZONA MERAH (IGD)" : "Perlu Poli FKTP (KUNING)") + '</span>' +
        '  </div>' +
        '  <div class="switch-pill"></div>' +
        '</div>'
      );
    }).join("");

    const adoptOpts = [
      { key: "self_care", label: "🟢 Cukup rawat mandiri & pantau di rumah" },
      { key: "clinic", label: "🟡 Periksa ke Poli Puskesmas / FKTP / Halodoc (1–2 hari)" },
      { key: "er", label: "🔴 Segera menuju IGD Rumah Sakit / hubungi 119" }
    ];

    const liveAutoPreview = (state.adoptChoice && state.epistemicRating)
      ? '<div class="auto-preview-strip">' +
        '  <strong>⚡ Kuesioner Otomatis Terisi dari Interaksimu:</strong><br/>' +
        '  SUS <strong>' + preview.scores.susScore + '/100</strong> · ACCEPT <strong>' + preview.scores.acceptMean + '/5</strong> · NASA-TLX <strong>' + preview.scores.tlxMean + '/10</strong> ' +
        '  <span style="color:var(--teal);font-weight:700;">(Tanpa perlu isi form tambahan!)</span>' +
        '</div>'
      : "";

    return {
      body:
        adaptiveBanner +
        '<div class="card dial-card">' +
        '  <div class="card-title" style="justify-content:center;">Tingkat Urgensi Keluhanmu</div>' +
        '  <div class="dial-wrap">' + Engine.dialSvg(lvl) + '</div>' +
        '  <div class="triage-banner ' + esc(lvl) + '">' + esc(evalData.levelMeta.badge) + '</div>' +
        '  <div style="font-size:13px;font-weight:800;color:var(--navy);margin-top:8px;">' + esc(evalData.focusText) + '</div>' +
        '  <p class="card-desc" style="margin-top:5px;">' + esc(evalData.levelMeta.action) + '</p>' +
        '</div>' +
        '<div class="card">' +
        '  <div class="card-title">Kenapa Disarankan Langkah Ini? <span class="badge badge-teal">Alasan Kausal</span></div>' +
        '  <ul class="reason-list">' + evalData.causalReasons.map(r => "<li>" + esc(r) + "</li>").join("") + '</ul>' +
        '</div>' +
        lowUncertCard +
        '<div class="card">' +
        '  <div class="card-title">Simulasi "Bagaimana Jika Gejala Bertambah?" <span class="badge badge-navy">Interaktif</span></div>' +
        '  <p class="card-desc">Coba aktifkan sakelar berikut untuk melihat kapan kondisi harus segera ke dokter atau IGD:</p>' +
        '  <div class="whatif-list">' + whatIfItems + '</div>' +
        '</div>' +
        '<div class="card">' +
        '  <div class="card-title">Ringkasan Siap Tunjuk Dokter & Rujukan <span class="badge badge-cyan">' + esc(evalData.topDiag.icd) + '</span></div>' +
        '  <div class="doc-grid">' +
        '    <div class="doc-row"><strong>Gejala Terkonfirmasi</strong>' + esc(ds.confirmed.join(" • ")) + '</div>' +
        '    <div class="doc-row"><strong>Poin Ragu (Untuk Dicek Dokter)</strong>' + esc(ds.needsPhysicalCheck.join(" • ")) + '</div>' +
        '    <div class="doc-row"><strong>Saran Sementara</strong>' + esc(ds.temporaryAdvice) + '</div>' +
        '  </div>' +
        '  <div class="handoff-grid" style="margin-top:10px;">' +
        (lvl === "red" ? '<a class="btn btn-danger pulse span-2" href="tel:119">🚑 PANGGIL DARURAT PSC 119 SEKARANG</a>' : '') +
        '    <button class="btn btn-halodoc btn-sm" data-act="handoff-halodoc">🩺 Tanya Dokter Halodoc</button>' +
        '    <button class="btn btn-alodokter btn-sm" data-act="handoff-alodokter">💬 Chat Alodokter</button>' +
        '    <button class="btn btn-teal btn-sm" data-act="open-maps">📍 Cari ' + (lvl === "red" ? "IGD" : "Puskesmas") + ' Terdekat</button>' +
        '    <button class="btn btn-secondary btn-sm" data-act="print-pdf">🖨 Cetak / PDF Dokter</button>' +
        (lvl !== "red" ? '<a class="btn btn-secondary btn-sm" style="color:var(--red);border-color:var(--red-bd);" href="tel:119">📞 Darurat PSC 119</a>' : '') +
        '    <button class="btn btn-secondary btn-sm ' + (lvl === "red" ? "span-2" : "") + '" data-act="download-fhir">⬇ SATUSEHAT FHIR JSON</button>' +
        '  </div>' +
        '</div>' +
        '<div class="card" style="border-color:var(--navy);border-width:1.5px;">' +
        '  <div class="card-title">Konfirmasi Akhir (2 Ketukan — Otomatis Jadi Kuesioner)</div>' +
        '  <p class="card-desc">1) Setelah melihat penjelasan di atas, langkah mana yang akan kamu pilih?</p>' +
        '  <div class="adopt-stack">' +
            adoptOpts.map(o =>
              '<button class="adopt-btn ' + (state.adoptChoice === o.key ? "selected" : "") + '" data-act="pick-adopt" data-val="' + o.key + '">' +
              '  <span>' + o.label + '</span><span>' + (state.adoptChoice === o.key ? "✓" : "") + '</span>' +
              '</button>'
            ).join("") +
        '  </div>' +
        '  <div style="margin-top:12px;">' +
        '    <div style="font-size:12px;font-weight:700;color:var(--navy);">2) Seberapa jelas & membantu penjelasan MediCheck tadi?</div>' +
        '    <div class="likert-row">' +
              [1, 2, 3, 4, 5].map(n =>
                '<button class="likert-btn ' + (Number(state.epistemicRating) === n ? "selected" : "") + '" data-act="pick-epi" data-val="' + n + '">' + n + '</button>'
              ).join("") +
        '    </div>' +
        '    <div class="likert-labels"><span>1 · Kurang Jelas</span><span>5 · Sangat Jelas & Membantu</span></div>' +
        '  </div>' +
           liveAutoPreview +
        '</div>' +
        '<div class="disclaimer-box">' + esc(Engine.DISCLAIMER) + '</div>',
      footer:
        '<button class="btn btn-teal" data-act="finish-auto">✓ Selesai & Simpan Hasil (Kuesioner Otomatis)</button>'
    };
  }

  /* --------------------------------------------------------------------------
   * Screen 4 (Done): Transparent Auto-Evaluated Profile & 3-Channel Share
   * -------------------------------------------------------------------------- */
  function renderDone() {
    const evalData = Engine.evaluateSession(state);
    const built = state.lastRecord && state.lastDerived
      ? { record: state.lastRecord, derived: state.lastDerived }
      : Auto.buildAutoRecord(evalData, state);
    const rec = built.record;
    const derived = built.derived;
    const waUrl = Auto.buildWhatsAppShareUrl(state.pid);
    const Q = BaseIntg.QUESTIONNAIRE;

    const cloudBadge = state.cloudSyncStatus === "synced"
      ? '<span class="badge badge-green">☁ Tersinkron Cloud</span>'
      : '<span class="badge badge-teal">✓ Tersimpan Otomatis</span>';

    const detailHtml = state.detailOpen
      ? '<div style="margin-top:10px;display:flex;flex-direction:column;gap:8px;font-size:11.5px;">' +
        '  <div style="font-weight:800;color:var(--navy);">SUS (10 Butir · Skor ' + rec.sus_score + '/100):</div>' +
        '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">' +
            Q.SUS_ITEMS.map(it => '<div style="background:var(--surface-alt);padding:5px 7px;border-radius:6px;border:1px solid var(--border);">#' + it.num + ': <strong>' + rec[it.id] + '/5</strong></div>').join("") +
        '  </div>' +
        '  <div style="font-weight:800;color:var(--navy);">ACCEPT (5 Butir · Rata-rata ' + rec.accept_mean + '/5):</div>' +
        '  <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;text-align:center;">' +
            Q.ACCEPT_ITEMS.map(it => '<div style="background:var(--surface-alt);padding:5px 4px;border-radius:6px;border:1px solid var(--border);">A' + it.num + '<br/><strong>' + rec[it.id] + '/5</strong></div>').join("") +
        '  </div>' +
        '  <div style="font-weight:800;color:var(--navy);">Raw NASA-TLX (6 Dimensi · Rata-rata ' + rec.tlx_mean + '/10):</div>' +
        '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">' +
            Q.TLX_ITEMS.map(it => '<div style="background:var(--surface-alt);padding:5px 7px;border-radius:6px;border:1px solid var(--border);">' + esc(it.label.split("(")[0].trim()) + ': <strong>' + rec[it.id] + '/10</strong></div>').join("") +
        '  </div>' +
        '</div>'
      : "";

    return {
      body:
        '<div class="hero-card" style="background:linear-gradient(135deg,#0F766E 0%,#0B2C52 100%);">' +
        '  <div class="hero-kicker">Selesai · Tanpa Isi Kuesioner Ulang</div>' +
        '  <h2 class="hero-title">Terima kasih, ' + esc(state.pid) + '!</h2>' +
        '  <p class="hero-text">Seluruh skor evaluasi (SUS, ACCEPT, & Raw NASA-TLX) telah dihitung secara otomatis berdasarkan jawaban dan interaksimu pada MediCheck Adaptive XAI.</p>' +
        '</div>' +
        '<div class="card">' +
        '  <div class="card-title">Profil Skor Evaluasi Otomatis ' + cloudBadge + '</div>' +
        '  <div class="score-strip">' +
        '    <div class="score-chip"><strong>' + rec.sus_score + '</strong><span>SUS (/100)</span></div>' +
        '    <div class="score-chip"><strong>' + rec.accept_mean + '</strong><span>ACCEPT (/5)</span></div>' +
        '    <div class="score-chip"><strong>' + rec.tlx_mean + '</strong><span>NASA-TLX (/10)</span></div>' +
        '  </div>' +
        '</div>' +
        '<div class="card">' +
        '  <div class="card-title">Mengapa Skor Evaluasimu Seperti Ini?</div>' +
        '  <div style="display:flex;flex-direction:column;gap:7px;">' +
            derived.insights.map(ins =>
              '<div class="insight-item"><strong>' + esc(ins.title) + '</strong>' + esc(ins.detail) + '</div>'
            ).join("") +
        '  </div>' +
        '  <div style="margin-top:10px;">' +
        '    <button type="button" class="collapse-toggle" style="font-size:12px;color:var(--cyan);" data-act="toggle-detail">' +
        '      <span>📋 Rincian 21 Butir Kuesioner yang Terisi Otomatis</span>' +
        '      <span>' + (state.detailOpen ? "Tutup ▲" : "Lihat ▾") + '</span>' +
        '    </button>' +
             detailHtml +
        '  </div>' +
        '</div>' +
        '<div class="card" style="background:#F0FDF4;border-color:#86EFAC;">' +
        '  <div class="card-title" style="color:#15803D;">Kirim Bukti Partisipasi ke Peneliti</div>' +
        '  <div style="display:flex;flex-direction:column;gap:7px;">' +
        '    <a class="btn btn-wa" href="' + esc(waUrl) + '" target="_blank" rel="noopener noreferrer">📲 Kirim Kode Hasil ke WhatsApp Peneliti</a>' +
        '    <div class="btn-row">' +
        '      <button class="btn btn-secondary btn-sm" data-act="copy-mca1">📋 Salin Kode (MCA1)</button>' +
        '      <button class="btn btn-secondary btn-sm" data-act="download-my-csv">⬇ Unduh CSV Saya</button>' +
        '    </div>' +
        '  </div>' +
        '</div>',
      footer:
        '<button class="btn btn-primary" data-act="restart-home">🔄 Cek Keluhan Lainnya</button>'
    };
  }

  /* --------------------------------------------------------------------------
   * Visual Illustration Modal (CLEAN VISUAL SVG + PLAIN TEXT ONLY — NO AUDIO!)
   * -------------------------------------------------------------------------- */
  function renderAidModal() {
    const root = document.getElementById("modal-root");
    if (!root) return;
    const c = Engine.CASES[state.caseId] || Engine.CASES.CASE1;
    const q = c.questions[state.qIndex];
    if (!state.aidOpen || !q || !q.aid) {
      root.hidden = true;
      root.innerHTML = "";
      return;
    }
    const svgFn = Engine.SVGS[q.aid.svgKey];
    const svgHtml = typeof svgFn === "function" ? svgFn() : "";
    root.hidden = false;
    root.innerHTML =
      '<div class="modal-sheet" role="dialog" aria-modal="true" aria-label="' + esc(q.aid.title) + '">' +
      '  <div class="modal-head">' +
      '    <div style="font-size:14.5px;font-weight:800;color:var(--navy);">' + esc(q.aid.title) + '</div>' +
      '    <button class="modal-close" data-act="close-aid" aria-label="Tutup">×</button>' +
      '  </div>' +
      '  <div class="svg-stage">' + svgHtml + '</div>' +
      '  <p class="card-desc" style="color:var(--text);font-size:12.8px;margin-bottom:13px;">' + esc(q.aid.caption) + '</p>' +
      '  <button class="btn btn-primary" data-act="close-aid">Mengerti, Kembali ke Pertanyaan</button>' +
      '</div>';
  }

  /* --------------------------------------------------------------------------
   * Modals: Dataset & 7 Papers + Single-System Live Benchmark Statistics
   * -------------------------------------------------------------------------- */
  function openDatasetModal() {
    const modal = document.getElementById("dataset-modal");
    if (!modal || !Dataset) return;
    modal.hidden = false;
    const bench = Dataset.evaluateCorpus(Engine.classifyFreeText);
    const tab = state.datasetTab || "benchmark";

    let body = "";
    if (tab === "benchmark") {
      body =
        '<div class="bench-grid">' +
        '  <div class="bench-card"><div class="bench-val" style="color:var(--green);">' + bench.clusterAccuracyPct.toFixed(1) + '%</div><div class="bench-lbl">Akurasi Klaster (' + bench.clusterCorrect + '/' + bench.total + ')</div></div>' +
        '  <div class="bench-card"><div class="bench-val" style="color:var(--teal);">' + bench.redFlagAccuracyPct.toFixed(1) + '%</div><div class="bench-lbl">Anti-Negasi Red-Flag (' + bench.redFlagCorrect + '/' + bench.total + ')</div></div>' +
        '  <div class="bench-card"><div class="bench-val">' + Dataset.DISEASES.length + '</div><div class="bench-lbl">Diagnosis PPK 4A</div></div>' +
        '  <div class="bench-card"><div class="bench-val">' + Dataset.LITERATURE_7_PAPERS.length + '</div><div class="bench-lbl">Artikel Scopus</div></div>' +
        '</div>' +
        '<div style="max-height:310px;overflow-y:auto;border:1px solid var(--border);border-radius:10px;">' +
        '  <table class="ds-table"><thead><tr><th>ID</th><th>Ujaran Pasien</th><th>Klaster</th><th>Red Flag</th><th>Negasi</th></tr></thead><tbody>' +
            bench.details.map(d =>
              '<tr><td><strong>' + esc(d.id) + '</strong></td><td>' + esc(d.text) + '</td>' +
              '<td><span class="badge ' + (d.clusterOk ? "badge-green" : "badge-red") + '">' + esc(d.predictedCluster) + ' ✓</span></td>' +
              '<td><span class="badge ' + (d.predictedRedFlag ? "badge-red" : "badge-cyan") + '">' + (d.predictedRedFlag ? "DARURAT" : "Aman") + ' ✓</span></td>' +
              '<td>' + (d.negated.length ? esc(d.negated.join(", ")) : "—") + '</td></tr>'
            ).join("") +
        '  </tbody></table></div>';
    } else if (tab === "kb") {
      body =
        '<div style="max-height:380px;overflow-y:auto;border:1px solid var(--border);border-radius:10px;">' +
        '  <table class="ds-table"><thead><tr><th>ICD-10</th><th>Diagnosis</th><th>Gejala & Pemicu Ragu</th><th>Red Flags (IGD)</th></tr></thead><tbody>' +
            Dataset.DISEASES.map(it =>
              '<tr><td><span class="badge badge-navy">' + esc(it.code) + '</span></td>' +
              '<td><strong>' + esc(it.name) + '</strong><br/><span class="badge badge-cyan">' + esc(it.cluster) + '</span></td>' +
              '<td>' + esc(it.hallmarkSymptoms.join("; ")) + '</td><td style="color:var(--red);">' + esc(it.redFlags.join("; ")) + '</td></tr>'
            ).join("") +
        '  </tbody></table></div>';
    } else {
      body =
        '<div style="max-height:380px;overflow-y:auto;border:1px solid var(--border);border-radius:10px;">' +
        '  <table class="ds-table"><thead><tr><th>No</th><th>Artikel Scopus & Pereview</th><th>Implementasi di MediCheck</th></tr></thead><tbody>' +
            Dataset.LITERATURE_7_PAPERS.map(p =>
              '<tr><td><span class="badge badge-navy">#' + esc(p.no) + '</span></td>' +
              '<td><strong>' + esc(p.citation) + '</strong><br/><span style="font-size:10.5px;color:var(--text-light);">' + esc(p.reviewer) + '</span></td>' +
              '<td style="color:var(--teal);font-weight:600;">' + esc(p.implementation) + '</td></tr>'
            ).join("") +
        '  </tbody></table></div>';
    }

    modal.innerHTML =
      '<div class="dataset-modal-card">' +
      '  <div class="modal-head"><div style="font-size:15.5px;font-weight:800;color:var(--navy);">Dataset PPK 4A, Korpus 45 Ujaran & 7 Jurnal Scopus</div><button class="modal-close" data-act="close-dataset">×</button></div>' +
      '  <div class="ds-tabs">' +
      '    <button class="ds-tab ' + (tab === "benchmark" ? "active" : "") + '" data-act="switch-ds-tab" data-val="benchmark">🧪 Uji Korpus (45)</button>' +
      '    <button class="ds-tab ' + (tab === "kb" ? "active" : "") + '" data-act="switch-ds-tab" data-val="kb">🏥 PPK 4A (9 ICD-10)</button>' +
      '    <button class="ds-tab ' + (tab === "papers" ? "active" : "") + '" data-act="switch-ds-tab" data-val="papers">📚 7 Jurnal Scopus</button>' +
      '  </div>' + body +
      '  <div style="margin-top:12px;display:flex;justify-content:flex-end;"><button class="btn btn-primary btn-sm" style="width:auto;padding:8px 18px;" data-act="close-dataset">Tutup</button></div>' +
      '</div>';
  }

  function _fmt(v, d) { return (v === null || v === undefined || isNaN(v)) ? "—" : Number(v).toFixed(d === undefined ? 2 : d); }
  function _sig(p) {
    if (p === null || isNaN(p)) return '<span class="sig-badge ns">—</span>';
    if (p < 0.001) return '<span class="sig-badge">p &lt; .001 ***</span>';
    if (p < 0.01) return '<span class="sig-badge">p = ' + p.toFixed(4) + ' **</span>';
    if (p < 0.05) return '<span class="sig-badge">p = ' + p.toFixed(4) + ' *</span>';
    return '<span class="sig-badge ns">p = ' + p.toFixed(4) + ' ns</span>';
  }

  function openStatsModal() {
    const modal = document.getElementById("stats-modal");
    if (!modal) return;
    modal.hidden = false;

    const rows = Auto.getSavedSessions();
    const st = Auto.computeBenchmarkStats(rows);
    const tab = state.statsTab || "live";
    const cfg = Auto.getCloudConfig();

    let tabBody = "";
    if (tab === "live") {
      let tables = '<div class="disclaimer-box">Belum cukup data responden (minimal N = 2). Klik <strong>"🧪 Muat Simulasi 24 Peserta"</strong> di atas atau selesaikan pemeriksaan untuk melihat statistik benchmark otomatis.</div>';
      if (st.validN >= 2 && st.metrics) {
        tables =
          (st.reliability
            ? '<h4 style="margin:8px 0 6px;font-size:12.5px;color:var(--navy);">1. Reliabilitas Internal (Cronbach\'s α — MediCheck Adaptive XAI)</h4>' +
              '<div class="bench-grid">' +
              '  <div class="bench-card"><div class="bench-val">' + _fmt(st.reliability.sus, 3) + '</div><div class="bench-lbl">SUS (10 Butir)</div></div>' +
              '  <div class="bench-card"><div class="bench-val">' + _fmt(st.reliability.accept, 3) + '</div><div class="bench-lbl">ACCEPT (5 Butir)</div></div>' +
              '  <div class="bench-card"><div class="bench-val">' + _fmt(st.reliability.tlx, 3) + '</div><div class="bench-lbl">Raw NASA-TLX (6 Dim.)</div></div>' +
              '</div>'
            : '') +
          '<h4 style="margin:8px 0 6px;font-size:12.5px;color:var(--navy);">2. Evaluasi Benchmark HCI (One-Sample t-Test, N = ' + st.validN + ')</h4>' +
          '<div style="overflow-x:auto;border:1px solid var(--border);border-radius:10px;margin-bottom:10px;">' +
          '  <table class="ds-table"><thead><tr><th>Metrik Evaluasi Otomatis</th><th>Mean (SD)</th><th>Median</th><th>Benchmark</th><th>t & p-value</th><th>Cohen d</th></tr></thead><tbody>' +
              st.metrics.map(m =>
                '<tr><td><strong>' + esc(m.key) + '</strong></td><td>' + _fmt(m.st.mean, 2) + ' (' + _fmt(m.st.sd, 2) + ')</td><td>' + _fmt(m.st.med, 2) + '</td>' +
                '<td>' + esc(m.target) + '</td><td>t=' + _fmt(m.st.t, 2) + '<br/>' + _sig(m.st.p) + '</td><td>' + (m.st.d >= 0 ? "+" : "") + _fmt(m.st.d, 2) + '</td></tr>'
              ).join("") +
          '  </tbody></table></div>' +
          '<h4 style="margin:8px 0 6px;font-size:12.5px;color:var(--navy);">3. Ketepatan Keputusan Triase (ADOPT — Exact Binomial vs 50%)</h4>' +
          '<div class="bench-grid">' +
          '  <div class="bench-card"><div class="bench-val" style="color:var(--green);">' + st.adopt.pct.toFixed(1) + '%</div><div class="bench-lbl">Total Tepat (' + st.adopt.correct + '/' + st.adopt.total + ')</div></div>' +
             st.adopt.byCase.map(bc => '<div class="bench-card"><div class="bench-val">' + bc.pct.toFixed(0) + '%</div><div class="bench-lbl">' + bc.caseId + ' (' + bc.ok + '/' + bc.n + ')</div></div>').join("") +
          '</div>';
      }
      tabBody =
        '<div class="bench-grid">' +
        '  <div class="bench-card"><div class="bench-val">' + st.validN + '</div><div class="bench-lbl">Total Responden Valid</div></div>' +
        '  <div class="bench-card"><div class="bench-val" style="font-size:13px;padding-top:4px;">K1:' + st.caseCounts.CASE1 + ' · K2:' + st.caseCounts.CASE2 + ' · K3:' + st.caseCounts.CASE3 + '</div><div class="bench-lbl">Sebaran 3 Kasus</div></div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px;">' +
        '  <button class="btn btn-teal btn-sm" style="width:auto;" data-act="seed-24">🧪 Muat Simulasi 24 Peserta</button>' +
        '  <button class="btn btn-primary btn-sm" style="width:auto;" data-act="export-csv">⬇ Ekspor Master CSV (Python/JASP)</button>' +
        '  <button class="btn btn-secondary btn-sm" style="width:auto;color:var(--red);" data-act="clear-all">🗑 Hapus Data Lokal</button>' +
        '</div>' + tables;
    } else if (tab === "import") {
      tabBody =
        '<p class="card-desc" style="margin-bottom:8px;">Tempel kode WhatsApp <code>MCA1:...</code> dari peserta atau teks CSV untuk digabungkan:</p>' +
        '<textarea id="import-box" class="import-area" placeholder="Tempel kode MCA1:... atau CSV di sini..."></textarea>' +
        '<div style="display:flex;gap:8px;margin:8px 0 12px;">' +
        '  <button class="btn btn-primary btn-sm" style="width:auto;" data-act="import-data">📥 Import & Gabungkan</button>' +
        '  <button class="btn btn-secondary btn-sm" style="width:auto;" data-act="export-csv">⬇ Unduh Master CSV (' + rows.length + ')</button>' +
        '</div>' +
        '<div style="max-height:250px;overflow-y:auto;border:1px solid var(--border);border-radius:10px;">' +
        '  <table class="ds-table"><thead><tr><th>PID</th><th>Kasus</th><th>SUS Auto</th><th>ACCEPT</th><th>TLX</th><th>ADOPT</th></tr></thead><tbody>' +
            (rows.length
              ? rows.map(r => '<tr><td><strong>' + esc(r.pid) + '</strong></td><td>' + esc(r.case_id) + '</td><td>' + esc(r.sus_score) + '</td><td>' + esc(r.accept_mean) + '</td><td>' + esc(r.tlx_mean) + '</td><td>' + (Number(r.adopt_concordant) === 1 ? "✓" : "✕") + '</td></tr>').join("")
              : '<tr><td colspan="6" style="text-align:center;color:var(--text-light);">Belum ada data tersimpan.</td></tr>') +
        '  </tbody></table></div>';
    } else {
      const links = Auto.generate30ParticipantLinks(global.location.href);
      tabBody =
        '<div class="card" style="margin-bottom:10px;background:var(--surface-alt);">' +
        '  <div class="card-title">Pengaturan Cloud Google Sheets & WhatsApp Peneliti</div>' +
        '  <div class="field-grid-2">' +
        '    <div class="field-group"><label>URL Cloud Webhook (Apps Script /exec)</label><input id="cloud-webhook" placeholder="https://script.google.com/macros/s/.../exec" value="' + esc(cfg.webhookUrl) + '" /></div>' +
        '    <div class="field-group"><label>Nomor WhatsApp Peneliti (628...)</label><input id="cloud-wa" placeholder="6281234567890" value="' + esc(cfg.researcherWa) + '" /></div>' +
        '  </div>' +
        '  <div style="display:flex;flex-wrap:wrap;gap:7px;">' +
        '    <button class="btn btn-primary btn-sm" style="width:auto;" data-act="save-cloud">💾 Simpan Cloud & WA</button>' +
        '    <button class="btn btn-secondary btn-sm" style="width:auto;" data-act="copy-all-links">📋 Salin Semua 30 Link</button>' +
        '  </div>' +
        '</div>' +
        '<div style="max-height:260px;overflow-y:auto;border:1px solid var(--border);border-radius:10px;">' +
        '  <table class="ds-table"><thead><tr><th>PID</th><th>Skenario Tugas (1 Sesi Adaptive XAI)</th><th>Aksi</th></tr></thead><tbody>' +
            links.map(l => '<tr><td><strong>' + esc(l.pid) + '</strong></td><td>' + esc(l.route) + '</td><td><button class="btn btn-secondary btn-sm" style="padding:3px 8px;width:auto;" data-act="copy-link" data-val="' + esc(l.url) + '">Salin Link</button></td></tr>').join("") +
        '  </tbody></table></div>';
    }

    modal.innerHTML =
      '<div class="stats-modal-card">' +
      '  <div class="modal-head"><div style="font-size:15.5px;font-weight:800;color:var(--navy);">Dashboard Data & Statistik Auto-Evaluasi (Program 2 · Adaptive XAI)</div><button class="modal-close" data-act="close-stats">×</button></div>' +
      '  <div class="ds-tabs">' +
      '    <button class="ds-tab ' + (tab === "live" ? "active" : "") + '" data-act="switch-stats-tab" data-val="live">📊 Statistik Benchmark</button>' +
      '    <button class="ds-tab ' + (tab === "import" ? "active" : "") + '" data-act="switch-stats-tab" data-val="import">📥 Import WA / CSV (' + rows.length + ')</button>' +
      '    <button class="ds-tab ' + (tab === "links" ? "active" : "") + '" data-act="switch-stats-tab" data-val="links">🔗 30 Link Peserta & Cloud</button>' +
      '  </div>' + tabBody +
      '  <div style="margin-top:12px;display:flex;justify-content:flex-end;"><button class="btn btn-primary btn-sm" style="width:auto;padding:8px 18px;" data-act="close-stats">Tutup</button></div>' +
      '</div>';
  }

  function render() {
    document.body.classList.toggle("participant-mode", state.mode === "test");
    document.body.classList.toggle("clean-view", state.mode !== "test");
    renderTopBar();
    renderHeader();
    renderJourneyBar();

    let view = { body: "", footer: "" };
    if (state.screen === "home") view = renderHome();
    else if (state.screen === "chat") view = renderChat();
    else if (state.screen === "result") view = renderResult();
    else if (state.screen === "done") view = renderDone();

    const bodyEl = document.getElementById("app-body");
    const footEl = document.getElementById("app-footer");
    if (bodyEl) bodyEl.innerHTML = view.body;
    if (footEl) footEl.innerHTML = view.footer;
    renderAidModal();
  }

  function handleAction(target) {
    const act = target.getAttribute("data-act");
    const val = target.getAttribute("data-val");
    const c = Engine.CASES[state.caseId] || Engine.CASES.CASE1;

    switch (act) {
      case "select-case":
        if (Engine.CASES[val]) { state.caseId = val; resetSession(); render(); }
        break;
      case "toggle-freetext":
        state.freeTextOpen = !state.freeTextOpen; render();
        break;
      case "fill-sample":
        state.freeTextNote = val || "";
        state.freeTextResult = Engine.classifyFreeText(state.freeTextNote);
        render();
        break;
      case "analyze-freetext": {
        const ta = document.getElementById("freetext-input");
        const raw = ta ? ta.value.trim() : "";
        state.freeTextNote = raw;
        if (!raw) { showToast("Ketik keluhan singkatmu terlebih dahulu."); return; }
        state.freeTextResult = Engine.classifyFreeText(raw);
        render();
        break;
      }
      case "clear-freetext":
        state.freeTextNote = ""; state.freeTextResult = null; render();
        break;
      case "start-detected":
        if (Engine.CASES[val]) { state.caseId = val; startQuestions(); }
        break;
      case "start-participant":
        if (!state.demographics.consent) { showToast("Centang kotak persetujuan terlebih dahulu."); return; }
        startQuestions();
        break;
      case "start-chat":
        startQuestions();
        break;
      case "nav":
        state.screen = val || "home";
        if (state.screen === "chat" && !state.startedAt) state.startedAt = Date.now();
        render(); scrollTopBody();
        break;
      case "go-back":
        if (state.screen === "chat") state.screen = "home";
        else if (state.screen === "result") state.screen = "chat";
        else if (state.screen === "done") state.screen = "result";
        else state.screen = "home";
        render(); scrollTopBody();
        break;
      case "toggle-story":
        state.storyOpen = !state.storyOpen; render();
        break;
      case "toggle-ragu": {
        const q = c.questions[state.qIndex];
        state.raguOpen = !state.raguOpen;
        if (state.raguOpen && q) { state.raguClicks += 1; state.raguSeen[q.id] = 1; }
        render();
        break;
      }
      case "open-aid": {
        const q = c.questions[state.qIndex];
        if (q && q.aid) { state.aidOpen = true; state.aidClicks += 1; state.aidSeen[q.id] = 1; render(); }
        break;
      }
      case "close-aid":
        state.aidOpen = false; render();
        break;
      case "answer":
        selectAnswer(parseInt(target.getAttribute("data-idx"), 10), target.getAttribute("data-ragu") === "1");
        break;
      case "prev-question":
        if (state.qIndex > 0) { state.qIndex -= 1; state.backClicks += 1; state.raguOpen = false; render(); }
        break;
      case "toggle-whatif":
        state.whatIf[val] = !state.whatIf[val]; state.whatIfClicks += 1; render();
        break;
      case "handoff-halodoc":
        BaseIntg.handoffToHalodoc(Engine.evaluateSession(state), state, showToast);
        break;
      case "handoff-alodokter":
        BaseIntg.handoffToAlodokter(Engine.evaluateSession(state), state, showToast);
        break;
      case "open-maps":
        BaseIntg.openNearestFaskes(Engine.evaluateSession(state).effectiveLevel, showToast);
        break;
      case "print-pdf":
        triggerPrintSummary();
        break;
      case "download-fhir":
        BaseIntg.downloadFhirJson(Engine.evaluateSession(state), state, showToast);
        break;
      case "pick-adopt":
        state.adoptChoice = val; render();
        break;
      case "pick-epi":
        state.epistemicRating = parseInt(val, 10) || ""; render();
        break;
      case "finish-auto":
        finishAutoEvaluation();
        break;
      case "toggle-detail":
        state.detailOpen = !state.detailOpen; render();
        break;
      case "copy-mca1": {
        const code = Auto.encodeParticipantPayload(state.pid);
        BaseIntg.copyToClipboard(code).then(() => showToast("Kode data otomatis (" + state.pid + ") tersalin!"));
        break;
      }
      case "download-my-csv":
        Auto.exportParticipantCsv(state.pid, showToast);
        break;
      case "restart-home":
        resetSession(); state.screen = "home"; render(); scrollTopBody();
        break;
      case "copy-test-link": {
        const base = global.location.href.split("?")[0];
        const url = base + "?mode=test&pid=" + state.pid + "&case=" + state.caseId;
        BaseIntg.copyToClipboard(url).then(() => showToast("Link peserta Program 2 tersalin (" + state.pid + " · " + state.caseId + ")"));
        break;
      }
      case "open-dataset":
        openDatasetModal();
        break;
      case "close-dataset": {
        const dm = document.getElementById("dataset-modal"); if (dm) dm.hidden = true;
        break;
      }
      case "switch-ds-tab":
        state.datasetTab = val || "benchmark"; openDatasetModal();
        break;
      case "open-stats":
        openStatsModal();
        break;
      case "close-stats": {
        const sm = document.getElementById("stats-modal"); if (sm) sm.hidden = true;
        break;
      }
      case "switch-stats-tab":
        state.statsTab = val || "live"; openStatsModal();
        break;
      case "seed-24":
        Auto.loadSample24IntoStorage(); renderTopBar(); openStatsModal();
        showToast("Simulasi 24 peserta Program 2 (Auto-Evaluasi XAI) dimuat!");
        break;
      case "clear-all":
        Auto.clearAllSessions(); renderTopBar(); openStatsModal();
        showToast("Data lokal Program 2 dibersihkan.");
        break;
      case "export-csv":
        Auto.exportMasterCsv(showToast);
        break;
      case "import-data": {
        const box = document.getElementById("import-box");
        const res = Auto.importPayloadOrCsv(box ? box.value : "");
        if (res.error) showToast("Gagal: " + res.error);
        else { renderTopBar(); state.statsTab = "live"; openStatsModal(); showToast("Berhasil mengimpor " + res.imported + " baris data!"); }
        break;
      }
      case "save-cloud": {
        const wh = document.getElementById("cloud-webhook") ? document.getElementById("cloud-webhook").value : "";
        const wa = document.getElementById("cloud-wa") ? document.getElementById("cloud-wa").value : "";
        Auto.saveCloudConfig({ webhookUrl: wh, researcherWa: wa });
        showToast("Pengaturan Cloud & WA Program 2 tersimpan!");
        break;
      }
      case "copy-link":
        BaseIntg.copyToClipboard(val || "").then(() => showToast("Tautan peserta tersalin."));
        break;
      case "copy-all-links": {
        const txt = Auto.generate30ParticipantLinks(global.location.href).map(l => l.pid + " (" + l.route + "): " + l.url).join("\n");
        BaseIntg.copyToClipboard(txt).then(() => showToast("Semua 30 link peserta Program 2 tersalin!"));
        break;
      }
    }
  }

  function init() {
    const q = new URLSearchParams(global.location.search);
    if ((q.get("mode") || "").toLowerCase() === "test") state.mode = "test";
    if (q.get("pid")) state.pid = q.get("pid").trim().toUpperCase();
    const cp = (q.get("case") || "").toUpperCase();
    if (cp === "1" || cp === "CASE1") state.caseId = "CASE1";
    else if (cp === "2" || cp === "CASE2") state.caseId = "CASE2";
    else if (cp === "3" || cp === "CASE3") state.caseId = "CASE3";

    document.addEventListener("click", ev => {
      const t = ev.target.closest("[data-act]");
      if (t) handleAction(t);
    });
    document.addEventListener("keydown", ev => {
      if ((ev.key === "Enter" || ev.key === " ") && ev.target.getAttribute && ev.target.getAttribute("data-act") === "toggle-whatif") {
        ev.preventDefault(); handleAction(ev.target);
      }
      if (ev.key === "Escape") {
        if (state.aidOpen) { state.aidOpen = false; render(); }
        ["dataset-modal", "stats-modal"].forEach(id => {
          const el = document.getElementById(id); if (el && !el.hidden) el.hidden = true;
        });
      }
    });
    document.addEventListener("change", ev => {
      if (ev.target.id === "consent-cb") state.demographics.consent = !!ev.target.checked;
      else if (ev.target.id === "demo-occ") state.demographics.occupation = ev.target.value;
    });
    document.addEventListener("input", ev => {
      if (ev.target.id === "freetext-input") state.freeTextNote = ev.target.value;
      else if (ev.target.id === "demo-age") state.demographics.age = ev.target.value;
    });

    updateClock();
    setInterval(updateClock, 30000);
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
