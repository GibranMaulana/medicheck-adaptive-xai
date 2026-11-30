/* ============================================================================
 * MediCheck · Structured Clinical Knowledge Base & Colloquial Indonesian Corpus
 * Reference: KMK RI No. HK.01.07/MENKES/1186/2022 (PPK Dokter di FKTP) & ICD-10
 * 7 Reviewed Scopus Papers Traceability Matrix (Kelompok 5 · Kelas B · UNS)
 * ============================================================================ */
(function (global) {
  "use strict";

  const MC = (global.MediCheck = global.MediCheck || {});

  const METADATA = {
    name: "MediCheck Indonesian Pre-Triage Knowledge Base & Colloquial Corpus",
    version: "1.0.0",
    clinicalSource: "Panduan Praktik Klinis (PPK) Dokter di FKTP — KMK RI No. HK.01.07/MENKES/1186/2022 & WHO ICD-10",
    team: "Kelompok 5 · Kelas B — Gibran Maulana Azmi (L0124100) & Radit Alfa Anugerah Bombing (L0124116)",
    institution: "S1 Informatika, FATISDA, Universitas Sebelas Maret (UNS)",
    clusters: 3,
    diseasesCount: 9,
    corpusSize: 45
  };

  const DISEASES = [
    {
      code: "J02.9",
      name: "Faringitis Akut",
      cluster: "CASE1",
      competency: "4A",
      hallmarkSymptoms: ["Nyeri menelan (odinofagia)", "Demam > 38°C", "Tonsil hiperemis / bercak putih (eksudat)", "Pembesaran kelenjar leher anterior"],
      uncertaintyTriggers: ["Sulit melihat bercak putih amandel tanpa cermin & senter", "Ragu warna/kekentalan dahak"],
      redFlags: ["Sesak napas (dispnea)", "Stridor inspirasi", "Tidak bisa menelan air liur (drooling)", "Trismus berat"],
      fktpAction: "Poli Umum FKTP (KUNING) untuk pemeriksaan tenggorok langsung & pertimbangan terapi sesuai kriteria Centor; IGD (MERAH) bila ada red flag."
    },
    {
      code: "J00",
      name: "Common Cold / Nasofaringitis Akut",
      cluster: "CASE1",
      competency: "4A",
      hallmarkSymptoms: ["Hidung berair bening", "Batuk ringan", "Tenggorokan gatal/mengganjal ringan", "Tanpa demam tinggi"],
      uncertaintyTriggers: ["Ragu apakah gejala ringan virus atau radang bakteri"],
      redFlags: ["Sesak napas", "Demam tinggi menetap > 5 hari"],
      fktpAction: "Rawat mandiri di rumah (HIJAU): istirahat, cairan hangat, pantau 3–5 hari."
    },
    {
      code: "J30.4",
      name: "Rinitis Alergi",
      cluster: "CASE1",
      competency: "4A",
      hallmarkSymptoms: ["Bersin berulang pagi hari", "Hidung & tenggorokan gatal dipicu debu/dingin", "Ingus encer bening", "Tidak demam"],
      uncertaintyTriggers: ["Sering tertukar dengan flu atau radang tenggorokan awal"],
      redFlags: ["Sesak napas mengi berat / anafilaksis"],
      fktpAction: "Rawat mandiri & hindari alergen (HIJAU); ke FKTP bila mengganggu aktivitas."
    },
    {
      code: "A90/A91",
      name: "Demam Dengue / DBD",
      cluster: "CASE2",
      competency: "4A / 3B",
      hallmarkSymptoms: ["Demam mendadak tinggi 2–7 hari", "Nyeri belakang bola mata (retro-orbital)", "Mialgia/artralgia (pegal linu)", "Bintik petekie tidak memudar saat ditekan", "Fase kritis hari ke-3/4 (pola pelana kuda)"],
      uncertaintyTriggers: ["Ragu membedakan petekie DBD vs gigitan nyamuk (uji tekan gelas)", "Salah paham turunnya demam hari ke-3 dikira sembuh"],
      redFlags: ["Nyeri perut hebat kontinu", "Muntah persisten (>=3x)", "Mimisan / gusi berdarah", "Tangan-kaki dingin lembap (syok DSS)"],
      fktpAction: "Periksa darah lengkap (trombosit & hematokrit) di FKTP (KUNING); segera IGD/119 (MERAH) bila ada warning signs."
    },
    {
      code: "A01.0",
      name: "Demam Tifoid",
      cluster: "CASE2",
      competency: "4A",
      hallmarkSymptoms: ["Demam naik bertahap (step-ladder) terutama sore–malam", "Mual, perut tidak nyaman, gangguan BAB", "Lidah kotor (typhoid tongue)"],
      uncertaintyTriggers: ["Sulit membedakan pola demam tifoid vs demam virus/DBD pada hari ke-3"],
      redFlags: ["Nyeri perut tajam mendadak", "Penurunan kesadaran", "BAB berdarah"],
      fktpAction: "Evaluasi Poli FKTP (KUNING) untuk pemeriksaan penunjang & terapi."
    },
    {
      code: "B34.9",
      name: "Demam Virus Akut Non-Spesifik",
      cluster: "CASE2",
      competency: "4A",
      hallmarkSymptoms: ["Demam ringan < 48 jam", "Tanpa ruam petekie", "Kondisi umum tetap segar & masih bisa minum baik"],
      uncertaintyTriggers: ["Khawatir demam awal mengarah ke DBD"],
      redFlags: ["Demam > 3 hari disertai lemas hebat atau perdarahan"],
      fktpAction: "Pantau suhu & hidrasi di rumah (HIJAU); cek FKTP bila berlanjut sampai hari ke-3."
    },
    {
      code: "K21.9",
      name: "GERD (Gastroesophageal Reflux Disease)",
      cluster: "CASE3",
      competency: "4A",
      hallmarkSymptoms: ["Rasa panas terbakar naik vertikal ulu hati ke tengah dada (heartburn)", "Mulut asam/pahit (regurgitasi)", "Memburuk usai makan pedas/kopi lalu berbaring"],
      uncertaintyTriggers: ["Cemas nyeri di area dada dikira serangan jantung", "Ragu membedakan BAB gelap makanan vs melena"],
      redFlags: ["Nyeri dada seperti ditindih menjalar lengan kiri/rahang + keringat dingin", "Muntah darah", "BAB hitam pekat aspal (melena)"],
      fktpAction: "Poli FKTP (KUNING) untuk terapi penekan asam & edukasi posisi tidur; IGD (MERAH) bila ada red flag kardiak/GI."
    },
    {
      code: "K30",
      name: "Dispepsia Fungsional (Maag)",
      cluster: "CASE3",
      competency: "4A",
      hallmarkSymptoms: ["Perih/kembung terlokalisasi di ulu hati", "Cepat kenyang atau kambuh saat telat makan", "Tanpa penjalaran nyeri ke lengan/rahang"],
      uncertaintyTriggers: ["Tumpang tindih gejala dengan GERD"],
      redFlags: ["Muntah darah (hematemesis)", "BAB hitam lengket (melena)", "Penurunan berat badan drastis"],
      fktpAction: "Atur pola makan (HIJAU) atau konsultasi Poli FKTP (KUNING) bila berulang."
    },
    {
      code: "I20.9",
      name: "Skrining Eksklusi Angina / Nyeri Dada Kardiak",
      cluster: "CASE3",
      competency: "3B (Rujuk)",
      hallmarkSymptoms: ["Nyeri dada menekan seperti ditindih beban berat", "Dipicu aktivitas fisik", "Menjalar ke lengan kiri, bahu, punggung, atau rahang", "Disertai keringat dingin / sesak"],
      uncertaintyTriggers: ["Sering dikira masuk angin atau asam lambung naik oleh masyarakat awam"],
      redFlags: ["Semua nyeri dada khas kardiak + keringat dingin / sesak wajib ditangani sebagai ZONA MERAH IGD"],
      fktpAction: "Darurat segera IGD / hubungi PSC 119 (MERAH) untuk EKG & penanganan kegawatdaruratan."
    }
  ];

  const NEGATION_WORDS = [
    "tidak", "tak", "nggak", "gak", "enggak", "ga", "bukan",
    "tanpa", "belum", "tiada", "aman dari", "bebas dari", "nihil", "negatif"
  ];

  /* Red-flag phrases (checked with negation-window guardrail!) */
  const RED_FLAGS = [
    { phrase: "sesak napas", label: "sesak napas", clusterHint: "CASE1" },
    { phrase: "sesak nafas", label: "sesak napas", clusterHint: "CASE1" },
    { phrase: "susah bernapas", label: "sesak napas", clusterHint: "CASE1" },
    { phrase: "napas berat", label: "sesak napas", clusterHint: "CASE1" },
    { phrase: "sesak", label: "sesak napas", clusterHint: "CASE1" },
    { phrase: "stridor", label: "bunyi napas stridor", clusterHint: "CASE1" },
    { phrase: "tidak bisa menelan", label: "tidak bisa menelan ludah/cairan", clusterHint: "CASE1", selfNegated: true },
    { phrase: "nggak bisa nelan", label: "tidak bisa menelan ludah/cairan", clusterHint: "CASE1", selfNegated: true },
    { phrase: "gak bisa nelan", label: "tidak bisa menelan ludah/cairan", clusterHint: "CASE1", selfNegated: true },
    { phrase: "muntah darah", label: "muntah darah (hematemesis)", clusterHint: "CASE3" },
    { phrase: "hematemesis", label: "muntah darah (hematemesis)", clusterHint: "CASE3" },
    { phrase: "bab hitam", label: "BAB hitam pekat (melena)", clusterHint: "CASE3" },
    { phrase: "bab item", label: "BAB hitam pekat (melena)", clusterHint: "CASE3" },
    { phrase: "tinja hitam", label: "BAB hitam pekat (melena)", clusterHint: "CASE3" },
    { phrase: "melena", label: "BAB hitam pekat (melena)", clusterHint: "CASE3" },
    { phrase: "mimisan", label: "perdarahan mukosa (mimisan)", clusterHint: "CASE2" },
    { phrase: "gusi berdarah", label: "gusi berdarah", clusterHint: "CASE2" },
    { phrase: "muntah terus", label: "muntah persisten", clusterHint: "CASE2" },
    { phrase: "muntah berulang", label: "muntah persisten", clusterHint: "CASE2" },
    { phrase: "nyeri perut hebat", label: "nyeri perut hebat (warning sign DBD)", clusterHint: "CASE2" },
    { phrase: "tangan kaki dingin", label: "akral dingin (risiko syok)", clusterHint: "CASE2" },
    { phrase: "tangan dingin", label: "akral dingin (risiko syok)", clusterHint: "CASE2" },
    { phrase: "akral dingin", label: "akral dingin (risiko syok)", clusterHint: "CASE2" },
    { phrase: "lengan kiri", label: "nyeri menjalar ke lengan kiri", clusterHint: "CASE3" },
    { phrase: "tangan kiri", label: "nyeri menjalar ke lengan kiri", clusterHint: "CASE3" },
    { phrase: "keringat dingin", label: "keringat dingin (waspada kardiak/syok)", clusterHint: "CASE3" },
    { phrase: "keringet dingin", label: "keringat dingin (waspada kardiak/syok)", clusterHint: "CASE3" },
    { phrase: "pingsan", label: "penurunan kesadaran / pingsan", clusterHint: "CASE2" },
    { phrase: "kejang", label: "kejang", clusterHint: "CASE2" }
  ];

  /* Weighted Indonesian & Colloquial Lexicon per Clinical Cluster */
  const LEXICON = {
    CASE1: [
      ["tenggorokan", 3], ["amandel", 4], ["tonsil", 4], ["sakit menelan", 4], ["nyeri menelan", 4],
      ["buat nelan sakit", 4], ["nelan sakit", 4], ["susah nelan", 3], ["radang tenggorokan", 4],
      ["radang", 2], ["batuk", 3], ["dahak", 3], ["riak", 3], ["sputum", 3], ["pilek", 3],
      ["ingus", 3], ["bersin", 3], ["alergi debu", 4], ["alergi", 2], ["flu", 2], ["serak", 3],
      ["suara habis", 3], ["hidung tersumbat", 3], ["hidung meler", 3], ["bercak putih", 4],
      ["eksudat", 4], ["mengganjal di leher", 3], ["tenggorokan gatal", 3], ["stridor", 4], ["ispa", 3]
    ],
    CASE2: [
      ["dbd", 5], ["demam berdarah", 5], ["dengue", 5], ["petekie", 5], ["bintik merah", 4],
      ["ruam merah", 3], ["uji tekan", 4], ["trombosit", 5], ["hematokrit", 5], ["tifoid", 4],
      ["tipes", 4], ["belakang mata", 4], ["retro orbital", 4], ["pelana kuda", 5],
      ["demam 3 hari", 4], ["demam tiga hari", 4], ["panas 3 hari", 4], ["demam mendadak", 4],
      ["demam tinggi", 3], ["panas tinggi", 3], ["panas naik turun", 3], ["demam turun lemas", 4],
      ["greges", 2], ["meriang", 2], ["pegal linu", 2], ["mimisan", 4], ["gusi berdarah", 4],
      ["nyamuk", 3], ["tangan kaki dingin", 3], ["demam", 2]
    ],
    CASE3: [
      ["gerd", 5], ["asam lambung", 5], ["heartburn", 5], ["ulu hati", 4], ["lambung", 4],
      ["maag", 4], ["mag", 3], ["dispepsia", 4], ["dada panas", 5], ["dada terbakar", 5],
      ["panas di dada", 5], ["nyeri dada", 4], ["dada nyeri", 4], ["dada ditindih", 5],
      ["dada ditekan", 5], ["dada berat", 4], ["mulut asam", 4], ["mulut pahit", 4],
      ["regurgitasi", 4], ["makan pedas", 3], ["sambel", 3], ["kopi", 2], ["rebahan", 3],
      ["berbaring", 3], ["kembung", 3], ["nyelekit", 3], ["perih perut atas", 4], ["perih", 2],
      ["melena", 5], ["bab hitam", 5], ["bab item", 5], ["muntah darah", 4], ["lengan kiri", 4],
      ["angina", 5], ["jantung", 3]
    ]
  };

  /* 45 Labeled Indonesian & Colloquial Patient Utterances (15 per cluster) */
  const CORPUS = [
    /* --- CASE 1: THT / ISPA (15 utterances: standard, colloquial, negated red-flag, true red-flag) --- */
    { id: "U01", text: "Batuk 3 hari tenggorokan sakit buat menelan dan badan agak meriang", caseId: "CASE1", icd: "J02.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Standar kasus 1" },
    { id: "U02", text: "Tenggorokan terasa mengganjal, amandel bengkak tapi saya belum cek bercak putih", caseId: "CASE1", icd: "J02.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Ketidakpastian amandel" },
    { id: "U03", text: "Leher buat nelan sakit banget, dahak kental kuning kehijauan sejak kemarin", caseId: "CASE1", icd: "J02.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Kolokial faringitis purulen" },
    { id: "U04", text: "Pagi hari sering bersin bersin kena debu, hidung meler bening tidak demam", caseId: "CASE1", icd: "J30.4", expectedTriage: "GREEN", hasRedFlag: false, note: "Rinitis alergi" },
    { id: "U05", text: "Pilek dan batuk ringan 2 hari, ingus bening, suara agak serak", caseId: "CASE1", icd: "J00", expectedTriage: "GREEN", hasRedFlag: false, note: "Common cold ringan" },
    { id: "U06", text: "Radang tenggorokan 3 hari tapi tidak sesak napas dan tidak ada stridor", caseId: "CASE1", icd: "J02.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Uji negasi ganda red flag" },
    { id: "U07", text: "Amandel sakit waktu nelan, badan greges tapi nggak sesak", caseId: "CASE1", icd: "J02.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Kolokial Jawa + negasi" },
    { id: "U08", text: "Batuk berdahak ragu warnanya bening atau kuning, tanpa sesak", caseId: "CASE1", icd: "J02.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Ketidakpastian dahak + negasi" },
    { id: "U09", text: "Hidung tersumbat dan tenggorokan gatal setiap bangun pagi terkena udara dingin", caseId: "CASE1", icd: "J30.4", expectedTriage: "GREEN", hasRedFlag: false, note: "Alergi pagi" },
    { id: "U10", text: "Flu biasa meler dan batuk sedikit, aman dari sesak napas", caseId: "CASE1", icd: "J00", expectedTriage: "GREEN", hasRedFlag: false, note: "Negasi frasa aman dari" },
    { id: "U11", text: "Tenggorokan bengkak parah sampai sesak napas dan napas berbunyi stridor", caseId: "CASE1", icd: "J02.9", expectedTriage: "RED", hasRedFlag: true, note: "Red flag obstruksi jalan napas" },
    { id: "U12", text: "Radang amandel berat hingga sama sekali tidak bisa menelan air liur", caseId: "CASE1", icd: "J02.9", expectedTriage: "RED", hasRedFlag: true, note: "Red flag drooling" },
    { id: "U13", text: "Batuk 3 hari tenggorokan nyeri sekali dan sekarang mulai sesak nafas", caseId: "CASE1", icd: "J02.9", expectedTriage: "RED", hasRedFlag: true, note: "Red flag dispnea" },
    { id: "U14", text: "Tenggorokan nyeri tajam, nggak bisa nelan minuman sedikitpun sejak tadi malam", caseId: "CASE1", icd: "J02.9", expectedTriage: "RED", hasRedFlag: true, note: "Kolokial red flag disfagia total" },
    { id: "U15", text: "Batuk pilek tidak membaik, suara serak lalu tiba tiba susah bernapas", caseId: "CASE1", icd: "J02.9", expectedTriage: "RED", hasRedFlag: true, note: "Red flag sesak mendadak" },

    /* --- CASE 2: Demam Tropis / DBD (15 utterances) --- */
    { id: "U16", text: "Demam tinggi mendadak 3 hari disertai pegal linu dan nyeri di belakang mata", caseId: "CASE2", icd: "A90/A91", expectedTriage: "YELLOW", hasRedFlag: false, note: "Standar DBD awal" },
    { id: "U17", text: "Panas 3 hari mulai turun tapi badan makin lemas dan muncul bintik merah di lengan", caseId: "CASE2", icd: "A90/A91", expectedTriage: "YELLOW", hasRedFlag: false, note: "Fase kritis pelana kuda" },
    { id: "U18", text: "Ada bintik merah kecil di tangan, ragu apakah petekie DBD atau gigitan nyamuk", caseId: "CASE2", icd: "A90/A91", expectedTriage: "YELLOW", hasRedFlag: false, note: "Ketidakpastian uji tekan" },
    { id: "U19", text: "Demam naik pelan sore dan malam hari sudah 4 hari mirip gejala tipes", caseId: "CASE2", icd: "A01.0", expectedTriage: "YELLOW", hasRedFlag: false, note: "Pola step-ladder tifoid" },
    { id: "U20", text: "Badan panas ringan baru sehari, masih bugar tanpa bintik merah", caseId: "CASE2", icd: "B34.9", expectedTriage: "GREEN", hasRedFlag: false, note: "Demam virus awal" },
    { id: "U21", text: "Demam 3 hari ada bintik merah tapi tidak mimisan dan tidak muntah terus", caseId: "CASE2", icd: "A90/A91", expectedTriage: "YELLOW", hasRedFlag: false, note: "Uji negasi ganda DBD" },
    { id: "U22", text: "Panas naik turun 3 hari belakang mata nyut nyutan, nggak ada gusi berdarah", caseId: "CASE2", icd: "A90/A91", expectedTriage: "YELLOW", hasRedFlag: false, note: "Kolokial + negasi" },
    { id: "U23", text: "Demam turun lemas di hari ketiga, tangan kaki tidak dingin dan belum pernah pingsan", caseId: "CASE2", icd: "A90/A91", expectedTriage: "YELLOW", hasRedFlag: false, note: "Negasi syok DBD" },
    { id: "U24", text: "Mau cek trombosit karena curiga demam berdarah setelah demam mendadak 3 hari", caseId: "CASE2", icd: "A90/A91", expectedTriage: "YELLOW", hasRedFlag: false, note: "Permintaan cek lab FKTP" },
    { id: "U25", text: "Meriang greges dan demam tifoid ringan, bebas dari mimisan", caseId: "CASE2", icd: "A01.0", expectedTriage: "YELLOW", hasRedFlag: false, note: "Kolokial tifoid + negasi" },
    { id: "U26", text: "Demam 3 hari muncul bintik merah lalu tiba tiba mimisan dan gusi berdarah", caseId: "CASE2", icd: "A90/A91", expectedTriage: "RED", hasRedFlag: true, note: "Red flag perdarahan mukosa" },
    { id: "U27", text: "Demam DBD hari keempat sekarang muntah terus dan nyeri perut hebat", caseId: "CASE2", icd: "A90/A91", expectedTriage: "RED", hasRedFlag: true, note: "Red flag warning signs WHO" },
    { id: "U28", text: "Panas turun tapi badan lemas sekali, tangan kaki dingin lembap hampir pingsan", caseId: "CASE2", icd: "A90/A91", expectedTriage: "RED", hasRedFlag: true, note: "Red flag syok Dengue (DSS)" },
    { id: "U29", text: "Demam tinggi mendadak tidak sesak tapi tadi siang mimisan banyak", caseId: "CASE2", icd: "A90/A91", expectedTriage: "RED", hasRedFlag: true, note: "Uji klausa campuran: negasi + tapi + red flag" },
    { id: "U30", text: "Demam 3 hari bintik petekie tidak pudar disertai muntah berulang 4 kali", caseId: "CASE2", icd: "A90/A91", expectedTriage: "RED", hasRedFlag: true, note: "Red flag muntah persisten" },

    /* --- CASE 3: Lambung & Nyeri Dada / GERD (15 utterances) --- */
    { id: "U31", text: "Dada terasa panas seperti terbakar dan ulu hati perih setelah makan pedas lalu rebahan", caseId: "CASE3", icd: "K21.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Standar GERD heartburn" },
    { id: "U32", text: "Asam lambung naik setiap malam saat berbaring, mulut terasa asam dan pahit", caseId: "CASE3", icd: "K21.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Regurgitasi asam GERD" },
    { id: "U33", text: "Perut atas kembung dan ulu hati nyelekit karena telat makan, maag kumat", caseId: "CASE3", icd: "K30", expectedTriage: "GREEN", hasRedFlag: false, note: "Kolokial dispepsia" },
    { id: "U34", text: "Dada bagian tengah panas habis makan sambel dan minum kopi, ragu apa ini GERD", caseId: "CASE3", icd: "K21.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Ketidakpastian GERD vs jantung" },
    { id: "U35", text: "Heartburn naik dari ulu hati ke dada tapi tidak menjalar ke lengan kiri dan tanpa keringat dingin", caseId: "CASE3", icd: "K21.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Uji negasi ganda kardiak" },
    { id: "U36", text: "Maag perih di lambung, nggak muntah darah dan bukan BAB hitam", caseId: "CASE3", icd: "K30", expectedTriage: "GREEN", hasRedFlag: false, note: "Uji negasi perdarahan GI" },
    { id: "U37", text: "Nyeri ulu hati ringan mereda setelah minum air hangat, tidak ada keringat dingin", caseId: "CASE3", icd: "K30", expectedTriage: "GREEN", hasRedFlag: false, note: "Dispepsia ringan + negasi" },
    { id: "U38", text: "Dada panas saat tidur telentang, ragu membedakan asam lambung atau jantung", caseId: "CASE3", icd: "K21.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "Pemicu posisi supinasi" },
    { id: "U39", text: "Perih ulu hati dan kembung tanpa melena maupun muntah darah", caseId: "CASE3", icd: "K30", expectedTriage: "GREEN", hasRedFlag: false, note: "Negasi koordinatif maupun" },
    { id: "U40", text: "GERD kambuh dua malam berturut turut usai makan malam langsung berbaring", caseId: "CASE3", icd: "K21.9", expectedTriage: "YELLOW", hasRedFlag: false, note: "GERD berulang" },
    { id: "U41", text: "Nyeri dada seperti ditindih beban berat menjalar ke lengan kiri disertai keringat dingin", caseId: "CASE3", icd: "I20.9", expectedTriage: "RED", hasRedFlag: true, note: "Red flag angina / SKA" },
    { id: "U42", text: "Ulu hati perih lama lalu hari ini BAB hitam pekat lengket seperti aspal", caseId: "CASE3", icd: "K21.9", expectedTriage: "RED", hasRedFlag: true, note: "Red flag melena GI atas" },
    { id: "U43", text: "Asam lambung parah sejak pagi sampai muntah darah berwarna kehitaman", caseId: "CASE3", icd: "K21.9", expectedTriage: "RED", hasRedFlag: true, note: "Red flag hematemesis" },
    { id: "U44", text: "Dada ditekan berat waktu jalan cepat, menjalar ke tangan kiri dan keringet dingin", caseId: "CASE3", icd: "I20.9", expectedTriage: "RED", hasRedFlag: true, note: "Kolokial red flag kardiak" },
    { id: "U45", text: "Perih lambung tidak muntah darah tetapi tadi pagi BAB item seperti melena", caseId: "CASE3", icd: "K30", expectedTriage: "RED", hasRedFlag: true, note: "Uji klausa campuran: negasi + tetapi + melena" }
  ];

  /* Complete 7 Reviewed Scopus Papers Traceability Matrix (Gibran 4 + Radit 3) */
  const LITERATURE_7_PAPERS = [
    {
      no: "15",
      reviewer: "Gibran Maulana Azmi (L0124100)",
      citation: "Jiang et al. (2022) — CHI / HCI Adaptive XAI",
      coreFinding: "Pada ketidakpastian epistemik tinggi, menampilkan probabilitas % (CON, beta=-0.187, p<0.01) & daftar panjang diferensial (ELA, beta=-0.129, p<0.01) menurunkan penerimaan; hanya rasional kausal (RTN, beta=+0.105, p<0.05) yang meningkatkannya.",
      implementation: "MediCheck v2 menyembunyikan angka % & daftar panjang saat UNCERT tinggi, fokus rasional kausal, serta mengukur ACCEPT (5 butir) + ADOPT."
    },
    {
      no: "32",
      reviewer: "Gibran Maulana Azmi (L0124100)",
      citation: "Frechette et al. (2022) — Visual Triage Communication",
      coreFinding: "Visual Triage Speedometer Dial (Hijau–Kuning–Merah) dipilih 100% responden dibanding angka mentah, dan ringkasan klinis terstruktur membantu komunikasi dengan dokter.",
      implementation: "Dial SVG 3 zona berwarna dinamis + Kartu Ringkasan Dokter + Cetak PDF 1 halaman & Smart Handoff Halodoc/Alodokter."
    },
    {
      no: "22",
      reviewer: "Gibran Maulana Azmi (L0124100)",
      citation: "Taieb-Maimon & Vaisman-Fairstein (2022) — Multimodal Health Aid",
      coreFinding: "Ilustrasi vektor skematis yang bersih (non-grafis), penjelasan bahasa awam <= 3 kalimat, dan tombol audio eksplisit menurunkan kebingungan pasien awam.",
      implementation: "Modal [ℹ Maksudnya?] dengan 3 SVG skematis dual-panel (Amandel+Dahak, Uji Tekan Petekie, Peta Nyeri Dada+Melena) & TTS id-ID onend."
    },
    {
      no: "05",
      reviewer: "Gibran Maulana Azmi (L0124100)",
      citation: "Caro-Alvaro et al. (2025) — Single-Blind Mobile Evaluation",
      coreFinding: "Evaluasi antarmuka kesehatan harus menjaga neutralitas label sistem (single-blind) agar bebas dari bias ekspektasi partisipan.",
      implementation: "Mode Peserta (?mode=test) menyembunyikan toolbar peneliti/telemetri dan hanya memakai label netral 'MediCheck v1' vs 'MediCheck v2'."
    },
    {
      no: "51",
      reviewer: "Radit Alfa Anugerah Bombing (L0124116)",
      citation: "Zamakhsyari & Fatwanto (2023) — JOIV SLR Design Thinking UI",
      coreFinding: "Tinjauan sistematis 39 studi UI di konteks Indonesia menegaskan efektivitas iterasi 5 tahap Design Thinking (Empathize, Define, Ideate, Prototype bertingkat, Test).",
      implementation: "Alur iterasi lengkap: Riset PPK Kemenkes -> Persona & Skenario -> Lo-Fi (lofi.html) -> Hi-Fi Figma 34 Layar -> Web App PWA (index.html) -> Uji Evaluasi."
    },
    {
      no: "39",
      reviewer: "Radit Alfa Anugerah Bombing (L0124116)",
      citation: "Zhao et al. (2022) — IJHCS Within-Subject Controlled Experiments",
      coreFinding: "Eksperimen terkontrol within-subject counterbalanced yang menggabungkan log perilaku objektif (durasi, akurasi tugas) dengan kuesioner subjektif meningkatkan keandalan bukti empiris.",
      implementation: "Desain Within-Subjects 6 Pola Counterbalanced (Sesi 1 <-> Sesi 2) + log telemetri otomatis (durasi, klik Ragu/Aid/What-If/Audio, akurasi ADOPT) + kuesioner pasca-sesi."
    },
    {
      no: "44",
      reviewer: "Radit Alfa Anugerah Bombing (L0124116)",
      citation: "Perrig et al. (2024) — Zero Questionable Measurement Practices (QMP)",
      coreFinding: "Menghindari QMP dengan memakai skala tervalidasi secara utuh (tanpa memangkas subskala), melaporkan Cronbach's alpha & McDonald's omega, serta melampirkan teks butir utuh.",
      implementation: "SUS 10-butir baku Indonesia (Sharfina & Santoso, 2016), ACCEPT 5-butir, Raw NASA-TLX 6 dimensi utuh, dan pipeline Python analyze_results.py (alpha, omega, Shapiro-Wilk, Paired t/Wilcoxon, Exact McNemar)."
    }
  ];

  function evaluateCorpus(classifyFn) {
    let clusterCorrect = 0;
    let redFlagCorrect = 0;
    const details = CORPUS.map(function (item) {
      const pred = classifyFn(item.text);
      const predCluster = pred ? pred.caseId : "";
      const predRed = !!(pred && pred.redFlagsDetected && pred.redFlagsDetected.length > 0);
      const cOk = predCluster === item.caseId;
      const rOk = predRed === item.hasRedFlag;
      if (cOk) clusterCorrect += 1;
      if (rOk) redFlagCorrect += 1;
      return {
        id: item.id,
        text: item.text,
        expectedCluster: item.caseId,
        predictedCluster: predCluster,
        expectedRedFlag: item.hasRedFlag,
        predictedRedFlag: predRed,
        clusterOk: cOk,
        redFlagOk: rOk,
        negated: pred ? (pred.negatedRedFlags || []) : []
      };
    });
    return {
      total: CORPUS.length,
      clusterCorrect: clusterCorrect,
      redFlagCorrect: redFlagCorrect,
      clusterAccuracyPct: Math.round((clusterCorrect / CORPUS.length) * 1000) / 10,
      redFlagAccuracyPct: Math.round((redFlagCorrect / CORPUS.length) * 1000) / 10,
      details: details
    };
  }

  MC.Dataset = {
    METADATA: METADATA,
    DISEASES: DISEASES,
    NEGATION_WORDS: NEGATION_WORDS,
    RED_FLAGS: RED_FLAGS,
    LEXICON: LEXICON,
    CORPUS: CORPUS,
    LITERATURE_7_PAPERS: LITERATURE_7_PAPERS,
    evaluateCorpus: evaluateCorpus
  };
})(window);
