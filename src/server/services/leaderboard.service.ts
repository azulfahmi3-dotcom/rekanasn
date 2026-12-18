import { prisma } from "@/server/db/prisma";
import { cacheGetJson, cacheSetJson } from "@/server/cache/ttl-cache";
import { calculatePercentile } from "@/lib/scoring/bkn";

export type LeaderboardScope = "national" | "province" | "ministry";

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  province: string | null;
  ministryShortName: string | null;
  twkScore: number;
  tiuScore: number;
  tkpScore: number;
  totalScore: number;
  durationSeconds: number;
  isPassed: boolean;
  percentile: number;
  isCurrentUser: boolean;
}

export interface LeaderboardResponse {
  packageId: string;
  packageSlug: string;
  packageTitle: string;
  scope: LeaderboardScope;
  scopeLabel: string;
  totalParticipants: number;
  passedCount: number;
  entries: LeaderboardEntry[];
  currentUserEntry: LeaderboardEntry | null;
}

function maskDisplayName(
  fullName: string | null,
  displayName: string | null,
  isAnonymous: boolean
): string {
  const base = (displayName?.trim() || fullName?.trim() || "Rekan").trim();
  if (!isAnonymous) return base;

  const parts = base.split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((p) => `${p.charAt(0).toUpperCase()}.`)
    .join(" ");
  return `${initials || "R."} (Anonim)`;
}

/**
 * Mengambil Peringkat Nasional / Provinsi / Target Instansi per paket.
 * - Hanya `isFirstAttempt: true` & status selesai (`SUBMITTED` / `AUTO_SUBMITTED`)
 * - Tie-break persis PRD: totalScore DESC -> tkpScore DESC -> durationSeconds ASC -> submittedAt ASC
 * - Menggunakan composite index + short-TTL cache (45 detik)
 */
export async function getPackageLeaderboard(params: {
  packageSlug: string;
  scope: LeaderboardScope;
  provinceFilter?: string | null;
  ministryIdFilter?: string | null;
  currentUserId?: string | null;
  limit?: number;
}): Promise<LeaderboardResponse | null> {
  const pkg = await prisma.tryoutPackage.findUnique({
    where: { slug: params.packageSlug },
    select: { id: true, slug: true, title: true },
  });
  if (!pkg) return null;

  const filterKey =
    params.scope === "province"
      ? params.provinceFilter ?? "ALL"
      : params.scope === "ministry"
        ? params.ministryIdFilter ?? "ALL"
        : "ALL";

  const cacheKey = `leaderboard:${pkg.id}:${params.scope}:${filterKey}`;
  const limit = Math.min(100, Math.max(10, params.limit ?? 50));

  type CachedRanked = {
    totalParticipants: number;
    passedCount: number;
    rows: Array<{
      rank: number;
      userId: string;
      displayName: string;
      province: string | null;
      ministryShortName: string | null;
      twkScore: number;
      tiuScore: number;
      tkpScore: number;
      totalScore: number;
      durationSeconds: number;
      isPassed: boolean;
      percentile: number;
    }>;
  };

  let cached = await cacheGetJson<CachedRanked>(cacheKey);

  if (!cached) {
    const whereClause = {
      packageId: pkg.id,
      isFirstAttempt: true,
      status: { in: ["SUBMITTED" as const, "AUTO_SUBMITTED" as const] },
      ...(params.scope === "province" && params.provinceFilter
        ? { provinceSnapshot: params.provinceFilter }
        : {}),
      ...(params.scope === "ministry" && params.ministryIdFilter
        ? { ministryIdSnapshot: params.ministryIdFilter }
        : {}),
    };

    const [attempts, totalParticipants, passedCount] = await Promise.all([
      prisma.attempt.findMany({
        where: whereClause,
        orderBy: [
          { totalScore: "desc" },
          { tkpScore: "desc" },
          { durationSeconds: "asc" },
          { submittedAt: "asc" },
        ],
        take: 250, // Cukup untuk top 100 + pencarian posisi user cepat
        select: {
          userId: true,
          twkScore: true,
          tiuScore: true,
          tkpScore: true,
          totalScore: true,
          durationSeconds: true,
          isPassed: true,
          provinceSnapshot: true,
          user: {
            select: {
              name: true,
              profile: {
                select: {
                  fullName: true,
                  displayName: true,
                  isAnonymousOnBoard: true,
                  targetMinistry: { select: { shortName: true } },
                },
              },
            },
          },
        },
      }),
      prisma.attempt.count({ where: whereClause }),
      prisma.attempt.count({ where: { ...whereClause, isPassed: true } }),
    ]);

    const rows = attempts.map((a, idx) => {
      const rank = idx + 1;
      return {
        rank,
        userId: a.userId,
        displayName: maskDisplayName(
          a.user.profile?.fullName ?? a.user.name,
          a.user.profile?.displayName ?? null,
          a.user.profile?.isAnonymousOnBoard ?? false
        ),
        province: a.provinceSnapshot,
        ministryShortName: a.user.profile?.targetMinistry?.shortName ?? null,
        twkScore: a.twkScore,
        tiuScore: a.tiuScore,
        tkpScore: a.tkpScore,
        totalScore: a.totalScore,
        durationSeconds: a.durationSeconds ?? 0,
        isPassed: a.isPassed,
        percentile: calculatePercentile(rank, totalParticipants),
      };
    });

    cached = { totalParticipants, passedCount, rows };
    await cacheSetJson(cacheKey, cached, 45);
  }

  const entries: LeaderboardEntry[] = cached.rows.slice(0, limit).map((row) => ({
    ...row,
    isCurrentUser: Boolean(params.currentUserId && row.userId === params.currentUserId),
  }));

  const currentUserRaw = params.currentUserId
    ? cached.rows.find((r) => r.userId === params.currentUserId) ?? null
    : null;

  const currentUserEntry: LeaderboardEntry | null = currentUserRaw
    ? { ...currentUserRaw, isCurrentUser: true }
    : null;

  const scopeLabel =
    params.scope === "province"
      ? params.provinceFilter
        ? `Provinsi ${params.provinceFilter}`
        : "Semua Provinsi"
      : params.scope === "ministry"
        ? "Target Instansi"
        : "Nasional";

  return {
    packageId: pkg.id,
    packageSlug: pkg.slug,
    packageTitle: pkg.title,
    scope: params.scope,
    scopeLabel,
    totalParticipants: cached.totalParticipants,
    passedCount: cached.passedCount,
    entries,
    currentUserEntry,
  };
}
