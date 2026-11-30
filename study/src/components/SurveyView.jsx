import React, { useMemo, useState } from "react";
import { ArrowRight, Check, ChevronLeft } from "lucide-react";
import {
  ACCEPT_ITEMS,
  ADOPT_OPTIONS,
  ATTENTION_CHECK,
  EPISTEMIC_CLARITY_ITEM,
  FEATURE_UTILITY_ITEMS,
  FINAL_PREFERENCE_OPTIONS,
  LIKERT_5_LABELS,
  SUS_ITEMS,
  TLX_ITEMS,
} from "#data/surveyItems.js";

function PillScale5({ value, onChange, lowLabel, highLabel, name }) {
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={name}>
        {[1, 2, 3, 4, 5].map((num) => {
          const active = value === num;
          return (
            <button
              key={num}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(num)}
              className={`h-11 rounded-xl text-sm font-semibold tabular-nums transition-all cursor-pointer border ${
                active
                  ? "bg-[#1D1D1F] text-white border-[#1D1D1F] shadow-sm"
                  : "bg-[#F5F5F7] text-[#1D1D1F] border-transparent hover:bg-black/[0.07]"
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>
      {(lowLabel || highLabel) && (
        <div className="flex items-center justify-between text-[11px] text-[#6E6E73] px-0.5">
          <span>{lowLabel}</span>
          <span>{highLabel}</span>
        </div>
      )}
    </div>
  );
}

function PillScale10({ value, onChange, lowLabel, highLabel, name }) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5" role="radiogroup" aria-label={name}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
          const active = value === num;
          return (
            <button
              key={num}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(num)}
              className={`h-10 rounded-xl text-xs sm:text-sm font-semibold tabular-nums transition-all cursor-pointer border ${
                active
                  ? "bg-[#0F766E] text-white border-[#0F766E] shadow-sm"
                  : "bg-[#F5F5F7] text-[#1D1D1F] border-transparent hover:bg-black/[0.07]"
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between text-[11px] text-[#6E6E73] px-0.5">
        <span>1 · {lowLabel}</span>
        <span>10 · {highLabel}</span>
      </div>
    </div>
  );
}

export default function SurveyView({ roundConfig, onCompleteSurvey }) {
  const isFinalRound = roundConfig.sesi === 2;
  const totalSteps = isFinalRound ? 5 : 4;

  const [step, setStep] = useState(1);

  // Step 1
  const [adoptChoice, setAdoptChoice] = useState("");
  const [epistemicRating, setEpistemicRating] = useState(null);

  // Step 2
  const [accept, setAccept] = useState({});

  // Step 3
  const [sus, setSus] = useState({});
  const [attentionCheck, setAttentionCheck] = useState(null);

  // Step 4
  const [tlx, setTlx] = useState({});
  const [roundQualBest, setRoundQualBest] = useState("");
  const [roundQualImprove, setRoundQualImprove] = useState("");

  // Step 5 (Round 2 only)
  const [preferredBot, setPreferredBot] = useState("");
  const [featureRatings, setFeatureRatings] = useState({});
  const [finalQualBest, setFinalQualBest] = useState("");
  const [finalQualImprove, setFinalQualImprove] = useState("");

  const stepValidation = useMemo(() => {
    if (step === 1) {
      const doneCount = (adoptChoice ? 1 : 0) + (epistemicRating !== null ? 1 : 0);
      return { valid: doneCount === 2, done: doneCount, total: 2 };
    }
    if (step === 2) {
      const doneCount = ACCEPT_ITEMS.filter((item) => accept[item.id] !== undefined).length;
      return { valid: doneCount === ACCEPT_ITEMS.length, done: doneCount, total: ACCEPT_ITEMS.length };
    }
    if (step === 3) {
      const susDone = SUS_ITEMS.filter((item) => sus[item.id] !== undefined).length;
      const needAttn = !isFinalRound;
      const attnDone = needAttn ? (attentionCheck !== null ? 1 : 0) : 0;
      const total = SUS_ITEMS.length + (needAttn ? 1 : 0);
      const done = susDone + attnDone;
      return { valid: done === total, done, total };
    }
    if (step === 4) {
      const doneCount = TLX_ITEMS.filter((item) => tlx[item.id] !== undefined).length;
      return { valid: doneCount === TLX_ITEMS.length, done: doneCount, total: TLX_ITEMS.length };
    }
    if (step === 5) {
      const featureDone = FEATURE_UTILITY_ITEMS.filter(
        (item) => featureRatings[item.id] !== undefined
      ).length;
      const total = 1 + FEATURE_UTILITY_ITEMS.length;
      const done = (preferredBot ? 1 : 0) + featureDone;
      return { valid: done === total, done, total };
    }
    return { valid: false, done: 0, total: 1 };
  }, [
    accept,
    adoptChoice,
    attentionCheck,
    epistemicRating,
    featureRatings,
    isFinalRound,
    preferredBot,
    step,
    sus,
    tlx,
  ]);

  const scrollTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNext = () => {
    if (!stepValidation.valid) return;
    if (step < totalSteps) {
      setStep((s) => s + 1);
      scrollTop();
      return;
    }

    const surveyPayload = {
      adoptChoice,
      epistemicRating,
      accept,
      sus,
      tlx,
      qualBest: roundQualBest,
      qualImprove: roundQualImprove,
    };
    if (!isFinalRound) {
      surveyPayload.attentionCheck = attentionCheck;
    }

    let finalFeedback = null;
    if (isFinalRound) {
      // Determine top-rated feature cleanly from participant ratings
      let bestFeatureId = "";
      let bestFeatureScore = -1;
      FEATURE_UTILITY_ITEMS.forEach((f) => {
        const score = Number(featureRatings[f.id] || 0);
        if (score > bestFeatureScore) {
          bestFeatureScore = score;
          bestFeatureId = f.label;
        }
      });

      finalFeedback = {
        preferredBot,
        featureRatings,
        helpfulFeature: bestFeatureId,
        qualBest: finalQualBest || roundQualBest,
        qualImprove: finalQualImprove || roundQualImprove,
      };
    }

    onCompleteSurvey({ survey: surveyPayload, finalFeedback });
  };

  const handlePrev = () => {
    if (step > 1) {
      setStep((s) => s - 1);
      scrollTop();
    }
  };

  const stepTitles = [
    "Tindak Lanjut",
    "Penilaian Saran",
    "Kemudahan Penggunaan",
    "Beban Berpikir",
    "Preferensi Akhir",
  ];

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header card with slim progress bar */}
      <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">
              Evaluasi Singkat — {roundConfig.botLabel}
            </p>
            <h2 className="font-display text-lg font-semibold text-[#1D1D1F] mt-0.5">
              Bagian {step}: {stepTitles[step - 1]}
            </h2>
          </div>
          <span className="text-xs font-semibold tabular-nums text-[#6E6E73] bg-[#F5F5F7] px-2.5 py-1 rounded-full">
            {step} dari {totalSteps}
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-black/[0.06] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      {/* Step 1: ADOPT + Epistemic Clarity */}
      {step === 1 && (
        <div className="space-y-4 animate-fade-up">
          <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-3.5">
            <h3 className="text-sm font-semibold text-[#1D1D1F]">
              Setelah melihat hasil dari {roundConfig.botLabel}, tindakan apa yang paling mungkin Anda pilih?
            </h3>
            <div className="space-y-2.5">
              {ADOPT_OPTIONS.map((opt) => {
                const active = adoptChoice === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAdoptChoice(opt.value)}
                    className={`w-full text-left rounded-2xl border p-4 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                      active
                        ? "bg-[#0F766E]/[0.06] border-[#0F766E]"
                        : "bg-white border-black/[0.08] hover:bg-[#F5F5F7]/70"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1D1D1F]">{opt.label}</p>
                      <p className="text-xs text-[#6E6E73] mt-1 leading-relaxed">
                        {opt.description}
                      </p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 border ${
                        active
                          ? "bg-[#0F766E] border-[#0F766E] text-white"
                          : "border-black/20 bg-white"
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-3.5">
            <h3 className="text-sm font-semibold text-[#1D1D1F] leading-snug">
              {EPISTEMIC_CLARITY_ITEM.prompt}
            </h3>
            <PillScale5
              name="epistemic_rating"
              value={epistemicRating}
              onChange={setEpistemicRating}
              lowLabel={`1 · ${EPISTEMIC_CLARITY_ITEM.lowLabel}`}
              highLabel={`5 · ${EPISTEMIC_CLARITY_ITEM.highLabel}`}
            />
          </div>
        </div>
      )}

      {/* Step 2: ACCEPT (5 items) */}
      {step === 2 && (
        <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-5 animate-fade-up">
          <div className="rounded-2xl bg-[#F5F5F7] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E6E73]">
            {LIKERT_5_LABELS.map((l) => (
              <span key={l.value}>
                <strong className="text-[#1D1D1F]">{l.short}</strong> = {l.label}
              </span>
            ))}
          </div>

          <div className="divide-y divide-black/[0.06] space-y-5">
            {ACCEPT_ITEMS.map((item) => (
              <div key={item.id} className="pt-4 first:pt-0 space-y-3">
                <p className="text-sm font-medium text-[#1D1D1F] leading-snug">
                  <span className="text-[#6E6E73] mr-1.5 tabular-nums">{item.num}.</span>
                  {item.text}
                </p>
                <PillScale5
                  name={item.id}
                  value={accept[item.id] ?? null}
                  onChange={(val) => setAccept((prev) => ({ ...prev, [item.id]: val }))}
                  lowLabel="Sangat Tidak Setuju"
                  highLabel="Sangat Setuju"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: SUS (10 items + Round 1 Attention Check) */}
      {step === 3 && (
        <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-5 animate-fade-up">
          <div className="rounded-2xl bg-[#F5F5F7] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E6E73]">
            {LIKERT_5_LABELS.map((l) => (
              <span key={l.value}>
                <strong className="text-[#1D1D1F]">{l.short}</strong> = {l.label}
              </span>
            ))}
          </div>

          <div className="divide-y divide-black/[0.06] space-y-5">
            {SUS_ITEMS.map((item) => (
              <React.Fragment key={item.id}>
                <div className="pt-4 first:pt-0 space-y-3">
                  <p className="text-sm font-medium text-[#1D1D1F] leading-snug">
                    <span className="text-[#6E6E73] mr-1.5 tabular-nums">{item.num}.</span>
                    {item.text}
                  </p>
                  <PillScale5
                    name={item.id}
                    value={sus[item.id] ?? null}
                    onChange={(val) => setSus((prev) => ({ ...prev, [item.id]: val }))}
                    lowLabel="Sangat Tidak Setuju"
                    highLabel="Sangat Setuju"
                  />
                </div>

                {/* Embed Attention Check cleanly inside Round 1 after item 5 */}
                {!isFinalRound && item.num === 5 && (
                  <div className="pt-4 space-y-3">
                    <p className="text-sm font-medium text-[#1D1D1F] leading-snug">
                      {ATTENTION_CHECK.text}
                    </p>
                    <PillScale5
                      name={ATTENTION_CHECK.id}
                      value={attentionCheck}
                      onChange={setAttentionCheck}
                      lowLabel="Sangat Tidak Setuju"
                      highLabel="Sangat Setuju"
                    />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Step 4: Raw NASA-TLX (6 dimensions) */}
      {step === 4 && (
        <div className="space-y-4 animate-fade-up">
          <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-5">
            <p className="text-xs text-[#6E6E73] leading-relaxed">
              Pilih angka <strong>1 hingga 10</strong> yang paling menggambarkan pengalaman Anda
              selama menggunakan {roundConfig.botLabel}.
            </p>

            <div className="divide-y divide-black/[0.06] space-y-5">
              {TLX_ITEMS.map((item) => (
                <div key={item.id} className="pt-4 first:pt-0 space-y-2.5">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1D1D1F]">{item.label}</h3>
                    <p className="text-xs text-[#6E6E73] mt-0.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <PillScale10
                    name={item.id}
                    value={tlx[item.id] ?? null}
                    onChange={(val) => setTlx((prev) => ({ ...prev, [item.id]: val }))}
                    lowLabel={item.lowLabel}
                    highLabel={item.highLabel}
                  />
                </div>
              ))}
            </div>
          </div>

          {!isFinalRound && (
            <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-3">
              <h3 className="text-sm font-semibold text-[#1D1D1F]">
                Catatan Singkat untuk {roundConfig.botLabel} (Opsional)
              </h3>
              <div className="space-y-2.5">
                <label htmlFor="round-qual-best" className="sr-only">
                  Hal yang paling membantu dari asisten ini
                </label>
                <input
                  id="round-qual-best"
                  name="roundQualBest"
                  type="text"
                  value={roundQualBest}
                  onChange={(e) => setRoundQualBest(e.target.value)}
                  placeholder="Hal yang paling membantu dari asisten ini..."
                  className="w-full rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-[#86868B] outline-none transition-colors"
                />
                <label htmlFor="round-qual-improve" className="sr-only">
                  Hal yang dirasa masih membingungkan atau perlu diperbaiki
                </label>
                <input
                  id="round-qual-improve"
                  name="roundQualImprove"
                  type="text"
                  value={roundQualImprove}
                  onChange={(e) => setRoundQualImprove(e.target.value)}
                  placeholder="Hal yang dirasa masih membingungkan atau perlu diperbaiki..."
                  className="w-full rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-[#86868B] outline-none transition-colors"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 5 (Round 2 only): Final Preference & Feature Utility */}
      {step === 5 && isFinalRound && (
        <div className="space-y-4 animate-fade-up">
          <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-3.5">
            <h3 className="text-sm font-semibold text-[#1D1D1F]">
              Secara keseluruhan, asisten mana yang lebih membantu Anda memahami langkah selanjutnya dengan tenang?
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {FINAL_PREFERENCE_OPTIONS.map((opt) => {
                const active = preferredBot === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPreferredBot(opt.value)}
                    className={`rounded-2xl border px-4 py-3.5 text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-[#1D1D1F] text-white border-[#1D1D1F]"
                        : "bg-[#F5F5F7] text-[#1D1D1F] border-transparent hover:bg-black/[0.07]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[#1D1D1F]">
                Seberapa membantu fitur-fitur panduan berikut?
              </h3>
              <p className="text-xs text-[#6E6E73] mt-0.5">
                Skala 1 (Tidak Membantu) hingga 5 (Sangat Membantu)
              </p>
            </div>

            <div className="divide-y divide-black/[0.06] space-y-4">
              {FEATURE_UTILITY_ITEMS.map((item) => (
                <div key={item.id} className="pt-4 first:pt-0 space-y-2.5">
                  <div>
                    <p className="text-sm font-medium text-[#1D1D1F]">{item.label}</p>
                    <p className="text-xs text-[#6E6E73] mt-0.5">{item.description}</p>
                  </div>
                  <PillScale5
                    name={item.id}
                    value={featureRatings[item.id] ?? null}
                    onChange={(val) =>
                      setFeatureRatings((prev) => ({ ...prev, [item.id]: val }))
                    }
                    lowLabel="1 · Tidak Membantu"
                    highLabel="5 · Sangat Membantu"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="clinical-card rounded-3xl p-5 sm:p-6 space-y-3">
            <h3 className="text-sm font-semibold text-[#1D1D1F]">
              Masukan Tambahan Anda (Opsional)
            </h3>
            <div className="space-y-2.5">
              <label htmlFor="final-qual-best" className="sr-only">
                Fitur atau cara penjelasan apa yang paling membantu Anda
              </label>
              <textarea
                id="final-qual-best"
                name="finalQualBest"
                rows={2}
                value={finalQualBest}
                onChange={(e) => setFinalQualBest(e.target.value)}
                placeholder="Fitur atau cara penjelasan apa yang paling membantu Anda?"
                className="w-full rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-[#86868B] outline-none transition-colors resize-none"
              />
              <label htmlFor="final-qual-improve" className="sr-only">
                Apa yang menurut Anda masih perlu disempurnakan
              </label>
              <textarea
                id="final-qual-improve"
                name="finalQualImprove"
                rows={2}
                value={finalQualImprove}
                onChange={(e) => setFinalQualImprove(e.target.value)}
                placeholder="Apa yang menurut Anda masih perlu disempurnakan?"
                className="w-full rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#0071E3] focus:bg-white px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-[#86868B] outline-none transition-colors resize-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Navigation bar */}
      <div className="flex items-center justify-between gap-3 pt-1">
        {step > 1 ? (
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-white border border-black/[0.08] text-sm font-medium text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={handleNext}
          disabled={!stepValidation.valid}
          className={`flex-1 sm:flex-initial sm:min-w-[220px] py-3.5 px-5 rounded-2xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-all ${
            stepValidation.valid
              ? "bg-[#1D1D1F] hover:bg-[#333336] text-white cursor-pointer shadow-sm"
              : "bg-black/[0.08] text-[#86868B] cursor-not-allowed"
          }`}
        >
          <span>
            {stepValidation.valid
              ? step === totalSteps
                ? isFinalRound
                  ? "Kirim & Selesaikan"
                  : "Lanjut ke Asisten Berikutnya"
                : "Lanjut"
              : `Lengkapi (${stepValidation.done}/${stepValidation.total})`}
          </span>
          {stepValidation.valid && <ArrowRight className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
