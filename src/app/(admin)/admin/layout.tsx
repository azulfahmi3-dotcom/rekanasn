import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyRoleAccess } from "@/server/auth/guards";
import { EditorialHeader } from "@/components/layout/editorial-header";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const access = await verifyRoleAccess(["ADMIN", "CONTENT_EDITOR"]);
  if (!access.ok) {
    redirect(access.status === 401 ? "/masuk" : "/dashboard");
  }

  const isSuperAdmin = access.actor.role === "ADMIN";

  const navLinks = [
    { href: "/admin", label: "Ringkasan", visible: true },
    { href: "/admin/import", label: "Bulk Import Soal", visible: true },
    { href: "/admin/konfigurasi", label: "Paket & Konfigurasi", visible: true },
    { href: "/admin/transaksi", label: "Transaksi & Aktivasi", visible: isSuperAdmin },
    { href: "/admin/pengguna", label: "Pengguna & Export CSV", visible: isSuperAdmin },
  ].filter((l) => l.visible);

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />
      <div className="border-b border-stone bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 overflow-x-auto px-4 py-2.5 sm:px-6">
          <nav aria-label="Navigasi Admin" className="flex items-center gap-1.5">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-xs font-bold text-navy hover:bg-paper"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <span className="shrink-0 rounded-md bg-navy px-2.5 py-1 text-[11px] font-bold text-white">
            Role: {access.actor.role}
          </span>
        </div>
      </div>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        {children}
      </main>
    </div>
  );
}
