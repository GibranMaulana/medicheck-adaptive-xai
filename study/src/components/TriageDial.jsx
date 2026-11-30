import React from "react";
import { LEVELS } from "#data/cases.js";

const LEVEL_ANGLES = {
  green: -58,
  yellow: 0,
  red: 58,
};

function describeArc(cx, cy, r, startAngleDeg, endAngleDeg) {
  const toRad = (deg) => ((deg - 90) * Math.PI) / 180;
  const start = {
    x: cx + r * Math.cos(toRad(startAngleDeg)),
    y: cy + r * Math.sin(toRad(startAngleDeg)),
  };
  const end = {
    x: cx + r * Math.cos(toRad(endAngleDeg)),
    y: cy + r * Math.sin(toRad(endAngleDeg)),
  };
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export default function TriageDial({ level = "yellow", isSimulated = false }) {
  const activeKey = LEVELS[level] ? level : "yellow";
  const meta = LEVELS[activeKey];
  const angle = LEVEL_ANGLES[activeKey] ?? 0;

  const cx = 140;
  const cy = 128;
  const radius = 94;

  const segments = [
    { key: "green", start: -84, end: -32, color: "#16A34A", label: "Hijau", lx: 48, ly: 146 },
    { key: "yellow", start: -24, end: 24, color: "#D97706", label: "Kuning", lx: 140, ly: 16 },
    { key: "red", start: 32, end: 84, color: "#DC2626", label: "Merah", lx: 232, ly: 146 },
  ];

  return (
    <div className="flex flex-col items-center">
      <div className="w-full max-w-[290px]">
        <svg
          viewBox="0 0 280 158"
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={`Indikator visual tingkat urgensi ${meta.code}`}
        >
          {/* Subtle inner guide track */}
          <path
            d={describeArc(cx, cy, radius - 17, -80, 80)}
            fill="none"
            stroke="rgba(0,0,0,0.05)"
            strokeWidth="1.5"
            strokeDasharray="3 5"
          />

          {/* Three semantic zones */}
          {segments.map((seg) => {
            const isActive = seg.key === activeKey;
            return (
              <g key={seg.key}>
                {isActive && (
                  <path
                    d={describeArc(cx, cy, radius, seg.start, seg.end)}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="20"
                    strokeLinecap="round"
                    opacity="0.16"
                  />
                )}
                <path
                  d={describeArc(cx, cy, radius, seg.start, seg.end)}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isActive ? "13" : "9"}
                  strokeLinecap="round"
                  opacity={isActive ? "1" : "0.26"}
                  style={{ transition: "opacity 320ms ease, stroke-width 320ms ease" }}
                />
                <text
                  x={seg.lx}
                  y={seg.ly}
                  textAnchor="middle"
                  fill={isActive ? seg.color : "#86868B"}
                  fontSize="10.5"
                  fontWeight={isActive ? "700" : "500"}
                  fontFamily="Inter, sans-serif"
                >
                  {seg.label}
                </text>
              </g>
            );
          })}

          {/* Animated needle */}
          <g
            style={{
              transform: `rotate(${angle}deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <polygon
              points={`${cx - 4},${cy} ${cx},${cy - 76} ${cx + 4},${cy}`}
              fill="#1D1D1F"
            />
          </g>

          {/* Pivot cap */}
          <circle cx={cx} cy={cy} r="9" fill="#FFFFFF" stroke="#1D1D1F" strokeWidth="3" />
          <circle cx={cx} cy={cy} r="3" fill={meta.color} />
        </svg>
      </div>

      {/* Status pill below dial */}
      <div className="mt-1 flex flex-col items-center text-center gap-1.5">
        <div
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-tight border"
          style={{
            color: meta.color,
            backgroundColor: meta.bg,
            borderColor: meta.border,
          }}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: meta.color }}
          />
          <span>{meta.badge}</span>
        </div>
        {isSimulated && (
          <span className="text-[11px] font-medium text-[#6E6E73]">
            Tampilan simulasi kondisi aktif
          </span>
        )}
      </div>
    </div>
  );
}
