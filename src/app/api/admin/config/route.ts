import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { verifyRoleAccess } from "@/server/auth/guards";

const configActionSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("passing_grade"),
    id: z.string().uuid(),
    twkMin: z.coerce.number().int().min(0).max(150),
    tiuMin: z.coerce.number().int().min(0).max(175),
    tkpMin: z.coerce.number().int().min(0).max(225),
    totalMin: z.coerce.number().int().min(0).max(550),
  }),
  z.object({
    entity: z.literal("daily_trivia"),
    scheduledDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal("")),
    category: z.enum(["TWK", "TIU", "TKP"]),
    title: z.string().trim().min(4).max(120),
    content: z.string().trim().min(15).max(800),
    sourceReference: z.string().trim().max(120).optional().or(z.literal("")),
  }),
  z.object({
    entity: z.literal("ministry_profile"),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9-]+$/),
    name: z.string().trim().min(3).max(140),
    shortName: z.string().trim().min(2).max(40),
    hasVerticalUnits: z.boolean(),
    competitivenessLevel: z.enum(["LOW", "MEDIUM", "HIGH", "VERY_HIGH"]),
    workStyleTags: z.array(z.string()).min(1),
    careerPriorityTags: z.array(z.string()).min(1),
    relevantMajors: z.array(z.string()).min(1),
    typicalFormations: z.array(z.string()).min(1),
    description: z.string().trim().min(15).max(1000),
  }),
  z.object({
    entity: z.literal("tryout_package_toggle"),
    id: z.string().uuid(),
    isPublished: z.boolean(),
  }),
]);

export async function POST(request: Request) {
  try {
    const access = await verifyRoleAccess(["ADMIN", "CONTENT_EDITOR"]);
    if (!access.ok) {
      return NextResponse.json(
        { error: access.message },
        { status: access.status }
      );
    }

    const body: unknown = await request.json();
    const parsed = configActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data konfigurasi tidak valid.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const ipAddress = request.headers.get("x-forwarded-for") ?? undefined;

    if (data.entity === "passing_grade") {
      // Perubahan PassingGradeConfig khusus ADMIN
      if (access.actor.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Perubahan Passing Grade BKN hanya diizinkan untuk ADMIN." },
          { status: 403 }
        );
      }

      const updated = await prisma.passingGradeConfig.update({
        where: { id: data.id },
        data: {
          twkMin: data.twkMin,
          tiuMin: data.tiuMin,
          tkpMin: data.tkpMin,
          totalMin: data.totalMin,
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: access.actor.id,
          action: "PASSING_GRADE_UPDATE",
          targetType: "PassingGradeConfig",
          targetId: updated.id,
          metadata: {
            twkMin: updated.twkMin,
            tiuMin: updated.tiuMin,
            tkpMin: updated.tkpMin,
            totalMin: updated.totalMin,
          },
          ipAddress,
        },
      });

      return NextResponse.json({ message: "Passing Grade diperbarui.", updated });
    }

    if (data.entity === "daily_trivia") {
      const created = await prisma.dailyTrivia.create({
        data: {
          scheduledDate: data.scheduledDate || null,
          category: data.category,
          title: data.title,
          content: data.content,
          sourceReference: data.sourceReference || null,
          isActive: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: access.actor.id,
          action: "DAILY_TRIVIA_CREATE",
          targetType: "DailyTrivia",
          targetId: created.id,
          metadata: { title: created.title, scheduledDate: created.scheduledDate },
          ipAddress,
        },
      });

      return NextResponse.json({ message: "Trivia Harian ditambahkan.", created });
    }

    if (data.entity === "ministry_profile") {
      const saved = await prisma.ministryProfile.upsert({
        where: { slug: data.slug },
        update: {
          name: data.name,
          shortName: data.shortName,
          hasVerticalUnits: data.hasVerticalUnits,
          competitivenessLevel: data.competitivenessLevel,
          workStyleTags: data.workStyleTags,
          careerPriorityTags: data.careerPriorityTags,
          relevantMajors: data.relevantMajors,
          typicalFormations: data.typicalFormations,
          description: data.description,
        },
        create: {
          slug: data.slug,
          name: data.name,
          shortName: data.shortName,
          hasVerticalUnits: data.hasVerticalUnits,
          competitivenessLevel: data.competitivenessLevel,
          workStyleTags: data.workStyleTags,
          careerPriorityTags: data.careerPriorityTags,
          relevantMajors: data.relevantMajors,
          typicalFormations: data.typicalFormations,
          description: data.description,
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: access.actor.id,
          action: "MINISTRY_PROFILE_UPSERT",
          targetType: "MinistryProfile",
          targetId: saved.id,
          metadata: { slug: saved.slug, hasVerticalUnits: saved.hasVerticalUnits },
          ipAddress,
        },
      });

      return NextResponse.json({ message: "Profil instansi disimpan.", saved });
    }

    const pkg = await prisma.tryoutPackage.update({
      where: { id: data.id },
      data: {
        isPublished: data.isPublished,
        publishedAt: data.isPublished ? new Date() : null,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: access.actor.id,
        action: "TRYOUT_PACKAGE_PUBLISH_TOGGLE",
        targetType: "TryoutPackage",
        targetId: pkg.id,
        metadata: { slug: pkg.slug, isPublished: pkg.isPublished },
        ipAddress,
      },
    });

    return NextResponse.json({ message: "Status publikasi paket diperbarui.", pkg });
  } catch (error) {
    console.error("[POST /api/admin/config]", error);
    return NextResponse.json(
      { error: "Gagal menyimpan konfigurasi." },
      { status: 500 }
    );
  }
}
