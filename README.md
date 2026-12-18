# RekanASN

> *"Teman seperjuangan yang jujur soal progresmu."*

Platform simulasi dan persiapan ujian SKD CPNS (TWK, TIU, TKP) asinkron, mobile-first, berbasis **Next.js (App Router) + TypeScript strict + Tailwind CSS v4 + PostgreSQL (Prisma) + Auth.js + Midtrans Snap + Gemini API**.

## Setup Cepat di Laptop Baru

1. **Install dependencies:**
   ```powershell
   npm install
   ```
2. **Siapkan environment:**
   Salin `.env.example` menjadi `.env.local` (untuk Next.js) dan `.env` (untuk Prisma CLI), lalu isi `DATABASE_URL`, `DIRECT_URL`, dan `AUTH_SECRET`.
3. **Jalankan PostgreSQL (lokal via Prisma Dev atau Cloud Supabase/Neon):**
   ```powershell
   # Jika memakai PostgreSQL lokal instan tanpa Docker:
   npx prisma dev -n rekanasn -P 5433
   ```
4. **Sinkronkan skema, constraint, dan seed data awal (60 soal, 10 kementerian, Passing Grade BKN, 3 akun dev):**
   ```powershell
   npx prisma db push
   npx prisma db execute --file prisma/sql/custom_constraints.sql --schema prisma/schema.prisma
   npm run db:seed
   ```
5. **Jalankan aplikasi:**
   ```powershell
   npm run dev
   ```

## Akun Development (Sandi: `RekanASN2026!`)

- `admin@rekanasn.id` — `ADMIN` (Premium 1 Tahun + akses `/admin`)
- `premium@rekanasn.id` — `USER` (Premium 1 Tahun)
- `pejuang@rekanasn.id` — `USER` (Gratis)

## Skrip Kualitas & Pengujian

```powershell
npm run typecheck    # TypeScript strict check
npm run lint         # ESLint
npm run test:unit    # Vitest (23 unit tests)
npm run build        # Production build
npm run test:e2e     # Playwright E2E (360px mobile & desktop)
```
