import React from "react";

function TonsilsSchematic() {
  return (
    <svg
      viewBox="0 0 440 210"
      className="w-full h-auto rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
      role="img"
      aria-label="Ilustrasi perbandingan amandel normal dan amandel dengan bercak putih"
    >
      {/* Left panel: Normal */}
      <rect x="14" y="14" width="198" height="182" rx="14" fill="#FFFFFF" stroke="rgba(0,0,0,0.06)" />
      <text
        x="113"
        y="36"
        textAnchor="middle"
        fill="#15803D"
        fontSize="11.5"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
      >
        Amandel Normal
      </text>

      {/* Mouth cavity normal */}
      <ellipse cx="113" cy="102" rx="54" ry="44" fill="#FCE7E9" stroke="#F3B7BE" strokeWidth="1.5" />
      {/* Soft palate & uvula */}
      <path
        d="M66 90 Q92 72 107 82 Q113 98 119 82 Q134 72 160 90"
        fill="#F8C8CE"
        stroke="#E49AA4"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Uvula */}
      <path d="M107 82 Q113 102 119 82" fill="#F2AAB4" stroke="#E49AA4" strokeWidth="1.2" />
      {/* Normal tonsils */}
      <ellipse cx="78" cy="108" rx="10" ry="15" fill="#F4A5AF" />
      <ellipse cx="148" cy="108" rx="10" ry="15" fill="#F4A5AF" />
      {/* Tongue base */}
      <path d="M72 132 Q113 116 154 132 Q135 144 113 145 Q91 144 72 132 Z" fill="#F294A0" />

      <text
        x="113"
        y="174"
        textAnchor="middle"
        fill="#6E6E73"
        fontSize="10.5"
        fontFamily="Inter, sans-serif"
      >
        Permukaan licin, warna merah muda
      </text>

      {/* Right panel: Exudate */}
      <rect x="228" y="14" width="198" height="182" rx="14" fill="#FFFFFF" stroke="rgba(0,0,0,0.06)" />
      <text
        x="327"
        y="36"
        textAnchor="middle"
        fill="#B45309"
        fontSize="11.5"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
      >
        Tampak Bercak Putih
      </text>

      {/* Mouth cavity inflamed */}
      <ellipse cx="327" cy="102" rx="54" ry="44" fill="#FAD4D8" stroke="#E88B96" strokeWidth="1.5" />
      {/* Swollen palate */}
      <path
        d="M280 90 Q306 72 321 82 Q327 98 333 82 Q348 72 374 90"
        fill="#F2A3AE"
        stroke="#D96B78"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M321 82 Q327 102 333 82" fill="#EB8B97" stroke="#D96B78" strokeWidth="1.2" />
      {/* Enlarged inflamed tonsils */}
      <ellipse cx="293" cy="108" rx="14" ry="18" fill="#E36D7A" />
      <ellipse cx="361" cy="108" rx="14" ry="18" fill="#E36D7A" />
      {/* White exudate spots */}
      <circle cx="290" cy="101" r="3.4" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="1" />
      <circle cx="297" cy="111" r="2.8" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="1" />
      <circle cx="289" cy="117" r="2.4" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="1" />
      <circle cx="360" cy="103" r="3.2" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="1" />
      <circle cx="365" cy="113" r="2.7" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="1" />
      {/* Tongue base */}
      <path d="M286 132 Q327 116 368 132 Q349 144 327 145 Q305 144 286 132 Z" fill="#EC7F8C" />

      {/* Pointer annotation */}
      <line x1="364" y1="101" x2="394" y2="75" stroke="#B45309" strokeWidth="1.2" strokeDasharray="2 2" />
      <rect x="366" y="54" width="54" height="19" rx="6" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="1" />
      <text
        x="393"
        y="67"
        textAnchor="middle"
        fill="#92400E"
        fontSize="9.5"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
      >
        Bercak
      </text>

      <text
        x="327"
        y="174"
        textAnchor="middle"
        fill="#6E6E73"
        fontSize="10.5"
        fontFamily="Inter, sans-serif"
      >
        Amandel bengkak dengan titik putih
      </text>
    </svg>
  );
}

