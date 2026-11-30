/**
 * Validated Indonesian self-report survey instruments.
 * All scores come strictly from real participant answers (zero auto-synthesized defaults).
 */

export const ADOPT_OPTIONS = [
  {
    value: "self_care",
    label: "Rawat mandiri di rumah",
    description: "Istirahat cukup, penuhi cairan, dan pantau perkembangan gejala di rumah.",
  },
  {
    value: "clinic",
    label: "Periksa ke Poli Puskesmas / Dokter dalam 1–2 hari",
    description: "Jadwalkan pemeriksaan langsung ke dokter atau Puskesmas untuk evaluasi lebih lanjut.",
  },
  {
    value: "er",
    label: "Segera ke IGD / Faskes darurat",
    description: "Cari penanganan gawat darurat segera di IGD terdekat atau hubungi 119.",
  },
];

export const EPISTEMIC_CLARITY_ITEM = {
  id: "epistemic_rating",
  prompt: "Seberapa jelas penjelasan asisten ini saat ada gejala yang belum dapat Anda pastikan sendiri?",
  lowLabel: "Sangat Tidak Jelas",
  highLabel: "Sangat Jelas",
  min: 1,
  max: 5,
};

export const LIKERT_5_LABELS = [
  { value: 1, short: "1", label: "Sangat Tidak Setuju" },
  { value: 2, short: "2", label: "Tidak Setuju" },
  { value: 3, short: "3", label: "Netral" },
  { value: 4, short: "4", label: "Setuju" },
  { value: 5, short: "5", label: "Sangat Setuju" },
];

export const ACCEPT_ITEMS = [
  {
    id: "accept_1",
    num: 1,
    text: "Penjelasan hasil yang diberikan asisten ini masuk akal bagi saya.",
  },
  {
    id: "accept_2",
    num: 2,
    text: "Saya merasa alasan di balik saran asisten ini transparan dan mudah dipahami.",
  },
  {
    id: "accept_3",
    num: 3,
    text: "Saya memercayai rekomendasi tindak lanjut yang diberikan oleh asisten ini.",
  },
  {
    id: "accept_4",
    num: 4,
    text: "Penjelasan yang disajikan membantu saya memahami kondisi gejala saya dengan lebih tenang.",
  },
  {
    id: "accept_5",
    num: 5,
    text: "Saya bersedia mempertimbangkan saran asisten ini sebagai persiapan sebelum ke dokter.",
  },
];

export const SUS_ITEMS = [
  {
    id: "sus_1",
    num: 1,
    reversed: false,
    text: "Saya berpikir akan menggunakan sistem ini lagi.",
  },
  {
    id: "sus_2",
    num: 2,
    reversed: true,
    text: "Saya merasa sistem ini rumit untuk digunakan.",
  },
  {
    id: "sus_3",
    num: 3,
    reversed: false,
    text: "Saya merasa sistem ini mudah digunakan.",
  },
  {
    id: "sus_4",
    num: 4,
    reversed: true,
    text: "Saya membutuhkan bantuan dari orang lain atau teknisi dalam menggunakan sistem ini.",
  },
  {
    id: "sus_5",
    num: 5,
    reversed: false,
    text: "Saya merasa fitur-fitur sistem ini berjalan dengan semestinya.",
  },
  {
    id: "sus_6",
    num: 6,
    reversed: true,
    text: "Saya merasa ada banyak hal yang tidak konsisten (tidak serasi) pada sistem ini.",
  },
  {
    id: "sus_7",
    num: 7,
    reversed: false,
    text: "Saya merasa orang lain akan memahami cara menggunakan sistem ini dengan cepat.",
  },
  {
    id: "sus_8",
    num: 8,
    reversed: true,
    text: "Saya merasa sistem ini membingungkan.",
  },
  {
    id: "sus_9",
    num: 9,
    reversed: false,
    text: "Saya merasa tidak ada hambatan dalam menggunakan sistem ini.",
  },
  {
    id: "sus_10",
    num: 10,
    reversed: true,
    text: "Saya perlu membiasakan diri terlebih dahulu sebelum menggunakan sistem ini.",
  },
];

