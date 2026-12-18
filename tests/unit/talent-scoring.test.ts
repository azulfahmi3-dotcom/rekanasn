import { describe, expect, it } from "vitest";
import {
  buildDeterministicNarrative,
  scoreMinistryRecommendations,
  type MinistryCandidate,
} from "@/lib/scoring/talent";

const SAMPLE_MINISTRIES: MinistryCandidate[] = [
  {
    id: "m-kemenkeu",
    slug: "kementerian-keuangan",
    name: "Kementerian Keuangan",
    shortName: "Kemenkeu",
    hasVerticalUnits: true,
    competitivenessLevel: "VERY_HIGH",
    workStyleTags: ["analitis", "regulasi", "data_keuangan", "terstruktur"],
    careerPriorityTags: ["tukin_tinggi", "beasiswa", "jenjang_karier"],
    relevantMajors: ["Akuntansi", "Ekonomi", "Hukum"],
    typicalFormations: ["Analis Anggaran", "Pemeriksa Pajak"],
    description: "Mengelola fiskal negara.",
  },
  {
    id: "m-bappenas",
    slug: "bappenas",
    name: "Kementerian PPN / Bappenas",
    shortName: "Bappenas",
    hasVerticalUnits: false,
    competitivenessLevel: "VERY_HIGH",
    workStyleTags: ["analitis", "kebijakan", "riset", "kolaboratif"],
    careerPriorityTags: ["stabilitas_lokasi", "beasiswa", "dampak_kebijakan"],
    relevantMajors: ["Ekonomi", "Statistika", "Perencanaan Wilayah dan Kota"],
    typicalFormations: ["Perencana Ahli Pertama", "Analis Kebijakan"],
    description: "Perencanaan pembangunan nasional terpusat di Jakarta.",
  },
  {
    id: "m-setkab",
    slug: "sekretariat-kabinet",
    name: "Sekretariat Kabinet",
    shortName: "Setkab",
    hasVerticalUnits: false,
    competitivenessLevel: "HIGH",
    workStyleTags: ["kebijakan", "regulasi", "editorial", "terstruktur"],
    careerPriorityTags: ["stabilitas_lokasi", "dampak_kebijakan", "tukin_tinggi"],
    relevantMajors: ["Hukum", "Ilmu Pemerintahan"],
    typicalFormations: ["Analis Hukum", "Analis Kebijakan"],
    description: "Dukungan manajemen kabinet terpusat.",
  },
];

describe("Rule-Based Talent & Ministry Scoring Engine", () => {
  it("menyaring keluar seluruh instansi berunit vertikal saat filter noVerticalUnitsOnly aktif", () => {
    const { recommendations } = scoreMinistryRecommendations(
      {
        major: "Akuntansi",
        noVerticalUnitsOnly: true,
        answers: {
          q1: "analitis_data",
          q2: "riset_akademis",
          q6: "lokasi_stabil",
          q10: "berani_ketat",
        },
      },
      SAMPLE_MINISTRIES
    );

    expect(recommendations.length).toBe(2);
    expect(recommendations.every((m) => m.hasVerticalUnits === false)).toBe(true);
    expect(recommendations.some((m) => m.slug === "kementerian-keuangan")).toBe(
      false
    );
  });

  it("menempatkan instansi dengan jurusan & gaya kerja paling cocok di posisi teratas secara deterministik", () => {
    const input = {
      major: "Ekonomi",
      noVerticalUnitsOnly: false,
      answers: {
        q1: "analitis_data",
        q2: "riset_akademis",
        q3: "bedah_angka",
        q4: "dokumen_strategis",
        q6: "beasiswa_tumbuh",
        q7: "wajib_ada",
        q10: "berani_ketat",
      },
    };

    const run1 = scoreMinistryRecommendations(input, SAMPLE_MINISTRIES);
    const run2 = scoreMinistryRecommendations(input, SAMPLE_MINISTRIES);

    expect(run1.recommendations).toEqual(run2.recommendations);
    expect(run1.recommendations[0]?.slug).toBe("bappenas");

    const narrative = buildDeterministicNarrative({
      major: input.major,
      noVerticalUnitsOnly: false,
      topRecommendations: run1.recommendations,
      workStyleTags: run1.extractedWorkStyleTags,
    });
    expect(narrative).toContain("Bappenas");
    expect(narrative).toContain("Rekan");
  });
});
