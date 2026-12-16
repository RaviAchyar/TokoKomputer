import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Cpu, ShieldCheck, ShoppingCart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { createClient } from "@/utils/supabase/server";
import { cn } from "@/lib/utils";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function CustomerProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const hasEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );

  if (!hasEnv) {
    redirect(`/login?next=${encodeURIComponent(`/products/${id}`)}&reason=auth_required`);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Validasi akses backend/server: Guest tidak boleh membuka detail produk
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/products/${id}`)}&reason=auth_required`);
  }

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq(isUuid ? "id" : "slug", id)
    .eq("is_active", true)
    .maybeSingle();

  if (!product) {
    notFound();
  }

  const isOutOfStock = product.status === "out_of_stock" || product.stock <= 0;

  return (
    <div className="min-h-screen bg-background text-foreground px-4 sm:px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Katalog Toko
        </Link>

        <Card className="bg-card border-border">
          <div className="grid grid-cols-1 md:grid-cols-2">
            <div className="bg-muted/40 border-b md:border-b-0 md:border-r border-border flex items-center justify-center min-h-[260px] p-6">
              {product.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="max-h-72 w-full object-contain rounded-md"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <Cpu className="h-14 w-14 stroke-[1.5]" />
                  <span className="text-xs font-mono">{product.sku}</span>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between">
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-muted-foreground">
                    SKU: {product.sku}
                  </span>
                  <Badge variant={isOutOfStock ? "secondary" : "outline"}>
                    {isOutOfStock ? "Stok Habis" : `Tersedia (${product.stock} unit)`}
                  </Badge>
                </div>
                <CardTitle className="text-xl font-bold leading-snug">
                  {product.name}
                </CardTitle>
                <p className="text-2xl font-bold text-foreground pt-1">
                  {formatRupiah(product.price)}
                </p>
              </CardHeader>

              <CardContent className="space-y-4 text-sm">
                <p className="text-muted-foreground leading-relaxed">
                  {product.description ||
                    "Komponen sparepart komputer original bergaransi resmi dari Toko Komputer Banyuwangi."}
                </p>

                <Separator />

                <div className="space-y-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Spesifikasi Teknis
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    {product.specs || "Informasi spesifikasi lengkap tersedia di toko."}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Garansi resmi distributor Indonesia</span>
                </div>

                <div className="pt-2">
                  <Link
                    href={`/cart?add=${encodeURIComponent(product.id)}`}
                    aria-disabled={isOutOfStock}
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "w-full gap-2 text-sm font-medium",
                      isOutOfStock && "pointer-events-none opacity-50"
                    )}
                  >
                    <ShoppingCart className="h-4 w-4" />
                    {isOutOfStock ? "Stok Sedang Habis" : "Tambah ke Keranjang"}
                  </Link>
                </div>
              </CardContent>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
