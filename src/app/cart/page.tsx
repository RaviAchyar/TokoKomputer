import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/utils/supabase/server";
import { cn } from "@/lib/utils";

export default async function CartPage() {
  const hasEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );

  if (!hasEnv) {
    redirect("/login?next=%2Fcart&reason=auth_required");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Validasi akses backend/server: Guest tidak boleh mengakses keranjang belanja
  if (!user) {
    redirect("/login?next=%2Fcart&reason=auth_required");
  }

  return (
    <div className="min-h-screen bg-background text-foreground px-4 sm:px-6 py-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Toko Komputer Banyuwangi
        </Link>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Keranjang Belanja
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              Keranjang belanja Anda saat ini masih kosong. Pilih komponen
              sparepart komputer dari katalog untuk mulai berbelanja.
            </p>
            <Link
              href="/"
              className={cn(buttonVariants({ size: "sm" }), "text-xs font-medium")}
            >
              Jelajahi Katalog Produk
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
