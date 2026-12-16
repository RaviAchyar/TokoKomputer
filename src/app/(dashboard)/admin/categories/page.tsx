import Link from "next/link";
import { Package, Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { AdminCategoryManager } from "@/components/categories/admin-category-manager";
import { createClient } from "@/utils/supabase/server";
import { cn } from "@/lib/utils";
import type { Database, ProfileRole } from "@/types/database.types";

type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];

export default async function AdminCategoriesPage() {
  let role: ProfileRole = "customer";
  let categories: CategoryRow[] = [];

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

    const { data } = await supabase
      .from("categories")
      .select("*")
      .order("name", { ascending: true });

    categories = data ?? [];
  }

  const isAdmin = role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold">Manajemen Kategori</h1>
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
            Kelola kategori sparepart komputer secara dinamis. Kategori aktif
            otomatis tersedia di formulir produk dan halaman toko.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/admin/products"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5 text-xs font-medium"
            )}
          >
            <Package className="h-3.5 w-3.5" />
            Kelola Produk
          </Link>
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
        </div>
      </div>

      <AdminCategoryManager categories={categories} isAdmin={isAdmin} />
    </div>
  );
}
