"use client";

import * as React from "react";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ShareResultButtonProps {
  cardImageUrl: string;
  downloadFilename: string;
  whatsappText: string;
}

export function ShareResultButton({
  cardImageUrl,
  downloadFilename,
  whatsappText,
}: ShareResultButtonProps) {
  const [copied, setCopied] = React.useState(false);

  async function handleCopyWhatsapp() {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback: buka WhatsApp share URL langsung
      window.open(
        `https://wa.me/?text=${encodeURIComponent(whatsappText)}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <a
        href={cardImageUrl}
        download={downloadFilename}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-navy px-4 text-sm font-semibold text-white transition-colors hover:bg-navy-hover"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Unduh IG Story (1080×1920)
      </a>

      <Button variant="outline" size="sm" onClick={handleCopyWhatsapp}>
        {copied ? (
          <>
            <Check className="h-4 w-4 text-emerald" aria-hidden="true" />
            Teks WA Disalin
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" aria-hidden="true" />
            Salin Teks WhatsApp
          </>
        )}
      </Button>

      <a
        href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-emerald/40 bg-emerald-soft px-3.5 text-sm font-semibold text-emerald hover:bg-emerald/15"
      >
        <Share2 className="h-4 w-4" aria-hidden="true" />
        Kirim ke WA
      </a>

      <span className="sr-only" aria-live="polite">
        {copied ? "Teks hasil berhasil disalin ke papan klip." : ""}
      </span>
    </div>
  );
}
