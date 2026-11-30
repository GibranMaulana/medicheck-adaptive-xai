import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Eye,
  HelpCircle,
  Info,
  ShieldCheck,
  Sliders,
  Sparkles,
  Stethoscope,
  X,
} from "lucide-react";
import { DISCLAIMER } from "#data/cases.js";
import { evaluateSession } from "#lib/triageEngine.js";
import SymptomIllustrations from "#components/SymptomIllustrations.jsx";
import TriageDial from "#components/TriageDial.jsx";

function LevelIcon({ level, className = "w-5 h-5" }) {
  if (level === "red") return <AlertCircle className={className} />;
  if (level === "yellow") return <AlertTriangle className={className} />;
  return <CheckCircle2 className={className} />;
}

export default function ChatView({
  roundConfig,
  caseData,
  onCompleteChat,
  onStepChange,
}) {
  const isAdaptive = roundConfig.version === "v2";
  const questions = caseData.questions;

  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [openRaguByQ, setOpenRaguByQ] = useState({});
  const [raguSeen, setRaguSeen] = useState({});
  const [aidSeen, setAidSeen] = useState({});
  const [whatIfState, setWhatIfState] = useState({});
  const [activeAid, setActiveAid] = useState(null);
  const [showProbDisclosure, setShowProbDisclosure] = useState(false);

  const [telemetry, setTelemetry] = useState(() => ({
    startedAt: Date.now(),
    raguClicks: 0,
    aidClicks: 0,
    whatIfClicks: 0,
  }));

  const isResultStage = stepIndex >= questions.length;
  const currentQ = !isResultStage ? questions[stepIndex] : null;

  const evalData = useMemo(() => {
    const orderedAnswers = questions.map((q) => answers[q.id]).filter(Boolean);
    return evaluateSession({
      caseId: caseData.id,
      version: roundConfig.version,
      answers: orderedAnswers,
      whatIf: whatIfState,
      raguSeen,
      aidSeen,
    });
  }, [answers, aidSeen, caseData.id, questions, raguSeen, roundConfig.version, whatIfState]);

  const selectOption = (question, option) => {
    const nextAnswers = { ...answers, [question.id]: option };
    setAnswers(nextAnswers);
    const nextStep = stepIndex + 1;
    setStepIndex(nextStep);
    if (onStepChange) {
      onStepChange(Math.min(nextStep + 1, questions.length), nextStep >= questions.length);
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBackStep = () => {
    if (stepIndex <= 0) return;
    const prev = stepIndex - 1;
    setStepIndex(prev);
    if (onStepChange) {
      onStepChange(prev + 1, false);
    }
  };

  const handleToggleRagu = (questionId) => {
    const nextOpen = !openRaguByQ[questionId];
    setOpenRaguByQ((prev) => ({ ...prev, [questionId]: nextOpen }));
    if (nextOpen) {
      setRaguSeen((prev) => ({ ...prev, [questionId]: true }));
      setTelemetry((prev) => ({ ...prev, raguClicks: prev.raguClicks + 1 }));
    }
  };

  const handleOpenAid = (question) => {
    if (!question.aid) return;
    setActiveAid(question.aid);
    setAidSeen((prev) => ({ ...prev, [question.id]: true }));
    setTelemetry((prev) => ({ ...prev, aidClicks: prev.aidClicks + 1 }));
  };

  const handleToggleWhatIf = (wfId) => {
    setWhatIfState((prev) => ({ ...prev, [wfId]: !prev[wfId] }));
    setTelemetry((prev) => ({ ...prev, whatIfClicks: prev.whatIfClicks + 1 }));
  };

  const handleContinueToSurvey = () => {
    const durationSec = Math.max(1, Math.round((Date.now() - telemetry.startedAt) / 1000));
    onCompleteChat({
      evalData,
      telemetry: {
        ...telemetry,
        durationSec,
      },
    });
  };

  const previousQuestions = questions.slice(0, stepIndex);

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Compact transcript of answered steps */}
      {previousQuestions.length > 0 && !isResultStage && (
        <div className="space-y-2.5">
          {previousQuestions.map((q) => {
            const ans = answers[q.id];
            if (!ans) return null;
            return (
              <div
                key={q.id}
                className="rounded-2xl bg-white/75 border border-black/[0.05] px-4 py-3 text-xs text-[#6E6E73]"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-medium text-[#1D1D1F]">{q.shortLabel}</span>
                  <span className="text-[11px] text-[#0F766E] font-medium">Terjawab</span>
                </div>
                <p className="text-[#1D1D1F]/80 leading-relaxed">{ans.label}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Active question card */}
      {!isResultStage && currentQ && (
        <div key={currentQ.id} className="clinical-card rounded-3xl p-5 sm:p-6 animate-fade-up">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0F766E]">
              <span className="w-6 h-6 rounded-full bg-[#0F766E]/10 flex items-center justify-center">
                <Stethoscope className="w-3.5 h-3.5 text-[#0F766E]" />
              </span>
              <span>{currentQ.shortLabel}</span>
            </div>
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={handleBackStep}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Ubah sebelumnya</span>
              </button>
            )}
          </div>

          <h2 className="font-display text-lg sm:text-[19px] font-semibold text-[#1D1D1F] leading-snug">
            {isAdaptive ? currentQ.text : currentQ.v1Text}
          </h2>

          {/* Safety reassurance tip (v2 only) */}
          {isAdaptive && currentQ.safetyTip && (
            <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl bg-[#F5F5F7] px-3.5 py-2.5 text-xs text-[#424245] leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
              <span>{currentQ.safetyTip}</span>
            </div>
          )}

          {/* Primary options */}
          <div className="mt-4 space-y-2.5">
            {currentQ.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => selectOption(currentQ, opt)}
                className="w-full text-left rounded-2xl border border-black/[0.08] bg-white hover:bg-[#F5F5F7]/70 hover:border-[#0F766E]/40 active:scale-[0.99] px-4 py-3.5 transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer group"
              >
                <span className="text-sm font-medium text-[#1D1D1F] leading-snug">
                  {opt.label}
                </span>
                <ArrowRight className="w-4 h-4 text-[#86868B] group-hover:text-[#0F766E] group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            ))}
          </div>

          {/* Adaptive v2 secondary helpers on ambiguous questions */}
          {isAdaptive && currentQ.isAmbiguous && (
            <div className="mt-4 pt-4 border-t border-black/[0.06]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleRagu(currentQ.id)}
                  aria-expanded={Boolean(openRaguByQ[currentQ.id])}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    openRaguByQ[currentQ.id]
                      ? "bg-[#0F766E]/10 text-[#0F766E] border-[#0F766E]/25"
                      : "bg-[#F5F5F7] text-[#1D1D1F] border-transparent hover:bg-black/[0.06]"
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Saya ragu</span>
                </button>

                {currentQ.aid && (
                  <button
                    type="button"
                    onClick={() => handleOpenAid(currentQ)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.06] transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#0071E3]" />
                    <span>Lihat ilustrasi</span>
                  </button>
                )}
              </div>

              {/* Progressive disclosure hint + raguOptions */}
              {openRaguByQ[currentQ.id] && (
                <div className="mt-3 rounded-2xl bg-[#F5F5F7] p-4 space-y-3 animate-fade-up">
                  {currentQ.hint && (
                    <div className="flex items-start gap-2.5 text-xs text-[#424245] leading-relaxed">
                      <Info className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <p>{currentQ.hint}</p>
                    </div>
                  )}

                  {Array.isArray(currentQ.raguOptions) && currentQ.raguOptions.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6E6E73]">
                        Pilih kondisi yang paling mendekati
                      </p>
                      {currentQ.raguOptions.map((rOpt, rIdx) => (
                        <button
                          key={rIdx}
                          type="button"
                          onClick={() => selectOption(currentQ, rOpt)}
                          className="w-full text-left rounded-xl bg-white border border-black/[0.07] hover:border-[#0F766E]/40 px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-[#1D1D1F] flex items-center justify-between gap-2 transition-all cursor-pointer"
                        >
                          <span>{rOpt.label}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#86868B] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Result Screen */}
      {isResultStage && (
        <div className="space-y-4 animate-fade-up">
          {/* Edit answers subtle link */}
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-medium text-[#6E6E73]">
              Ringkasan Evaluasi Gejala
            </span>
            <button
              type="button"
              onClick={handleBackStep}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0071E3] hover:underline cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Tinjau ulang jawaban</span>
            </button>
          </div>

          {/* Primary Result Card */}
          <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-5">
            {isAdaptive ? (
              <>
                {/* v2: Visual Triage Dial */}
                <TriageDial
                  level={evalData.effectiveLevel}
                  isSimulated={evalData.activeWhatIf.length > 0}
                />

                <div className="rounded-2xl bg-[#F5F5F7] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#1D1D1F]">
                    <LevelIcon
                      level={evalData.effectiveLevel}
                      className="w-4 h-4 shrink-0"
                    />
                    <span>{evalData.focusText}</span>
                  </div>
                  <p className="text-sm text-[#424245] leading-relaxed">
                    {evalData.levelMeta.action}
                  </p>
                </div>

                {/* v2: Causal Rationale */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1D1D1F]">
                    <Sparkles className="w-3.5 h-3.5 text-[#0F766E]" />
                    <span>Mengapa saran ini dipilih</span>
                  </div>

                  <ul className="space-y-2">
                    {evalData.causalReasons.map((reason, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs sm:text-[13px] text-[#424245] leading-relaxed"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] mt-1.5 shrink-0" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Confirmed vs Uncertain Tags */}
                  {(evalData.confirmedTags.length > 0 || evalData.uncertainTags.length > 0) && (
                    <div className="pt-2 flex flex-wrap gap-1.5">
                      {evalData.confirmedTags.map((tag, idx) => (
                        <span
                          key={`c-${idx}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#0F766E]/10 text-[#0F766E]"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{tag}</span>
                        </span>
                      ))}
                      {evalData.uncertainTags.map((tag, idx) => (
                        <span
                          key={`u-${idx}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#FEF3C7] text-[#92400E]"
                        >
                          <HelpCircle className="w-3 h-3" />
                          <span>{tag}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Adaptive Probability Disclosure Rule */}
                <div className="pt-2 border-t border-black/[0.06]">
                  {evalData.isHighUncert ? (
                    <div className="flex items-start gap-2.5 rounded-2xl bg-[#F5F5F7] px-3.5 py-3 text-xs text-[#6E6E73] leading-relaxed">
                      <Info className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <span>
                        Karena ada ciri gejala yang belum dapat dipastikan sendiri, asisten
                        memfokuskan panduan pada langkah pemeriksaan yang paling aman tanpa
                        membebani Anda dengan angka persentase yang belum pasti.
                      </span>
                    </div>
                  ) : (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowProbDisclosure((prev) => !prev)}
                        aria-expanded={showProbDisclosure}
                        className="w-full flex items-center justify-between py-2 text-xs font-medium text-[#0071E3] cursor-pointer"
                      >
                        <span>Lihat rincian kemungkinan kondisi</span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            showProbDisclosure ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {showProbDisclosure && (
                        <div className="mt-2 space-y-2.5 animate-fade-up">
                          {evalData.probabilities.map((diag) => (
                            <div
                              key={diag.key}
                              className="rounded-2xl bg-[#F5F5F7] p-3.5 space-y-1.5"
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-xs font-semibold text-[#1D1D1F]">
                                  {diag.name}
                                </span>
                                <span className="text-xs font-semibold tabular-nums text-[#0F766E]">
                                  {diag.pct.toFixed(1)}%
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-black/[0.06] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#0F766E]"
                                  style={{ width: `${Math.min(100, Math.max(4, diag.pct))}%` }}
                                />
                              </div>
                              <p className="text-[11px] text-[#6E6E73] leading-relaxed">
                                {diag.desc}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* v1: Static Probabilistic Control Result */}
                <div className="space-y-3">
                  <div
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border"
                    style={{
                      color: evalData.levelMeta.color,
                      backgroundColor: evalData.levelMeta.bg,
                      borderColor: evalData.levelMeta.border,
                    }}
                  >
                    <LevelIcon level={evalData.effectiveLevel} className="w-3.5 h-3.5" />
                    <span>{evalData.levelMeta.badge}</span>
                  </div>

                  <p className="text-sm text-[#424245] leading-relaxed">
                    {evalData.levelMeta.action}
                  </p>
                </div>

                {/* Raw probabilities for all 3 differential diagnoses */}
                <div className="pt-3 border-t border-black/[0.06] space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                    Estimasi Probabilitas Diagnosis Banding
                  </h3>
                  <div className="space-y-2.5">
                    {evalData.probabilities.map((diag) => (
                      <div
                        key={diag.key}
                        className="rounded-2xl bg-[#F5F5F7] p-3.5 space-y-1.5"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <span className="text-xs sm:text-[13px] font-semibold text-[#1D1D1F]">
                              {diag.name}
                            </span>
                            <span className="ml-1.5 text-[11px] text-[#6E6E73]">
                              ({diag.icd})
                            </span>
                          </div>
                          <span className="text-xs sm:text-[13px] font-semibold tabular-nums text-[#1D1D1F]">
                            {diag.pct.toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-black/[0.07] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0071E3]"
                            style={{ width: `${Math.min(100, Math.max(4, diag.pct))}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-[#6E6E73] leading-relaxed">
                          {diag.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* v2 Interactive "Bagaimana Jika" (What-If) Simulation */}
          {isAdaptive && (
            <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-3.5">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#0071E3]/10 flex items-center justify-center shrink-0">
                  <Sliders className="w-4 h-4 text-[#0071E3]" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#1D1D1F]">
                    Simulasi Kondisi ("Bagaimana Jika")
                  </h3>
                  <p className="text-xs text-[#6E6E73] mt-0.5 leading-relaxed">
                    Aktifkan tombol di bawah untuk melihat bagaimana saran berubah apabila gejala
                    tertentu muncul atau memburuk.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {caseData.whatIf.map((wf) => {
                  const enabled = Boolean(whatIfState[wf.id]);
                  return (
                    <div
                      key={wf.id}
                      className={`rounded-2xl border p-3.5 transition-colors ${
                        enabled
                          ? "bg-[#F5F5F7] border-[#0071E3]/30"
                          : "bg-white border-black/[0.07]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs sm:text-[13px] font-medium text-[#1D1D1F] leading-snug">
                          {wf.label}
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={wf.label}
                          onClick={() => handleToggleWhatIf(wf.id)}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071E3] ${
                            enabled ? "bg-[#0F766E]" : "bg-black/15"
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                              enabled ? "translate-x-[22px]" : "translate-x-[2px]"
                            }`}
                          />
                        </button>
                      </div>
                      {enabled && (
                        <p className="mt-2 text-xs text-[#424245] leading-relaxed animate-fade-up">
                          {wf.note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Unobtrusive medical disclaimer */}
          <div className="rounded-2xl bg-white/70 border border-black/[0.05] px-4 py-3 flex items-start gap-2.5 text-[11px] text-[#6E6E73] leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
            <span>{DISCLAIMER}</span>
          </div>

          {/* Primary CTA to short evaluation */}
          <button
            type="button"
            onClick={handleContinueToSurvey}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#1D1D1F] hover:bg-[#333336] active:scale-[0.99] text-white font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            <span>Lanjut ke Evaluasi Singkat</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Visual Aid Bottom-Sheet Modal (v2 only) */}
      {activeAid && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/35 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="aid-modal-title"
          onClick={() => setActiveAid(null)}
        >
          <div
            className="w-full sm:max-w-[500px] rounded-t-3xl sm:rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-black/[0.06] animate-sheet-up max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0071E3]">
                  Panduan Visual Gejala
                </p>
                <h3
                  id="aid-modal-title"
                  className="font-display text-base font-semibold text-[#1D1D1F] mt-0.5"
                >
                  {activeAid.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveAid(null)}
                aria-label="Tutup ilustrasi"
                className="w-8 h-8 rounded-full bg-[#F5F5F7] hover:bg-black/10 flex items-center justify-center text-[#1D1D1F] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <SymptomIllustrations svgKey={activeAid.svgKey} />

            <p className="mt-4 text-xs sm:text-[13px] text-[#424245] leading-relaxed">
              {activeAid.caption}
            </p>

            <button
              type="button"
              onClick={() => setActiveAid(null)}
              className="mt-5 w-full py-3 rounded-2xl bg-[#1D1D1F] hover:bg-[#333336] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
