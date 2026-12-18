import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireOnboardedUser } from "@/server/auth/guards";
import {
  CatServiceError,
  getActiveAttemptPayload,
} from "@/server/services/cat.service";
import { CatExamShell } from "@/components/cat/cat-exam-shell";

export const metadata: Metadata = {
  title: "Ujian CAT SKD",
};

export const dynamic = "force-dynamic";

export default async function CatExamPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const actor = await requireOnboardedUser();
  const { attemptId } = await params;

  let payload;
  try {
    payload = await getActiveAttemptPayload(actor.id, attemptId);
  } catch (error) {
    if (error instanceof CatServiceError && error.statusCode === 404) {
      notFound();
    }
    throw error;
  }

  if (payload.status !== "IN_PROGRESS") {
    redirect(`/ujian/${attemptId}/pembahasan`);
  }

  return (
    <CatExamShell
      attemptId={payload.attemptId}
      packageTitle={payload.packageTitle}
      expiresAtIso={payload.expiresAt}
      serverNowIso={payload.serverNow}
      questions={payload.questions}
      initialServerAnswers={payload.savedAnswers}
    />
  );
}
