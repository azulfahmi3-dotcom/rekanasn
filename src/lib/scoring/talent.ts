import type { CompetitivenessLevel } from "@prisma/client";

export interface TalentQuestion {
  id: string;
  section: "Gaya Kerja" | "Prioritas Karier" | "Preferensi Persaingan";
  prompt: string;
  options: Array<{
    value: string;
    label: string;
    workStyleTags?: string[];
    careerPriorityTags?: string[];
    preferredCompetitiveness?: CompetitivenessLevel[];
  }>;
}

/**
 * 10 pertanyaan kuesioner terukur (+ bidang jurusan + filter eksplisit tanpa unit vertikal = 12 input).
 */
export const TALENT_QUESTIONS: readonly TalentQuestion[] = [
  {
    id: "q1",
    section: "Gaya Kerja",
    prompt: "Aktivitas kerja harian mana yang paling membuatmu betah dan fokus?",
    options: [
      {
        value: "analitis_data",
        label: "Mengolah data, menyusun proyeksi, dan memecahkan masalah kuantitatif",
        workStyleTags: ["analitis", "data_keuangan", "riset"],
      },
      {
        value: "kebijakan_regulasi",
        label: "Menelaah peraturan, menyusun naskah kebijakan, dan dokumen hukum",
        workStyleTags: ["kebijakan", "regulasi", "editorial"],
      },
      {
        value: "pelayanan_langsung",
        label: "Berinteraksi langsung melayani warga dan menyelesaikan kendala di lapangan",
        workStyleTags: ["pelayanan", "lapangan", "operasional"],
      },
      {
        value: "edukasi_kolaborasi",
        label: "Mengajar, memfasilitasi pelatihan, atau berkolaborasi lintas komunitas",
        workStyleTags: ["edukasi", "kolaboratif", "riset"],
      },
    ],
  },
  {
    id: "q2",
    section: "Gaya Kerja",
    prompt: "Lingkungan kerja seperti apa yang paling cocok dengan ritmemu?",
    options: [
      {
        value: "terstruktur_ketat",
        label: "Sangat terstruktur, berbasis SOP ketat, dan target KPI terukur",
        workStyleTags: ["terstruktur", "regulasi", "administrasi_strategis"],
      },
      {
        value: "riset_akademis",
        label: "Bernuansa riset, diskusi konsep, dan perencanaan jangka panjang",
        workStyleTags: ["riset", "kebijakan", "analitis"],
      },
      {
        value: "dinamis_lapangan",
        label: "Dinamis, sering turun ke lapangan, tidak hanya duduk di belakang meja",
        workStyleTags: ["lapangan", "operasional", "pelayanan"],
      },
      {
        value: "digital_modern",
        label: "Fokus pada modernisasi sistem, digitalisasi layanan, dan tata kelola baru",
        workStyleTags: ["transformasi_digital", "kolaboratif", "analitis"],
      },
    ],
  },
  {
    id: "q3",
    section: "Gaya Kerja",
    prompt: "Ketika menghadapi masalah kompleks di tim, peran alami apa yang biasanya kamu ambil?",
    options: [
      {
        value: "bedah_angka",
        label: "Mencari akar masalah dari data historis dan angka statistik",
        workStyleTags: ["analitis", "data_keuangan"],
      },
      {
        value: "cek_aturan",
        label: "Memastikan solusi tidak menabrak regulasi dan tata kelola",
        workStyleTags: ["regulasi", "administrasi_strategis", "terstruktur"],
      },
      {
        value: "jembatan_orang",
        label: "Menghubungkan pihak terkait agar komunikasi dan eksekusi lancar",
        workStyleTags: ["kolaboratif", "pelayanan", "edukasi"],
      },
      {
        value: "eksekusi_cepat",
        label: "Langsung turun mengeksekusi tindakan teknis di lapangan",
        workStyleTags: ["lapangan", "operasional"],
      },
    ],
  },
  {
    id: "q4",
    section: "Gaya Kerja",
    prompt: "Output pekerjaan mana yang memberimu rasa puas paling besar?",
    options: [
      {
        value: "dokumen_strategis",
        label: "Rekomendasi kebijakan nasional yang menjadi rujukan banyak instansi",
        workStyleTags: ["kebijakan", "riset", "editorial"],
      },
      {
        value: "layanan_warga",
        label: "Melihat warga terbantu langsung oleh layanan yang cepat dan adil",
        workStyleTags: ["pelayanan", "lapangan"],
      },
      {
        value: "sistem_rapi",
        label: "Sistem keuangan, data, atau administrasi yang rapi tanpa cacat audit",
        workStyleTags: ["data_keuangan", "terstruktur", "transformasi_digital"],
      },
      {
        value: "pengembangan_sdm",
        label: "Meningkatnya kapasitas rekan kerja atau masyarakat melalui edukasi",
        workStyleTags: ["edukasi", "kolaboratif"],
      },
    ],
  },
  {
    id: "q5",
    section: "Gaya Kerja",
    prompt: "Seberapa nyaman kamu bekerja dengan penulisan naskah dinas, kajian, atau laporan panjang?",
    options: [
      {
        value: "sangat_nyaman",
        label: "Sangat nyaman — justru itu kekuatan utamaku",
        workStyleTags: ["kebijakan", "editorial", "riset", "regulasi"],
      },
      {
        value: "cukup_nyaman",
        label: "Cukup nyaman bila terstruktur dan berbasis data",
        workStyleTags: ["analitis", "terstruktur", "administrasi_strategis"],
      },
      {
        value: "lebih_suka_aksi",
        label: "Lebih suka pekerjaan operasional, survei, atau pelayanan langsung",
        workStyleTags: ["lapangan", "operasional", "pelayanan"],
      },
    ],
  },
  {
    id: "q6",
    section: "Prioritas Karier",
    prompt: "Apa prioritas nomor satu kamu dalam memilih instansi CPNS?",
    options: [
      {
        value: "tukin_prestise",
        label: "Tunjangan kinerja kompetitif dan sistem merit yang mapan",
        careerPriorityTags: ["tukin_tinggi", "jenjang_karier"],
      },
      {
        value: "lokasi_stabil",
        label: "Stabilitas lokasi kerja tanpa berpindah-pindah provinsi",
        careerPriorityTags: ["stabilitas_lokasi", "work_life_balance"],
      },
      {
        value: "beasiswa_tumbuh",
        label: "Peluang beasiswa S2/S3 dan jejaring kebijakan nasional",
        careerPriorityTags: ["beasiswa", "dampak_kebijakan"],
      },
      {
        value: "formasi_besar",
        label: "Peluang kelulusan realistis dengan kuota formasi besar dan dampak sosial",
        careerPriorityTags: ["peluang_formasi_besar", "dampak_sosial"],
      },
    ],
  },
  {
    id: "q7",
    section: "Prioritas Karier",
    prompt: "Bagaimana pandanganmu tentang kesempatan melanjutkan studi S2/S3 (tugas belajar)?",
    options: [
      {
        value: "wajib_ada",
        label: "Sangat penting — saya menargetkan lanjut studi dalam 3–5 tahun ke depan",
        careerPriorityTags: ["beasiswa", "dampak_kebijakan"],
      },
      {
        value: "nilai_tambah",
        label: "Nilai tambah yang bagus, tapi bukan faktor penentu utama",
        careerPriorityTags: ["jenjang_karier", "tukin_tinggi"],
      },
      {
        value: "fokus_karier",
        label: "Lebih fokus pada stabilitas kerja dan keseimbangan hidup bersama keluarga",
        careerPriorityTags: ["work_life_balance", "stabilitas_lokasi"],
      },
    ],
  },
  {
    id: "q8",
    section: "Prioritas Karier",
    prompt: "Jenis dampak pengabdian mana yang paling sesuai dengan panggilanmu?",
    options: [
      {
        value: "fiskal_pembangunan",
        label: "Menjaga keuangan negara dan merancang arah pembangunan nasional",
        careerPriorityTags: ["dampak_kebijakan", "tukin_tinggi"],
      },
      {
        value: "langsung_masyarakat",
        label: "Hadir langsung membantu kebutuhan warga hingga tingkat daerah",
        careerPriorityTags: ["dampak_sosial", "peluang_formasi_besar"],
      },
      {
        value: "reformasi_birokrasi",
        label: "Membenahi tata kelola pemerintahan agar lebih bersih dan modern",
        careerPriorityTags: ["dampak_kebijakan", "stabilitas_lokasi"],
      },
    ],
  },
  {
    id: "q9",
    section: "Prioritas Karier",
    prompt: "Seberapa penting keseimbangan waktu kerja-kehidupan (work-life balance) dibanding intensitas tinggi?",
    options: [
      {
        value: "siap_intensif",
        label: "Siap bekerja intensif dan berpacu tenggat demi kompensasi & karier cepat",
        careerPriorityTags: ["tukin_tinggi", "jenjang_karier"],
      },
      {
        value: "seimbang",
        label: "Menginginkan ritme kerja terukur dan ruang hidup pribadi yang sehat",
        careerPriorityTags: ["work_life_balance", "stabilitas_lokasi"],
      },
      {
        value: "fleksibel_sosial",
        label: "Fleksibel, asalkan pekerjaan terasa bermakna bagi masyarakat",
        careerPriorityTags: ["dampak_sosial", "beasiswa"],
      },
    ],
  },
  {
    id: "q10",
    section: "Preferensi Persaingan",
    prompt: "Strategi persaingan formasi mana yang ingin kamu ambil di seleksi CPNS nanti?",
    options: [
      {
        value: "berani_ketat",
        label: "Berani bersaing di instansi paling bergengsi walau keketatan sangat tinggi",
        preferredCompetitiveness: ["VERY_HIGH", "HIGH"],
      },
      {
        value: "menengah_terukur",
        label: "Memilih instansi strategis dengan keketatan menengah hingga tinggi",
        preferredCompetitiveness: ["HIGH", "MEDIUM"],
      },
      {
        value: "peluang_optimal",
        label: "Memprioritaskan rasio pelamar yang lebih realistis dan kuota besar",
        preferredCompetitiveness: ["MEDIUM", "LOW"],
      },
    ],
  },
] as const;

