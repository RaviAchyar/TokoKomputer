import Link from "next/link";
import {
  Clock,
  Cpu,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShopCatalog, type ShopProductItem } from "@/components/shop/shop-catalog";
import { signOutAction } from "@/actions/auth";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/server";
import type { ProfileRole } from "@/types/database.types";

interface AuthenticatedUserSummary {
  fullName: string;
  initials: string;
  role: ProfileRole;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

async function getShopData() {
  const hasEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );

  if (!hasEnv) {
    return {
      user: null as AuthenticatedUserSummary | null,
      products: [] as ShopProductItem[],
      categories: [] as string[],
    };
  }

  try {
    const supabase = await createClient();
    const [userRes, categoriesRes, productsRes] = await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from("categories")
        .select("id, name")
        .eq("is_active", true)
        .order("name", { ascending: true }),
      supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false }),
    ]);

    const rawUser = userRes.data.user;
    let user: AuthenticatedUserSummary | null = null;

    if (rawUser) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", rawUser.id)
        .maybeSingle();

      const fullName =
        profile?.full_name ||
        (typeof rawUser.user_metadata?.full_name === "string"
          ? rawUser.user_metadata.full_name
          : rawUser.email?.split("@")[0] ?? "Pelanggan");

      user = {
        fullName,
        initials: getInitials(fullName),
        role: profile?.role ?? "customer",
      };
    }

    const categoryMap = new Map<string, string>();
    (categoriesRes.data ?? []).forEach((c) => categoryMap.set(c.id, c.name));

    const dbProducts: ShopProductItem[] = (productsRes.data ?? []).map((p) => ({
      id: p.slug || p.id,
      sku: p.sku,
      name: p.name,
      categoryName: categoryMap.get(p.category_id) ?? "Komponen PC",
      price: p.price,
      stock: p.stock,
      status: p.status,
      imageUrl: p.image_url,
    }));

    const categoryNames = (categoriesRes.data ?? []).map((c) => c.name);

    return {
      user,
      products: dbProducts,
      categories: categoryNames,
    };
  } catch {
    return {
      user: null as AuthenticatedUserSummary | null,
      products: [] as ShopProductItem[],
      categories: [] as string[],
    };
  }
}

export default async function ShopHomePage() {
  const { user, products, categories } = await getShopData();
  const isLoggedIn = Boolean(user);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Navbar Toko */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2 font-semibold text-base text-foreground hover:opacity-85 transition-opacity"
            >
              <span className="h-8 w-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                <Cpu className="h-4 w-4" />
              </span>
              <span>Toko Komputer Banyuwangi</span>
            </Link>

            <nav
              aria-label="Navigasi Toko"
              className="hidden md:flex items-center gap-5 text-sm font-medium text-muted-foreground"
            >
              <Link href="/" className="text-foreground">
                Katalog
              </Link>
              <Link
                href={isLoggedIn ? "/cart" : "/login?next=%2Fcart&reason=auth_required"}
                className="hover:text-foreground transition-colors inline-flex items-center gap-1.5"
              >
                <ShoppingCart className="h-4 w-4" />
                Keranjang
              </Link>
              {user?.role === "admin" && (
                <Link
                  href="/admin/products"
                  className="hover:text-foreground transition-colors inline-flex items-center gap-1.5"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard Admin
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            {user ? (
              <div className="flex items-center gap-2.5 pl-2 border-l border-border">
                <Avatar className="h-8 w-8 border border-border">
                  <AvatarFallback className="text-xs font-medium bg-muted">
                    {user.initials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:inline text-sm font-medium">
                  {user.fullName}
                </span>
                <form action={signOutAction}>
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs gap-1 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Keluar</span>
                  </Button>
                </form>
              </div>
            ) : (
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "text-xs font-medium gap-1.5"
                )}
              >
                <LogIn className="h-3.5 w-3.5" />
                Masuk / Daftar
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Banner Informasi Umum Toko */}
      <section className="border-b border-border bg-muted/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Sparepart &amp; Komponen PC Original Banyuwangi
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Jelajahi katalog processor, kartu grafis, RAM, SSD, dan komponen
              komputer bergaransi resmi. Cek harga transparan dan ketersediaan
              stok langsung dari toko kami.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 gap-2 text-xs text-muted-foreground shrink-0">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-foreground shrink-0" />
              <span>Jl. Ahmad Yani, Banyuwangi, Jawa Timur</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-foreground shrink-0" />
              <span>Buka Setiap Hari: 09.00 – 20.00 WIB</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-foreground shrink-0" />
              <span>Garansi Resmi Distributor &amp; Konsultasi Rakit PC</span>
            </div>
          </div>
        </div>
      </section>

      {/* Area Utama Katalog Produk */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8">
        <ShopCatalog
          products={products}
          categories={categories}
          isLoggedIn={isLoggedIn}
        />
      </main>

      {/* Footer Sederhana */}
      <footer className="border-t border-border bg-muted/30 py-6 text-center text-xs text-muted-foreground">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          &copy; {new Date().getFullYear()} Toko Komputer Banyuwangi. Semua hak
          dilindungi.
        </div>
      </footer>
    </div>
  );
}