export const ATTENTION_CHECK = {
  id: "attention_check",
  text: "Untuk memastikan Anda membaca dengan teliti, silakan pilih angka 4.",
  expectedValue: 4,
  min: 1,
  max: 5,
};

export const TLX_ITEMS = [
  {
    id: "tlx_mental",
    label: "Beban Berpikir",
    description:
      "Seberapa besar konsentrasi dan pemikiran yang dibutuhkan untuk memahami pertanyaan dan hasil?",
    lowLabel: "Sangat Ringan",
    highLabel: "Sangat Berat",
    min: 1,
    max: 10,
  },
  {
    id: "tlx_physical",
    label: "Usaha Fisik",
    description:
      "Seberapa besar usaha fisik (menggulir atau mengetuk layar) yang dibutuhkan selama pemeriksaan?",
    lowLabel: "Sangat Ringan",
    highLabel: "Sangat Berat",
    min: 1,
    max: 10,
  },
  {
    id: "tlx_temporal",
    label: "Tekanan Waktu",
    description:
      "Seberapa terburu-buru atau tertekan waktu yang Anda rasakan saat menggunakan asisten ini?",
    lowLabel: "Sangat Santai",
    highLabel: "Sangat Terburu-buru",
    min: 1,
    max: 10,
  },
  {
    id: "tlx_performance",
    label: "Ketidakpuasan Hasil",
    description:
      "Seberapa kurang puas atau kurang berhasil perasaan Anda dalam menyelesaikan pemeriksaan gejala ini?",
    lowLabel: "Sangat Berhasil",
    highLabel: "Sangat Tidak Puas",
    min: 1,
    max: 10,
  },
  {
    id: "tlx_effort",
    label: "Tingkat Usaha",
    description:
      "Seberapa keras Anda harus berusaha memahami istilah medis dan alasan saran asisten ini?",
    lowLabel: "Sangat Mudah",
    highLabel: "Sangat Sulit",
    min: 1,
    max: 10,
  },
  {
    id: "tlx_frustration",
    label: "Tingkat Frustrasi",
    description:
      "Seberapa bingung, cemas, atau frustrasi Anda selama menggunakan asisten ini?",
    lowLabel: "Sangat Tenang",
    highLabel: "Sangat Frustrasi",
    min: 1,
    max: 10,
  },
];

export const FINAL_PREFERENCE_OPTIONS = [
  { value: "bot_a", label: "Asisten Medis A" },
  { value: "bot_b", label: "Asisten Medis B" },
  { value: "same", label: "Sama saja" },
];

export const FEATURE_UTILITY_ITEMS = [
  {
    id: "adaptive_ragu",
    label: "Opsi 'Saya ragu' & penjelasan alasan",
    description: "Bantuan bertahap saat ada ciri gejala yang belum bisa dipastikan sendiri.",
    min: 1,
    max: 5,
  },
  {
    id: "triage_dial",
    label: "Indikator visual tingkat urgensi",
    description: "Tampilan jarum dan warna Hijau, Kuning, atau Merah pada hasil akhir.",
    min: 1,
    max: 5,
  },
  {
    id: "what_if",
    label: "Simulasi 'Bagaimana Jika'",
    description: "Tombol percobaan untuk melihat kapan kondisi berubah menjadi lebih serius.",
    min: 1,
    max: 5,
  },
  {
    id: "schematic_aid",
    label: "Ilustrasi panduan visual gejala",
    description: "Gambar skematis sederhana untuk membantu mengenali ciri gejala.",
    min: 1,
    max: 5,
  },
];

export const DEMOGRAPHIC_OPTIONS = {
  occupations: [
    "Mahasiswa / Pelajar",
    "Karyawan Swasta",
    "PNS / BUMN",
    "Wiraswasta / Freelance",
    "Ibu Rumah Tangga",
    "Lainnya",
  ],
  appExp: [
    "Belum pernah menggunakan aplikasi cek gejala / konsultasi dokter",
    "Pernah sesekali (1–3 kali)",
    "Cukup sering (lebih dari 3 kali)",
  ],
};