export interface MinistryCandidate {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  hasVerticalUnits: boolean;
  competitivenessLevel: CompetitivenessLevel;
  workStyleTags: string[];
  careerPriorityTags: string[];
  relevantMajors: string[];
  typicalFormations: string[];
  description: string;
}

export interface TalentScoringInput {
  major: string;
  noVerticalUnitsOnly: boolean;
  answers: Record<string, string>;
}

export interface RecommendedMinistry {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  hasVerticalUnits: boolean;
  competitivenessLevel: CompetitivenessLevel;
  matchScore: number; // 0..100
  reasons: string[];
  typicalFormations: string[];
  description: string;
}

/**
 * Rule-based scoring deterministik terhadap MinistryProfile.
 * Wajib 100% deterministik dan teruji oleh unit test (Vitest).
 */
export function scoreMinistryRecommendations(
  input: TalentScoringInput,
  ministries: MinistryCandidate[]
): {
  recommendations: RecommendedMinistry[];
  extractedWorkStyleTags: string[];
  extractedCareerPriorityTags: string[];
} {
  // 1. Filter eksplisit: "Hanya kementerian/lembaga tanpa unit vertikal (tanpa mutasi daerah)"
  const eligible = input.noVerticalUnitsOnly
    ? ministries.filter((m) => !m.hasVerticalUnits)
    : ministries;

  // 2. Kumpulkan tag preferensi dari jawaban kuesioner
  const workStyleFreq = new Map<string, number>();
  const priorityFreq = new Map<string, number>();
  const preferredComp = new Set<CompetitivenessLevel>();

  for (const q of TALENT_QUESTIONS) {
    const selectedVal = input.answers[q.id];
    const matchedOpt = q.options.find((opt) => opt.value === selectedVal);
    if (!matchedOpt) continue;

    for (const tag of matchedOpt.workStyleTags ?? []) {
      workStyleFreq.set(tag, (workStyleFreq.get(tag) ?? 0) + 1);
    }
    for (const tag of matchedOpt.careerPriorityTags ?? []) {
      priorityFreq.set(tag, (priorityFreq.get(tag) ?? 0) + 1);
    }
    for (const comp of matchedOpt.preferredCompetitiveness ?? []) {
      preferredComp.add(comp);
    }
  }

  const normalizedMajor = input.major.trim().toLowerCase();

  const scored: RecommendedMinistry[] = eligible.map((ministry) => {
    let rawPoints = 0;
    const reasons: string[] = [];

    // A. Relevansi Jurusan (maks 30 poin)
    const exactMajorMatch = ministry.relevantMajors.some((m) => {
      const mLower = m.toLowerCase();
      return (
        mLower !== "semua jurusan" &&
        normalizedMajor.length >= 3 &&
        (mLower.includes(normalizedMajor) || normalizedMajor.includes(mLower))
      );
    });
    const acceptsAllMajors = ministry.relevantMajors.some(
      (m) => m.toLowerCase() === "semua jurusan"
    );

    if (exactMajorMatch) {
      rawPoints += 30;
      reasons.push(`Selaras dengan latar jurusan ${input.major.trim()}`);
    } else if (acceptsAllMajors) {
      rawPoints += 16;
      reasons.push("Membuka formasi lintas jurusan yang inklusif");
    } else {
      rawPoints += 6;
    }

    // B. Gaya Kerja (maks 35 poin)
    let workMatches = 0;
    const matchedWorkTags: string[] = [];
    for (const tag of ministry.workStyleTags) {
      const freq = workStyleFreq.get(tag) ?? 0;
      if (freq > 0) {
        workMatches += freq;
        matchedWorkTags.push(tag.replace(/_/g, " "));
      }
    }
    const workPoints = Math.min(35, workMatches * 8);
    rawPoints += workPoints;
    if (matchedWorkTags.length > 0) {
      reasons.push(`Cocok dengan gaya kerjamu (${matchedWorkTags.slice(0, 2).join(", ")})`);
    }

    // C. Prioritas Karier (maks 25 poin)
    let priorityMatches = 0;
    const matchedPriorityTags: string[] = [];
    for (const tag of ministry.careerPriorityTags) {
      const freq = priorityFreq.get(tag) ?? 0;
      if (freq > 0) {
        priorityMatches += freq;
        matchedPriorityTags.push(tag.replace(/_/g, " "));
      }
    }
    const priorityPoints = Math.min(25, priorityMatches * 7);
    rawPoints += priorityPoints;
    if (matchedPriorityTags.length > 0) {
      reasons.push(`Mendukung prioritas ${matchedPriorityTags.slice(0, 2).join(" & ")}`);
    }

    // D. Kesesuaian Tingkat Keketatan (maks 10 poin)
    if (preferredComp.size === 0 || preferredComp.has(ministry.competitivenessLevel)) {
      rawPoints += 10;
    } else {
      rawPoints += 4;
    }

    if (!ministry.hasVerticalUnits) {
      reasons.push("Instansi pusat tanpa unit vertikal (minim risiko mutasi daerah)");
    }

    const matchScore = Math.max(45, Math.min(99, Math.round(rawPoints)));

    return {
      id: ministry.id,
      slug: ministry.slug,
      name: ministry.name,
      shortName: ministry.shortName,
      hasVerticalUnits: ministry.hasVerticalUnits,
      competitivenessLevel: ministry.competitivenessLevel,
      matchScore,
      reasons: reasons.slice(0, 3),
      typicalFormations: ministry.typicalFormations,
      description: ministry.description,
    };
  });

  // Sort deterministik: matchScore DESC, lalu name ASC
  scored.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return a.name.localeCompare(b.name, "id");
  });

  return {
    recommendations: scored.slice(0, 5),
    extractedWorkStyleTags: Array.from(workStyleFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([tag]) => tag),
    extractedCareerPriorityTags: Array.from(priorityFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([tag]) => tag),
  };
}

