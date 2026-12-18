import { ImageResponse } from "next/og";
import { prisma } from "@/server/db/prisma";
import type { RecommendedMinistry } from "@/lib/scoring/talent";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function formatDurationId(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, "0")}d`;
}

function renderStoryShell(params: {
  subtitle: string;
  badgeText: string;
  content: React.ReactNode;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "1080px",
          height: "1920px",
          backgroundColor: "#14213D",
          color: "#F8F7F4",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "96px 76px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "2px solid rgba(248, 247, 244, 0.16)",
            paddingBottom: "36px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div
              style={{
                width: "68px",
                height: "68px",
                borderRadius: "14px",
                backgroundColor: "#0F766E",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "30px",
                fontWeight: 800,
              }}
            >
              RA
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "38px", fontWeight: 800 }}>RekanASN</span>
              <span style={{ fontSize: "22px", color: "#94A3B8" }}>
                {params.subtitle}
              </span>
            </div>
          </div>

          <div
            style={{
              padding: "12px 24px",
              borderRadius: "999px",
              border: "2px solid rgba(248, 247, 244, 0.25)",
              fontSize: "22px",
              fontWeight: 700,
              color: "#F8F7F4",
            }}
          >
            {params.badgeText}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#F8F7F4",
            color: "#1F2937",
            borderRadius: "32px",
            padding: "64px 56px",
            border: "2px solid #E5E2DC",
          }}
        >
          {params.content}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <span style={{ fontSize: "28px", fontWeight: 600, color: "#E2E8F0" }}>
            &ldquo;Teman seperjuangan yang jujur soal progresmu.&rdquo;
          </span>
          <span
            style={{
              fontSize: "34px",
              fontWeight: 800,
              color: "#0F766E",
              backgroundColor: "#F8F7F4",
              padding: "10px 28px",
              borderRadius: "999px",
            }}
          >
            rekanasn.id
          </span>
        </div>
      </div>
    ),
    { width: 1080, height: 1920 }
  );
}

/**
 * Generator Kartu Hasil Vertikal Siap Instagram Story (1080x1920px).
 * Mendukung: tryout | duel | instansi | streak
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const { type, id } = await context.params;

  if (type === "tryout") {
    const attempt = await prisma.attempt.findUnique({
      where: { id },
      include: {
        package: { select: { title: true, questionCount: true } },
        user: {
          select: {
            name: true,
            profile: { select: { displayName: true, province: true } },
          },
        },
      },
    });
    if (!attempt || attempt.status === "IN_PROGRESS") {
      return new Response("Hasil tryout tidak ditemukan.", { status: 404 });
    }

    const displayName =
      attempt.user.profile?.displayName ?? attempt.user.name ?? "Pejuang CPNS";
    const statusLabel = attempt.isPassed
      ? "LULUS PASSING GRADE"
      : "BELUM LULUS PG · TERUS BERPROGRES";
    const statusBg = attempt.isPassed ? "#0F766E" : "#B91C1C";

    return renderStoryShell({
      subtitle: "Simulasi CAT SKD CPNS",
      badgeText: attempt.user.profile?.province ?? "Indonesia",
      content: (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: "24px", fontWeight: 700, color: "#64748B" }}>
            HASIL SIMULASI SKD
          </span>
          <span style={{ marginTop: "12px", fontSize: "42px", fontWeight: 800, color: "#14213D" }}>
            {attempt.package.title}
          </span>
          <div style={{ marginTop: "32px", display: "flex" }}>
            <span
              style={{
                backgroundColor: statusBg,
                color: "#FFFFFF",
                padding: "14px 26px",
                borderRadius: "12px",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              {statusLabel}
            </span>
          </div>
          <div
            style={{
              marginTop: "48px",
              padding: "40px 0",
              borderTop: "2px solid #E5E2DC",
              borderBottom: "2px solid #E5E2DC",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "24px", color: "#64748B" }}>Total Skor SKD</span>
              <span style={{ fontSize: "136px", fontWeight: 800, color: "#14213D", lineHeight: 1 }}>
                {attempt.totalScore}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <span style={{ fontSize: "22px", color: "#64748B" }}>Durasi</span>
              <span style={{ fontSize: "42px", fontWeight: 800, color: "#0F766E" }}>
                {formatDurationId(attempt.durationSeconds ?? 0)}
              </span>
            </div>
          </div>
          <div style={{ marginTop: "44px", display: "flex", gap: "24px" }}>
            {[
              { label: "TWK", score: attempt.twkScore },
              { label: "TIU", score: attempt.tiuScore },
              { label: "TKP", score: attempt.tkpScore },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  flex: 1,
                  backgroundColor: "#FFFFFF",
                  border: "2px solid #E5E2DC",
                  borderRadius: "20px",
                  padding: "28px 24px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: "24px", fontWeight: 700, color: "#64748B" }}>
                  {item.label}
                </span>
                <span style={{ marginTop: "8px", fontSize: "58px", fontWeight: 800, color: "#14213D" }}>
                  {item.score}
                </span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: "44px", display: "flex", justifyContent: "space-between", fontSize: "24px", color: "#64748B" }}>
            <span>Peserta: {displayName}</span>
            <span>{attempt.package.questionCount} Soal</span>
          </div>
        </div>
      ),
    });
  }

  if (type === "duel") {
    const duel = await prisma.duelRoom.findUnique({
      where: { id },
      include: {
        challenger: { select: { name: true, profile: { select: { displayName: true } } } },
        opponent: { select: { name: true, profile: { select: { displayName: true } } } },
      },
    });
    if (!duel || duel.status !== "COMPLETED") {
      return new Response("Hasil duel belum selesai atau tidak ditemukan.", { status: 404 });
    }

    const cName = duel.challenger.profile?.displayName ?? duel.challenger.name ?? "Penantang";
    const oName = duel.opponent?.profile?.displayName ?? duel.opponent?.name ?? "Lawan";
    const headline = duel.isDraw
      ? "HASIL SERI!"
      : `PEMENANG: ${duel.winnerId === duel.challengerId ? cName : oName}`;

    return renderStoryShell({
      subtitle: "Duel Soal 1v1 SKD",
      badgeText: duel.roomCode,
      content: (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: "24px", fontWeight: 700, color: "#0F766E" }}>
            HASIL DUEL 1V1 ({duel.questionCount} SOAL)
          </span>
          <span style={{ marginTop: "14px", fontSize: "46px", fontWeight: 800, color: "#14213D" }}>
            {headline}
          </span>
          <div style={{ marginTop: "48px", display: "flex", gap: "24px" }}>
            {[
              { name: cName, score: duel.challengerScore ?? 0, acc: duel.challengerAccuracy ?? 0, win: !duel.isDraw && duel.winnerId === duel.challengerId },
              { name: oName, score: duel.opponentScore ?? 0, acc: duel.opponentAccuracy ?? 0, win: !duel.isDraw && duel.winnerId === duel.opponentId },
            ].map((side) => (
              <div
                key={side.name}
                style={{
                  flex: 1,
                  backgroundColor: side.win ? "#ECFDF5" : "#FFFFFF",
                  border: side.win ? "3px solid #0F766E" : "2px solid #E5E2DC",
                  borderRadius: "24px",
                  padding: "36px 28px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: "28px", fontWeight: 800, color: "#14213D" }}>
                  {side.name}
                </span>
                <span style={{ marginTop: "20px", fontSize: "96px", fontWeight: 800, color: "#14213D", lineHeight: 1 }}>
                  {side.score}
                </span>
                <span style={{ marginTop: "16px", fontSize: "24px", fontWeight: 700, color: "#0F766E" }}>
                  Akurasi {side.acc}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ),
    });
  }

  if (type === "instansi") {
    const result = await prisma.talentTestResult.findUnique({
      where: { id },
    });
    if (!result) {
      return new Response("Hasil tes instansi tidak ditemukan.", { status: 404 });
    }
    const recs =
      (result.recommendedMinistriesJson as unknown as RecommendedMinistry[]) ?? [];

    return renderStoryShell({
      subtitle: "Tes Minat Bakat & Instansi",
      badgeText: result.noVerticalUnitsOnly ? "Tanpa Mutasi Daerah" : "Semua Instansi",
      content: (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: "24px", fontWeight: 700, color: "#0F766E" }}>
            REKOMENDASI INSTANSI CPNS
          </span>
          <span style={{ marginTop: "14px", fontSize: "44px", fontWeight: 800, color: "#14213D" }}>
            3 Kementerian Paling Selaras
          </span>
          <div style={{ marginTop: "40px", display: "flex", flexDirection: "column", gap: "20px" }}>
            {recs.slice(0, 3).map((m, idx) => (
              <div
                key={m.id}
                style={{
                  backgroundColor: "#FFFFFF",
                  border: "2px solid #E5E2DC",
                  borderRadius: "20px",
                  padding: "28px 32px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "22px", fontWeight: 700, color: "#64748B" }}>
                    #{idx + 1} · {m.hasVerticalUnits ? "Unit Vertikal" : "Pusat (Tanpa Mutasi)"}
                  </span>
                  <span style={{ marginTop: "6px", fontSize: "34px", fontWeight: 800, color: "#14213D" }}>
                    {m.name}
                  </span>
                </div>
                <span style={{ fontSize: "48px", fontWeight: 800, color: "#0F766E" }}>
                  {m.matchScore}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ),
    });
  }

  if (type === "streak") {
    const streak = await prisma.dailyStreak.findUnique({
      where: { userId: id },
      include: {
        user: { select: { name: true, profile: { select: { displayName: true } } } },
      },
    });
    if (!streak) {
      return new Response("Data streak tidak ditemukan.", { status: 404 });
    }
    const displayName =
      streak.user.profile?.displayName ?? streak.user.name ?? "Pejuang CPNS";

    return renderStoryShell({
      subtitle: "Daily Streak SKD (WIB)",
      badgeText: "Konsistensi Harian",
      content: (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <span style={{ fontSize: "26px", fontWeight: 700, color: "#C27803" }}>
            PENCAPAIAN DAILY STREAK
          </span>
          <span style={{ marginTop: "24px", fontSize: "172px", fontWeight: 800, color: "#14213D", lineHeight: 1 }}>
            {streak.currentStreak}
          </span>
          <span style={{ marginTop: "12px", fontSize: "42px", fontWeight: 800, color: "#0F766E" }}>
            Hari Berturut-turut
          </span>
          <span style={{ marginTop: "32px", fontSize: "26px", color: "#64748B" }}>
            {displayName} · Rekor Terpanjang: {streak.longestStreak} Hari
          </span>
        </div>
      ),
    });
  }

  return new Response("Tipe kartu tidak dikenal.", { status: 400 });
}