function PetechiaeSchematic() {
  return (
    <svg
      viewBox="0 0 440 210"
      className="w-full h-auto rounded-2xl bg-[#F5F5F7] border border-black/[0.06]"
      role="img"
      aria-label="Ilustrasi uji tekan gelas bening untuk membedakan ruam biasa dan petekie"
    >
      {/* Left panel: Normal blanching rash */}
      <rect x="14" y="14" width="198" height="182" rx="14" fill="#FFFFFF" stroke="rgba(0,0,0,0.06)" />
      <text
        x="113"
        y="36"
        textAnchor="middle"
        fill="#15803D"
        fontSize="11.5"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
      >
        Ruam Biasa / Gigitan
      </text>

      {/* Skin patch */}
      <rect x="40" y="52" width="146" height="96" rx="16" fill="#F8DFC9" stroke="#E8C2A2" strokeWidth="1.2" />
      {/* Faded spots under glass */}
      <circle cx="96" cy="96" r="5" fill="#F5A7A7" opacity="0.45" />
      <circle cx="122" cy="108" r="4.5" fill="#F5A7A7" opacity="0.4" />
      <circle cx="112" cy="84" r="3.5" fill="#F5A7A7" opacity="0.35" />

      {/* Clear glass bottom circle */}
      <circle
        cx="113"
        cy="100"
        r="34"
        fill="rgba(255,255,255,0.42)"
        stroke="#0F766E"
        strokeWidth="2"
      />
      <circle
        cx="113"
        cy="100"
        r="29"
        fill="none"
        stroke="rgba(15,118,110,0.28)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      <text
        x="113"
        y="170"
        textAnchor="middle"
        fill="#1D1D1F"
        fontSize="10.5"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
      >
        Memucat saat ditekan
      </text>
      <text
        x="113"
        y="184"
        textAnchor="middle"
        fill="#6E6E73"
        fontSize="9.8"
        fontFamily="Inter, sans-serif"
      >
        Bintik meredup di balik dasar gelas
      </text>

      {/* Right panel: Non-blanching petechiae */}
      <rect x="228" y="14" width="198" height="182" rx="14" fill="#FFFFFF" stroke="rgba(0,0,0,0.06)" />
      <text
        x="327"
        y="36"
        textAnchor="middle"
        fill="#B91C1C"
        fontSize="11.5"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
      >
        Petekie (Tanda DBD)
      </text>

      {/* Skin patch */}
      <rect x="254" y="52" width="146" height="96" rx="16" fill="#F8DFC9" stroke="#E8C2A2" strokeWidth="1.2" />
      {/* Clear glass bottom circle */}
      <circle
        cx="327"
        cy="100"
        r="34"
        fill="rgba(255,255,255,0.38)"
        stroke="#B91C1C"
        strokeWidth="2"
      />
      <circle
        cx="327"
        cy="100"
        r="29"
        fill="none"
        stroke="rgba(185,28,28,0.28)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      {/* Vivid persistent red pinpoint dots */}
      <circle cx="315" cy="92" r="3" fill="#DC2626" />
      <circle cx="332" cy="86" r="2.6" fill="#DC2626" />
      <circle cx="340" cy="103" r="3.2" fill="#DC2626" />
      <circle cx="322" cy="112" r="2.8" fill="#DC2626" />
      <circle cx="308" cy="108" r="2.4" fill="#DC2626" />
      <circle cx="335" cy="117" r="2.3" fill="#DC2626" />

      <text
        x="327"
        y="170"
        textAnchor="middle"
        fill="#1D1D1F"
        fontSize="10.5"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
      >
        Tetap merah jelas saat ditekan
      </text>
      <text
        x="327"
        y="184"
        textAnchor="middle"
        fill="#6E6E73"
        fontSize="9.8"
        fontFamily="Inter, sans-serif"
      >
        Titik merah kecil tidak menghilang
      </text>
    </svg>
  );
}

export default function SymptomIllustrations({ svgKey }) {
  if (svgKey === "case1_tonsils") {
    return <TonsilsSchematic />;
  }
  if (svgKey === "case2_petechiae") {
    return <PetechiaeSchematic />;
  }
  return null;
}
