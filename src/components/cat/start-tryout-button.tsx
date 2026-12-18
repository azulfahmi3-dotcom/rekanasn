"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StartTryoutButtonProps {
  packageSlug?: string;
  drillSubTopicSlug?: string;
  label: string;
  hasActiveAttempt?: boolean;
  variant?: "primary" | "accent" | "outline";
}

export function StartTryoutButton({
  packageSlug,
  drillSubTopicSlug,
  label,
  hasActiveAttempt = false,
  variant = "accent",
}: StartTryoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleStart() {
    setLoading(true);
    setError(null);
    try {
      const endpoint = drillSubTopicSlug ? "/api/rapor/drill" : "/api/cat/start";
      const payload = drillSubTopicSlug
        ? { subTopicSlug: drillSubTopicSlug }
        : { packageSlug };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { attemptId?: string; error?: string };

      if (!res.ok || !data.attemptId) {
        setError(data.error ?? "Tidak dapat memulai sesi ujian.");
        setLoading(false);
        return;
      }

      router.push(`/ujian/${data.attemptId}`);
    } catch {
      setError("Koneksi bermasalah. Coba klik lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Button
        variant={variant}
        size="sm"
        onClick={() => void handleStart()}
        disabled={loading}
      >
        {hasActiveAttempt ? (
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        ) : drillSubTopicSlug ? (
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Play className="h-4 w-4" aria-hidden="true" />
        )}
        {loading ? "Menyiapkan soal..." : label}
      </Button>
      {error ? (
        <p role="alert" className="text-xs font-medium text-brick">
          {error}
        </p>
      ) : null}
    </div>
  );
}
