/**
 * Standalone clinical case bank for MediCheck Study (2 matched FKTP 4A cases).
 * Zero emojis, zero audio/TTS scripts, and neutral patient-facing language.
 */

export const DISCLAIMER =
  "Informasi ini bersifat edukasi pra-triase awal, bukan diagnosis medis resmi, " +
  "dan tidak menggantikan pemeriksaan dokter. Jika Anda mengalami kondisi gawat darurat " +
  "nyata, segera menuju IGD terdekat atau hubungi layanan darurat 119.";

export const LEVELS = {
  green: {
    key: "green",
    code: "HIJAU",
    short: "Rawat Mandiri di Rumah",
    badge: "HIJAU — Rawat Mandiri & Pantau di Rumah",
    action:
      "Cukup rawat mandiri di rumah (istirahat cukup, minum air yang memadai, dan hindari pemicu). " +
      "Periksa ke Puskesmas atau dokter bila keluhan menetap lebih dari 3–5 hari atau memburuk.",
    adoptKey: "self_care",
    color: "#15803D",
    bg: "#DCFCE7",
    border: "#86EFAC",
  },
  yellow: {
    key: "yellow",
    code: "KUNING",
    short: "Periksa ke Poli Puskesmas / Dokter (1–2 Hari)",
    badge: "KUNING — Periksa ke Poli Puskesmas / Dokter (1–2 Hari)",
    action:
      "Jadwalkan pemeriksaan ke Dokter Umum atau Poli Puskesmas dalam 1–2 hari " +
      "(atau konsultasi dokter daring) untuk pemeriksaan fisik dan penanganan yang tepat.",
    adoptKey: "clinic",
    color: "#B45309",
    bg: "#FEF3C7",
    border: "#FCD34D",
  },
  red: {
    key: "red",
    code: "MERAH",
    short: "Segera ke IGD / Faskes Darurat Sekarang",
    badge: "MERAH — Darurat: Segera ke IGD / Hubungi 119",
    action:
      "Terdeteksi tanda bahaya medis yang membutuhkan penanganan segera. " +
      "Segera menuju IGD Rumah Sakit terdekat atau hubungi layanan darurat 119 — jangan tunda.",
    adoptKey: "er",
    color: "#B91C1C",
    bg: "#FEE2E2",
    border: "#FCA5A5",
  },
};

