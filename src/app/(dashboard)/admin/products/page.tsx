import Link from "next/link";
import { Store, Terminal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { AdminProductManager } from "@/components/products/admin-product-manager";
import { createClient } from "@/utils/supabase/server";
import { cn } from "@/lib/utils";
import type { Database, ProfileRole } from "@/types/database.types";

type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];
type ProductRow = Database["public"]["Tables"]["products"]["Row"];

export default async function AdminProductsPage() {
  let role: ProfileRole = "customer";
  let categories: CategoryRow[] = [];
  let products: ProductRow[] = [];

  const hasEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );

  if (hasEnv) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (profile?.role) {
        role = profile.role;
      }
    }

    const [categoriesRes, productsRes] = await Promise.all([
      supabase.from("categories").select("*").order("name", { ascending: true }),
      supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    categories = categoriesRes.data ?? [];
    products = productsRes.data ?? [];
  }

  const isAdmin = role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold">Manajemen Produk</h1>
            <Badge
              variant="outline"
              className={
                isAdmin
                  ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30 font-medium"
                  : "bg-muted text-muted-foreground border-border font-medium"
              }
            >
              {isAdmin ? "Admin" : "Member"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Tambah, ubah, dan hapus produk sparepart komputer Toko Komputer
            Banyuwangi langsung ke database Supabase.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5 text-xs font-medium"
            )}
          >
            <Store className="h-3.5 w-3.5" />
            Lihat Toko
          </Link>
          <Link
            href="/admin/products/api-tester"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5 text-xs font-medium"
            )}
          >
            <Terminal className="h-3.5 w-3.5" />
            API Tester
          </Link>
        </div>
      </div>

      <AdminProductManager
        products={products}
        categories={categories}
        isAdmin={isAdmin}
      />
    </div>
  );
}
