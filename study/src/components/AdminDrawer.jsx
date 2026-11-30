import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Check,
  Copy,
  Download,
  FileText,
  Settings,
  X,
} from "lucide-react";
import { buildParticipantLink, TRACKS, TRACK_IDS } from "#lib/counterbalance.js";
import {
  clearLocalBackups,
  downloadCsv,
  getLocalBackups,
  getWebhookUrl,
  saveWebhookUrl,
} from "#lib/telemetryAndSync.js";

export default function AdminDrawer({ open, onClose }) {
  const [webhookInput, setWebhookInput] = useState(() => getWebhookUrl());
  const [savedNotice, setSavedNotice] = useState(false);
  const [pidInput, setPidInput] = useState("P001");
  const [copiedTrack, setCopiedTrack] = useState("");
  const [backups, setBackups] = useState(() => getLocalBackups());

  useEffect(() => {
    if (open) {
      setBackups(getLocalBackups());
      setWebhookInput(getWebhookUrl());
    }
  }, [open]);

  const baseUrl = useMemo(() => {
    if (typeof window === "undefined") return "https://medicheck.vercel.app/";
    return `${window.location.origin}${window.location.pathname}`;
  }, []);

  if (!open) return null;

  const handleSaveWebhook = (e) => {
    e.preventDefault();
    saveWebhookUrl(webhookInput);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleCopyLink = async (trackId) => {
    const link = buildParticipantLink(baseUrl, trackId, pidInput.trim() || "P001");
    try {
      await navigator.clipboard.writeText(link);
      setCopiedTrack(trackId);
      setTimeout(() => setCopiedTrack(""), 1800);
    } catch {
      // Fallback ignored if clipboard is restricted
    }
  };

  const handleExportCsv = () => {
    const latest = getLocalBackups();
    setBackups(latest);
    if (latest.length === 0) return;
    downloadCsv(latest, `medicheck_backup_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const handleClearBackups = () => {
    clearLocalBackups();
    setBackups([]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Panel Peneliti"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] h-full bg-white shadow-2xl border-l border-black/[0.08] p-5 sm:p-6 overflow-y-auto space-y-6 animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-black/[0.06]">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#0F766E]" />
            <h2 className="font-display text-base font-semibold text-[#1D1D1F]">
              Panel Peneliti
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel peneliti"
            className="w-8 h-8 rounded-full bg-[#F5F5F7] hover:bg-black/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#1D1D1F]" />
          </button>
        </div>

        {/* Google Sheets Webhook URL */}
        <form onSubmit={handleSaveWebhook} className="space-y-2.5">
          <label
            htmlFor="webhook-url-input"
            className="block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]"
          >
            Google Sheets Webhook URL (/exec)
          </label>
          <input
            id="webhook-url-input"
            name="webhookUrl"
            type="url"
            value={webhookInput}
            onChange={(e) => setWebhookInput(e.target.value)}
            placeholder="https://script.google.com/macros/s/AKfycbx_contoh_id/exec"
            className="w-full rounded-xl bg-[#F5F5F7] border border-black/[0.08] px-3.5 py-2.5 text-xs text-[#1D1D1F] outline-none focus:border-[#0071E3] focus:bg-white"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#6E6E73]">
              Tersimpan lokal di browser ini (override env Vercel).
            </span>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#1D1D1F] text-white text-xs font-medium hover:bg-[#333336] cursor-pointer inline-flex items-center gap-1.5"
            >
              {savedNotice ? <Check className="w-3.5 h-3.5" /> : null}
              <span>{savedNotice ? "Tersimpan" : "Simpan URL"}</span>
            </button>
          </div>
        </form>

        {/* Shareable G1-G4 Counterbalanced Links */}
        <div className="space-y-3 pt-2 border-t border-black/[0.06]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
              Tautan Peserta (G1–G4)
            </span>
            <div className="flex items-center gap-1.5">
              <label htmlFor="admin-pid" className="text-[11px] text-[#6E6E73]">
                PID:
              </label>
              <input
                id="admin-pid"
                name="adminPid"
                type="text"
                value={pidInput}
                onChange={(e) => setPidInput(e.target.value)}
                className="w-20 rounded-lg bg-[#F5F5F7] border border-black/[0.08] px-2 py-1 text-xs font-mono text-[#1D1D1F] outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            {TRACK_IDS.map((tid) => {
              const track = TRACKS[tid];
              const link = buildParticipantLink(baseUrl, tid, pidInput.trim() || "P001");
              const isCopied = copiedTrack === tid;
              return (
                <div
                  key={tid}
                  className="rounded-2xl bg-[#F5F5F7] p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#1D1D1F]">{tid}</span>
                      <span className="text-[11px] text-[#6E6E73]">
                        S1: {track.rounds[0].version.toUpperCase()} ({track.rounds[0].caseId}) · S2:{" "}
                        {track.rounds[1].version.toUpperCase()} ({track.rounds[1].caseId})
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6E6E73] truncate mt-0.5 font-mono">
                      {link}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyLink(tid)}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-white border border-black/[0.08] text-xs font-medium text-[#1D1D1F] hover:bg-black/[0.03] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Local Backup Export */}
        <div className="space-y-3 pt-2 border-t border-black/[0.06]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#0F766E]" />
              <span className="text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                Cadangan Lokal
              </span>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[#1D1D1F]">
              {backups.length} baris
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={backups.length === 0}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-2 ${
                backups.length > 0
                  ? "bg-[#0F766E] text-white hover:bg-[#0D655E] cursor-pointer"
                  : "bg-[#F5F5F7] text-[#86868B] cursor-not-allowed"
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>

            {backups.length > 0 && (
              <button
                type="button"
                onClick={handleClearBackups}
                className="py-2.5 px-3.5 rounded-xl border border-black/[0.08] text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2]/40 cursor-pointer"
              >
                Bersihkan
              </button>
            )}
          </div>

          <div className="rounded-xl bg-[#F5F5F7] p-3 flex items-start gap-2 text-[11px] text-[#6E6E73]">
            <FileText className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Format CSV menggunakan 51 kolom persis sesuai google_sheets_webhook.gs dan
              skrip analisis statistik.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
