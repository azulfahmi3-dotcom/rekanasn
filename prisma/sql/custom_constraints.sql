-- ============================================================================
-- RekanASN — Custom PostgreSQL Constraints & Partial Indexes
-- Dijalankan sebagai bagian dari Prisma migration SQL (tahap inisialisasi DB)
-- ============================================================================

-- 1. Enforce maksimal 1 attempt aktif (IN_PROGRESS) per paket per user di level DB
--    Mencegah race condition double-click / multi-tab start tryout.
CREATE UNIQUE INDEX IF NOT EXISTS attempts_one_active_per_user_package_idx
  ON attempts (user_id, package_id)
  WHERE status = 'IN_PROGRESS';

-- 2. Enforce hanya 1 attempt pertama (is_first_attempt = true) per paket per user
--    Menjamin integritas Peringkat Nasional secara atomik.
CREATE UNIQUE INDEX IF NOT EXISTS attempts_one_first_attempt_per_user_package_idx
  ON attempts (user_id, package_id)
  WHERE is_first_attempt = true;

-- 3. Enforce hanya 1 PassingGradeConfig aktif per jenis formasi
CREATE UNIQUE INDEX IF NOT EXISTS passing_grade_one_active_per_formation_idx
  ON passing_grade_configs (formation_type)
  WHERE is_active = true;

-- 4. CHECK constraint: nilai ujian tidak boleh negatif & durasi >= 0
ALTER TABLE attempts
  ADD CONSTRAINT attempts_non_negative_scores_chk
  CHECK (
    twk_score >= 0 AND tiu_score >= 0 AND tkp_score >= 0 AND total_score >= 0
    AND (duration_seconds IS NULL OR duration_seconds >= 0)
  );

-- 5. CHECK constraint: DuelRoom hanya menerima 10 atau 20 soal
ALTER TABLE duel_rooms
  ADD CONSTRAINT duel_rooms_question_count_chk
  CHECK (question_count IN (10, 20));

-- 6. CHECK constraint: nominal transaksi harus positif
ALTER TABLE transactions
  ADD CONSTRAINT transactions_positive_amount_chk
  CHECK (amount_idr > 0);