/**
 * Fallback template teks deterministik bernada mentor RekanASN
 * bila Gemini API tidak aktif, timeout, atau kuota 2x/akun sudah terpakai.
 */
export function buildDeterministicNarrative(params: {
  major: string;
  noVerticalUnitsOnly: boolean;
  topRecommendations: RecommendedMinistry[];
  workStyleTags: string[];
}): string {
  const top = params.topRecommendations[0];
  if (!top) {
    return "Belum ada profil instansi yang cocok dengan filter saat ini, Rekan. Coba longgarkan filter atau lengkapi jurusanmu untuk melihat lebih banyak pilihan.";
  }

  const second = params.topRecommendations[1];
  const verticalNote = params.noVerticalUnitsOnly
    ? "Karena kamu memilih fokus instansi tanpa unit vertikal (tanpa mutasi daerah), daftar ini sudah disaring khusus ke kementerian/lembaga pusat."
    : "Daftar ini mempertimbangkan kombinasi instansi pusat maupun kementerian berunit vertikal sesuai gaya kerja dan prioritas kariermu.";

  const styleSummary =
    params.workStyleTags.length > 0
      ? params.workStyleTags.slice(0, 2).join(" dan ").replace(/_/g, " ")
      : "analitis dan terstruktur";

  return [
    `Berdasarkan pola jawabanmu yang kuat pada karakter ${styleSummary} serta latar ${params.major.trim()}, ${top.name} muncul sebagai kandidat paling selaras (kecocokan ${top.matchScore}%).`,
    second
      ? `Sebagai alternatif strategis, ${second.name} (${second.matchScore}%) juga layak kamu pantau saat pembukaan formasi SSCASN.`
      : "",
    verticalNote,
    `Langkah praktis berikutnya, Rekan: pantau formasi seperti ${top.typicalFormations.slice(0, 2).join(" atau ")}, lalu jaga skor TIU dan TKP di atas ambang batas melalui simulasi rutin.`,
  ]
    .filter(Boolean)
    .join(" ");
}
