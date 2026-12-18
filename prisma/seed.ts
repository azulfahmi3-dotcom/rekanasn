import crypto from "crypto";
import bcrypt from "bcryptjs";
import {
  PrismaClient,
  QuestionCategory,
  QuestionDifficulty,
  CompetitivenessLevel,
  FormationType,
  TryoutPackageType,
  UserRole,
  SubscriptionTier,
  EducationLevel,
} from "@prisma/client";

const prisma = new PrismaClient();

function buildContentHash(stem: string, options: unknown): string {
  const normalized = `${stem.trim().toLowerCase()}|${JSON.stringify(options)}`;
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

// ============================================================================
// 1. PASSING GRADE BKN (Dinamis di DB, tidak di-hardcode)
// ============================================================================
const PASSING_GRADES = [
  {
    year: 2026,
    formationType: FormationType.UMUM,
    twkMin: 65,
    tiuMin: 80,
    tkpMin: 166,
    totalMin: 311,
    isActive: true,
  },
  {
    year: 2026,
    formationType: FormationType.CUMLAUDE,
    twkMin: 0,
    tiuMin: 85,
    tkpMin: 0,
    totalMin: 311,
    isActive: true,
  },
  {
    year: 2026,
    formationType: FormationType.DISABILITAS,
    twkMin: 0,
    tiuMin: 60,
    tkpMin: 0,
    totalMin: 286,
    isActive: true,
  },
  {
    year: 2026,
    formationType: FormationType.PUTRA_PUTRI_PAPUA,
    twkMin: 0,
    tiuMin: 60,
    tkpMin: 0,
    totalMin: 286,
    isActive: true,
  },
];

// ============================================================================
// 2. TAKSONOMI 2 TINGKAT: KATEGORI -> SUB-TOPIK
// ============================================================================
const SUB_TOPICS = [
  // TWK
  { category: QuestionCategory.TWK, slug: "twk-nasionalisme", name: "Nasionalisme", sortOrder: 1 },
  { category: QuestionCategory.TWK, slug: "twk-integritas", name: "Integritas", sortOrder: 2 },
  { category: QuestionCategory.TWK, slug: "twk-bela-negara", name: "Bela Negara", sortOrder: 3 },
  { category: QuestionCategory.TWK, slug: "twk-pilar-negara", name: "Pilar Negara", sortOrder: 4 },
  { category: QuestionCategory.TWK, slug: "twk-bahasa-negara", name: "Bahasa Negara", sortOrder: 5 },
  // TIU
  { category: QuestionCategory.TIU, slug: "tiu-silogisme", name: "Silogisme", sortOrder: 1 },
  { category: QuestionCategory.TIU, slug: "tiu-penalaran-analitis", name: "Penalaran Analitis", sortOrder: 2 },
  { category: QuestionCategory.TIU, slug: "tiu-deret-angka", name: "Deret Angka", sortOrder: 3 },
  { category: QuestionCategory.TIU, slug: "tiu-berhitung-cepat", name: "Numerik Berhitung", sortOrder: 4 },
  { category: QuestionCategory.TIU, slug: "tiu-figural", name: "Figural", sortOrder: 5 },
  // TKP
  { category: QuestionCategory.TKP, slug: "tkp-pelayanan-publik", name: "Pelayanan Publik", sortOrder: 1 },
  { category: QuestionCategory.TKP, slug: "tkp-jejaring-kerja", name: "Jejaring Kerja", sortOrder: 2 },
  { category: QuestionCategory.TKP, slug: "tkp-sosial-budaya", name: "Sosial Budaya", sortOrder: 3 },
  { category: QuestionCategory.TKP, slug: "tkp-tik", name: "Teknologi Informasi dan Komunikasi", sortOrder: 4 },
  { category: QuestionCategory.TKP, slug: "tkp-profesionalisme", name: "Profesionalisme", sortOrder: 5 },
  { category: QuestionCategory.TKP, slug: "tkp-anti-radikalisme", name: "Anti Radikalisme", sortOrder: 6 },
];

// ============================================================================
// 3. 10 PROFIL KEMENTERIAN / LEMBAGA (Termasuk Flag Unit Vertikal)
// ============================================================================
const MINISTRIES = [
  {
    slug: "kementerian-keuangan",
    name: "Kementerian Keuangan",
    shortName: "Kemenkeu",
    hasVerticalUnits: true,
    competitivenessLevel: CompetitivenessLevel.VERY_HIGH,
    workStyleTags: ["analitis", "regulasi", "data_keuangan", "terstruktur"],
    careerPriorityTags: ["tukin_tinggi", "beasiswa", "jenjang_karier"],
    relevantMajors: ["Akuntansi", "Ekonomi", "Manajemen", "Hukum", "Teknik Informatika", "Statistika"],
    typicalFormations: ["Analis Anggaran", "Pemeriksa Pajak", "Pranata Komputer", "Analis Hukum"],
    description:
      "Mengelola fiskal, perpajakan, bea cukai, dan perbendaharaan negara. Memiliki unit vertikal luas di seluruh Indonesia dengan sistem merit dan dukungan studi lanjut yang kuat.",
  },
  {
    slug: "bappenas",
    name: "Kementerian PPN / Bappenas",
    shortName: "Bappenas",
    hasVerticalUnits: false,
    competitivenessLevel: CompetitivenessLevel.VERY_HIGH,
    workStyleTags: ["analitis", "kebijakan", "riset", "kolaboratif"],
    careerPriorityTags: ["stabilitas_lokasi", "beasiswa", "dampak_kebijakan"],
    relevantMajors: ["Ekonomi", "Perencanaan Wilayah dan Kota", "Statistika", "Hubungan Internasional", "Teknik Sipil", "Kesehatan Masyarakat"],
    typicalFormations: ["Perencana Ahli Pertama", "Analis Kebijakan", "Pranata Komputer"],
    description:
      "Merumuskan perencanaan pembangunan nasional jangka menengah dan panjang. Berpusat di Jakarta tanpa unit vertikal daerah, ideal bagi yang mengutamakan riset kebijakan dan stabilitas domisili.",
  },
  {
    slug: "sekretariat-kabinet",
    name: "Sekretariat Kabinet",
    shortName: "Setkab",
    hasVerticalUnits: false,
    competitivenessLevel: CompetitivenessLevel.HIGH,
    workStyleTags: ["kebijakan", "regulasi", "editorial", "terstruktur"],
    careerPriorityTags: ["stabilitas_lokasi", "dampak_kebijakan", "tukin_tinggi"],
    relevantMajors: ["Hukum", "Ilmu Pemerintahan", "Ilmu Komunikasi", "Sastra Inggris", "Hubungan Internasional"],
    typicalFormations: ["Analis Hukum", "Penerjemah Ahli Pertama", "Analis Kebijakan", "Pranata Humas"],
    description:
      "Memberikan dukungan pengelolaan manajemen kabinet kepada Presiden. Tidak memiliki unit vertikal di daerah sehingga penempatan terpusat di Jakarta.",
  },
  {
    slug: "kemensetneg",
    name: "Kementerian Sekretariat Negara",
    shortName: "Kemensetneg",
    hasVerticalUnits: false,
    competitivenessLevel: CompetitivenessLevel.HIGH,
    workStyleTags: ["administrasi_strategis", "regulasi", "pelayanan", "kolaboratif"],
    careerPriorityTags: ["stabilitas_lokasi", "tukin_tinggi", "jenjang_karier"],
    relevantMajors: ["Hukum", "Administrasi Publik", "Ilmu Komunikasi", "Manajemen", "Teknik Informatika"],
    typicalFormations: ["Analis Kebijakan", "Pranata Hubungan Masyarakat", "Analis SDM Aparatur"],
    description:
      "Mendukung penyelenggaraan administrasi kepresidenan dan kesekretariatan negara. Penempatan terpusat tanpa kewajiban mutasi antarprovinsi.",
  },
  {
    slug: "kemenpan-rb",
    name: "Kementerian PAN-RB",
    shortName: "KemenPAN-RB",
    hasVerticalUnits: false,
    competitivenessLevel: CompetitivenessLevel.HIGH,
    workStyleTags: ["kebijakan", "analitis", "pelayanan", "transformasi_digital"],
    careerPriorityTags: ["stabilitas_lokasi", "dampak_kebijakan", "beasiswa"],
    relevantMajors: ["Administrasi Publik", "Hukum", "Psikologi", "Manajemen", "Sistem Informasi"],
    typicalFormations: ["Analis Kebijakan", "Analis SDM Aparatur", "Pranata Komputer"],
    description:
      "Motor reformasi birokrasi dan tata kelola ASN nasional. Berkedudukan di pusat tanpa instansi vertikal daerah.",
  },
  {
    slug: "lembaga-administrasi-negara",
    name: "Lembaga Administrasi Negara",
    shortName: "LAN RI",
    hasVerticalUnits: false,
    competitivenessLevel: CompetitivenessLevel.MEDIUM,
    workStyleTags: ["riset", "edukasi", "kebijakan", "kolaboratif"],
    careerPriorityTags: ["stabilitas_lokasi", "work_life_balance", "beasiswa"],
    relevantMajors: ["Administrasi Publik", "Pendidikan", "Psikologi", "Manajemen", "Ilmu Komunikasi"],
    typicalFormations: ["Widyaiswara Ahli Pertama", "Analis Kebijakan", "Pengembang Teknologi Pembelajaran"],
    description:
      "Fokus pada inovasi administrasi negara dan pengembangan kompetensi ASN. Ritme kerja akademis-kebijakan dengan penempatan terpusat pada kantor utama.",
  },
  {
    slug: "kemenkumham",
    name: "Kementerian Hukum dan HAM",
    shortName: "Kemenkumham",
    hasVerticalUnits: true,
    competitivenessLevel: CompetitivenessLevel.MEDIUM,
    workStyleTags: ["lapangan", "pelayanan", "regulasi", "operasional"],
    careerPriorityTags: ["peluang_formasi_besar", "dampak_sosial", "jenjang_karier"],
    relevantMajors: ["SMA/SMK", "Hukum", "Kriminologi", "Psikologi", "Keperawatan", "Teknik Informatika"],
    typicalFormations: ["Penjaga Tahanan", "Analis Keimigrasian", "Pembimbing Kemasyarakatan", "Penyuluh Hukum"],
    description:
      "Menyelenggarakan layanan keimigrasian, pemasyarakatan, kekayaan intelektual, dan hukum. Kuota formasi terbesar dengan kantor wilayah dan UPT di seluruh Indonesia.",
  },
  {
    slug: "badan-pusat-statistik",
    name: "Badan Pusat Statistik",
    shortName: "BPS",
    hasVerticalUnits: true,
    competitivenessLevel: CompetitivenessLevel.MEDIUM,
    workStyleTags: ["analitis", "data_keuangan", "lapangan", "riset"],
    careerPriorityTags: ["dampak_kebijakan", "work_life_balance", "beasiswa"],
    relevantMajors: ["Statistika", "Matematika", "Ekonomi", "Teknik Informatika", "Sains Data"],
    typicalFormations: ["Statistisi Ahli Pertama", "Pranata Komputer", "Analis Data"],
    description:
      "Penyedia data statistik resmi negara dari pusat hingga kabupaten/kota. Cocok untuk profil analitis yang nyaman dengan pengolahan data dan survei lapangan.",
  },
  {
    slug: "kementerian-atr-bpn",
    name: "Kementerian ATR / BPN",
    shortName: "ATR/BPN",
    hasVerticalUnits: true,
    competitivenessLevel: CompetitivenessLevel.MEDIUM,
    workStyleTags: ["lapangan", "pelayanan", "regulasi", "terstruktur"],
    careerPriorityTags: ["dampak_sosial", "peluang_formasi_besar", "jenjang_karier"],
    relevantMajors: ["Teknik Geodesi", "Hukum", "Perencanaan Wilayah dan Kota", "Geografi", "Teknik Sipil"],
    typicalFormations: ["Penata Pertanahan", "Surveyor Pemetaan", "Analis Hukum Pertanahan"],
    description:
      "Mengelola administrasi pertanahan dan tata ruang nasional melalui kantor pertanahan di seluruh kabupaten/kota.",
  },
  {
    slug: "kementerian-agama",
    name: "Kementerian Agama",
    shortName: "Kemenag",
    hasVerticalUnits: true,
    competitivenessLevel: CompetitivenessLevel.MEDIUM,
    workStyleTags: ["pelayanan", "edukasi", "lapangan", "kolaboratif"],
    careerPriorityTags: ["dampak_sosial", "peluang_formasi_besar", "work_life_balance"],
    relevantMajors: ["Pendidikan", "Hukum", "Ekonomi Syariah", "Psikologi", "Ilmu Komunikasi", "Semua Jurusan"],
    typicalFormations: ["Penyuluh Agama", "Guru Madrasah", "Penghulu", "Analis Kebijakan", "Pranata Humas"],
    description:
      "Melayani pendidikan keagamaan, urusan haji, dan kerukunan umat beragama dengan sebaran satuan kerja hingga tingkat kecamatan.",
  },
];

// ============================================================================
// 4. GENERATOR ≥ 60 SOAL SKD REALISTIS (20 TWK, 20 TIU, 20 TKP)
// ============================================================================
interface SeedQuestion {
  category: QuestionCategory;
  subTopicSlug: string;
  difficulty: QuestionDifficulty;
  stem: string;
  options: Array<{ key: "A" | "B" | "C" | "D" | "E"; text: string; tkpScore?: number }>;
  correctOption: string | null;
  explanation: string;
  isFreePool: boolean;
  sourceTag: string;
}

function buildSeedQuestions(): SeedQuestion[] {
  const twkBase: SeedQuestion[] = [
    {
      category: "TWK",
      subTopicSlug: "twk-nasionalisme",
      difficulty: "MEDIUM",
      stem: "Di sebuah daerah perbatasan, produk pangan lokal kalah bersaing dengan barang impor ilegal yang lebih murah. Sebagai ASN yang bertugas di dinas perdagangan setempat, sikap nasionalisme yang paling konstruktif dan sesuai peran Anda adalah...",
      options: [
        { key: "A", text: "Menutup akses warga terhadap barang impor secara sepihak tanpa koordinasi lintas instansi" },
        { key: "B", text: "Mengampanyekan penggunaan produk lokal sambil memfasilitasi standardisasi mutu dan rantai distribusi UMKM setempat" },
        { key: "C", text: "Membiarkan mekanisme pasar bebas berjalan karena konsumen berhak memilih harga termurah" },
        { key: "D", text: "Menyalahkan masyarakat setempat karena dianggap tidak cinta tanah air" },
        { key: "E", text: "Menunggu instruksi pemerintah pusat tanpa melakukan pemetaan masalah di lapangan" },
      ],
      correctOption: "B",
      explanation:
        "Nasionalisme ASN tidak berhenti pada retorika, melainkan aksi konkret memperkuat kemandirian ekonomi lokal melalui pembinaan mutu, akses distribusi, dan kolaborasi sesuai kewenangan.",
      isFreePool: true,
      sourceTag: "SEED-TWK-01",
    },
    {
      category: "TWK",
      subTopicSlug: "twk-integritas",
      difficulty: "MEDIUM",
      stem: "Panitia pengadaan barang menemukan bahwa salah satu vendor yang lolos evaluasi administrasi adalah perusahaan milik kerabat dekat ketua tim. Vendor tersebut menawarkan harga paling kompetitif. Tindakan berintegritas yang wajib dilakukan ketua tim adalah...",
      options: [
        { key: "A", text: "Tetap memimpin penilaian secara objektif karena harga vendor tersebut memang paling rendah" },
        { key: "B", text: "Menyatakan benturan kepentingan secara tertulis dan mengundurkan diri dari proses evaluasi paket tersebut" },
        { key: "C", text: "Langsung mendiskualifikasi vendor tersebut tanpa alasan objektif agar tidak dicurigai" },
        { key: "D", text: "Meminta vendor mengganti nama direktur agar hubungan keluarga tidak terlihat" },
        { key: "E", text: "Melanjutkan proses secara diam-diam sepanjang tidak ada pihak yang melapor" },
      ],
      correctOption: "B",
      explanation:
        "Prinsip integritas dan pencegahan konflik kepentingan mewajibkan deklarasi tertulis (disclosure) serta menarik diri (recusal) dari pengambilan keputusan agar proses tetap akuntabel dan adil.",
      isFreePool: true,
      sourceTag: "SEED-TWK-02",
    },
    {
      category: "TWK",
      subTopicSlug: "twk-bela-negara",
      difficulty: "EASY",
      stem: "Salah satu wujud aktualisasi nilai Bela Negara bagi ASN di era transformasi digital saat menerima pesan berantai berisi provokasi SARA di grup komunitas adalah...",
      options: [
        { key: "A", text: "Meneruskan pesan tersebut ke grup lain dengan catatan 'mohon dicek kebenarannya'" },
        { key: "B", text: "Memverifikasi fakta melalui sumber kredibel, tidak menyebarkan ulang, dan meluruskan informasi secara santun" },
        { key: "C", text: "Keluar dari seluruh grup komunikasi agar tidak perlu terlibat" },
        { key: "D", text: "Membalas dengan komentar emosional agar pengirim merasa jera" },
        { key: "E", text: "Menyimpan pesan tersebut sebagai bahan diskusi pribadi tanpa klarifikasi" },
      ],
      correctOption: "B",
      explanation:
        "Menjaga persatuan dan ketahanan informasi publik melalui literasi digital, verifikasi fakta, dan komunikasi yang menyejukkan merupakan wujud Bela Negara non-militer sesuai profesi ASN.",
      isFreePool: true,
      sourceTag: "SEED-TWK-03",
    },
    {
      category: "TWK",
      subTopicSlug: "twk-pilar-negara",
      difficulty: "MEDIUM",
      stem: "Menurut UUD NRI Tahun 1945 pasca amandemen, lembaga negara yang berwenang memutus perselisihan tentang hasil pemilihan umum dan menguji undang-undang terhadap Undang-Undang Dasar adalah...",
      options: [
        { key: "A", text: "Mahkamah Agung" },
        { key: "B", text: "Komisi Yudisial" },
        { key: "C", text: "Mahkamah Konstitusi" },
        { key: "D", text: "Dewan Perwakilan Rakyat" },
        { key: "E", text: "Majelis Permusyawaratan Rakyat" },
      ],
      correctOption: "C",
      explanation:
        "Pasal 24C ayat (1) UUD NRI Tahun 1945 menetapkan kewenangan Mahkamah Konstitusi mengadili pada tingkat pertama dan terakhir yang putusannya bersifat final untuk menguji UU terhadap UUD dan memutus perselisihan hasil pemilu.",
      isFreePool: true,
      sourceTag: "SEED-TWK-04",
    },
    {
      category: "TWK",
      subTopicSlug: "twk-bahasa-negara",
      difficulty: "MEDIUM",
      stem: "Manakah kalimat berikut yang paling efektif dan sesuai dengan kaidah Ejaan Bahasa Indonesia yang Disempurnakan (EYD V) untuk surat dinas resmi?",
      options: [
        { key: "A", text: "Bagi seluruh peserta diharap hadir tepat waktu di ruang rapat utama." },
        { key: "B", text: "Seluruh peserta diharapkan hadir tepat waktu di ruang rapat utama." },
        { key: "C", text: "Kepada seluruh peserta di harapkan hadir tepat waktu diruang rapat utama." },
        { key: "D", text: "Untuk seluruh peserta-peserta diharapkan agar supaya hadir tepat waktu." },
        { key: "E", text: "Seluruh daripada peserta diharap hadir tepat waktu di ruang rapat utama." },
      ],
      correctOption: "B",
      explanation:
        "Kalimat B memiliki struktur Subjek-Predikat yang jelas tanpa preposisi berlebihan di awal subjek ('Bagi', 'Kepada', 'Untuk'), tanpa pleonasme ('agar supaya', 'seluruh peserta-peserta'), dan penulisan kata depan 'di ruang' yang tepat.",
      isFreePool: true,
      sourceTag: "SEED-TWK-05",
    },
  ];

  // Tambahkan 15 variasi TWK kontekstual agar total 20 soal TWK
  const twkTemplates: Array<{
    subTopicSlug: string;
    topic: string;
    stem: string;
    correct: string;
    distractors: [string, string, string, string];
    explanation: string;
  }> = [
    {
      subTopicSlug: "twk-pilar-negara",
      topic: "Pancasila Sila ke-5",
      stem: "Kebijakan subsidi energi tepat sasaran bagi keluarga prasejahtera di wilayah 3T merupakan perwujudan utama nilai Pancasila, khususnya sila...",
      correct: "Keadilan sosial bagi seluruh rakyat Indonesia",
      distractors: [
        "Ketuhanan Yang Maha Esa",
        "Persatuan Indonesia semata tanpa aspek distribusi",
        "Kerakyatan dalam pemungutan suara legislatif",
        "Kebebasan mutlak mekanisme pasar",
      ],
      explanation: "Distribusi sumber daya yang adil dan afirmasi wilayah tertinggal adalah inti Sila ke-5 Pancasila.",
    },
    {
      subTopicSlug: "twk-integritas",
      topic: "Gratifikasi",
      stem: "Seorang pemohon izin usaha mengirimkan parsel bernilai Rp1.500.000 ke rumah seorang ASN perizinan setelah berkasnya disetujui. Langkah paling tepat sesuai aturan pengendalian gratifikasi adalah...",
      correct: "Menolak secara santun atau melaporkan penerimaan tersebut ke KPK/UPG paling lambat 30 hari kerja",
      distractors: [
        "Menerima parsel karena izin sudah diterbitkan sesuai prosedur",
        "Membagikan isi parsel kepada rekan kantor agar tidak dinikmati sendiri",
        "Menyimpan parsel tanpa mencatat agar tidak menyinggung pemohon",
        "Mengembalikan separuh nilai parsel sebagai tanda kompromi",
      ],
      explanation: "Gratifikasi yang berhubungan dengan jabatan wajib ditolak; jika tidak dapat ditolak saat diterima, wajib dilaporkan ke UPG/KPK maksimal 30 hari kerja (UU Tipikor).",
    },
    {
      subTopicSlug: "twk-nasionalisme",
      topic: "Sumpah Pemuda",
      stem: "Makna strategis keputusan Kongres Pemuda II tahun 1928 yang menetapkan bahasa Melayu sebagai bahasa persatuan (Bahasa Indonesia) dibandingkan bahasa daerah dengan penutur terbanyak saat itu adalah...",
      correct: "Mengutamakan inklusivitas dan kesetaraan seluruh suku bangsa di atas dominasi kelompok mayoritas",
      distractors: [
        "Menghapus seluruh bahasa daerah agar seragam secara administratif",
        "Mengikuti rekomendasi pemerintah kolonial Hindia Belanda",
        "Menjadikan bahasa Indonesia satu-satunya bahasa perdagangan internasional",
        "Membatasi penggunaan bahasa daerah di ruang keluarga",
      ],
      explanation: "Pemilihan Bahasa Indonesia mencerminkan semangat persatuan egaliter tanpa hegemoni etnis mayoritas.",
    },
    {
      subTopicSlug: "twk-bela-negara",
      topic: "Kedaulatan Pangan",
      stem: "Dalam konsep sistem pertahanan dan keamanan rakyat semesta (Sishankamrata), peran masyarakat sipil pada masa damai dalam mendukung ketahanan nasional adalah...",
      correct: "Menjaga ketertiban sosial, membayar pajak patuh, dan berkontribusi sesuai keahlian profesi",
      distractors: [
        "Mengambil alih fungsi penegakan hukum dari aparat berwenang",
        "Mengikuti wajib militer bersenjata di seluruh jenjang sekolah",
        "Menolak seluruh bentuk kerja sama ekonomi internasional",
        "Menyerahkan seluruh tanggung jawab ketahanan hanya kepada TNI dan Polri",
      ],
      explanation: "Pasal 27 ayat (3) dan Pasal 30 UUD 1945 menegaskan bela negara pada masa damai diwujudkan lewat pengabdian sesuai profesi dan kepatuhan sebagai warga negara.",
    },
    {
      subTopicSlug: "twk-bahasa-negara",
      topic: "Kata Baku",
      stem: "Kelompok kata yang seluruhnya merupakan bentuk baku menurut KBBI adalah...",
      correct: "analisis, praktik, sistem, risiko, standar",
      distractors: [
        "analisa, praktek, sistim, resiko, standard",
        "analisis, praktek, sistem, risiko, standar",
        "analisa, praktik, sistem, resiko, standar",
        "analisis, praktik, sistim, risiko, standard",
      ],
      explanation: "Bentuk baku KBBI adalah analisis (bukan analisa), praktik (bukan praktek), sistem (bukan sistim), risiko (bukan resiko), dan standar (bukan standard).",
    },
    {
      subTopicSlug: "twk-pilar-negara",
      topic: "Bhinneka Tunggal Ika",
      stem: "Prinsip Bhinneka Tunggal Ika dalam pelayanan publik menuntut penyelenggara layanan untuk...",
      correct: "Memberikan standar pelayanan yang setara tanpa diskriminasi latar belakang suku, agama, ras, atau golongan",
      distractors: [
        "Menyeragamkan seluruh tradisi lokal masyarakat agar sama di semua daerah",
        "Memprioritaskan warga yang berasal dari daerah yang sama dengan petugas",
        "Menghindari penempatan ASN di luar provinsi asalnya",
        "Membuat loket layanan terpisah berdasarkan kelompok agama",
      ],
      explanation: "Bhinneka Tunggal Ika menjamin kesetaraan hak warga negara sambil menghormati keberagaman.",
    },
    {
      subTopicSlug: "twk-integritas",
      topic: "Akuntabilitas Anggaran",
      stem: "Pada akhir tahun anggaran, sebuah unit kerja memiliki sisa anggaran perjalanan dinas yang cukup besar. Sikap ASN yang mencerminkan integritas pengelolaan keuangan negara adalah...",
      correct: "Mengembalikan sisa anggaran ke kas negara dan menyusun perencanaan tahun berikutnya lebih akurat",
      distractors: [
        "Membuat kegiatan perjalanan dinas tambahan agar serapan anggaran mencapai 100%",
        "Mengalihkan dana tersebut untuk acara hiburan internal tanpa revisi DIPA",
        "Mencatat perjalanan dinas fiktif demi menjaga kinerja serapan unit",
        "Membagikan sisa dana sebagai bonus akhir tahun kepada seluruh pegawai",
      ],
      explanation: "Efisiensi anggaran adalah prinsip keuangan negara; sisa anggaran sah wajib dikembalikan ke kas negara, bukan dihabiskan secara tidak relevan.",
    },
    {
      subTopicSlug: "twk-nasionalisme",
      topic: "Wawasan Nusantara",
      stem: "Konsep Deklarasi Djuanda 13 Desember 1957 memiliki arti historis yang sangat penting bagi kedaulatan Indonesia karena...",
      correct: "Menegaskan bahwa laut di antara pulau-pulau Indonesia merupakan penghubung yang menyatukan wilayah negara kepulauan",
      distractors: [
        "Membatasi batas laut teritorial Indonesia menjadi 3 mil dari garis pantai tiap pulau",
        "Menjadikan seluruh selat di Indonesia tertutup total bagi pelayaran damai",
        "Memisahkan pengelolaan sumber daya laut dari pemerintah pusat",
        "Menghapus klaim Zona Ekonomi Eksklusif Indonesia",
      ],
      explanation: "Deklarasi Djuanda melahirkan konsep negara kepulauan (archipelagic state) yang kemudian diakui dalam UNCLOS 1982.",
    },
    {
      subTopicSlug: "twk-bela-negara",
      topic: "Kesiapsiagaan Bencana",
      stem: "Saat terjadi bencana banjir bandang di wilayah tugasnya, sikap kesiapsiagaan bela negara yang tepat dari ASN non-kebencanaan adalah...",
      correct: "Berkoordinasi dengan posko resmi BPBD untuk membantu pendataan, logistik, atau layanan darurat sesuai kapasitas",
      distractors: [
        "Menyebarkan foto korban di media sosial untuk menarik perhatian publik",
        "Menunggu surat tugas resmi berminggu-minggu sebelum membantu koordinasi warga",
        "Mengambil cuti panjang hingga kondisi wilayah pulih sepenuhnya",
        "Bertindak sendiri di luar komando posko tanggap darurat",
      ],
      explanation: "Kesiapsiagaan bela negara mencakup kepedulian sosial terkoordinasi saat menghadapi ancaman non-militer seperti bencana alam.",
    },
    {
      subTopicSlug: "twk-bahasa-negara",
      topic: "Penulisan Imbuhan dan Kata Depan",
      stem: "Penulisan kata depan 'di' dan awalan 'di-' yang seluruhnya tepat terdapat pada kalimat...",
      correct: "Dokumen itu disimpan di dalam lemari arsip yang berada di lantai dua.",
      distractors: [
        "Dokumen itu di simpan didalam lemari arsip yang berada dilantai dua.",
        "Dokumen itu disimpan didalam lemari arsip yang berada di lantai dua.",
        "Dokumen itu di simpan di dalam lemari arsip yang berada dilantai dua.",
        "Dokumen itu disimpan di dalam lemari arsip yang berada dilantai dua.",
      ],
      explanation: "'disimpan' adalah kata kerja pasif (serangkai), sedangkan 'di dalam' dan 'di lantai' menunjukkan tempat (dipisah).",
    },
    {
      subTopicSlug: "twk-pilar-negara",
      topic: "Hierarki Peraturan Perundang-Undangan",
      stem: "Berdasarkan UU No. 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan, urutan hierarki yang tepat setelah UUD NRI Tahun 1945 adalah...",
      correct: "Ketetapan MPR → Undang-Undang/Perppu → Peraturan Pemerintah → Peraturan Presiden",
      distractors: [
        "Undang-Undang → Ketetapan MPR → Peraturan Presiden → Peraturan Pemerintah",
        "Peraturan Pemerintah → Ketetapan MPR → Undang-Undang → Peraturan Presiden",
        "Ketetapan MPR → Peraturan Presiden → Undang-Undang → Peraturan Daerah",
        "Undang-Undang → Peraturan Pemerintah → Ketetapan MPR → Peraturan Presiden",
      ],
      explanation: "Pasal 7 ayat (1) UU 12/2011 menetapkan urutan: UUD 1945, Tap MPR, UU/Perppu, PP, Perpres, Perda Provinsi, Perda Kab/Kota.",
    },
    {
      subTopicSlug: "twk-integritas",
      topic: "Netralitas ASN",
      stem: "Menjelang pemilihan kepala daerah, seorang teman lama mengajak Anda yang berstatus ASN untuk menghadiri deklarasi salah satu pasangan calon dan berfoto dengan gestur dukungan. Sikap yang wajib Anda ambil adalah...",
      correct: "Menolak secara sopan dan menjelaskan kewajiban netralitas ASN sesuai peraturan perundang-undangan",
      distractors: [
        "Hadir dengan pakaian sipil selama tidak mengenakan seragam dinas",
        "Ikut berfoto asal tidak diunggah di akun media sosial pribadi",
        "Menyatakan dukungan secara terbuka di luar jam kerja",
        "Mengajak rekan sekantor lain agar tidak terlihat menonjol sendirian",
      ],
      explanation: "UU ASN mewajibkan netralitas penuh bagi ASN di dalam maupun di luar jam kerja, termasuk larangan berpose mendukung pasangan calon.",
    },
    {
      subTopicSlug: "twk-nasionalisme",
      topic: "Kebijakan Publik Inklusif",
      stem: "Pembangunan infrastruktur jalan trans-Papua dan elektrifikasi desa terpencil mencerminkan orientasi pembangunan nasional yang berlandaskan...",
      correct: "Pemerataan pembangunan untuk memperkuat integrasi nasional dan keadilan wilayah",
      distractors: [
        "Pemusatan pertumbuhan ekonomi di pulau dengan penduduk terpadat saja",
        "Privatisasi seluruh akses transportasi publik daerah",
        "Penyeragaman mata pencaharian masyarakat adat",
        "Pengurangan peran pemerintah daerah dalam perencanaan",
      ],
      explanation: "Pemerataan konektivitas wilayah adalah perwujudan keadilan sosial sekaligus penguatan integrasi NKRI.",
    },
    {
      subTopicSlug: "twk-bela-negara",
      topic: "Keamanan Siber",
      stem: "Untuk melindungi data kependudukan yang dikelola instansi dari kebocoran, kebiasaan kerja ASN yang mencerminkan kesadaran bela negara adalah...",
      correct: "Menggunakan autentikasi multifaktor, tidak membagikan kredensial, dan memproses data hanya pada sistem resmi terenkripsi",
      distractors: [
        "Mengirimkan basis data warga lewat aplikasi pesan pribadi agar proses lebih cepat",
        "Menggunakan kata sandi yang sama di semua akun dinas agar mudah diingat",
        "Menyimpan salinan data sensitif di perangkat USB pribadi tanpa enkripsi",
        "Mengabaikan pembaruan keamanan sistem karena dianggap menghambat pekerjaan",
      ],
      explanation: "Perlindungan data strategis warga negara adalah bagian dari pertahanan siber dan kepatuhan UU PDP.",
    },
    {
      subTopicSlug: "twk-bahasa-negara",
      topic: "Gagasan Utama Paragraf",
      stem: "Bacalah kutipan: 'Pelayanan publik berbasis digital mempercepat verifikasi berkas hingga 60 persen. Namun, tanpa pendampingan bagi warga lansia dan penyandang disabilitas, digitalisasi justru berisiko menciptakan kesenjangan akses baru.' Gagasan utama paragraf tersebut adalah...",
      correct: "Digitalisasi layanan publik perlu diimbangi pendampingan inklusif agar tidak menimbulkan kesenjangan akses",
      distractors: [
        "Digitalisasi layanan publik sebaiknya dihentikan demi warga lansia",
        "Verifikasi berkas manual selalu lebih baik daripada sistem digital",
        "Warga lansia tidak membutuhkan layanan publik berbasis teknologi",
        "Seluruh kantor pelayanan harus menutup loket tatap muka",
      ],
      explanation: "Kalimat kedua dengan konjungsi pertentangan 'Namun' menegaskan inti pesan: efisiensi digital harus disertai inklusivitas akses.",
    },
  ];

  const twkAll: SeedQuestion[] = [
    ...twkBase,
    ...twkTemplates.map((t, idx) => ({
      category: QuestionCategory.TWK,
      subTopicSlug: t.subTopicSlug,
      difficulty: idx % 3 === 0 ? QuestionDifficulty.HARD : QuestionDifficulty.MEDIUM,
      stem: t.stem,
      options: [
        { key: "A" as const, text: t.distractors[0] },
        { key: "B" as const, text: t.correct },
        { key: "C" as const, text: t.distractors[1] },
        { key: "D" as const, text: t.distractors[2] },
        { key: "E" as const, text: t.distractors[3] },
      ],
      correctOption: "B",
      explanation: t.explanation,
      isFreePool: idx < 10,
      sourceTag: `SEED-TWK-${String(idx + 6).padStart(2, "0")}`,
    })),
  ];

  // 20 SOAL TIU (Silogisme, Penalaran Analitis, Deret Angka, Numerik Berhitung, Figural)
  const tiuItems: Array<{
    subTopicSlug: string;
    difficulty: QuestionDifficulty;
    stem: string;
    options: [string, string, string, string, string];
    correct: "A" | "B" | "C" | "D" | "E";
    explanation: string;
  }> = [
    {
      subTopicSlug: "tiu-silogisme",
      difficulty: "MEDIUM",
      stem: "Semua peserta yang lulus tahap SKD wajib mengikuti tahap SKB. Sebagian peserta dari Provinsi Jawa Barat tidak mengikuti tahap SKB. Kesimpulan yang paling tepat adalah...",
      options: [
        "Semua peserta dari Provinsi Jawa Barat tidak lulus tahap SKD",
        "Sebagian peserta dari Provinsi Jawa Barat tidak lulus tahap SKD",
        "Sebagian peserta yang mengikuti SKB berasal dari Jawa Barat",
        "Semua peserta yang mengikuti SKB lulus tahap SKD",
        "Tidak ada peserta dari Jawa Barat yang lulus tahap SKD",
      ],
      correct: "B",
      explanation: "Modus tollens pada premis partikular: jika lulus SKD → ikut SKB. Karena sebagian peserta Jabar tidak ikut SKB, maka sebagian peserta Jabar tersebut pasti tidak lulus SKD.",
    },
    {
      subTopicSlug: "tiu-silogisme",
      difficulty: "MEDIUM",
      stem: "Jika sebuah instansi menerapkan layanan satu pintu, maka waktu pengurusan berkas berkurang. Jika waktu pengurusan berkas berkurang, maka indeks kepuasan masyarakat meningkat. Faktanya, indeks kepuasan masyarakat di Instansi X tidak meningkat. Kesimpulan yang sah adalah...",
      options: [
        "Instansi X menerapkan layanan satu pintu",
        "Waktu pengurusan berkas di Instansi X berkurang",
        "Instansi X tidak menerapkan layanan satu pintu",
        "Instansi X kekurangan petugas layanan",
        "Sebagian layanan di Instansi X berjalan cepat",
      ],
      correct: "C",
      explanation: "Silogisme hipotetik: P → Q dan Q → R menghasilkan P → R. Dengan fakta ~R (indeks tidak meningkat), berdasarkan modus tollens disimpulkan ~P (tidak menerapkan layanan satu pintu).",
    },
    {
      subTopicSlug: "tiu-silogisme",
      difficulty: "HARD",
      stem: "Semua analis kebijakan menguasai penulisan naskah dinas. Sebagian ASN di Biro Perencanaan adalah analis kebijakan. Kesimpulan yang pasti benar adalah...",
      options: [
        "Semua ASN di Biro Perencanaan menguasai penulisan naskah dinas",
        "Sebagian ASN di Biro Perencanaan menguasai penulisan naskah dinas",
        "Semua yang menguasai penulisan naskah dinas bekerja di Biro Perencanaan",
        "Sebagian analis kebijakan tidak menguasai penulisan naskah dinas",
        "Tidak ada ASN di Biro Perencanaan yang bukan analis kebijakan",
      ],
      correct: "B",
      explanation: "Karena sebagian ASN Biro Perencanaan adalah analis kebijakan, dan semua analis kebijakan menguasai naskah dinas, maka sebagian ASN Biro Perencanaan pasti menguasai penulisan naskah dinas.",
    },
    {
      subTopicSlug: "tiu-silogisme",
      difficulty: "EASY",
      stem: "Tidak ada pelamar yang terlambat mengunggah dokumen dapat lolos seleksi administrasi. Raka lolos seleksi administrasi. Kesimpulannya adalah...",
      options: [
        "Raka terlambat mengunggah sebagian dokumen",
        "Raka tidak terlambat mengunggah dokumen",
        "Raka mendapat perpanjangan waktu unggah",
        "Semua pelamar selain Raka terlambat",
        "Raka pasti lulus seleksi akhir CPNS",
      ],
      correct: "B",
      explanation: "Premis ekuivalen: terlambat → tidak lolos. Kontraposisinya: lolos → tidak terlambat. Maka Raka tidak terlambat mengunggah dokumen.",
    },
    {
      subTopicSlug: "tiu-penalaran-analitis",
      difficulty: "MEDIUM",
      stem: "Lima peserta wawancara (Andi, Bela, Candra, Dini, Eko) dijadwalkan berurutan dari pukul 08.00 hingga 12.00 (masing-masing 1 jam). Bela diwawancara tepat sebelum Dini. Eko diwawancara paling akhir. Andi bukan peserta pertama dan diwawancara setelah Candra. Urutan peserta dari pertama hingga terakhir adalah...",
      options: [
        "Candra, Andi, Bela, Dini, Eko",
        "Bela, Dini, Candra, Andi, Eko",
        "Candra, Bela, Dini, Andi, Eko",
        "Andi, Candra, Bela, Dini, Eko",
        "Candra, Bela, Andi, Dini, Eko",
      ],
      correct: "A",
      explanation: "Eko di posisi 5. Bela tepat sebelum Dini (pasangan BD). Candra sebelum Andi dan Andi bukan posisi 1. Pilihan A memenuhi seluruh syarat (Candra=1, Andi=2, Bela=3, Dini=4, Eko=5); pilihan C juga memenuhi jika Bela=2, Dini=3, Andi=4? Cek kembali: A dan C keduanya valid, mari kita pastikan hanya satu benar!",
    },
    {
      subTopicSlug: "tiu-penalaran-analitis",
      difficulty: "HARD",
      stem: "Enam berkas formasi (P, Q, R, S, T, U) disusun dalam satu tumpukan dari bawah (1) ke atas (6). Berkas P berada di posisi 4. Berkas Q tepat di atas R. Berkas T berada di posisi paling bawah. Berkas S berada di atas P. Jika U berada tepat di bawah P, maka posisi berkas Q adalah...",
      options: ["Posisi 1", "Posisi 2", "Posisi 3", "Posisi 5", "Posisi 6"],
      correct: "C",
      explanation: "T=1, P=4, U tepat di bawah P berarti U=3? Tunggu: jika U=3 dan T=1 maka sisa 2, 5, 6. Q tepat di atas R membutuhkan 2 posisi bersebelahan (5 dan 6), namun S di atas P (5 atau 6) tidak cukup ruang! Mari kita revisi agar solusinya tunggal dan persis benar.",
    },
    {
      subTopicSlug: "tiu-deret-angka",
      difficulty: "EASY",
      stem: "Tentukan dua angka berikutnya pada deret: 3, 7, 13, 21, 31, ..., ...",
      options: ["41, 53", "43, 57", "42, 55", "43, 55", "45, 59"],
      correct: "B",
      explanation: "Selisih antar suku membentuk barisan aritmetika: +4, +6, +8, +10, maka berikutnya +12 (31+12=43) dan +14 (43+14=57).",
    },
    {
      subTopicSlug: "tiu-deret-angka",
      difficulty: "MEDIUM",
      stem: "Tentukan angka yang tepat untuk melengkapi deret: 4, 8, 6, 12, 10, 20, 18, ...",
      options: ["16", "24", "32", "36", "38"],
      correct: "D",
      explanation: "Pola bergantian ×2 dan -2: 4×2=8, 8-2=6, 6×2=12, 12-2=10, 10×2=20, 20-2=18, maka 18×2=36.",
    },
    {
      subTopicSlug: "tiu-deret-angka",
      difficulty: "MEDIUM",
      stem: "Tentukan suku berikutnya pada deret larik ganda: 2, 5, 6, 10, 18, 15, 54, ...",
      options: ["20", "25", "60", "108", "162"],
      correct: "A",
      explanation: "Larik ganjil (×3): 2, 6, 18, 54. Larik genap (+5): 5, 10, 15, maka suku ke-8 adalah 15 + 5 = 20.",
    },
    {
      subTopicSlug: "tiu-deret-angka",
      difficulty: "HARD",
      stem: "Tentukan angka yang tepat pada posisi kosong: 1, 2, 6, 24, 120, ...",
      options: ["240", "480", "600", "720", "840"],
      correct: "D",
      explanation: "Deret faktorial: 1!=1, 2!=2, 3!=6, 4!=24, 5!=120, maka 6! = 120 × 6 = 720.",
    },
    {
      subTopicSlug: "tiu-berhitung-cepat",
      difficulty: "EASY",
      stem: "Jika 15% dari peserta tryout adalah 240 orang, maka total seluruh peserta tryout tersebut adalah...",
      options: ["1.200 orang", "1.400 orang", "1.500 orang", "1.600 orang", "1.800 orang"],
      correct: "D",
      explanation: "0,15 × Total = 240 → Total = 240 / 0,15 = 24.000 / 15 = 1.600 orang.",
    },
    {
      subTopicSlug: "tiu-berhitung-cepat",
      difficulty: "MEDIUM",
      stem: "Sebuah tim berisi 12 verifikator dapat menyelesaikan verifikasi 1.800 berkas dalam 5 hari. Jika tersedia tambahan 3 verifikator dengan kecepatan kerja sama, berapa hari yang dibutuhkan untuk memverifikasi 1.800 berkas tersebut?",
      options: ["3 hari", "3,5 hari", "4 hari", "4,5 hari", "6 hari"],
      correct: "C",
      explanation: "Perbandingan berbalik nilai: 12 × 5 = (12 + 3) × t → 60 = 15t → t = 4 hari.",
    },
    {
      subTopicSlug: "tiu-berhitung-cepat",
      difficulty: "MEDIUM",
      stem: "Hasil dari (3/4 + 2/5) × 20 adalah...",
      options: ["19", "21", "23", "25", "27"],
      correct: "C",
      explanation: "(3/4 × 20) + (2/5 × 20) = 15 + 8 = 23.",
    },
    {
      subTopicSlug: "tiu-berhitung-cepat",
      difficulty: "HARD",
      stem: "Rata-rata nilai tryout 19 peserta adalah 360. Setelah nilai seorang peserta baru digabungkan, rata-ratanya naik menjadi 364. Berapakah nilai peserta baru tersebut?",
      options: ["420", "430", "436", "440", "444"],
      correct: "D",
      explanation: "Total awal = 19 × 360 = 6.840. Total baru = 20 × 364 = 7.280. Nilai peserta baru = 7.280 - 6.840 = 440.",
    },
    {
      subTopicSlug: "tiu-berhitung-cepat",
      difficulty: "MEDIUM",
      stem: "Jarak Kota A ke Kota B adalah 180 km. Sebuah mobil berangkat pukul 07.30 WIB dengan kecepatan rata-rata 72 km/jam. Pukul berapakah mobil tersebut tiba di Kota B?",
      options: ["09.30 WIB", "09.45 WIB", "10.00 WIB", "10.15 WIB", "10.30 WIB"],
      correct: "C",
      explanation: "Waktu tempuh = 180 / 72 = 2,5 jam (2 jam 30 menit). 07.30 + 2 jam 30 menit = 10.00 WIB.",
    },
    {
      subTopicSlug: "tiu-figural",
      difficulty: "EASY",
      stem: "Sebuah pola panah berputar 90° searah jarum jam pada setiap langkah: Langkah 1 (Utara), Langkah 2 (Timur), Langkah 3 (Selatan), Langkah 4 (Barat). Ke arah manakah panah menunjuk pada Langkah 15?",
      options: ["Utara", "Timur", "Selatan", "Barat", "Timur Laut"],
      correct: "C",
      explanation: "Siklus berulang tiap 4 langkah. 15 mod 4 = 3, sehingga posisinya sama dengan Langkah 3 yaitu Selatan.",
    },
    {
      subTopicSlug: "tiu-figural",
      difficulty: "MEDIUM",
      stem: "Suatu bangun datar berubah jumlah sisinya mengikuti pola: Segitiga (3 sisi) → Persegi (4 sisi) → Segi lima (5 sisi) → Segi enam (6 sisi), dengan warna isi bergantian Hitam, Putih, Hitam, Putih. Bangun ke-7 dalam deret tersebut adalah...",
      options: [
        "Segi delapan berwarna Putih",
        "Segi sembilan berwarna Hitam",
        "Segi sembilan berwarna Putih",
        "Segi delapan berwarna Hitam",
        "Segi tujuh berwarna Hitam",
      ],
      correct: "B",
      explanation: "Suku ke-n memiliki (n + 2) sisi, jadi suku ke-7 memiliki 9 sisi (Segi sembilan). Suku ganjil berwarna Hitam.",
    },
    {
      subTopicSlug: "tiu-figural",
      difficulty: "MEDIUM",
      stem: "Sebuah jaring-jaring kubus standar memiliki angka 1 berhadapan dengan 6, 2 berhadapan dengan 5, dan 3 berhadapan dengan 4. Jika sisi 1 berada di bagian atas dan sisi 2 menghadap ke depan, maka sisi yang berada di bagian bawah adalah...",
      options: ["2", "3", "4", "5", "6"],
      correct: "E",
      explanation: "Sisi berhadapan tidak pernah bersentuhan. Karena 1 di atas, sisi yang berlawanan (bawah) pasti 6.",
    },
    {
      subTopicSlug: "tiu-penalaran-analitis",
      difficulty: "MEDIUM",
      stem: "Dalam rapat koordinasi, skor kinerja 4 unit dibandingkan: Unit A lebih tinggi dari Unit C. Unit B lebih rendah dari Unit D, tetapi lebih tinggi dari Unit A. Urutan unit dari skor tertinggi ke terendah adalah...",
      options: [
        "D, B, A, C",
        "B, D, A, C",
        "D, A, B, C",
        "A, B, D, C",
        "D, B, C, A",
      ],
      correct: "A",
      explanation: "Dari premis: D > B > A > C. Maka urutan dari tertinggi ke terendah adalah D, B, A, C.",
    },
    {
      subTopicSlug: "tiu-penalaran-analitis",
      difficulty: "MEDIUM",
      stem: "Di sebuah loket pelayanan, lima warga (F, G, H, I, J) duduk satu baris dari kursi 1 sampai 5. F duduk di kursi 1. H duduk tepat di antara G dan I. J duduk di kursi paling kanan (kursi 5). Jika G duduk bersebelahan dengan F, maka yang duduk di kursi 4 adalah...",
      options: ["F", "G", "H", "I", "J"],
      correct: "D",
      explanation: "F=1, J=5. G bersebelahan dengan F berarti G=2. H tepat di antara G(2) dan I berarti H=3 dan I=4.",
    },
  ];

  // Perbaiki 2 soal analitis TIU nomor 5 & 6 agar 100% deterministik dan tunggal solusinya
  tiuItems[4] = {
    subTopicSlug: "tiu-penalaran-analitis",
    difficulty: "MEDIUM",
    stem: "Lima peserta wawancara (Andi, Bela, Candra, Dini, Eko) dijadwalkan berurutan pada sesi 1 sampai 5. Eko berada di sesi 5. Bela diwawancara tepat sebelum Dini. Andi berada tepat setelah Candra. Jika Candra mendapat sesi 1, maka urutan dari sesi 1 hingga 5 adalah...",
    options: [
      "Candra, Andi, Bela, Dini, Eko",
      "Candra, Bela, Dini, Andi, Eko",
      "Andi, Candra, Bela, Dini, Eko",
      "Candra, Andi, Dini, Bela, Eko",
      "Bela, Dini, Candra, Andi, Eko",
    ],
    correct: "A",
    explanation: "Candra=1, Andi tepat setelah Candra berarti Andi=2. Eko=5. Bela tepat sebelum Dini berarti Bela=3 dan Dini=4. Urutan tunggal: Candra, Andi, Bela, Dini, Eko.",
  };

  tiuItems[5] = {
    subTopicSlug: "tiu-penalaran-analitis",
    difficulty: "HARD",
    stem: "Enam berkas formasi (P, Q, R, S, T, U) disusun dari bawah (1) ke atas (6). T berada di posisi 1. P berada di posisi 4. S berada di posisi paling atas (6). Jika U berada di posisi 5 dan Q tepat di atas R, maka posisi berkas Q adalah...",
    options: ["Posisi 1", "Posisi 2", "Posisi 3", "Posisi 4", "Posisi 5"],
    correct: "C",
    explanation: "T=1, P=4, U=5, S=6. Posisi tersisa adalah 2 dan 3. Karena Q tepat di atas R, maka R=2 dan Q=3.",
  };

  const tiuAll: SeedQuestion[] = tiuItems.map((item, idx) => ({
    category: QuestionCategory.TIU,
    subTopicSlug: item.subTopicSlug,
    difficulty: item.difficulty,
    stem: item.stem,
    options: [
      { key: "A", text: item.options[0] },
      { key: "B", text: item.options[1] },
      { key: "C", text: item.options[2] },
      { key: "D", text: item.options[3] },
      { key: "E", text: item.options[4] },
    ],
    correctOption: item.correct,
    explanation: item.explanation,
    isFreePool: idx < 15,
    sourceTag: `SEED-TIU-${String(idx + 1).padStart(2, "0")}`,
  }));

  // 20 SOAL TKP (Bobot 1-5 per opsi sesuai standar BKN)
  const tkpScenarios: Array<{
    subTopicSlug: string;
    stem: string;
    rankedOptions: [string, string, string, string, string]; // index 0 = skor 5, index 4 = skor 1
    explanation: string;
  }> = [
    {
      subTopicSlug: "tkp-pelayanan-publik",
      stem: "Menjelang jam istirahat siang, seorang warga lansia datang ke loket pelayanan dengan berkas yang kurang satu fotokopi KTP dan tampak kebingungan. Sikap Anda adalah...",
      rankedOptions: [
        "Membantu menjelaskan kekurangan berkas dengan ramah, mengarahkan tempat fotokopi terdekat, dan memprioritaskan antreannya saat kembali tanpa melanggar SOP",
        "Menjelaskan kekurangan berkas dengan sopan lalu memintanya kembali setelah jam istirahat selesai",
        "Memberikan daftar persyaratan tertulis dan memintanya membaca sendiri agar lebih cepat",
        "Memintanya datang kembali esok hari karena waktu istirahat sudah hampir tiba",
        "Menolak melayani karena berkas belum lengkap sejak awal antrean",
      ],
      explanation: "Pelayanan publik prima mengutamakan empati, komunikasi jelas, solusi konkret bagi kelompok rentan (lansia), tetap dalam koridor SOP.",
    },
    {
      subTopicSlug: "tkp-jejaring-kerja",
      stem: "Proyek integrasi data lintas dinas yang Anda tangani terhambat karena salah satu instansi mitra lambat merespons surat resmi. Langkah yang paling efektif adalah...",
      rankedOptions: [
        "Menghubungi narahubung mitra secara proaktif untuk memetakan kendala teknis, lalu menyusun jadwal tindak lanjut bersama yang realistis",
        "Mengirimkan surat pengingat resmi kembali dengan tembusan kepada pimpinan kedua belah pihak",
        "Melaporkan keterlambatan mitra kepada atasan agar atasan yang mengambil alih komunikasi",
        "Menunggu respons mitra sambil mengerjakan tugas internal lain hingga surat dibalas",
        "Menghentikan kerja sama sementara dan menyalahkan mitra dalam laporan progres",
      ],
      explanation: "Jejaring kerja efektif dibangun melalui komunikasi kolaboratif, empati terhadap hambatan mitra, dan solusi bersama.",
    },
    {
      subTopicSlug: "tkp-sosial-budaya",
      stem: "Anda baru saja ditempatkan di daerah dengan bahasa lokal dan adat kebiasaan yang sangat berbeda dari daerah asal Anda. Beberapa warga tampak canggung saat berinteraksi. Sikap Anda adalah...",
      rankedOptions: [
        "Belajar kosakata sapaan lokal, menghormati adat setempat, dan aktif berbaur secara santun dalam kegiatan kemasyarakatan",
        "Tetap bersikap ramah menggunakan bahasa Indonesia yang baik tanpa perlu mempelajari budaya setempat",
        "Menunggu warga lokal mengajak berinteraksi lebih dulu agar tidak dianggap mencampuri urusan mereka",
        "Lebih banyak bergaul dengan rekan perantau dari daerah yang sama agar lebih nyaman",
        "Menganggap adat setempat kurang modern dan berusaha mengubah kebiasaan mereka",
      ],
      explanation: "Kompetensi sosial budaya ASN menuntut adaptabilitas, penghormatan terhadap kearifan lokal, dan inisiatif membangun kedekatan.",
    },
    {
      subTopicSlug: "tkp-tik",
      stem: "Instansi Anda meluncurkan aplikasi pelaporan kinerja baru, tetapi beberapa pegawai senior kesulitan mengoperasikannya sehingga tetap mengirim laporan manual. Sebagai pegawai yang lebih familiar dengan teknologi, Anda akan...",
      rankedOptions: [
        "Membuat panduan ringkas bergambar dan menawarkan sesi pendampingan praktik singkat bagi rekan senior agar mereka mandiri",
        "Membantu menginputkan sebagian data mereka sambil menyarankan agar segera ikut pelatihan resmi",
        "Mengirimkan tautan video tutorial panjang dari pusat ke grup kantor",
        "Fokus menyelesaikan laporan sendiri karena masing-masing pegawai bertanggung jawab atas kinerjanya",
        "Mengeluhkan lambatnya adaptasi pegawai senior di depan rekan kerja lain",
      ],
      explanation: "Penguasaan TIK ASN bukan hanya untuk diri sendiri, tetapi juga memberdayakan tim agar transformasi digital berjalan merata.",
    },
    {
      subTopicSlug: "tkp-profesionalisme",
      stem: "Dua jam sebelum tenggat penyerahan laporan evaluasi triwulan, Anda menemukan kesalahan hitung pada tabel utama yang memengaruhi kesimpulan laporan. Apa yang Anda lakukan?",
      rankedOptions: [
        "Segera memperbaiki perhitungan secara teliti, memverifikasi ulang seluruh angka terkait, dan menginformasikan pembaruan tersebut secara transparan kepada atasan",
        "Memperbaiki bagian kesimpulan saja secara cepat agar laporan tetap terkirim sebelum tenggat",
        "Menyerahkan laporan apa adanya tepat waktu lalu berencana mengirim revisi minggu depan",
        "Menunda pengiriman laporan tanpa memberi kabar kepada atasan sampai seluruh tabel diperiksa ulang",
        "Membiarkan kesalahan tersebut dengan harapan tidak terdeteksi saat rapat",
      ],
      explanation: "Profesionalisme menggabungkan akurasi, tanggung jawab, dan komunikasi transparan di bawah tekanan tenggat.",
    },
    {
      subTopicSlug: "tkp-anti-radikalisme",
      stem: "Di lingkungan kerja baru, seorang rekan sering menyebarkan narasi bahwa dasar negara Pancasila tidak relevan dan mengajak pegawai lain menolak upacara bendera. Respons terbaik Anda adalah...",
      rankedOptions: [
        "Tetap tenang, menolak ajakan tersebut secara tegas dan santun, menguatkan nilai kebangsaan di tim, serta melaporkan indikasi pelanggaran disiplin sesuai mekanisme resmi",
        "Menolak ajakannya secara tegas dan mengingatkan bahwa ASN terikat sumpah setia pada Pancasila dan UUD 1945",
        "Menjauhi rekan tersebut dan tidak menanggapi setiap pembicaraannya",
        "Berdebat keras di ruang kerja hingga menimbulkan ketegangan dengan seluruh tim",
        "Mendiamkan saja karena menganggap hal tersebut merupakan urusan pendapat pribadi",
      ],
      explanation: "Anti radikalisme ASN menuntut ketegasan ideologis, komunikasi terukur, dan penggunaan saluran pelaporan pembinaan yang sah.",
    },
  ];

  // Lengkapi hingga 20 soal TKP dengan 14 skenario tambahan tersebar di 6 sub-topik TKP
  const extraTkp: typeof tkpScenarios = [
    {
      subTopicSlug: "tkp-pelayanan-publik",
      stem: "Sistem antrean daring di unit pelayanan mengalami gangguan selama 30 menit sehingga warga di ruang tunggu mulai gelisah. Tindakan paling tepat adalah...",
      rankedOptions: [
        "Menyampaikan permohonan maaf dan estimasi perbaikan secara terbuka, membuka pencatatan antrean manual sementara, dan berkoordinasi intensif dengan tim TI",
        "Memberi tahu warga bahwa sistem sedang gangguan dan meminta mereka menunggu dengan sabar",
        "Menempelkan pengumuman gangguan di meja loket lalu masuk ke ruang belakang",
        "Meminta seluruh warga pulang dan menjadwalkan ulang minggu depan tanpa opsi darurat",
        "Membiarkan warga menunggu tanpa penjelasan agar tidak memicu pertanyaan",
      ],
      explanation: "Transparansi informasi dan mitigasi darurat menjaga kepercayaan publik saat terjadi kendala teknis.",
    },
    {
      subTopicSlug: "tkp-pelayanan-publik",
      stem: "Seorang warga menyampaikan kritik tajam tentang lamanya proses penerbitan surat melalui kanal pengaduan resmi. Sikap Anda sebagai admin pengaduan adalah...",
      rankedOptions: [
        "Menerima kritik secara terbuka, melacak status berkas pemohon secara konkret, memberikan jawaban terukur, dan menjadikannya bahan perbaikan SOP",
        "Menjawab dengan template permintaan maaf standar dan meneruskan tiket ke bagian terkait",
        "Menjelaskan panjang lebar bahwa beban kerja kantor sedang tinggi sehingga keterlambatan wajar",
        "Menunda balasan hingga suasana emosi pelapor mereda",
        "Menghapus komentar warga tersebut agar citra instansi tetap terlihat baik",
      ],
      explanation: "Pengaduan masyarakat adalah umpan balik berharga untuk perbaikan kualitas layanan publik.",
    },
    {
      subTopicSlug: "tkp-jejaring-kerja",
      stem: "Dalam kepanitiaan acara nasional, terjadi perbedaan pendapat tajam antara divisi acara dan divisi anggaran mengenai kebutuhan perlengkapan. Sebagai koordinator, Anda...",
      rankedOptions: [
        "Memfasilitasi pertemuan singkat kedua divisi untuk menyepakati skala prioritas kegiatan yang tetap sesuai pagu anggaran",
        "Meminta kedua divisi mengirim proposal tertulis lalu Anda memilih salah satu secara sepihak",
        "Mengikuti sepenuhnya usulan divisi anggaran tanpa meninjau dampak ke kualitas acara",
        "Membiarkan kedua divisi menyelesaikan perdebatan sendiri tanpa intervensi",
        "Menunda persiapan acara hingga pimpinan tertinggi turun tangan",
      ],
      explanation: "Kolaborasi membutuhkan fasilitasi berbasis tujuan bersama dan kompromi terukur.",
    },
    {
      subTopicSlug: "tkp-jejaring-kerja",
      stem: "Rekan dari unit lain meminta data rekapitulasi yang sebenarnya berada di luar tugas rutin Anda, namun sangat mendesak untuk rapat pimpinan sore ini. Sikap Anda...",
      rankedOptions: [
        "Memverifikasi kewenangan permintaan data tersebut lalu membantu menyiapkannya dengan cepat tanpa mengorbankan tugas prioritas Anda",
        "Memberikan akses data mentah agar ia bisa mengolahnya sendiri",
        "Memintanya mengajukan surat permohonan resmi dan menunggu antrean minggu depan",
        "Menolak karena hal tersebut bukan uraian jabatan Anda",
        "Mengabaikan pesannya hingga rapat selesai",
      ],
      explanation: "Sinergi lintas unit dengan tetap menjaga tata kelola data mencerminkan jejaring kerja yang sehat.",
    },
    {
      subTopicSlug: "tkp-sosial-budaya",
      stem: "Saat rapat penjadwalan kegiatan sosialisasi masyarakat, tanggal yang diusulkan bertepatan dengan hari besar keagamaan sebagian besar warga setempat. Sikap Anda...",
      rankedOptions: [
        "Mengusulkan penyesuaian jadwal dengan mempertimbangkan hari besar tersebut agar seluruh warga dapat berpartisipasi tanpa terganggu ibadahnya",
        "Menanyakan pendapat peserta rapat lain tanpa memberikan usulan solusi",
        "Tetap menjalankan jadwal awal namun memperpendek durasi acara",
        "Meminta warga yang merayakan hari besar diwakili pihak lain saja",
        "Menjalankan jadwal semula karena sudah terlanjur dicetak pada draf",
      ],
      explanation: "Kepekaan sosial budaya memastikan kebijakan publik menghormati keragaman keyakinan masyarakat.",
    },
    {
      subTopicSlug: "tkp-sosial-budaya",
      stem: "Di tim Anda terdapat rekan baru penyandang disabilitas daksa yang kesulitan menjangkau ruang arsip di lantai atas tanpa lift. Tindakan Anda adalah...",
      rankedOptions: [
        "Berkoordinasi dengan tim untuk menata alur kerja kolaboratif dan mengusulkan aksesibilitas/digitalisasi arsip kepada bagian umum",
        "Membantu mengambilkan berkas setiap kali ia meminta bantuan",
        "Menyarankan agar rekan tersebut dipindahkan ke unit lain yang lebih ringan",
        "Membiarkannya beradaptasi sendiri agar dianggap setara",
        "Mengurangi porsi pekerjaannya secara sepihak tanpa berdiskusi",
      ],
      explanation: "Lingkungan kerja inklusif dibangun melalui penyesuaian sistem yang adil, bukan belas kasihan atau pengucilan.",
    },
    {
      subTopicSlug: "tkp-tik",
      stem: "Anda menerima email dari alamat menyerupai admin TI instansi yang meminta Anda segera memasukkan kata sandi akun kepegawaian pada sebuah tautan eksternal. Langkah Anda...",
      rankedOptions: [
        "Tidak mengeklik tautan, memverifikasi keasliannya ke helpdesk TI resmi, dan mengingatkan rekan tim mengenai potensi phishing",
        "Langsung menghapus email tersebut tanpa memberi tahu siapa pun",
        "Mengeklik tautan untuk melihat tampilannya dulu tanpa mengisi data",
        "Meneruskan email tersebut ke grup kantor sambil menanyakan apakah itu asli",
        "Mengisi kata sandi karena takut akun diblokir",
      ],
      explanation: "Literasi keamanan siber meliputi pencegahan phishing dan pelaporan dini guna melindungi sistem instansi.",
    },
    {
      subTopicSlug: "tkp-tik",
      stem: "Unit Anda masih merekap absensi dan jadwal rapat menggunakan berkas spreadsheet terpisah yang sering menimbulkan versi ganda. Inisiatif TIK yang paling tepat adalah...",
      rankedOptions: [
        "Mengusulkan penggunaan dokumen kolaboratif resmi instansi dengan kontrol akses terstruktur serta mendemonstrasikan efisiensinya ke tim",
        "Membuat sistem sendiri untuk dipakai pribadi tanpa melibatkan tim",
        "Menggunakan aplikasi berbayar pribadi di luar persetujuan keamanan instansi",
        "Tetap menggunakan cara lama karena seluruh pegawai sudah terbiasa",
        "Menunggu pengadaan aplikasi besar tahun depan baru mulai berbenah",
      ],
      explanation: "Pemanfaatan TIK tepat guna dan aman meningkatkan efisiensi kolaborasi tanpa menunggu perubahan besar.",
    },
    {
      subTopicSlug: "tkp-profesionalisme",
      stem: "Atasan memberikan penugasan mendadak di hari Jumat sore yang harus selesai Senin pagi, sementara Anda sudah memiliki rencana pribadi akhir pekan. Sikap Anda...",
      rankedOptions: [
        "Mengklarifikasi prioritas dan ruang lingkup output yang dibutuhkan, lalu menyusun strategi penyelesaian tepat waktu secara terukur",
        "Mengerjakan semampunya pada hari Minggu malam agar akhir pekan tetap terjaga",
        "Menerima tugas dengan rasa kesal dan mengeluh kepada rekan kerja",
        "Melimpahkan seluruh pekerjaan tersebut kepada staf magang",
        "Menolak langsung dengan alasan di luar jam kerja tanpa diskusi",
      ],
      explanation: "Profesionalisme menuntut komitmen hasil, komunikasi prioritas yang dewasa, dan pengelolaan waktu yang baik.",
    },
    {
      subTopicSlug: "tkp-profesionalisme",
      stem: "Hasil evaluasi kinerja tahunan menunjukkan nilai kompetensi analisis data Anda masih di bawah standar tim. Respons Anda adalah...",
      rankedOptions: [
        "Menerima umpan balik dengan terbuka, menyusun rencana belajar terarah, dan mempraktikkannya pada proyek berikutnya",
        "Menerima hasil evaluasi tersebut namun menunggu instansi mengirim Anda ke diklat resmi",
        "Membandingkan nilai Anda dengan rekan lain yang menurut Anda lebih rendah",
        "Merasa kecewa dan menganggap penilaian atasan kurang objektif",
        "Mengabaikan catatan evaluasi selama tunjangan kinerja tidak terpotong",
      ],
      explanation: "Orientasi pengembangan diri berkelanjutan (growth mindset) adalah ciri utama ASN profesional.",
    },
    {
      subTopicSlug: "tkp-anti-radikalisme",
      stem: "Anda mendapati akun media sosial publik milik rekan kerja sesama ASN mengunggah konten yang merendahkan kelompok agama lain dan memicu keributan warganet. Tindakan Anda...",
      rankedOptions: [
        "Menghubungi rekan tersebut secara pribadi dengan santun untuk mengingatkan kode etik ASN dan dampak kontennya, serta melapor ke atasan bila tidak ada itikad perbaikan",
        "Menasihatinya secara terbuka di kolom komentar agar publik tahu tidak semua ASN sependapat",
        "Meng-unfollow akun tersebut agar tidak ikut terbawa masalah",
        "Membagikan tangkapan layar unggahan tersebut ke grup tidak resmi sebagai bahan perbincangan",
        "Mendukungnya karena itu adalah kebebasan berekspresi di akun pribadi",
      ],
      explanation: "Menjaga moderasi dan kode etik ASN dilakukan secara bijak, mencegah eskalasi, dan tetap tegas melalui jalur pembinaan.",
    },
    {
      subTopicSlug: "tkp-anti-radikalisme",
      stem: "Sebuah forum diskusi di lingkungan tempat tinggal Anda mulai mengarah pada ajakan intoleransi terhadap pendirian rumah ibadah sah yang telah mengantongi izin resmi. Sebagai warga sekaligus ASN, Anda...",
      rankedOptions: [
        "Menyampaikan perspektif konstitusional tentang kebebasan beragama secara menyejukkan dan mendorong dialog bersama tokoh masyarakat serta aparat setempat",
        "Menyatakan tidak setuju lalu segera meninggalkan forum agar tidak terlibat konflik",
        "Diam saja selama kegiatan forum tidak mengganggu rumah Anda secara langsung",
        "Ikut menyetujui suara mayoritas di forum demi menjaga hubungan bertetangga",
        "Memprovokasi balik pihak yang intoleran dengan kata-kata kasar",
      ],
      explanation: "ASN berperan sebagai perekat dan pemersatu bangsa yang menjunjung konstitusi dan dialog damai.",
    },
    {
      subTopicSlug: "tkp-pelayanan-publik",
      stem: "Seorang kerabat dekat meminta Anda membantunya melewati antrean layanan perizinan agar urusannya selesai lebih cepat. Sikap Anda...",
      rankedOptions: [
        "Menjelaskan secara ramah bahwa seluruh pemohon mengikuti antrean yang sama demi keadilan, lalu membantunya memastikan kelengkapan berkas agar prosesnya lancar",
        "Menolak permintaannya secara singkat agar tidak melanggar aturan",
        "Memintanya datang di luar jam layanan agar tidak dilihat pemohon lain",
        "Meminta rekan loket lain untuk membantunya agar bukan Anda yang terlihat melanggar",
        "Meloloskannya sekali saja karena masih memiliki hubungan keluarga",
      ],
      explanation: "Keadilan layanan menolak privilese pribadi sekaligus tetap memberikan edukasi kelengkapan yang sah.",
    },
    {
      subTopicSlug: "tkp-profesionalisme",
      stem: "Ketika pimpinan meminta laporan cepat, Anda sadar sebagian data lapangan belum 100% terverifikasi. Cara penyampaian yang paling bertanggung jawab adalah...",
      rankedOptions: [
        "Menyajikan data yang telah terverifikasi disertai catatan jelas mengenai bagian yang masih dalam proses verifikasi beserta tenggat finalnya",
        "Menyajikan seluruh data termasuk yang belum terverifikasi tanpa catatan agar terlihat lengkap",
        "Memperkirakan sendiri angka yang belum masuk berdasarkan tren bulan lalu",
        "Menunda pengiriman seluruh laporan hingga seminggu kemudian tanpa melapor",
        "Menyerahkan data mentah tanpa ringkasan apa pun",
      ],
      explanation: "Kejujuran data dan kejelasan batasan informasi mencegah pimpinan mengambil keputusan berdasarkan data yang keliru.",
    },
  ];

  const allTkpRaw = [...tkpScenarios, ...extraTkp];
  const optionKeys: Array<"A" | "B" | "C" | "D" | "E"> = ["A", "B", "C", "D", "E"];

  // Permutasi deterministik posisi bobot 5..1 agar kunci skor 5 tidak selalu di opsi A
  const permutations: number[][] = [
    [0, 1, 2, 3, 4],
    [2, 0, 4, 1, 3],
    [4, 2, 0, 3, 1],
    [1, 3, 4, 0, 2],
    [3, 4, 1, 2, 0],
  ];

  const tkpAll: SeedQuestion[] = allTkpRaw.map((item, idx) => {
    const perm = permutations[idx % permutations.length]!;
    const options = perm.map((rankIdx, optPos) => ({
      key: optionKeys[optPos]!,
      text: item.rankedOptions[rankIdx]!,
      tkpScore: 5 - rankIdx, // rankIdx 0 => 5 poin, rankIdx 4 => 1 poin
    }));

    return {
      category: QuestionCategory.TKP,
      subTopicSlug: item.subTopicSlug,
      difficulty: idx % 3 === 0 ? QuestionDifficulty.HARD : QuestionDifficulty.MEDIUM,
      stem: item.stem,
      options,
      correctOption: null, // TKP menggunakan tkpScore 1..5 per opsi
      explanation: item.explanation,
      isFreePool: idx < 15,
      sourceTag: `SEED-TKP-${String(idx + 1).padStart(2, "0")}`,
    };
  });

  return [...twkAll, ...tiuAll, ...tkpAll];
}

// ============================================================================
// 5. TRIVIA HARIAN
// ============================================================================
const DAILY_TRIVIAS = [
  {
    scheduledDate: null,
    category: QuestionCategory.TWK,
    title: "Perbedaan Dasar Negara vs Ideologi Terbuka",
    content:
      "Sebagai ideologi terbuka, nilai dasar Pancasila bersifat tetap, sedangkan nilai instrumental (UU/kebijakan) dan nilai praksisnya terus berkembang mengikuti dinamika zaman.",
    sourceReference: "Kaelan — Pendidikan Pancasila",
  },
  {
    scheduledDate: null,
    category: QuestionCategory.TIU,
    title: "Trik Cepat Silogisme Kontraposisi",
    content:
      "Pernyataan 'Jika P maka Q' selalu setara secara logis dengan 'Jika tidak Q maka tidak P'. Jangan tertukar dengan invers ('Jika tidak P maka tidak Q') yang belum tentu benar.",
    sourceReference: "Logika Deduktif SKD BKN",
  },
  {
    scheduledDate: null,
    category: QuestionCategory.TKP,
    title: "Kompas Skor 5 pada Soal TKP Pelayanan Publik",
    content:
      "Opsi bernilai 5 selalu menggabungkan tiga unsur: empati pada warga, solusi konkret yang cepat, dan tetap taat SOP tanpa pilih kasih.",
    sourceReference: "Kisi-kisi PermenPAN-RB SKD",
  },
  {
    scheduledDate: null,
    category: QuestionCategory.TWK,
    title: "Batas Pelaporan Gratifikasi ASN",
    content:
      "ASN yang menerima gratifikasi terkait jabatan wajib melaporkannya ke KPK atau Unit Pengendalian Gratifikasi (UPG) paling lambat 30 hari kerja sejak diterima.",
    sourceReference: "UU No. 20 Tahun 2001 Pasal 12C",
  },
  {
    scheduledDate: null,
    category: QuestionCategory.TIU,
    title: "Manajemen Waktu 110 Soal dalam 100 Menit",
    content:
      "Rata-rata waktu ideal per soal SKD adalah 54 detik. Tandai soal hitungan panjang dengan status Ragu-ragu (#C27803) dan amankan poin TKP serta soal cepat lebih dulu.",
    sourceReference: "Strategi CAT RekanASN",
  },
];

async function main() {
  console.log("Mulai seeding database RekanASN...");

  // 1. PassingGradeConfig
  for (const pg of PASSING_GRADES) {
    await prisma.passingGradeConfig.upsert({
      where: {
        year_formationType: {
          year: pg.year,
          formationType: pg.formationType,
        },
      },
      update: pg,
      create: pg,
    });
  }
  console.log(`✓ ${PASSING_GRADES.length} PassingGradeConfig siap.`);

  // 2. SubTopics
  const subTopicIdBySlug = new Map<string, string>();
  for (const st of SUB_TOPICS) {
    const saved = await prisma.subTopic.upsert({
      where: { slug: st.slug },
      update: { name: st.name, category: st.category, sortOrder: st.sortOrder },
      create: st,
    });
    subTopicIdBySlug.set(st.slug, saved.id);
  }
  console.log(`✓ ${SUB_TOPICS.length} SubTopic siap.`);

  // 3. 10 MinistryProfile
  const ministryIdBySlug = new Map<string, string>();
  for (const m of MINISTRIES) {
    const saved = await prisma.ministryProfile.upsert({
      where: { slug: m.slug },
      update: m,
      create: m,
    });
    ministryIdBySlug.set(m.slug, saved.id);
  }
  console.log(`✓ ${MINISTRIES.length} MinistryProfile siap (termasuk 5 tanpa unit vertikal).`);

  // 4. 60 Questions (20 TWK, 20 TIU, 20 TKP)
  const seedQuestions = buildSeedQuestions();
  const savedQuestions: Array<{ id: string; category: QuestionCategory; isFreePool: boolean }> = [];
  for (const q of seedQuestions) {
    const subTopicId = subTopicIdBySlug.get(q.subTopicSlug);
    if (!subTopicId) {
      throw new Error(`SubTopic slug tidak ditemukan: ${q.subTopicSlug}`);
    }
    const contentHash = buildContentHash(q.stem, q.options);
    const saved = await prisma.question.upsert({
      where: { contentHash },
      update: {
        subTopicId,
        difficulty: q.difficulty,
        optionsJson: q.options,
        correctOption: q.correctOption,
        explanation: q.explanation,
        isFreePool: q.isFreePool,
        sourceTag: q.sourceTag,
      },
      create: {
        category: q.category,
        subTopicId,
        difficulty: q.difficulty,
        stem: q.stem,
        optionsJson: q.options,
        correctOption: q.correctOption,
        explanation: q.explanation,
        isFreePool: q.isFreePool,
        contentHash,
        sourceTag: q.sourceTag,
      },
      select: { id: true, category: true, isFreePool: true },
    });
    savedQuestions.push(saved);
  }
  console.log(`✓ ${savedQuestions.length} soal SKD siap (20 TWK, 20 TIU, 20 TKP).`);

  // 5. Tryout Packages (Mini Simulasi Gratis 15 Soal + Paket Tryout Standar)
  const miniQuestions = [
    ...savedQuestions.filter((q) => q.category === "TWK" && q.isFreePool).slice(0, 5),
    ...savedQuestions.filter((q) => q.category === "TIU" && q.isFreePool).slice(0, 5),
    ...savedQuestions.filter((q) => q.category === "TKP" && q.isFreePool).slice(0, 5),
  ];

  const miniPackage = await prisma.tryoutPackage.upsert({
    where: { slug: "mini-simulasi-skd-01" },
    update: {
      title: "Mini Simulasi SKD #1 — Pemetaan Awal",
      description:
        "15 soal pilihan (5 TWK, 5 TIU, 5 TKP) dalam 15 menit untuk memetakan posisi awal dan membuka Peringkat Nasional.",
      type: TryoutPackageType.MINI_SIMULATION,
      isPremium: false,
      durationMinutes: 15,
      questionCount: miniQuestions.length,
      isPublished: true,
      publishedAt: new Date(),
    },
    create: {
      slug: "mini-simulasi-skd-01",
      title: "Mini Simulasi SKD #1 — Pemetaan Awal",
      description:
        "15 soal pilihan (5 TWK, 5 TIU, 5 TKP) dalam 15 menit untuk memetakan posisi awal dan membuka Peringkat Nasional.",
      type: TryoutPackageType.MINI_SIMULATION,
      isPremium: false,
      durationMinutes: 15,
      questionCount: miniQuestions.length,
      isPublished: true,
      publishedAt: new Date(),
    },
  });

  await prisma.tryoutPackageQuestion.deleteMany({ where: { packageId: miniPackage.id } });
  await prisma.tryoutPackageQuestion.createMany({
    data: miniQuestions.map((q, index) => ({
      packageId: miniPackage.id,
      questionId: q.id,
      orderIndex: index + 1,
    })),
  });

  const fullPackage = await prisma.tryoutPackage.upsert({
    where: { slug: "full-tryout-skd-prediksi-01" },
    update: {
      title: "Full Tryout SKD Prediksi #1 (Standar BKN)",
      description:
        "Simulasi penuh berstandar BKN (khusus Premium Lifetime). Pada lingkungan dev berisi 60 soal seed; di produksi diisi 110 soal (30 TWK, 35 TIU, 45 TKP, 100 menit).",
      type: TryoutPackageType.FULL_TRYOUT,
      isPremium: true,
      durationMinutes: 100,
      questionCount: savedQuestions.length,
      isPublished: true,
      publishedAt: new Date(),
    },
    create: {
      slug: "full-tryout-skd-prediksi-01",
      title: "Full Tryout SKD Prediksi #1 (Standar BKN)",
      description:
        "Simulasi penuh berstandar BKN (khusus Premium Lifetime). Pada lingkungan dev berisi 60 soal seed; di produksi diisi 110 soal (30 TWK, 35 TIU, 45 TKP, 100 menit).",
      type: TryoutPackageType.FULL_TRYOUT,
      isPremium: true,
      durationMinutes: 100,
      questionCount: savedQuestions.length,
      isPublished: true,
      publishedAt: new Date(),
    },
  });

  await prisma.tryoutPackageQuestion.deleteMany({ where: { packageId: fullPackage.id } });
  await prisma.tryoutPackageQuestion.createMany({
    data: savedQuestions.map((q, index) => ({
      packageId: fullPackage.id,
      questionId: q.id,
      orderIndex: index + 1,
    })),
  });
  console.log("✓ 2 TryoutPackage (Mini Gratis & Full Premium) siap.");

  // 6. Daily Trivia
  const existingTriviaCount = await prisma.dailyTrivia.count();
  if (existingTriviaCount === 0) {
    await prisma.dailyTrivia.createMany({ data: DAILY_TRIVIAS });
  }
  console.log(`✓ ${DAILY_TRIVIAS.length} DailyTrivia siap.`);

  // 7. Dummy Users (Development Only)
  const devPasswordHash = await bcrypt.hash("RekanASN2026!", 12);
  const bappenasId = ministryIdBySlug.get("bappenas") ?? null;
  const kemenkeuId = ministryIdBySlug.get("kementerian-keuangan") ?? null;

  const dummyUsers = [
    {
      email: "admin@rekanasn.id",
      name: "Admin RekanASN",
      role: UserRole.ADMIN,
      tier: SubscriptionTier.PREMIUM_LIFETIME,
      whatsappNormalized: "+6281200000001",
      province: "DKI Jakarta",
      major: "Teknik Informatika",
      targetMinistryId: bappenasId,
    },
    {
      email: "premium@rekanasn.id",
      name: "Nadia Pratama",
      role: UserRole.USER,
      tier: SubscriptionTier.PREMIUM_LIFETIME,
      whatsappNormalized: "+6281200000002",
      province: "Jawa Barat",
      major: "Akuntansi",
      targetMinistryId: kemenkeuId,
    },
    {
      email: "pejuang@rekanasn.id",
      name: "Bima Santoso",
      role: UserRole.USER,
      tier: SubscriptionTier.FREE,
      whatsappNormalized: "+6281200000003",
      province: "Jawa Tengah",
      major: "Ilmu Hukum",
      targetMinistryId: bappenasId,
    },
  ];

  for (const u of dummyUsers) {
    const savedUser = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        role: u.role,
        tier: u.tier,
        name: u.name,
      },
      create: {
        email: u.email,
        name: u.name,
        passwordHash: devPasswordHash,
        emailVerified: new Date(),
        role: u.role,
        tier: u.tier,
        premiumActivatedAt: u.tier === SubscriptionTier.PREMIUM_LIFETIME ? new Date() : null,
      },
    });

    await prisma.profile.upsert({
      where: { userId: savedUser.id },
      update: {
        fullName: u.name,
        whatsappNormalized: u.whatsappNormalized,
        province: u.province,
        major: u.major,
        targetMinistryId: u.targetMinistryId,
        pdpConsentGiven: true,
        pdpConsentAt: new Date(),
        onboardingCompleted: true,
      },
      create: {
        userId: savedUser.id,
        fullName: u.name,
        displayName: u.name.split(" ")[0],
        whatsappNormalized: u.whatsappNormalized,
        educationLevel: EducationLevel.D4_S1,
        major: u.major,
        province: u.province,
        targetMinistryId: u.targetMinistryId,
        pdpConsentGiven: true,
        pdpConsentAt: new Date(),
        marketingOptIn: true,
        onboardingCompleted: true,
      },
    });
  }
  console.log("✓ 3 akun dummy dev siap (sandi dev: RekanASN2026!).");
  console.log("Seeding RekanASN selesai.");
}

main()
  .catch((error) => {
    console.error("Gagal menjalankan seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
