/**
 * 2x2 Latin-square counterbalancing across 4 tracks (G1-G4) with single-blind
 * assistant labels ("Asisten Medis A" in Round 1, "Asisten Medis B" in Round 2).
 */

export const TRACKS = {
  G1: {
    id: "G1",
    pola: 1,
    rounds: [
      { sesi: 1, version: "v1", caseId: "CASE1", botLabel: "Asisten Medis A" },
      { sesi: 2, version: "v2", caseId: "CASE2", botLabel: "Asisten Medis B" },
    ],
  },
  G2: {
    id: "G2",
    pola: 2,
    rounds: [
      { sesi: 1, version: "v2", caseId: "CASE1", botLabel: "Asisten Medis A" },
      { sesi: 2, version: "v1", caseId: "CASE2", botLabel: "Asisten Medis B" },
    ],
  },
  G3: {
    id: "G3",
    pola: 3,
    rounds: [
      { sesi: 1, version: "v1", caseId: "CASE2", botLabel: "Asisten Medis A" },
      { sesi: 2, version: "v2", caseId: "CASE1", botLabel: "Asisten Medis B" },
    ],
  },
  G4: {
    id: "G4",
    pola: 4,
    rounds: [
      { sesi: 1, version: "v2", caseId: "CASE2", botLabel: "Asisten Medis A" },
      { sesi: 2, version: "v1", caseId: "CASE1", botLabel: "Asisten Medis B" },
    ],
  },
};

export const TRACK_IDS = ["G1", "G2", "G3", "G4"];

const POLA_TO_TRACK = {
  1: "G1",
  2: "G2",
  3: "G3",
  4: "G4",
};

const PID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateAnonymousPid() {
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    const idx = Math.floor(Math.random() * PID_ALPHABET.length);
    suffix += PID_ALPHABET[idx];
  }
  return `P-${suffix}`;
}

function deterministicTrackForPid(pid) {
  const numericMatch = String(pid).match(/(\d+)$/);
  if (numericMatch) {
    const num = parseInt(numericMatch[1], 10);
    if (Number.isFinite(num) && num > 0) {
      return TRACK_IDS[(num - 1) % TRACK_IDS.length];
    }
  }
  let hash = 0;
  const str = String(pid);
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return TRACK_IDS[hash % TRACK_IDS.length];
}

function resolveTrackId(rawTrack, rawPola, pid) {
  const normalized = String(rawTrack || "").trim().toUpperCase();
  if (TRACKS[normalized]) {
    return normalized;
  }
  const polaNum = parseInt(String(rawPola || "").trim(), 10);
  if (POLA_TO_TRACK[polaNum]) {
    return POLA_TO_TRACK[polaNum];
  }
  return deterministicTrackForPid(pid);
}

/**
 * Initialize participant session context from URL query string.
 * Supports: ?track=G1..G4 (or ?pola=1..4), ?pid=..., ?admin=1
 */
export function initParticipantContext(searchStr) {
  const query =
    typeof searchStr === "string"
      ? searchStr
      : typeof window !== "undefined" && window.location
        ? window.location.search
        : "";

  const params = new URLSearchParams(query.startsWith("?") ? query : `?${query}`);
  const rawPid = (params.get("pid") || "").trim();
  const pid = rawPid || generateAnonymousPid();
  const trackId = resolveTrackId(params.get("track"), params.get("pola"), pid);
  const track = TRACKS[trackId];
  const adminParam = (params.get("admin") || "").trim().toLowerCase();
  const isAdmin = adminParam === "1" || adminParam === "true";

  return {
    pid,
    trackId: track.id,
    pola: track.pola,
    rounds: track.rounds.map((r) => ({ ...r })),
    isAdmin,
  };
}

/**
 * Build a shareable participant link for researcher distribution.
 */
export function buildParticipantLink(baseUrl, trackId, pid) {
  const cleanTrack = TRACKS[String(trackId || "").toUpperCase()]
    ? String(trackId).toUpperCase()
    : "G1";
  const cleanBase = String(baseUrl || "").split("?")[0];
  const params = new URLSearchParams();
  params.set("track", cleanTrack);
  if (pid && String(pid).trim()) {
    params.set("pid", String(pid).trim());
  }
  return `${cleanBase}?${params.toString()}`;
}
