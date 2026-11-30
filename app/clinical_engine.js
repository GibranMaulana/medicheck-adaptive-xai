/* ============================================================================
 * MediCheck · Clinical Decision & Adaptive XAI Engine (Sesi 2)
 * Berbasis PPK Kemenkes RI FKTP Kompetensi 4A & ICD-10 + Prinsip HCI:
 * - Jiang et al. (2022): Suppress CON (%) & ELA under high epistemic uncertainty; focus RTN.
 * - Frechette et al. (2022): Visual Triage Speedometer Dial + Doctor Summary Card.
 * - Taieb-Maimon & Vaisman-Fairstein (2022): Schematic SVG illustrations + <=3 sentences + audio.
 * - Caro-Alvaro et al. (2025): Neutral single-blind naming (MediCheck v1 vs MediCheck v2).
 * ============================================================================ */
(function (global) {
  "use strict";

  const MC = (global.MediCheck = global.MediCheck || {});

  const DISCLAIMER =
    "Simulasi edukasi pra-triase berbasis PPK Kemenkes RI FKTP Kompetensi 4A. " +
    "Bukan diagnosis medis resmi dan tidak menggantikan konsultasi dokter. " +
    "Jika mengalami kondisi gawat darurat nyata, segera ke IGD terdekat atau hubungi PSC 119.";

  const LEVELS = {
    green: {
      code: "HIJAU",
      short: "Rawat Mandiri di Rumah",
      badge: "HIJAU — Rawat Mandiri & Pantau di Rumah",
      action: "Cukup rawat mandiri di rumah (istirahat, hidrasi, & hindari pemicu). Periksa ke Puskesmas/FKTP bila keluhan menetap > 3–5 hari.",
      adoptKey: "self_care",
      color: "#15803D",
      bg: "#DCFCE7",
      border: "#86EFAC"
    },
    yellow: {
      code: "KUNING",
      short: "Periksa ke Poli Puskesmas / FKTP (1–2 Hari)",
      badge: "KUNING — Pantau & Periksa ke Poli FKTP (1–2 Hari)",
      action: "Dijadwalkan periksa ke Dokter Umum / Poli Puskesmas (FKTP) atau konsultasi dokter daring (Halodoc) dalam 1–2 hari untuk pemeriksaan fisik & terapi tepat.",
      adoptKey: "clinic",
      color: "#B45309",
      bg: "#FEF3C7",
      border: "#FCD34D"
    },
    red: {
      code: "MERAH",
      short: "Segera ke IGD / Faskes Darurat Sekarang",
      badge: "MERAH — Darurat: Segera ke IGD / Hubungi 119",
      action: "Terdeteksi tanda bahaya (red flags) PPK Kemenkes RI. Segera menuju IGD Rumah Sakit terdekat atau hubungi PSC 119 — jangan tunda penanganan.",
      adoptKey: "er",
      color: "#B91C1C",
      bg: "#FEE2E2",
      border: "#FCA5A5"
    }
  };

  /* --------------------------------------------------------------------------
   * Custom Schematic Vector SVG Generators (Taieb-Maimon & Vaisman-Fairstein, 2022)
   * Clean schematic diagrams (no graphic clinical photos) for [i Maksudnya?]
   * -------------------------------------------------------------------------- */
  const SVGS = {
    case1_tonsils: function () {
      return (
        '<svg viewBox="0 0 340 192" width="100%" role="img" aria-label="Ilustrasi skematis amandel normal dibanding bercak putih eksudat serta perbandingan warna dahak">' +
        '<rect x="2" y="2" width="160" height="138" rx="10" fill="#F0F9FF" stroke="#7DD3FC" stroke-width="1.5"/>' +
        '<rect x="178" y="2" width="160" height="138" rx="10" fill="#FEF2F2" stroke="#FCA5A5" stroke-width="1.5"/>' +
        /* Left: Normal */
        '<text x="82" y="21" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#0B2C52">Amandel Normal / Iritasi</text>' +
        '<ellipse cx="82" cy="73" rx="46" ry="34" fill="#FDE2E4" stroke="#E11D48" stroke-width="1.5"/>' +
        '<path d="M56 52 Q82 68 108 52" fill="none" stroke="#BE123C" stroke-width="2"/>' +
        '<path d="M77 58 Q82 74 87 58" fill="#FB7185" stroke="#BE123C" stroke-width="1.2"/>' +
        '<ellipse cx="52" cy="75" rx="9" ry="12" fill="#FDA4AF" stroke="#E11D48" stroke-width="1.2"/>' +
        '<ellipse cx="112" cy="75" rx="9" ry="12" fill="#FDA4AF" stroke="#E11D48" stroke-width="1.2"/>' +
        '<path d="M52 96 Q82 85 112 96" fill="#F43F5E" opacity="0.35"/>' +
        '<text x="82" y="127" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" fill="#334155">Merah muda rata · Tidak bengkak</text>' +
        /* Right: Exudate */
        '<text x="258" y="21" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#B91C1C">Bercak Putih (Eksudat)</text>' +
        '<ellipse cx="258" cy="73" rx="46" ry="34" fill="#FECDD3" stroke="#B91C1C" stroke-width="1.6"/>' +
        '<path d="M232 52 Q258 68 284 52" fill="none" stroke="#991B1B" stroke-width="2"/>' +
        '<path d="M253 58 Q258 74 263 58" fill="#EF4444" stroke="#991B1B" stroke-width="1.2"/>' +
        '<ellipse cx="228" cy="75" rx="13" ry="15" fill="#EF4444" stroke="#991B1B" stroke-width="1.5"/>' +
        '<ellipse cx="288" cy="75" rx="13" ry="15" fill="#EF4444" stroke="#991B1B" stroke-width="1.5"/>' +
        '<circle cx="225" cy="70" r="3" fill="#FFFFFF"/><circle cx="231" cy="79" r="2.6" fill="#FFFFFF"/><circle cx="226" cy="83" r="2.2" fill="#FEF9C3"/>' +
        '<circle cx="286" cy="71" r="3" fill="#FFFFFF"/><circle cx="291" cy="79" r="2.7" fill="#FFFFFF"/><circle cx="285" cy="83" r="2.2" fill="#FEF9C3"/>' +
        '<text x="258" y="127" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" fill="#7F1D1D">Bengkak bertitik putih</text>' +
        /* Secondary strip: Sputum color comparison (promised in 01_Naskah & PPT) */
        '<rect x="2" y="146" width="160" height="42" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '<circle cx="22" cy="167" r="10" fill="#E0F2FE" stroke="#38BDF8" stroke-width="1.4"/>' +
        '<text x="38" y="163" font-family="system-ui,sans-serif" font-size="9.8" font-weight="700" fill="#0B2C52">Dahak Bening Encer</text>' +
        '<text x="38" y="177" font-family="system-ui,sans-serif" font-size="9" fill="#475569">Cenderung virus / alergi</text>' +
        '<rect x="178" y="146" width="160" height="42" rx="8" fill="#FFFBEB" stroke="#FCD34D" stroke-width="1.2"/>' +
        '<circle cx="198" cy="167" r="10" fill="#A3E635" stroke="#65A30D" stroke-width="1.4"/>' +
        '<text x="214" y="163" font-family="system-ui,sans-serif" font-size="9.8" font-weight="700" fill="#92400E">Dahak Kuning-Hijau Kental</text>' +
        '<text x="214" y="177" font-family="system-ui,sans-serif" font-size="9" fill="#78350F">Perlu evaluasi infeksi FKTP</text>' +
        '</svg>'
      );
    },

    case2_petechiae: function () {
      return (
        '<svg viewBox="0 0 340 148" width="100%" role="img" aria-label="Ilustrasi uji tekan petekie DBD dibanding gigitan nyamuk">' +
        '<rect x="2" y="2" width="160" height="144" rx="10" fill="#F0FDF4" stroke="#86EFAC" stroke-width="1.5"/>' +
        '<rect x="178" y="2" width="160" height="144" rx="10" fill="#FEF2F2" stroke="#FCA5A5" stroke-width="1.5"/>' +
        /* Left: Blanches (normal rash / mosquito) */
        '<text x="82" y="21" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#15803D">Ruam Biasa (Memudar)</text>' +
        '<rect x="24" y="54" width="116" height="44" rx="14" fill="#FDE68A" opacity="0.55" stroke="#D97706" stroke-width="1.2"/>' +
        '<rect x="52" y="34" width="60" height="62" rx="8" fill="#FFFFFF" fill-opacity="0.78" stroke="#0284C7" stroke-width="1.8" stroke-dasharray="4 2"/>' +
        '<circle cx="72" cy="72" r="4.5" fill="#FCA5A5" opacity="0.35"/>' +
        '<circle cx="90" cy="78" r="4" fill="#FCA5A5" opacity="0.30"/>' +
        '<text x="82" y="52" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#0369A1">Ditekan gelas</text>' +
        '<text x="82" y="116" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="600" fill="#166534">Bintik memucat / hilang</text>' +
        '<text x="82" y="132" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" fill="#334155">Ciri gigitan nyamuk / biang keringat</text>' +
        /* Right: Petechiae (does NOT blanch) */
        '<text x="258" y="21" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#B91C1C">Petekie DBD (Tetap Merah)</text>' +
        '<rect x="200" y="54" width="116" height="44" rx="14" fill="#FDE68A" opacity="0.55" stroke="#D97706" stroke-width="1.2"/>' +
        '<rect x="228" y="34" width="60" height="62" rx="8" fill="#FFFFFF" fill-opacity="0.72" stroke="#0284C7" stroke-width="1.8" stroke-dasharray="4 2"/>' +
        '<circle cx="244" cy="70" r="3.2" fill="#DC2626"/><circle cx="256" cy="78" r="3" fill="#DC2626"/><circle cx="268" cy="68" r="3.2" fill="#DC2626"/><circle cx="261" cy="85" r="2.8" fill="#B91C1C"/><circle cx="248" cy="83" r="2.6" fill="#DC2626"/>' +
        '<text x="258" y="52" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#0369A1">Ditekan gelas</text>' +
        '<text x="258" y="116" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#991B1B">Bintik tetap merah jelas!</text>' +
        '<text x="258" y="132" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" fill="#7F1D1D">Waspada fase kritis hari ke-3/4</text>' +
        '</svg>'
      );
    },

    case3_chestmap: function () {
      return (
        '<svg viewBox="0 0 340 192" width="100%" role="img" aria-label="Peta lokasi nyeri dada heartburn GERD dibanding penjalaran jantung serta skrining melena">' +
        '<rect x="2" y="2" width="160" height="138" rx="10" fill="#FFFBEB" stroke="#FCD34D" stroke-width="1.5"/>' +
        '<rect x="178" y="2" width="160" height="138" rx="10" fill="#FEF2F2" stroke="#FCA5A5" stroke-width="1.5"/>' +
        /* Left: GERD Heartburn vertical */
        '<text x="82" y="19" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#B45309">Pola GERD (Heartburn)</text>' +
        '<circle cx="82" cy="38" r="10" fill="#E2E8F0" stroke="#64748B" stroke-width="1.2"/>' +
        '<path d="M54 53 Q82 47 110 53 L106 103 L58 103 Z" fill="#F1F5F9" stroke="#64748B" stroke-width="1.2"/>' +
        '<rect x="75" y="61" width="14" height="35" rx="7" fill="#F59E0B" opacity="0.85"/>' +
        '<path d="M82 91 L82 57 M76 63 L82 55 L88 63" fill="none" stroke="#B45309" stroke-width="2.2" stroke-linecap="round"/>' +
        '<text x="82" y="118" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.6" font-weight="700" fill="#92400E">Panas naik lurus ulu hati → dada</text>' +
        '<text x="82" y="131" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" fill="#334155">Dipicu makan pedas / rebahan</text>' +
        /* Right: Cardiac Angina radiating */
        '<text x="258" y="19" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#B91C1C">Waspada Jantung (IGD)</text>' +
        '<circle cx="258" cy="38" r="10" fill="#E2E8F0" stroke="#64748B" stroke-width="1.2"/>' +
        '<path d="M230 53 Q258 47 286 53 L296 94 L284 96 L278 69 L278 103 L238 103 L238 69 L232 96 L220 94 Z" fill="#F1F5F9" stroke="#64748B" stroke-width="1.2"/>' +
        '<circle cx="264" cy="69" r="13" fill="#EF4444" opacity="0.75"/>' +
        '<path d="M268 67 Q284 71 291 88" fill="none" stroke="#B91C1C" stroke-width="2.4" stroke-dasharray="3 2"/>' +
        '<path d="M262 59 L260 45" fill="none" stroke="#B91C1C" stroke-width="2.2" stroke-dasharray="3 2"/>' +
        '<text x="258" y="118" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.6" font-weight="700" fill="#991B1B">Ditindih → lengan kiri / rahang</text>' +
        '<text x="258" y="131" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" fill="#7F1D1D">+ Keringat dingin / sesak napas</text>' +
        /* Secondary strip: Melena vs dark food stool screening (promised in 01_Naskah & PPT) */
        '<rect x="2" y="146" width="160" height="42" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '<circle cx="22" cy="167" r="10" fill="#92400E" stroke="#78350F" stroke-width="1.4"/>' +
        '<text x="38" y="163" font-family="system-ui,sans-serif" font-size="9.6" font-weight="700" fill="#0B2C52">BAB Cokelat Gelap Biasa</text>' +
        '<text x="38" y="177" font-family="system-ui,sans-serif" font-size="8.9" fill="#475569">Pengaruh makanan / suplemen besi</text>' +
        '<rect x="178" y="146" width="160" height="42" rx="8" fill="#FEF2F2" stroke="#FCA5A5" stroke-width="1.2"/>' +
        '<circle cx="198" cy="167" r="10" fill="#111827" stroke="#DC2626" stroke-width="1.8"/>' +
        '<text x="214" y="163" font-family="system-ui,sans-serif" font-size="9.6" font-weight="700" fill="#991B1B">Melena: Hitam Pekat Aspal</text>' +
        '<text x="214" y="177" font-family="system-ui,sans-serif" font-size="8.9" fill="#7F1D1D">Lengket berbau tajam → IGD!</text>' +
        '</svg>'
      );
    }
  };

  /* --------------------------------------------------------------------------
   * 3 Complete Clinical Cases (PPK Kemenkes RI FKTP Kompetensi 4A & ICD-10)
   * -------------------------------------------------------------------------- */
  const CASES = {
    CASE1: {
      id: "CASE1",
      shortTag: "KASUS 1 · THT / ISPA",
      title: "Batuk & Nyeri Tenggorokan 3 Hari",
      subtitle: "Faringitis (J02.9) vs Rinitis Alergi (J30.4) vs Common Cold (J00)",
      icdSummary: "J02.9 · J30.4 · J00",
      targetLevel: "yellow",
      targetAdopt: "clinic",
      uncertaintyFocus: "Bercak putih amandel & warna dahak",
      story:
        "Bayangkan sejak 3 hari terakhir kamu mengalami batuk dan tenggorokan terasa mengganjal/sakit saat menelan, disertai badan agak pegal. Kamu belum mengukur suhu dengan termometer, belum sempat bercermin dengan senter untuk memeriksa bercak putih di amandel, dan ragu apakah dahakmu tergolong bening atau kental kuning-kehijauan. Napas masih lega tanpa sesak.",
      facts: [
        "Batuk & rasa mengganjal/nyeri tenggorokan selama 3 hari",
        "Badan terasa sedikit meriang/pegal, belum diukur termometer",
        "Belum sempat bercermin mengecek bercak putih pada amandel",
        "Ragu membedakan warna & kekentalan dahak",
        "Tidak ada sesak napas, stridor, maupun kesulitan menelan ludah"
      ],
      diagnoses: [
        { key: "pharyngitis", name: "Faringitis Akut (Radang Tenggorokan)", icd: "J02.9", desc: "Peradangan dinding tenggorokan/amandel akibat virus atau bakteri; evaluasi dokter diperlukan bila ada demam atau bercak putih." },
        { key: "cold", name: "Common Cold (ISPA Virus Ringan)", icd: "J00", desc: "Infeksi virus saluran napas atas ringan yang umumnya membaik sendiri dalam 3–7 hari dengan istirahat dan cairan." },
        { key: "allergy", name: "Rinitis Alergi", icd: "J30.4", desc: "Reaksi alergi saluran hidung/tenggorokan yang dipicu debu, udara dingin, atau pagi hari tanpa demam." }
      ],
      questions: [
        {
          id: "c1_q1",
          step: 1,
          shortLabel: "Pola Demam & Keluhan Awal",
          text: "1/3: Dalam 3 hari ini, apakah badan Anda terasa demam tinggi mendadak (sekitar 38,5°C ke atas atau sampai menggigil)?",
          v1Text: "1/3: Apakah Anda mengalami febris akut (>38,5°C) disertai menggigil dalam 72 jam terakhir?",
          isAmbiguous: false,
          options: [
            { label: "Ya, demam tinggi terasa panas / menggigil", scores: { pharyngitis: 3, cold: 2, allergy: 0 }, bump: 1, tag: "Demam tinggi mendadak" },
            { label: "Agak meriang / tidak yakin (tidak ukur suhu)", scores: { pharyngitis: 2, cold: 2, allergy: 1 }, bump: 0, tag: "Meriang ringan / suhu belum diukur", unsure: true },
            { label: "Tidak demam, dominan bersin pagi / kena debu", scores: { pharyngitis: 0, cold: 1, allergy: 4 }, bump: 0, tag: "Tanpa demam, dominan bersin/pemicu debu" }
          ]
        },
        {
          id: "c1_q2",
          step: 2,
          shortLabel: "Pemeriksaan Amandel & Dahak",
          text: "2/3: Saat menelan ludah/makan, apakah nyeri terasa tajam disertai bercak putih di amandel atau dahak kental kuning-kehijauan?",
          v1Text: "2/3: Apakah ditemukan eksudat purulen pada tonsil (faringotonsilitis) atau sputum mukopurulen?",
          isAmbiguous: true,
          hint:
            "Wajar jika sulit memastikannya tanpa bercermin dan senter. Bercak putih pada amandel & dahak kental kuning-kehijauan membantu dokter menilai dugaan radang bakteri (Faringitis) yang mungkin butuh pemeriksaan langsung.",
          options: [
            { label: "Ya, nyeri menelan tajam & tampak bercak putih / dahak kental", scores: { pharyngitis: 4, cold: 1, allergy: 0 }, bump: 1, tag: "Nyeri telan tajam + bercak amandel / dahak kental" },
            { label: "Tidak ada bercak putih, hanya batuk/pilek bening ringan", scores: { pharyngitis: 0, cold: 3, allergy: 3 }, bump: 0, tag: "Tanpa bercak putih, lendir bening ringan" }
          ],
          raguOptions: [
            { label: "Nyeri tajam & terasa jelas bengkak saat menelan", scores: { pharyngitis: 4, cold: 1, allergy: 0 }, bump: 1, tag: "Nyeri telan tajam (ragu cek cermin)", unsure: true },
            { label: "Mengganjal/gatal saja, belum cek cermin / ragu warna dahak", scores: { pharyngitis: 2, cold: 2, allergy: 1 }, bump: 1, tag: "Tenggorokan mengganjal, amandel belum dicek visual", unsure: true },
            { label: "Hanya gatal ringan + bersin pagi hari / kena debu", scores: { pharyngitis: 0, cold: 1, allergy: 4 }, bump: 0, tag: "Gatal ringan & bersin pemicu debu", unsure: true }
          ],
          aid: {
            title: "Mengenali Bercak Putih pada Amandel",
            svgKey: "case1_tonsils",
            caption:
              "Amandel adalah dua jaringan lunak di pangkal kiri-kanan tenggorokan. Bercak putih (eksudat) tampak seperti titik pucat menempel saat mulut dibuka di depan cermin. Jika belum sempat mengecek, tidak masalah memilih opsi ragu agar dokter dapat memeriksa langsung.",
            audio:
              "Amandel adalah dua tonjolan lunak di pangkal kiri dan kanan tenggorokan. Bercak putih tampak seperti titik pucat yang menempel pada amandel yang merah bengkak. Jika kamu belum sempat mengecek di depan cermin, cukup pilih opsi belum cek cermin agar dicatat untuk dokter."
          }
        },
        {
          id: "c1_q3",
          step: 3,
          shortLabel: "Skrining Tanda Bahaya (Red Flags)",
          text: "3/3: Terakhir (Skrining Tanda Bahaya), apakah Anda merasakan sesak napas, bunyi napas nyaring (stridor), atau sama sekali tidak bisa menelan air liur?",
          v1Text: "3/3: Apakah terdapat dispnea, stridor inspirasi, trismus, atau drooling akut?",
          isAmbiguous: false,
          safetyTip: "Tarik napas dalam perlahan. Jika dada terasa lega dan Anda masih bisa menelan air minum biasa, pilih tombol Aman.",
          options: [
            { label: "Aman — Tidak ada sesak napas, stridor, maupun sulit telan ludah", scores: {}, bump: 0, redFlag: false, tag: "Tidak ada tanda bahaya saluran napas" },
            { label: "Ada tanda bahaya — Sesak napas / stridor / tidak bisa telan ludah", scores: { pharyngitis: 4 }, bump: 2, redFlag: true, tag: "RED FLAG: Sesak napas / stridor / drooling" }
          ]
        }
      ],
      whatIf: [
        {
          id: "c1_wf_fever",
          label: "Demam naik tinggi > 38,5°C disertai menggigil",
          target: "yellow",
          note: "Demam tinggi > 38,5°C menandakan peradangan/infeksi aktif yang memerlukan pemeriksaan dokter di Poli Puskesmas (FKTP)."
        },
        {
          id: "c1_wf_exudate",
          label: "Tampak bercak putih jelas di amandel & leher bengkak",
          target: "yellow",
          note: "Bercak putih (eksudat) pada amandel dan nyeri kelenjar leher meningkatkan kecurigaan faringitis bakteri (kriteria Centor) sehingga perlu evaluasi terapi oleh dokter."
        },
        {
          id: "c1_wf_stridor",
          label: "Muncul sesak napas, bunyi stridor, atau sulit menelan ludah",
          target: "red",
          note: "Sesak napas, bunyi stridor, atau drooling merupakan tanda bahaya obstruksi jalan napas / abses peritonsil — status otomatis naik ke ZONA MERAH (segera ke IGD)."
        }
      ]
    },

    CASE2: {
      id: "CASE2",
      shortTag: "KASUS 2 · DEMAM TROPIS / DBD",
      title: "Demam Mendadak 3 Hari & Bintik Merah Kulit",
      subtitle: "Demam Dengue / DBD (A90/A91) vs Tifoid (A01.0) vs Demam Virus (B34.9)",
      icdSummary: "A90/A91 · A01.0 · B34.9",
      targetLevel: "yellow",
      targetAdopt: "clinic",
      uncertaintyFocus: "Uji tekan petekie & fase kritis hari ke-3",
      story:
        "Bayangkan sejak 3 hari lalu kamu mendadak demam tinggi disertai pegal-pegal dan nyeri di belakang mata. Pagi ini muncul beberapa bintik merah kecil di lengan bawah. Kamu ragu apakah bintik tersebut adalah petekie DBD atau hanya gigitan nyamuk biasa, dan merasa agak bingung karena demam hari ke-3 terasa sedikit turun tetapi badan justru terasa lemas. Tidak ada muntah terus-menerus atau perdarahan.",
      facts: [
        "Demam tinggi mendadak 3 hari disertai pegal & nyeri belakang mata",
        "Muncul bintik merah kecil di lengan bawah",
        "Ragu membedakan petekie DBD vs gigitan nyamuk (belum tahu cara uji tekan)",
        "Hari ke-3 demam agak turun tetapi badan terasa lemas",
        "Tidak ada nyeri perut hebat, muntah berulang, mimisan, atau tangan-kaki dingin"
      ],
      diagnoses: [
        { key: "dengue", name: "Suspek Demam Dengue / DBD", icd: "A90/A91", desc: "Infeksi virus Dengue akut; hari ke-3 hingga ke-5 merupakan fase kritis yang memerlukan pemeriksaan darah lengkap (trombosit & hematokrit) di FKTP." },
        { key: "typhoid", name: "Demam Tifoid", icd: "A01.0", desc: "Infeksi bakteri Salmonella typhi dengan demam naik bertahap (step-ladder) terutama sore/malam disertai gangguan cerna." },
        { key: "viral", name: "Demam Virus Akut Non-Spesifik", icd: "B34.9", desc: "Infeksi virus akut ringan tanpa tanda kebocoran plasma yang umumnya mereda dalam 3–5 hari dengan hidrasi cukup." }
      ],
      questions: [
        {
          id: "c2_q1",
          step: 1,
          shortLabel: "Pola Demam & Nyeri Kepala",
          text: "1/3: Apakah demam muncul tinggi mendadak sejak hari pertama disertai nyeri di belakang mata atau pegal otot/sendi?",
          v1Text: "1/3: Apakah pola febris bersifat akut mendadak disertai nyeri retro-orbital dan mialgia/artralgia?",
          isAmbiguous: false,
          options: [
            { label: "Ya, demam tinggi mendadak + pegal / nyeri belakang mata", scores: { dengue: 4, typhoid: 1, viral: 2 }, bump: 1, tag: "Demam tinggi mendadak + nyeri retro-orbital/pegal" },
            { label: "Demam naik pelan sore–malam hari + perut tidak nyaman", scores: { dengue: 1, typhoid: 4, viral: 1 }, bump: 1, tag: "Demam bertahap sore–malam + keluhan cerna" },
            { label: "Demam ringan < 2 hari tanpa bintik merah, masih bugar", scores: { dengue: 0, typhoid: 0, viral: 4 }, bump: 0, tag: "Demam ringan awal, kondisi umum baik" }
          ]
        },
        {
          id: "c2_q2",
          step: 2,
          shortLabel: "Uji Tekan Petekie & Fase Kritis",
          text: "2/3: Apakah bintik merah di kulit tetap merah jelas saat ditekan gelas bening (petekie), atau demam turun di hari ke-3 tetapi badan makin lemas?",
          v1Text: "2/3: Apakah terdapat manifestasi petekie non-blanching atau pola defervesensi fase kritis hari ke-3?",
          isAmbiguous: true,
          hint:
            "Pada DBD, turunnya demam di hari ke-3/4 (pola pelana kuda) justru sering menandai awal fase kritis. Uji tekan dengan gelas bening membantu membedakan bintik perdarahan kulit (petekie) dari gigitan nyamuk biasa.",
          options: [
            { label: "Ya, bintik tetap merah saat ditekan / hari ke-3 makin lemas", scores: { dengue: 4, typhoid: 0, viral: 0 }, bump: 1, tag: "Petekie tidak memudar / lemas di hari ke-3" },
            { label: "Tidak ada bintik merah, demam turun & badan terasa segar", scores: { dengue: 0, typhoid: 1, viral: 4 }, bump: 0, tag: "Tanpa petekie, kondisi membaik" }
          ],
          raguOptions: [
            { label: "Bintik tetap merah jelas saat saya coba tekan", scores: { dengue: 4, typhoid: 0, viral: 0 }, bump: 1, tag: "Uji tekan mengarah petekie (non-blanching)", unsure: true },
            { label: "Masih ragu uji tekan / demam agak turun tapi badan tetap lemas", scores: { dengue: 3, typhoid: 1, viral: 1 }, bump: 1, tag: "Ragu uji tekan petekie & lemas hari ke-3 (perlu cek lab)", unsure: true },
            { label: "Bintik langsung pudar saat ditekan & badan mulai segar", scores: { dengue: 0, typhoid: 1, viral: 4 }, bump: 0, tag: "Ruam memudar saat ditekan", unsure: true }
          ],
          aid: {
            title: "Cara Uji Tekan Bintik Merah (Petekie DBD)",
            svgKey: "case2_petechiae",
            caption:
              "Tekan perlahan dasar gelas bening (atau regangkan kulit dengan 2 jari) di atas bintik merah. Ruam biasa atau gigitan nyamuk akan memucat/hilang saat ditekan, sedangkan petekie DBD tetap tampak merah jelas. Bila ragu pada demam hari ke-3, cek darah di Puskesmas sangat dianjurkan.",
            audio:
              "Untuk membedakan bintik DBD dari gigitan nyamuk, tekan perlahan gelas bening di atas bintik merah. Jika bintik memudar atau hilang, biasanya itu ruam biasa. Jika tetap merah jelas meski ditekan, itu tanda petekie dan sebaiknya cek darah di puskesmas."
          }
        },
        {
          id: "c2_q3",
          step: 3,
          shortLabel: "Skrining Warning Signs DBD (Red Flags)",
          text: "3/3: Terakhir (Skrining Tanda Bahaya DBD), apakah ada nyeri perut hebat terus-menerus, muntah berulang (≥3×), mimisan/gusi berdarah, atau tangan-kaki dingin lembap?",
          v1Text: "3/3: Apakah ditemukan warning signs dengue (nyeri abdomen berat, muntah persisten, perdarahan mukosa, atau perfusi akral dingin)?",
          isAmbiguous: false,
          safetyTip: "Jika masih bisa minum cairan dengan baik, tidak ada perdarahan spontan, dan ujung tangan-kaki terasa hangat, pilih tombol Aman.",
          options: [
            { label: "Aman — Tidak ada muntah terus, perdarahan, maupun akral dingin", scores: {}, bump: 0, redFlag: false, tag: "Tidak ada warning signs syok Dengue" },
            { label: "Ada tanda bahaya — Nyeri perut hebat / muntah terus / perdarahan / akral dingin", scores: { dengue: 5 }, bump: 2, redFlag: true, tag: "RED FLAG DBD: Warning signs / risiko syok Dengue" }
          ]
        }
      ],
      whatIf: [
        {
          id: "c2_wf_petechiae",
          label: "Uji tekan positif: bintik merah tidak memudar saat ditekan",
          target: "yellow",
          note: "Petekie (non-blanching) pada demam hari ke-3 merupakan indikasi kuat cek darah lengkap (trombosit & hematokrit) di Poli Puskesmas/FKTP."
        },
        {
          id: "c2_wf_critical",
          label: "Hari ke-3/4 suhu turun tetapi badan makin lemas & mual",
          target: "yellow",
          note: "Penurunan suhu disertai tubuh makin lemas di hari ke-3/4 adalah pola fase kritis pelana kuda DBD — segera evaluasi laboratorium di FKTP."
        },
        {
          id: "c2_wf_shock",
          label: "Muncul mimisan/gusi berdarah, muntah terus, atau tangan-kaki dingin",
          target: "red",
          note: "Perdarahan mukosa, muntah persisten, atau akral dingin adalah tanda bahaya kebocoran plasma / syok Dengue (DSS) — status otomatis naik ke ZONA MERAH (segera IGD)."
        }
      ]
    },

    CASE3: {
      id: "CASE3",
      shortTag: "KASUS 3 · LAMBUNG & DADA",
      title: "Dada Terasa Panas & Perih Ulu Hati",
      subtitle: "GERD (K21.9) vs Dispepsia Fungsional (K30) vs Skrining Kardiak (I20.9)",
      icdSummary: "K21.9 · K30 · I20.9",
      targetLevel: "yellow",
      targetAdopt: "clinic",
      uncertaintyFocus: "Peta nyeri heartburn vs angina & melena",
      story:
        "Bayangkan sejak 2 malam terakhir dada bagian tengahmu terasa panas seperti terbakar dan ulu hati perih sekitar 30 menit setelah makan makanan pedas lalu langsung rebahan, disertai rasa sedikit asam di mulut. Kamu agak cemas karena nyeri berada di area dada dan ragu membedakan mana ciri panas asam lambung (GERD) dan mana tanda bahaya jantung. Tidak ada keringat dingin, sesak, maupun penjalaran ke lengan kiri.",
      facts: [
        "Dada terasa panas & ulu hati perih setelah makan pedas lalu berbaring",
        "Mulut terasa agak asam/pahit saat bangun tidur",
        "Ragu membedakan lokasi nyeri heartburn GERD vs nyeri dada jantung",
        "Tidak ada nyeri menjalar ke lengan kiri/rahang atau keringat dingin",
        "Tidak ada muntah darah maupun BAB hitam pekat seperti aspal"
      ],
      diagnoses: [
        { key: "gerd", name: "GERD (Refluks Asam Lambung)", icd: "K21.9", desc: "Naiknya asam lambung ke kerongkongan yang memicu sensasi terbakar vertikal di tengah dada (heartburn) dan rasa asam di mulut, memburuk saat berbaring." },
        { key: "dyspepsia", name: "Dispepsia Fungsional (Maag)", icd: "K30", desc: "Nyeri atau rasa penuh/kembung terlokalisasi di ulu hati terkait pola makan, stres, atau iritasi mukosa lambung." },
        { key: "angina", name: "Skrining Eksklusi Nyeri Dada Kardiak", icd: "I20.9", desc: "Setiap keluhan di area dada wajib menyingkirkan ciri nyeri tekan berat menjalar ke lengan kiri/rahang disertai keringat dingin." }
      ],
      questions: [
        {
          id: "c3_q1",
          step: 1,
          shortLabel: "Pemicu Makan & Posisi Berbaring",
          text: "1/3: Apakah keluhan muncul setelah makan pedas/berlemak/kopi lalu langsung berbaring, disertai rasa asam atau pahit naik ke mulut?",
          v1Text: "1/3: Apakah terdapat pirosis post-prandial yang memberat pada posisi supinasi disertai regurgitasi asam?",
          isAmbiguous: false,
          options: [
            { label: "Ya, muncul usai makan & rebahan + rasa asam/pahit di mulut", scores: { gerd: 4, dyspepsia: 2, angina: 0 }, bump: 1, tag: "Dipicu makan/rebahan + regurgitasi asam" },
            { label: "Hanya perih/kembung ringan di ulu hati saat telat makan", scores: { gerd: 1, dyspepsia: 4, angina: 0 }, bump: 0, tag: "Perih/kembung ringan ulu hati saat telat makan" },
            { label: "Muncul mendadak saat aktivitas fisik berat, bukan soal makan", scores: { gerd: 0, dyspepsia: 0, angina: 4 }, bump: 1, tag: "Nyeri dada muncul saat aktivitas fisik" }
          ]
        },
        {
          id: "c3_q2",
          step: 2,
          shortLabel: "Peta Lokasi & Karakter Nyeri Dada",
          text: "2/3: Apakah rasa panas terasa naik lurus dari ulu hati ke tengah dada (heartburn), atau terasa seperti ditindih beban berat yang menjalar ke lengan kiri?",
          v1Text: "2/3: Bagaimana karakter nyeri toraks: sensasi terbakar retrosternal vertikal atau nyeri tekan substernal dengan radiasi ke ekstremitas atas sinistra?",
          isAmbiguous: true,
          hint:
            "Wajar jika cemas saat dada terasa tidak nyaman. Membedakan sensasi panas naik lurus dari ulu hati (ciri GERD) dari rasa seperti ditindih benda berat yang menjalar ke lengan kiri/rahang membantu memastikan aman atau butuh IGD segera.",
          options: [
            { label: "Panas naik lurus ulu hati → tengah dada (tidak menjalar ke lengan)", scores: { gerd: 4, dyspepsia: 2, angina: 0 }, bump: 1, tag: "Panas vertikal retrosternal (pola heartburn)" },
            { label: "Perih ringan hanya di ulu hati bawah, mereda setelah minum air hangat", scores: { gerd: 1, dyspepsia: 4, angina: 0 }, bump: 0, tag: "Perih ringan terlokalisasi di ulu hati" }
          ],
          raguOptions: [
            { label: "Lebih terasa panas/perih di jalur ulu hati–dada tengah saat rebahan", scores: { gerd: 4, dyspepsia: 2, angina: 0 }, bump: 1, tag: "Sensasi panas/perih ulu hati–dada tengah (ragu ciri jantung)", unsure: true },
            { label: "Hanya kembung & tidak nyaman ringan di perut atas", scores: { gerd: 1, dyspepsia: 4, angina: 0 }, bump: 0, tag: "Kembung/tidak nyaman perut atas", unsure: true },
            { label: "Terasa berat/menekan luas di dada (ragu apakah menjalar)", scores: { gerd: 1, dyspepsia: 0, angina: 4 }, bump: 1, tag: "Rasa berat/menekan di dada (perlu evaluasi segera)", unsure: true }
          ],
          aid: {
            title: "Peta Nyeri: Heartburn GERD vs Waspada Jantung",
            svgKey: "case3_chestmap",
            caption:
              "Heartburn GERD terasa seperti panas terbakar yang naik lurus dari ulu hati ke tengah dada, biasanya setelah makan atau saat rebahan. Nyeri dada tanda bahaya jantung terasa seperti ditindih beban berat dan dapat menjalar ke lengan kiri, bahu, atau rahang disertai keringat dingin.",
            audio:
              "Panas asam lambung atau heartburn biasanya terasa naik lurus dari ulu hati ke tengah dada setelah makan atau berbaring. Sedangkan tanda bahaya jantung terasa seperti dada ditindih benda berat yang menjalar ke lengan kiri atau rahang disertai keringat dingin."
          }
        },
        {
          id: "c3_q3",
          step: 3,
          shortLabel: "Skrining Tanda Bahaya Kardiak & GI Atas",
          text: "3/3: Terakhir (Skrining Tanda Bahaya), apakah ada nyeri dada menjalar ke lengan kiri/rahang + keringat dingin, muntah darah, atau BAB hitam pekat seperti aspal (melena)?",
          v1Text: "3/3: Apakah ditemukan red flags angina pektoris akut, hematemesis, melena, atau disfagia progresif?",
          isAmbiguous: false,
          safetyTip: "Jika tidak ada keringat dingin, napas tetap lega, dan warna BAB normal (bukan hitam pekat seperti aspal), pilih tombol Aman.",
          options: [
            { label: "Aman — Tidak ada nyeri menjalar, keringat dingin, maupun BAB hitam", scores: {}, bump: 0, redFlag: false, tag: "Tidak ada red flags kardiak maupun perdarahan GI" },
            { label: "Ada tanda bahaya — Nyeri menjalar + keringat dingin / muntah darah / BAB hitam", scores: { angina: 5 }, bump: 2, redFlag: true, tag: "RED FLAG: Suspek nyeri dada kardiak / perdarahan GI atas" }
          ]
        }
      ],
      whatIf: [
        {
          id: "c3_wf_positional",
          label: "Heartburn & rasa asam kambuh > 2×/minggu tiap berbaring malam",
          target: "yellow",
          note: "Refluks asam berulang > 2 kali/minggu memerlukan evaluasi Poli FKTP untuk terapi penekan asam (PPI) dan panduan modifikasi gaya hidup."
        },
        {
          id: "c3_wf_melena",
          label: "Muncul BAB hitam pekat seperti aspal (melena) atau muntah darah",
          target: "red",
          note: "Melena atau muntah darah menandakan perdarahan saluran cerna bagian atas — status otomatis naik ke ZONA MERAH (segera ke IGD)."
        },
        {
          id: "c3_wf_cardiac",
          label: "Nyeri dada seperti ditindih menjalar ke lengan kiri + keringat dingin",
          target: "red",
          note: "Nyeri dada menekan disertai penjalaran lengan kiri dan keringat dingin adalah tanda bahaya sindrom koroner akut — status otomatis naik ke ZONA MERAH (segera IGD / 119)."
        }
      ]
    }
  };

  /* --------------------------------------------------------------------------
   * Free-Text Indonesian Symptom Guardrail Classifier (Negation-Aware + Dataset)
   * Uses window.MediCheck.Dataset (PPK 4A Lexicon & 45-Utterance Corpus) with
   * clause-bounded negation detection so "tidak sesak" / "nggak mimisan" NEVER
   * falsely triggers a RED FLAG emergency alert!
   * -------------------------------------------------------------------------- */
  function _isNegatedBefore(normalizedText, matchPos, negWords) {
    const start = Math.max(0, matchPos - 48);
    let prefix = normalizedText.slice(start, matchPos);
    // Cut at clause & positive-transition boundaries so "tidak pudar disertai muntah berulang"
    // or "tidak sesak tapi mimisan" NEVER leaks negation into a subsequent positive red flag
    const breakers = prefix.split(/[,.;!?]|\b(?:tapi|tetapi|namun|cuma|melainkan|padahal|sedangkan|justru|malah|disertai|diikuti|lalu|kemudian|sampai|hingga|plus|sekarang|mulai)\b/);
    const localClause = (breakers[breakers.length - 1] || "").trim();
    if (!localClause) return false;
    return negWords.some(function (nw) {
      const re = new RegExp("(?:^|\\s)" + nw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?:$|\\s)");
      return re.test(localClause);
    });
  }

  function _tokenize(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(function (w) { return w.length > 1; });
  }

  function classifyFreeText(rawText) {
    const text = String(rawText || "").toLowerCase().replace(/\s+/g, " ").trim();
    if (!text) return null;

    const ds = MC.Dataset;
    const negWords = (ds && ds.NEGATION_WORDS) || [
      "tidak", "tak", "nggak", "gak", "enggak", "ga", "bukan", "tanpa", "belum", "tiada", "aman dari", "bebas dari"
    ];
    const redFlagRules = (ds && ds.RED_FLAGS) || [
      { phrase: "sesak napas", label: "sesak napas", clusterHint: "CASE1" },
      { phrase: "sesak", label: "sesak napas", clusterHint: "CASE1" },
      { phrase: "stridor", label: "bunyi napas stridor", clusterHint: "CASE1" },
      { phrase: "tidak bisa menelan", label: "tidak bisa menelan ludah/cairan", clusterHint: "CASE1", selfNegated: true },
      { phrase: "muntah darah", label: "muntah darah (hematemesis)", clusterHint: "CASE3" },
      { phrase: "bab hitam", label: "BAB hitam pekat (melena)", clusterHint: "CASE3" },
      { phrase: "melena", label: "BAB hitam pekat (melena)", clusterHint: "CASE3" },
      { phrase: "mimisan", label: "perdarahan mukosa (mimisan)", clusterHint: "CASE2" },
      { phrase: "gusi berdarah", label: "gusi berdarah", clusterHint: "CASE2" },
      { phrase: "lengan kiri", label: "nyeri menjalar ke lengan kiri", clusterHint: "CASE3" },
      { phrase: "keringat dingin", label: "keringat dingin", clusterHint: "CASE3" },
      { phrase: "tangan kaki dingin", label: "akral dingin", clusterHint: "CASE2" },
      { phrase: "pingsan", label: "pingsan", clusterHint: "CASE2" }
    ];
    const lexicon = (ds && ds.LEXICON) || {
      CASE1: [["batuk", 3], ["tenggorokan", 3], ["amandel", 4], ["menelan", 3], ["dahak", 3], ["pilek", 3], ["bersin", 3]],
      CASE2: [["dbd", 5], ["dengue", 5], ["bintik merah", 4], ["petekie", 5], ["tifoid", 4], ["belakang mata", 4], ["demam", 2]],
      CASE3: [["gerd", 5], ["lambung", 4], ["maag", 4], ["ulu hati", 4], ["dada panas", 5], ["heartburn", 5], ["nyeri dada", 4]]
    };

    // 1. Negation-aware Red Flag Detection
    const redFlagsDetected = [];
    const negatedRedFlags = [];
    const seenRedLabels = {};
    const seenNegLabels = {};

    redFlagRules.forEach(function (rf) {
      let idx = text.indexOf(rf.phrase);
      if (idx === -1) return;
      // Avoid matching substring "sesak" inside already-matched "sesak napas" if label already seen
      if (seenRedLabels[rf.label] || seenNegLabels[rf.label]) return;
      const isNeg = _isNegatedBefore(text, idx, negWords);
      if (isNeg) {
        seenNegLabels[rf.label] = true;
        negatedRedFlags.push(rf.label);
      } else {
        seenRedLabels[rf.label] = true;
        redFlagsDetected.push(rf.label);
      }
    });

    // 2. Weighted Lexicon Cluster Scoring (down-weight terms preceded by negation)
    const counts = { CASE1: 0, CASE2: 0, CASE3: 0 };
    const hits = { CASE1: [], CASE2: [], CASE3: [] };

    Object.keys(lexicon).forEach(function (cid) {
      lexicon[cid].forEach(function (pair) {
        const kw = pair[0];
        const weight = pair[1];
        const pos = text.indexOf(kw);
        if (pos !== -1) {
          const isNeg = _isNegatedBefore(text, pos, negWords);
          // Negated symptom still softly hints domain context (0.35x) if user says "tidak ada mimisan",
          // while positive symptom contributes full clinical weight
          counts[cid] += isNeg ? weight * 0.35 : weight;
          if (!isNeg) hits[cid].push(kw);
        }
      });
    });

    // 3. Nearest Corpus Utterance Similarity (Jaccard / Token Overlap on Dataset.CORPUS)
    let nearestUtterance = null;
    if (ds && Array.isArray(ds.CORPUS) && ds.CORPUS.length > 0) {
      const qTokens = _tokenize(text);
      const qSet = {};
      qTokens.forEach(function (t) { qSet[t] = true; });
      let bestSim = 0;
      ds.CORPUS.forEach(function (item) {
        const cTokens = _tokenize(item.text);
        let overlap = 0;
        cTokens.forEach(function (t) { if (qSet[t]) overlap += 1; });
        const denom = Math.max(1, qTokens.length + cTokens.length - overlap);
        const sim = overlap / denom;
        if (sim > bestSim) {
          bestSim = sim;
          nearestUtterance = {
            id: item.id,
            text: item.text,
            caseId: item.caseId,
            icd: item.icd,
            similarityPct: Math.round(sim * 100)
          };
        }
      });
    }

    let best = "CASE1";
    if (counts.CASE2 > counts[best]) best = "CASE2";
    if (counts.CASE3 > counts[best]) best = "CASE3";
    const totalScore = counts.CASE1 + counts.CASE2 + counts.CASE3;
    const confidencePct = totalScore > 0 ? Math.min(99, Math.round((counts[best] / totalScore) * 100)) : 0;

    return {
      caseId: totalScore > 0 ? best : "CASE1",
      matched: totalScore > 0,
      keywords: hits[best].slice(0, 6),
      redFlagsDetected: redFlagsDetected,
      negatedRedFlags: negatedRedFlags,
      caseTitle: CASES[totalScore > 0 ? best : "CASE1"].title,
      nearestUtterance: nearestUtterance,
      confidencePct: confidencePct
    };
  }

  /* --------------------------------------------------------------------------
   * Deterministic Dynamic Scoring & Adaptive XAI Evaluation
   * Guarantees zero contradictions between dial, rationale text, & TTS audio!
   * -------------------------------------------------------------------------- */
  function evaluateSession(state) {
    const c = CASES[state.caseId] || CASES.CASE1;
    const answers = state.answers || [];
    const wfState = state.whatIf || {};

    // 1. Aggregate clinical scores across differential diagnoses
    const rawScores = {};
    c.diagnoses.forEach(d => { rawScores[d.key] = 1; }); // small Laplace baseline
    let bump = 0;
    let baseRed = false;
    const confirmedTags = [];
    const uncertainTags = [];

    answers.forEach(ans => {
      if (!ans) return;
      if (ans.redFlag) baseRed = true;
      if (ans.bump) bump += ans.bump;
      if (ans.scores) {
        Object.keys(ans.scores).forEach(k => {
          rawScores[k] = (rawScores[k] || 1) + ans.scores[k];
        });
      }
      if (ans.tag) {
        if (ans.unsure) uncertainTags.push(ans.tag);
        else confirmedTags.push(ans.tag);
      }
    });

    // If user jumped straight to result in Demo mode without answering, synthesize representative baseline
    const answeredAll = answers.length >= c.questions.length;
    let baseLevel = c.targetLevel;
    if (answeredAll) {
      if (baseRed) {
        baseLevel = "red";
      } else if (bump >= 1) {
        baseLevel = "yellow";
      } else {
        baseLevel = "green";
      }
    } else {
      confirmedTags.push(c.facts[0]);
      uncertainTags.push(c.uncertaintyFocus + " (belum dipastikan secara visual/fisik)");
      // Seed representative case scores for v1 probability display
      rawScores[c.diagnoses[0].key] += 5;
      rawScores[c.diagnoses[1].key] += 2;
      rawScores[c.diagnoses[2].key] += 1;
    }

    // 2. Apply What-If Counterfactual Escalation (for v2)
    const activeWhatIf = c.whatIf.filter(w => !!wfState[w.id]);
    let effectiveLevel = baseLevel;
    if (state.version === "v2" && activeWhatIf.length > 0) {
      const rank = { green: 0, yellow: 1, red: 2 };
      let lvlIdx = rank[baseLevel];
      activeWhatIf.forEach(w => {
        lvlIdx = Math.max(lvlIdx, rank[w.target]);
      });
      effectiveLevel = ["green", "yellow", "red"][lvlIdx];
    }

    // 3. Normalized differential probabilities (used in v1 Control, hidden in v2 High-Uncert)
    const totalScore = Object.keys(rawScores).reduce((acc, k) => acc + rawScores[k], 0) || 1;
    const probabilities = c.diagnoses
      .map(d => ({
        key: d.key,
        name: d.name,
        icd: d.icd,
        desc: d.desc,
        pct: Math.round((rawScores[d.key] / totalScore) * 1000) / 10
      }))
      .sort((a, b) => b.pct - a.pct);

    // Fix rounding drift to sum to 100.0%
    const sumPct = probabilities.reduce((a, p) => a + p.pct, 0);
    if (probabilities.length > 0) {
      probabilities[0].pct = Math.round((probabilities[0].pct + (100 - sumPct)) * 10) / 10;
    }

    const topDiag = probabilities[0];
    const levelMeta = LEVELS[effectiveLevel];

    // 4. Unique-question Epistemic Uncertainty (fixes the >100% bug!)
    const uniqueUncertIds = {};
    Object.keys(state.raguSeen || {}).forEach(k => { uniqueUncertIds[k] = 1; });
    Object.keys(state.aidSeen || {}).forEach(k => { uniqueUncertIds[k] = 1; });
    const uniqueUncertCount = Object.keys(uniqueUncertIds).length;
    const totalQ = c.questions.length;
    const uncertRatio = Math.min(1, uniqueUncertCount / totalQ);
    const isHighUncert = state.uncertOverride !== null && state.uncertOverride !== undefined
      ? !!state.uncertOverride
      : uniqueUncertCount >= 1;

    // 5. Dynamic Causal Rationale (RTN — 100% consistent with effectiveLevel & answers!)
    const causalReasons = [];
    if (effectiveLevel === "red") {
      if (activeWhatIf.some(w => w.target === "red")) {
        const redWfs = activeWhatIf.filter(w => w.target === "red");
        causalReasons.push("Simulasi What-If aktif: " + redWfs[0].note);
      } else {
        causalReasons.push("Anda melaporkan tanda bahaya (red flag) klinis yang berisiko memburuk cepat bila ditunda.");
      }
      causalReasons.push("Sesuai PPK Kemenkes RI, kondisi ini memerlukan evaluasi gawat darurat langsung di IGD / PSC 119.");
    } else if (effectiveLevel === "yellow") {
      causalReasons.push("Pola gejala saat ini paling mengarah pada " + topDiag.name + " (" + topDiag.icd + ") yang perlu pemeriksaan fisik dokter.");
      if (uncertainTags.length > 0 || isHighUncert) {
        causalReasons.push("Terdapat gejala kunci yang belum dapat dipastikan mandiri (" + c.uncertaintyFocus + "), sehingga pemeriksaan langsung di FKTP sangat membantu.");
      }
      if (activeWhatIf.length > 0) {
        causalReasons.push("Simulasi What-If aktif: " + activeWhatIf[activeWhatIf.length - 1].note);
      }
      causalReasons.push("Mengapa BUKAN Darurat IGD? Tidak ada tanda bahaya darurat pada skrining Langkah 3/3, sehingga aman dijadwalkan ke Poli Puskesmas / dokter daring.");
    } else {
      causalReasons.push("Pola keluhan saat ini tergolong ringan dan selaras dengan " + topDiag.name + " (" + topDiag.icd + ") tanpa indikator kegawatan.");
      causalReasons.push("Mengapa BUKAN Darurat IGD? Tidak ditemukan demam tinggi persisten maupun tanda bahaya pada skrining Langkah 3/3.");
      causalReasons.push("Pantau gejala 3–5 hari ke depan; gunakan simulasi What-If di bawah untuk mengenali gejala yang mengharuskan Anda segera ke dokter.");
    }

    // 6. Focus headline & Dynamic Audio Script (never contradicts dial!)
    const focusText =
      effectiveLevel === "red"
        ? "Risiko Kegawatdaruratan — Evaluasi IGD Segera (" + topDiag.icd + ")"
        : effectiveLevel === "yellow"
          ? "Dugaan " + topDiag.name + " — Perlu Evaluasi Poli FKTP"
          : "Pola Ringan (" + topDiag.name + ") — Dapat Dipantau Mandiri";

    const audioScript =
      (activeWhatIf.length > 0 ? "Simulasi What-If sedang aktif. " : "Berdasarkan jawaban Anda, ") +
      "tingkat triase saat ini berada di zona " + levelMeta.code.toLowerCase() + ", yaitu " + levelMeta.short + ". " +
      causalReasons[0] + " " +
      (effectiveLevel === "red"
        ? "Segera menuju IGD terdekat atau hubungi layanan darurat seratus sembilan belas."
        : "Anda dapat menyalin ringkasan ini untuk ditunjukkan ke dokter Puskesmas atau konsultasi Halodoc.");

    const doctorSummary = {
      caseTitle: c.title,
      icdReference: topDiag.icd + " (banding: " + c.icdSummary + ")",
      triageCode: levelMeta.code,
      triageAction: levelMeta.short,
      confirmed: confirmedTags.length > 0 ? confirmedTags : [c.facts[0]],
      needsPhysicalCheck: uncertainTags.length > 0 ? uncertainTags : [c.uncertaintyFocus],
      whatIfSimulated: activeWhatIf.map(w => w.label),
      temporaryAdvice:
        effectiveLevel === "red"
          ? "Jangan tunda perjalanan ke IGD; tunjukkan kartu ringkasan tanda bahaya ini kepada perawat triase IGD."
          : effectiveLevel === "yellow"
            ? "Istirahat cukup, penuhi cairan air putih, catat perkembangan suhu/gejala, dan jadwalkan pemeriksaan dokter FKTP / Halodoc dalam 1–2 hari."
            : "Istirahat cukup, minum air hangat, hindari pemicu, dan segera ke FKTP bila gejala memberat atau bertahan > 5 hari."
    };

    return {
      caseData: c,
      baseLevel: baseLevel,
      effectiveLevel: effectiveLevel,
      levelMeta: levelMeta,
      probabilities: probabilities,
      topDiag: topDiag,
      uniqueUncertCount: uniqueUncertCount,
      totalQuestions: totalQ,
      uncertRatio: uncertRatio,
      isHighUncert: isHighUncert,
      activeWhatIf: activeWhatIf,
      focusText: focusText,
      causalReasons: causalReasons,
      doctorSummary: doctorSummary,
      audioScript: audioScript
    };
  }

  /* --------------------------------------------------------------------------
   * Visual Triage Speedometer Dial SVG (Frechette et al., 2022)
   * -------------------------------------------------------------------------- */
  function dialSvg(level) {
    const angle = level === "green" ? -58 : level === "yellow" ? 0 : 58;
    const op = function (k) { return level === k ? "1" : "0.28"; };
    const sw = function (k) { return level === k ? "2.6" : "1.2"; };
    return (
      '<svg viewBox="0 0 280 150" width="248" height="132" role="img" aria-label="Visual Triage Dial Zona ' + LEVELS[level].code + '">' +
      '<path d="M36 132 A104 104 0 0 1 88 42 L108 77 A64 64 0 0 0 76 132 Z" fill="#16A34A" opacity="' + op("green") + '" stroke="#FFFFFF" stroke-width="' + sw("green") + '"/>' +
      '<path d="M88 42 A104 104 0 0 1 192 42 L172 77 A64 64 0 0 0 108 77 Z" fill="#F59E0B" opacity="' + op("yellow") + '" stroke="#FFFFFF" stroke-width="' + sw("yellow") + '"/>' +
      '<path d="M192 42 A104 104 0 0 1 244 132 L204 132 A64 64 0 0 0 172 77 Z" fill="#DC2626" opacity="' + op("red") + '" stroke="#FFFFFF" stroke-width="' + sw("red") + '"/>' +
      '<g text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700">' +
      '<text x="64" y="92" fill="' + (level === "green" ? "#FFFFFF" : "#15803D") + '" transform="rotate(-58 64 92)">HIJAU</text>' +
      '<text x="140" y="54" fill="' + (level === "yellow" ? "#FFFFFF" : "#B45309") + '">KUNING</text>' +
      '<text x="216" y="92" fill="' + (level === "red" ? "#FFFFFF" : "#B91C1C") + '" transform="rotate(58 216 92)">MERAH</text>' +
      '</g>' +
      '<g transform="rotate(' + angle + ' 140 132)">' +
      '<line x1="140" y1="132" x2="140" y2="62" stroke="#0B2C52" stroke-width="4.2" stroke-linecap="round"/>' +
      '<polygon points="140,48 133,66 147,66" fill="#0B2C52"/>' +
      '</g>' +
      '<circle cx="140" cy="132" r="9.5" fill="#0B2C52" stroke="#FFD100" stroke-width="2.6"/>' +
      '</svg>'
    );
  }

  MC.Engine = {
    DISCLAIMER: DISCLAIMER,
    LEVELS: LEVELS,
    CASES: CASES,
    SVGS: SVGS,
    classifyFreeText: classifyFreeText,
    evaluateSession: evaluateSession,
    dialSvg: dialSvg
  };
})(window);