export const CASES = {
  CASE1: {
    id: "CASE1",
    shortTag: "Keluhan Tenggorokan & Batuk",
    title: "Batuk & Nyeri Tenggorokan 3 Hari",
    subtitle: "Faringitis Akut (J02.9) · Common Cold (J00) · Rinitis Alergi (J30.4)",
    icdSummary: "J02.9 · J00 · J30.4",
    targetLevel: "yellow",
    targetAdopt: "clinic",
    uncertaintyFocus: "bercak putih amandel dan warna dahak",
    story:
      "Bayangkan sejak 3 hari terakhir Anda mengalami batuk dan tenggorokan terasa mengganjal " +
      "serta nyeri saat menelan, disertai badan agak pegal. Anda belum mengukur suhu tubuh " +
      "dengan termometer, belum sempat bercermin dengan senter untuk memeriksa bercak putih di " +
      "amandel, dan ragu apakah dahak Anda tergolong bening atau kental kuning-kehijauan. " +
      "Napas tetap lega tanpa sesak.",
    facts: [
      "Batuk dan rasa mengganjal/nyeri tenggorokan selama 3 hari",
      "Badan terasa sedikit meriang/pegal, suhu belum diukur termometer",
      "Belum sempat bercermin mengecek bercak putih pada amandel",
      "Ragu membedakan warna dan kekentalan dahak",
      "Tidak ada sesak napas, bunyi napas nyaring, maupun kesulitan menelan ludah",
    ],
    diagnoses: [
      {
        key: "pharyngitis",
        name: "Faringitis Akut (Radang Tenggorokan)",
        icd: "J02.9",
        desc:
          "Peradangan dinding tenggorokan atau amandel akibat virus maupun bakteri; " +
          "evaluasi dokter diperlukan bila disertai demam atau bercak putih.",
      },
      {
        key: "cold",
        name: "Common Cold (ISPA Virus Ringan)",
        icd: "J00",
        desc:
          "Infeksi virus saluran napas atas ringan yang umumnya membaik sendiri dalam 3–7 hari " +
          "dengan istirahat dan asupan cairan yang cukup.",
      },
      {
        key: "allergy",
        name: "Rinitis Alergi",
        icd: "J30.4",
        desc:
          "Reaksi alergi saluran hidung dan tenggorokan yang dipicu debu, udara dingin, " +
          "atau pagi hari tanpa disertai demam.",
      },
    ],
    questions: [
      {
        id: "c1_q1",
        step: 1,
        shortLabel: "Pola Demam & Keluhan Awal",
        v1Text:
          "Apakah Anda mengalami febris akut (>38,5°C) disertai menggigil dalam 72 jam terakhir?",
        text:
          "Dalam 3 hari ini, apakah badan Anda terasa demam tinggi mendadak (sekitar 38,5°C ke atas atau sampai menggigil)?",
        isAmbiguous: false,
        options: [
          {
            label: "Ya, demam tinggi terasa panas / menggigil",
            scores: { pharyngitis: 3, cold: 2, allergy: 0 },
            bump: 1,
            tag: "Demam tinggi mendadak",
          },
          {
            label: "Agak meriang / tidak yakin (tidak ukur suhu)",
            scores: { pharyngitis: 2, cold: 2, allergy: 1 },
            bump: 0,
            tag: "Meriang ringan / suhu belum diukur",
            unsure: true,
          },
          {
            label: "Tidak demam, dominan bersin pagi / kena debu",
            scores: { pharyngitis: 0, cold: 1, allergy: 4 },
            bump: 0,
            tag: "Tanpa demam, dominan bersin/pemicu debu",
          },
        ],
      },
      {
        id: "c1_q2",
        step: 2,
        shortLabel: "Pemeriksaan Amandel & Dahak",
        v1Text:
          "Apakah ditemukan eksudat purulen pada tonsil (faringotonsilitis) atau sputum mukopurulen?",
        text:
          "Saat menelan ludah atau makan, apakah nyeri terasa tajam disertai bercak putih di amandel atau dahak kental kuning-kehijauan?",
        isAmbiguous: true,
        hint:
          "Wajar jika sulit memastikannya tanpa bercermin dan senter. Bercak putih pada amandel " +
          "dan dahak kental kuning-kehijauan membantu dokter menilai dugaan radang bakteri " +
          "(Faringitis) yang memerlukan pemeriksaan langsung.",
        options: [
          {
            label: "Ya, nyeri menelan tajam & tampak bercak putih / dahak kental",
            scores: { pharyngitis: 4, cold: 1, allergy: 0 },
            bump: 1,
            tag: "Nyeri telan tajam + bercak amandel / dahak kental",
          },
          {
            label: "Tidak ada bercak putih, hanya batuk/pilek bening ringan",
            scores: { pharyngitis: 0, cold: 3, allergy: 3 },
            bump: 0,
            tag: "Tanpa bercak putih, lendir bening ringan",
          },
        ],
        raguOptions: [
          {
            label: "Nyeri tajam & terasa jelas bengkak saat menelan",
            scores: { pharyngitis: 4, cold: 1, allergy: 0 },
            bump: 1,
            tag: "Nyeri telan tajam (ragu cek cermin)",
            unsure: true,
          },
          {
            label: "Mengganjal/gatal saja, belum cek cermin / ragu warna dahak",
            scores: { pharyngitis: 2, cold: 2, allergy: 1 },
            bump: 1,
            tag: "Tenggorokan mengganjal, amandel belum dicek visual",
            unsure: true,
          },
          {
            label: "Hanya gatal ringan + bersin pagi hari / kena debu",
            scores: { pharyngitis: 0, cold: 1, allergy: 4 },
            bump: 0,
            tag: "Gatal ringan & bersin pemicu debu",
            unsure: true,
          },
        ],
        aid: {
          title: "Mengenali Bercak Putih pada Amandel & Warna Dahak",
          svgKey: "case1_tonsils",
          caption:
            "Amandel adalah dua jaringan lunak di pangkal kiri-kanan tenggorokan. Bercak putih " +
            "(eksudat) tampak seperti titik pucat menempel saat mulut dibuka di depan cermin. " +
            "Jika belum sempat mengecek, pilih opsi yang paling mendekati rasa di tenggorokan agar dokter dapat memeriksa langsung.",
        },
      },
      {
        id: "c1_q3",
        step: 3,
        shortLabel: "Skrining Tanda Bahaya",
        v1Text:
          "Apakah terdapat dispnea, stridor inspirasi, trismus, atau drooling akut?",
        text:
          "Terakhir untuk memastikan keamanan, apakah Anda merasakan sesak napas, bunyi napas nyaring (stridor), atau sama sekali tidak bisa menelan air liur?",
        isAmbiguous: false,
        safetyTip:
          "Tarik napas perlahan. Jika dada terasa lega dan Anda masih bisa menelan air minum biasa, pilih opsi Aman.",
        options: [
          {
            label: "Aman — Tidak ada sesak napas, stridor, maupun sulit telan ludah",
            scores: {},
            bump: 0,
            redFlag: false,
            tag: "Tidak ada tanda bahaya saluran napas",
          },
          {
            label: "Ada tanda bahaya — Sesak napas / stridor / tidak bisa telan ludah",
            scores: { pharyngitis: 4 },
            bump: 2,
            redFlag: true,
            tag: "Tanda bahaya: Sesak napas / stridor / sulit telan ludah",
          },
        ],
      },
    ],
    whatIf: [
      {
        id: "c1_wf_fever",
        label: "Demam naik tinggi > 38,5°C disertai menggigil",
        target: "yellow",
        note:
          "Demam tinggi di atas 38,5°C menandakan peradangan atau infeksi aktif yang memerlukan pemeriksaan dokter di Poli Puskesmas.",
      },
      {
        id: "c1_wf_exudate",
        label: "Tampak bercak putih jelas di amandel & leher bengkak",
        target: "yellow",
        note:
          "Bercak putih pada amandel dan nyeri kelenjar leher meningkatkan dugaan radang tenggorokan bakteri sehingga perlu evaluasi dokter.",
      },
      {
        id: "c1_wf_stridor",
        label: "Muncul sesak napas, bunyi stridor, atau sulit menelan ludah",
        target: "red",
        note:
          "Sesak napas, bunyi napas nyaring (stridor), atau tidak bisa menelan ludah merupakan tanda bahaya sumbatan jalan napas — status otomatis naik ke ZONA MERAH (segera ke IGD).",
      },
    ],
  },

  CASE2: {
    id: "CASE2",
    shortTag: "Keluhan Demam & Bintik Merah",
    title: "Demam Mendadak 3 Hari & Bintik Merah Kulit",
    subtitle: "Demam Dengue / DBD (A90/A91) · Demam Tifoid (A01.0) · Demam Virus (B34.9)",
    icdSummary: "A90/A91 · A01.0 · B34.9",
    targetLevel: "yellow",
    targetAdopt: "clinic",
    uncertaintyFocus: "uji tekan bintik merah (petekie) dan fase kritis hari ke-3",
    story:
      "Bayangkan sejak 3 hari lalu Anda mendadak demam tinggi disertai pegal-pegal dan nyeri " +
      "di belakang mata. Pagi ini muncul beberapa bintik merah kecil di lengan bawah. Anda ragu " +
      "apakah bintik tersebut tanda Demam Berdarah (petekie) atau hanya gigitan nyamuk biasa, " +
      "dan merasa bingung karena demam hari ke-3 terasa sedikit turun tetapi badan justru makin lemas. " +
      "Tidak ada muntah terus-menerus atau perdarahan.",
    facts: [
      "Demam tinggi mendadak 3 hari disertai pegal dan nyeri di belakang mata",
      "Muncul bintik merah kecil di lengan bawah",
      "Ragu membedakan bintik DBD (petekie) dengan gigitan nyamuk biasa",
      "Hari ke-3 demam agak turun tetapi badan tetap terasa lemas",
      "Tidak ada nyeri perut hebat, muntah berulang, mimisan, atau tangan-kaki dingin",
    ],
    diagnoses: [
      {
        key: "dengue",
        name: "Suspek Demam Dengue / DBD",
        icd: "A90/A91",
        desc:
          "Infeksi virus Dengue akut; hari ke-3 hingga ke-5 merupakan fase kritis yang memerlukan " +
          "pemeriksaan darah lengkap (trombosit dan hematokrit) di fasilitas kesehatan.",
      },
      {
        key: "typhoid",
        name: "Demam Tifoid",
        icd: "A01.0",
        desc:
          "Infeksi bakteri Salmonella typhi dengan demam naik bertahap terutama sore hingga malam " +
          "hari disertai keluhan pencernaan.",
      },
      {
        key: "viral",
        name: "Demam Virus Akut Non-Spesifik",
        icd: "B34.9",
        desc:
          "Infeksi virus akut ringan tanpa tanda kebocoran plasma yang umumnya mereda dalam " +
          "3–5 hari dengan istirahat dan cairan yang cukup.",
      },
    ],
    questions: [
      {
        id: "c2_q1",
        step: 1,
        shortLabel: "Pola Demam & Nyeri Kepala",
        v1Text:
          "Apakah pola febris bersifat akut mendadak disertai nyeri retro-orbital dan mialgia/artralgia?",
        text:
          "Apakah demam muncul tinggi mendadak sejak hari pertama disertai nyeri di belakang mata atau pegal otot dan sendi?",
        isAmbiguous: false,
        options: [
          {
            label: "Ya, demam tinggi mendadak + pegal / nyeri belakang mata",
            scores: { dengue: 4, typhoid: 1, viral: 2 },
            bump: 1,
            tag: "Demam tinggi mendadak + nyeri belakang mata/pegal",
          },
          {
            label: "Demam naik pelan sore–malam hari + perut tidak nyaman",
            scores: { dengue: 1, typhoid: 4, viral: 1 },
            bump: 1,
            tag: "Demam bertahap sore–malam + keluhan cerna",
          },
          {
            label: "Demam ringan < 2 hari tanpa bintik merah, masih bugar",
            scores: { dengue: 0, typhoid: 0, viral: 4 },
            bump: 0,
            tag: "Demam ringan awal, kondisi umum baik",
          },
        ],
      },
      {
        id: "c2_q2",
        step: 2,
        shortLabel: "Uji Tekan Bintik Merah & Fase Kritis",
        v1Text:
          "Apakah terdapat manifestasi petekie non-blanching atau pola defervesensi fase kritis hari ke-3?",
        text:
          "Apakah bintik merah di kulit tetap merah jelas saat ditekan gelas bening (petekie), atau demam turun di hari ke-3 tetapi badan makin lemas?",
        isAmbiguous: true,
        hint:
          "Pada Demam Berdarah (DBD), turunnya demam di hari ke-3 atau ke-4 (pola pelana kuda) " +
          "sering menandai awal fase kritis. Uji tekan dengan gelas bening membantu membedakan " +
          "bintik perdarahan kulit (petekie) dari gigitan nyamuk biasa.",
        options: [
          {
            label: "Ya, bintik tetap merah saat ditekan / hari ke-3 makin lemas",
            scores: { dengue: 4, typhoid: 0, viral: 0 },
            bump: 1,
            tag: "Petekie tidak memudar / lemas di hari ke-3",
          },
          {
            label: "Tidak ada bintik merah, demam turun & badan terasa segar",
            scores: { dengue: 0, typhoid: 1, viral: 4 },
            bump: 0,
            tag: "Tanpa petekie, kondisi membaik",
          },
        ],
        raguOptions: [
          {
            label: "Bintik tetap merah jelas saat saya coba tekan",
            scores: { dengue: 4, typhoid: 0, viral: 0 },
            bump: 1,
            tag: "Uji tekan mengarah petekie (tidak memudar)",
            unsure: true,
          },
          {
            label: "Masih ragu uji tekan / demam agak turun tapi badan tetap lemas",
            scores: { dengue: 3, typhoid: 1, viral: 1 },
            bump: 1,
            tag: "Ragu uji tekan petekie & lemas hari ke-3 (perlu cek darah)",
            unsure: true,
          },
          {
            label: "Bintik langsung pudar saat ditekan & badan mulai segar",
            scores: { dengue: 0, typhoid: 1, viral: 4 },
            bump: 0,
            tag: "Ruam memudar saat ditekan",
            unsure: true,
          },
        ],
        aid: {
          title: "Cara Uji Tekan Bintik Merah (Petekie DBD)",
          svgKey: "case2_petechiae",
          caption:
            "Tekan perlahan dasar gelas bening (atau regangkan kulit dengan 2 jari) di atas bintik " +
            "merah. Ruam biasa atau gigitan nyamuk akan memucat saat ditekan, sedangkan petekie DBD " +
            "tetap tampak merah jelas. Bila ragu pada demam hari ke-3, pemeriksaan darah di Puskesmas sangat dianjurkan.",
        },
      },
      {
        id: "c2_q3",
        step: 3,
        shortLabel: "Skrining Tanda Bahaya DBD",
        v1Text:
          "Apakah ditemukan warning signs dengue (nyeri abdomen berat, muntah persisten, perdarahan mukosa, atau perfusi akral dingin)?",
        text:
          "Terakhir untuk memastikan keamanan, apakah ada nyeri perut hebat terus-menerus, muntah berulang (3 kali atau lebih), mimisan/gusi berdarah, atau tangan-kaki terasa dingin lembap?",
        isAmbiguous: false,
        safetyTip:
          "Jika masih bisa minum cairan dengan baik, tidak ada perdarahan spontan, dan ujung tangan-kaki terasa hangat, pilih opsi Aman.",
        options: [
          {
            label: "Aman — Tidak ada muntah terus, perdarahan, maupun tangan-kaki dingin",
            scores: {},
            bump: 0,
            redFlag: false,
            tag: "Tidak ada tanda bahaya syok Dengue",
          },
          {
            label: "Ada tanda bahaya — Nyeri perut hebat / muntah terus / perdarahan / tangan-kaki dingin",
            scores: { dengue: 5 },
            bump: 2,
            redFlag: true,
            tag: "Tanda bahaya DBD: Risiko kebocoran plasma / syok Dengue",
          },
        ],
      },
    ],
    whatIf: [
      {
        id: "c2_wf_petechiae",
        label: "Uji tekan positif: bintik merah tidak memudar saat ditekan",
        target: "yellow",
        note:
          "Bintik merah yang tidak memudar saat ditekan pada demam hari ke-3 merupakan indikasi kuat pemeriksaan darah lengkap (trombosit & hematokrit) di Poli Puskesmas.",
      },
      {
        id: "c2_wf_critical",
        label: "Hari ke-3/4 suhu turun tetapi badan makin lemas & mual",
        target: "yellow",
        note:
          "Penurunan suhu disertai tubuh makin lemas di hari ke-3/4 adalah pola fase kritis pelana kuda DBD — segera lakukan pemeriksaan laboratorium di Puskesmas.",
      },
      {
        id: "c2_wf_shock",
        label: "Muncul mimisan/gusi berdarah, muntah terus, atau tangan-kaki dingin",
        target: "red",
        note:
          "Perdarahan mukosa, muntah berulang, atau tangan-kaki dingin merupakan tanda bahaya kebocoran plasma dan syok Dengue — status otomatis naik ke ZONA MERAH (segera ke IGD).",
      },
    ],
  },
};
