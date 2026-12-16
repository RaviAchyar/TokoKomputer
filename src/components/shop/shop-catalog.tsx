"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Cpu, HardDrive, Monitor, Search, ShoppingCart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface ShopProductItem {
  id: string;
  sku: string;
  name: string;
  categoryName: string;
  price: number;
  stock: number;
  status: "available" | "low_stock" | "out_of_stock";
  imageUrl: string | null;
}

interface ShopCatalogProps {
  products: ShopProductItem[];
  categories: string[];
  isLoggedIn: boolean;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getCategoryIcon(categoryName: string) {
  const lower = categoryName.toLowerCase();
  if (lower.includes("vga") || lower.includes("gpu")) return Monitor;
  if (lower.includes("storage") || lower.includes("ssd") || lower.includes("ram"))
    return HardDrive;
  return Cpu;
}

export function ShopCatalog({
  products,
  categories,
  isLoggedIn,
}: ShopCatalogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory =
        selectedCategory === "Semua" || item.categoryName === selectedCategory;
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.categoryName.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [products, searchQuery, selectedCategory]);

  const allCategories = ["Semua", ...categories];

  return (
    <div className="space-y-6">
      {/* Bilah Pencarian & Filter Kategori */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari processor, VGA, RAM, SSD..."
            className="pl-9 h-10 text-sm"
            aria-label="Cari produk sparepart komputer"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allCategories.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer",
                  isActive
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted/60"
                )}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Informasi Jumlah Hasil */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Menampilkan <strong className="text-foreground">{filteredProducts.length}</strong>{" "}
          produk sparepart komputer
        </span>
        {!isLoggedIn && (
          <span>
            Login diperlukan untuk melihat detail spesifikasi &amp; melakukan pembelian.
          </span>
        )}
      </div>

      {/* Grid Katalog Produk */}
      {filteredProducts.length === 0 ? (
        <Card className="border-dashed bg-card">
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            Produk yang Anda cari tidak ditemukan. Coba ubah kata kunci atau pilih
            kategori lain.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProducts.map((product) => {
            const Icon = getCategoryIcon(product.categoryName);
            const isOutOfStock = product.status === "out_of_stock" || product.stock <= 0;
            const detailHref = isLoggedIn
              ? `/products/${product.id}`
              : `/login?next=${encodeURIComponent(`/products/${product.id}`)}&reason=auth_required`;
            const cartHref = isLoggedIn
              ? `/cart?add=${encodeURIComponent(product.id)}`
              : `/login?next=${encodeURIComponent("/cart")}&reason=auth_required`;

            return (
              <Card
                key={product.id}
                className="flex flex-col overflow-hidden bg-card border-border hover:shadow-md transition-shadow"
              >
                {/* Area Gambar Produk */}
                <div className="relative h-44 bg-muted/50 border-b border-border flex items-center justify-center overflow-hidden">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Icon className="h-10 w-10 stroke-[1.5]" />
                      <span className="text-[11px] font-medium">
                        {product.categoryName}
                      </span>
                    </div>
                  )}
                  <Badge
                    variant="outline"
                    className={cn(
                      "absolute top-3 right-3 text-[11px] font-medium bg-background/90",
                      isOutOfStock
                        ? "text-destructive border-destructive/30"
                        : "text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                    )}
                  >
                    {isOutOfStock ? "Stok Habis" : `Stok: ${product.stock}`}
                  </Badge>
                </div>

                <CardHeader className="p-4 pb-2 space-y-1">
                  <span className="text-xs text-muted-foreground font-medium">
                    {product.categoryName}
                  </span>
                  <h3 className="text-sm font-semibold leading-snug line-clamp-2">
                    {product.name}
                  </h3>
                </CardHeader>

                <CardContent className="p-4 pt-1 flex-1">
                  <p className="text-base font-bold text-foreground">
                    {formatRupiah(product.price)}
                  </p>
                </CardContent>

                <CardFooter className="p-4 pt-0 flex items-center gap-2">
                  <Link
                    href={detailHref}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "flex-1 text-xs font-medium"
                    )}
                  >
                    Lihat Detail
                  </Link>
                  <Link
                    href={cartHref}
                    aria-disabled={isOutOfStock}
                    className={cn(
                      buttonVariants({ size: "sm" }),
                      "text-xs font-medium gap-1.5",
                      isOutOfStock && "pointer-events-none opacity-50"
                    )}
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    Beli
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
