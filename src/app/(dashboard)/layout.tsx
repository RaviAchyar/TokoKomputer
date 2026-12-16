import Link from "next/link";
import { Cpu, LogOut } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/actions/auth";
import { createClient } from "@/utils/supabase/server";
import type { ProfileRole } from "@/types/database.types";

const NAV_LINKS = [
  { href: "/admin/products", label: "Produk" },
  { href: "/admin/categories", label: "Kategori" },
  { href: "/admin/products/api-tester", label: "API Tester" },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let fullName = "Pengguna";
  let role: ProfileRole = "customer";

  const hasEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );

  if (hasEnv) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", user.id)
          .maybeSingle();

        fullName =
          profile?.full_name ||
          (typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : user.email?.split("@")[0] ?? "Pengguna");
        role = profile?.role ?? "customer";
      }
    } catch {
      // Fallback aman jika sesi belum tersedia
    }
  }

  const roleLabel =
    role === "admin" ? "Administrator" : role === "staff" ? "Staff Toko" : "Customer";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2 font-semibold text-base hover:opacity-85 transition-opacity"
            >
              <span className="h-8 w-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                <Cpu className="h-4 w-4" />
              </span>
              <span>Toko Komputer Banyuwangi</span>
            </Link>

            <nav
              aria-label="Navigasi Dashboard"
              className="hidden md:flex items-center gap-1 text-sm font-medium text-muted-foreground"
            >
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-1.5 rounded-md hover:text-foreground hover:bg-muted/70 transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="flex items-center gap-2.5 pl-2 border-l border-border">
              <Avatar className="h-8 w-8 border border-border">
                <AvatarFallback className="bg-muted text-xs font-medium text-foreground">
                  {getInitials(fullName)}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-semibold">{fullName}</p>
                <p className="text-[11px] text-muted-foreground">{roleLabel}</p>
              </div>
              <form action={signOutAction}>
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer"
                  title="Keluar"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-6xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
