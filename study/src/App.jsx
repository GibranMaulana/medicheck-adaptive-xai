import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Settings,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react";
import { CASES, DISCLAIMER } from "#data/cases.js";
import { DEMOGRAPHIC_OPTIONS } from "#data/surveyItems.js";
import { initParticipantContext } from "#lib/counterbalance.js";
import {
  buildSessionRow,
  downloadCsv,
  saveLocalBackup,
  submitToGoogleSheets,
} from "#lib/telemetryAndSync.js";
import AdminDrawer from "#components/AdminDrawer.jsx";
import ChatView from "#components/ChatView.jsx";
import SurveyView from "#components/SurveyView.jsx";

export default function App() {
  const context = useMemo(() => initParticipantContext(), []);

  const [stage, setStage] = useState("welcome"); // welcome | story | chat | survey | complete
  const [roundIndex, setRoundIndex] = useState(0);
  const [chatStep, setChatStep] = useState(1);
  const [chatOnResult, setChatOnResult] = useState(false);

  const [demographics, setDemographics] = useState({
    age: "",
    occupation: "",
    appExp: "",
  });

  const [activeChatPayload, setActiveChatPayload] = useState(null);
  const [savedRows, setSavedRows] = useState([]);
  const [syncStatus, setSyncStatus] = useState({
    state: "idle", // idle | syncing | synced | fallback
    message: "",
  });

  const [showStoryModal, setShowStoryModal] = useState(false);
  const [showAdminDrawer, setShowAdminDrawer] = useState(false);

  const roundConfig = context.rounds[roundIndex] || context.rounds[0];
  const caseData = CASES[roundConfig.caseId] || CASES.CASE1;

  const parsedAge = Number(demographics.age);
  const isDemographicsValid =
    Number.isFinite(parsedAge) &&
    parsedAge >= 15 &&
    parsedAge <= 99 &&
    Boolean(demographics.occupation) &&
    Boolean(demographics.appExp);

  const scrollTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleStartStudy = (e) => {
    e.preventDefault();
    if (!isDemographicsValid) return;
    setRoundIndex(0);
    setStage("story");
    scrollTop();
  };

  const handleStartChat = () => {
    setChatStep(1);
    setChatOnResult(false);
    setStage("chat");
    scrollTop();
  };

  const handleCompleteChat = (payload) => {
    setActiveChatPayload(payload);
    setStage("survey");
    scrollTop();
  };

  const sendBatchToSheets = async (rowsToSync) => {
    setSyncStatus({ state: "syncing", message: "Menyimpan data evaluasi..." });
    const res = await submitToGoogleSheets(rowsToSync);
    if (res.ok) {
      setSyncStatus({
        state: "synced",
        message: "Data evaluasi telah tersimpan dengan aman.",
      });
    } else {
      setSyncStatus({
        state: "fallback",
        message:
          "Data tersimpan aman di perangkat ini. Anda juga dapat mengunduh cadangan CSV di bawah.",
      });
    }
  };

  const handleCompleteSurvey = async ({ survey, finalFeedback }) => {
    const row = buildSessionRow({
      context,
      roundConfig,
      demographics: {
        age: parsedAge,
        occupation: demographics.occupation,
        appExp: demographics.appExp,
      },
      telemetry: activeChatPayload?.telemetry || {},
      evalData: activeChatPayload?.evalData || {},
      survey,
      finalFeedback: finalFeedback || {},
    });

    saveLocalBackup(row);
    const updatedRows = [...savedRows, row];
    setSavedRows(updatedRows);

    if (roundIndex === 0 && context.rounds.length > 1) {
      setRoundIndex(1);
      setActiveChatPayload(null);
      setStage("story");
      scrollTop();
      return;
    }

    setStage("complete");
    scrollTop();
    await sendBatchToSheets(updatedRows);
  };

  const headerTitle =
    stage === "welcome" || stage === "complete"
      ? "MediCheck"
      : roundConfig.botLabel;

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] text-[#1D1D1F]">
      {/* Frosted glass sticky header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#F5F5F7]/85 border-b border-black/[0.06]">
        <div className="max-w-[560px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#0F766E]/12 flex items-center justify-center shrink-0">
              <Stethoscope className="w-4 h-4 text-[#0F766E]" />
            </div>
            <span className="font-display text-sm sm:text-[15px] font-semibold text-[#1D1D1F] truncate">
              {headerTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {stage === "story" && (
              <span className="text-xs font-medium text-[#6E6E73] bg-white px-2.5 py-1 rounded-full border border-black/[0.06] tabular-nums">
                Sesi {roundConfig.sesi} dari 2
              </span>
            )}

            {stage === "chat" && (
              <>
                <span className="text-xs font-medium text-[#6E6E73] bg-white px-2.5 py-1 rounded-full border border-black/[0.06] tabular-nums">
                  {chatOnResult
                    ? "Hasil"
                    : `${chatStep} dari ${caseData.questions.length}`}
                </span>
                <button
                  type="button"
                  onClick={() => setShowStoryModal(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-black/[0.06] text-xs font-medium text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Lihat Keluhan</span>
                </button>
              </>
            )}

            {stage === "survey" && (
              <span className="text-xs font-medium text-[#6E6E73] bg-white px-2.5 py-1 rounded-full border border-black/[0.06] tabular-nums">
                Evaluasi Sesi {roundConfig.sesi}
              </span>
            )}

            {context.isAdmin && (
              <button
                type="button"
                onClick={() => setShowAdminDrawer(true)}
                aria-label="Buka panel peneliti"
                className="w-8 h-8 rounded-full bg-white border border-black/[0.08] flex items-center justify-center text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main centered mobile-first column */}
      <main className="flex-1 w-full max-w-[560px] mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {/* Stage 1: Welcome & Demographics */}
        {stage === "welcome" && (
          <form onSubmit={handleStartStudy} className="space-y-4 animate-fade-up">
            <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0F766E]/10 text-[#0F766E] text-xs font-medium">
                <Activity className="w-3.5 h-3.5" />
                <span>Evaluasi Asisten Kesehatan</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1D1D1F] leading-tight">
                Selamat Datang di MediCheck
              </h1>
              <p className="text-sm text-[#424245] leading-relaxed">
                Anda akan mencoba dua asisten cek gejala awal secara bergantian (
                <strong>Asisten Medis A</strong> dan <strong>Asisten Medis B</strong>)
                berdasarkan skenario keluhan sehari-hari, lalu mengisi penilaian singkat
                setelah masing-masing sesi.
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-2xl bg-[#F5F5F7] p-3">
                  <p className="text-[11px] font-semibold text-[#6E6E73]">Sesi 1</p>
                  <p className="text-xs font-semibold text-[#1D1D1F] mt-0.5">
                    Asisten Medis A
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F5F5F7] p-3">
                  <p className="text-[11px] font-semibold text-[#6E6E73]">Sesi 2</p>
                  <p className="text-xs font-semibold text-[#1D1D1F] mt-0.5">
                    Asisten Medis B
                  </p>
                </div>
              </div>
            </div>

            <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#1D1D1F]">
                Profil Singkat Peserta
              </h2>

              <div className="space-y-1.5">
                <label
                  htmlFor="age-input"
                  className="block text-xs font-medium text-[#424245]"
                >
                  Usia (tahun)
                </label>
                <input
                  id="age-input"
                  name="age"
                  type="number"
                  min={15}
                  max={99}
                  inputMode="numeric"
                  required
                  value={demographics.age}
                  onChange={(e) =>
                    setDemographics((prev) => ({ ...prev, age: e.target.value }))
                  }
                  placeholder="Contoh: 21"
                  className="w-full rounded-2xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white px-4 py-3 text-sm text-[#1D1D1F] placeholder:text-[#86868B] outline-none transition-colors tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="occupation-select"
                  className="block text-xs font-medium text-[#424245]"
                >
                  Pekerjaan / Aktivitas Utama
                </label>
                <select
                  id="occupation-select"
                  name="occupation"
                  required
                  value={demographics.occupation}
                  onChange={(e) =>
                    setDemographics((prev) => ({
                      ...prev,
                      occupation: e.target.value,
                    }))
                  }
                  className="w-full rounded-2xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white px-4 py-3 text-sm text-[#1D1D1F] outline-none transition-colors"
                >
                  <option value="" disabled>
                    Pilih aktivitas utama...
                  </option>
                  {DEMOGRAPHIC_OPTIONS.occupations.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#424245]">
                  Pengalaman menggunakan aplikasi cek gejala / konsultasi kesehatan
                </span>
                <div className="space-y-2">
                  {DEMOGRAPHIC_OPTIONS.appExp.map((exp) => {
                    const active = demographics.appExp === exp;
                    return (
                      <button
                        key={exp}
                        type="button"
                        onClick={() =>
                          setDemographics((prev) => ({ ...prev, appExp: exp }))
                        }
                        className={`w-full text-left rounded-2xl border px-4 py-3 text-xs sm:text-[13px] font-medium transition-all cursor-pointer ${
                          active
                            ? "bg-[#0F766E]/[0.08] border-[#0F766E] text-[#1D1D1F]"
                            : "bg-[#F5F5F7] border-transparent text-[#424245] hover:bg-black/[0.06]"
                        }`}
                      >
                        {exp}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white/75 border border-black/[0.06] p-4 flex items-start gap-2.5 text-xs text-[#6E6E73] leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
              <span>{DISCLAIMER}</span>
            </div>

            <button
              type="submit"
              disabled={!isDemographicsValid}
              className={`w-full py-3.5 px-5 rounded-2xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-all ${
                isDemographicsValid
                  ? "bg-[#1D1D1F] hover:bg-[#333336] text-white cursor-pointer shadow-sm"
                  : "bg-black/[0.08] text-[#86868B] cursor-not-allowed"
              }`}
            >
              <span>Mulai Pemeriksaan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Stage 2: Patient Scenario Card */}
        {stage === "story" && (
          <div className="space-y-4 animate-fade-up">
            {roundIndex === 1 && (
              <div className="rounded-2xl bg-[#DCFCE7] border border-[#86EFAC] px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-[#15803D]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Sesi 1 selesai. Sekarang lanjut ke sesi kedua dengan Asisten Medis B.</span>
              </div>
            )}

            <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#0F766E]">
                  Skenario Keluhan — Sesi {roundConfig.sesi}
                </p>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#1D1D1F]">
                  {caseData.shortTag}
                </h2>
              </div>

              <p className="text-sm text-[#424245] leading-relaxed">
                {caseData.story}
              </p>

              <div className="rounded-2xl bg-[#F5F5F7] p-4 space-y-2">
                <p className="text-xs font-semibold text-[#1D1D1F]">
                  Ringkasan kondisi Anda pada skenario ini:
                </p>
                <ul className="space-y-1.5">
                  {caseData.facts.map((fact, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-[#424245] leading-relaxed"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] mt-1.5 shrink-0" />
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-xs text-[#6E6E73] leading-relaxed">
                Jawablah pertanyaan asisten seolah-olah Anda sedang merasakan keluhan di atas.
                Anda dapat melihat kembali skenario ini kapan saja lewat tombol{" "}
                <strong>Lihat Keluhan</strong> di kanan atas.
              </p>
            </div>

            <button
              type="button"
              onClick={handleStartChat}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#1D1D1F] hover:bg-[#333336] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <span>Mulai Tanya Jawab dengan {roundConfig.botLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Stage 3: Chat Evaluation */}
        {stage === "chat" && (
          <ChatView
            key={`${roundConfig.sesi}-${roundConfig.version}-${roundConfig.caseId}`}
            roundConfig={roundConfig}
            caseData={caseData}
            onStepChange={(step, onResult) => {
              setChatStep(step);
              setChatOnResult(onResult);
            }}
            onCompleteChat={handleCompleteChat}
          />
        )}

        {/* Stage 4: Short Evaluation Survey */}
        {stage === "survey" && (
          <SurveyView
            key={`survey-${roundConfig.sesi}`}
            roundConfig={roundConfig}
            onCompleteSurvey={handleCompleteSurvey}
          />
        )}

        {/* Stage 5: Completion Screen */}
        {stage === "complete" && (
          <div className="space-y-4 animate-fade-up">
            <div className="clinical-card rounded-3xl p-6 sm:p-7 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1D1D1F]">
                  Terima Kasih Atas Partisipasi Anda
                </h1>
                <p className="text-sm text-[#6E6E73] leading-relaxed">
                  Seluruh sesi pemeriksaan dan evaluasi untuk Asisten Medis A dan Asisten Medis B
                  telah selesai.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5F5F7] text-xs font-medium text-[#1D1D1F]">
                <span>Kode Sesi:</span>
                <span className="font-mono font-semibold">{context.pid}</span>
              </div>

              {/* Sync status indicator */}
              <div
                className={`rounded-2xl p-4 text-xs leading-relaxed border ${
                  syncStatus.state === "synced"
                    ? "bg-[#DCFCE7]/60 border-[#86EFAC] text-[#15803D]"
                    : syncStatus.state === "syncing"
                      ? "bg-[#F5F5F7] border-black/[0.06] text-[#424245]"
                      : "bg-[#FEF3C7]/60 border-[#FCD34D] text-[#92400E]"
                }`}
              >
                {syncStatus.message || "Menyiapkan penyimpanan data..."}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                {syncStatus.state === "fallback" && (
                  <button
                    type="button"
                    onClick={() => sendBatchToSheets(savedRows)}
                    className="flex-1 py-3 px-4 rounded-2xl bg-[#1D1D1F] hover:bg-[#333336] text-white text-xs font-medium cursor-pointer"
                  >
                    Coba Kirim Ulang
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      savedRows,
                      `medicheck_${context.pid}_${new Date().toISOString().slice(0, 10)}.csv`
                    )
                  }
                  className="flex-1 py-3 px-4 rounded-2xl bg-[#F5F5F7] hover:bg-black/[0.07] text-[#1D1D1F] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Cadangan CSV</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Scenario Peek Bottom-Sheet Modal (accessible during chat) */}
      {showStoryModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/35 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ringkasan keluhan skenario"
          onClick={() => setShowStoryModal(false)}
        >
          <div
            className="w-full sm:max-w-[500px] rounded-t-3xl sm:rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-black/[0.06] animate-sheet-up max-h-[85dvh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0F766E]">
                  Skenario Keluhan — Sesi {roundConfig.sesi}
                </p>
                <h3 className="font-display text-base font-semibold text-[#1D1D1F] mt-0.5">
                  {caseData.shortTag}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowStoryModal(false)}
                aria-label="Tutup keluhan"
                className="w-8 h-8 rounded-full bg-[#F5F5F7] hover:bg-black/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-[#1D1D1F]" />
              </button>
            </div>

            <p className="text-sm text-[#424245] leading-relaxed">{caseData.story}</p>

            <div className="rounded-2xl bg-[#F5F5F7] p-4 space-y-1.5">
              {caseData.facts.map((fact, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 text-xs text-[#424245] leading-relaxed"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] mt-1.5 shrink-0" />
                  <span>{fact}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowStoryModal(false)}
              className="w-full py-3 rounded-2xl bg-[#1D1D1F] hover:bg-[#333336] text-white text-sm font-medium cursor-pointer"
            >
              Kembali ke Tanya Jawab
            </button>
          </div>
        </div>
      )}

      {/* Hidden Admin Drawer — strictly rendered ONLY when ?admin=1 */}
      {context.isAdmin && (
        <AdminDrawer
          open={showAdminDrawer}
          onClose={() => setShowAdminDrawer(false)}
        />
      )}
    </div>
  );
}
