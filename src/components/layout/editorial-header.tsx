import Link from "next/link";
import { getCurrentActor } from "@/server/auth/guards";

export async function EditorialHeader() {
  const actor = await getCurrentActor();

  return (
    <header className="sticky top-0 z-40 border-b border-stone bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href={actor ? "/dashboard" : "/"}
          className="flex items-center gap-2.5 tap-target focus-visible:rounded-md"
        >
          {/* Emblem geometris editorial sederhana (anti-AI slop) */}
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-md bg-navy text-xs font-extrabold tracking-tight text-white"
          >
            RA
          </span>
          <span className="text-lg font-extrabold tracking-tight text-navy">
            Rekan<span className="text-emerald">ASN</span>
          </span>
        </Link>

        <nav aria-label="Utama" className="flex items-center gap-2 sm:gap-3">
          {actor ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-ink hover:bg-stone/40"
              >
                Dashboard
              </Link>
              <Link
                href="/pengaturan"
                className="inline-flex min-h-11 items-center rounded-lg border border-stone bg-surface px-3.5 text-sm font-semibold text-navy hover:bg-paper"
              >
                {actor.tier === "PREMIUM_LIFETIME" ? "Premium" : "Akun"}
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/masuk"
                className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-navy hover:bg-stone/40"
              >
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg bg-navy px-3.5 text-sm font-semibold text-white hover:bg-navy-hover sm:px-4"
              >
                Mulai Gratis
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
