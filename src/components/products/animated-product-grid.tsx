"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowUpRight, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedConfirmModal } from "@/components/products/animated-confirm-modal";
import { containerVariants, productCardVariants } from "@/lib/animations";
import type { Database, ProductStatus } from "@/types/database.types";

type ProductRow = Database["public"]["Tables"]["products"]["Row"];

interface AnimatedProductGridProps {
  products: ProductRow[];
  isAdmin: boolean;
  search?: string;
  onDeleteProduct: (id: string) => Promise<void>;
  onToggleStatus: (id: string, currentStatus: ProductStatus) => Promise<void>;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getStatusBadgeClass(status: ProductStatus): string {
  if (status === "available") {
    return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
  }
  if (status === "low_stock") {
    return "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30";
  }
  return "bg-destructive/15 text-destructive border-destructive/30";
}

function getStatusLabel(status: ProductStatus): string {
  if (status === "available") return "Tersedia";
  if (status === "low_stock") return "Menipis";
  return "Habis";
}

const reducedMotionCardVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

export function AnimatedProductGrid({
  products,
  isAdmin,
  search,
  onDeleteProduct,
  onToggleStatus,
}: AnimatedProductGridProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isPending, startTransition] = useTransition();
  const [productToDelete, setProductToDelete] = useState<ProductRow | null>(
    null
  );

  const handleConfirmDelete = () => {
    if (!productToDelete) return;
    const targetId = productToDelete.id;
    startTransition(async () => {
      await onDeleteProduct(targetId);
      setProductToDelete(null);
    });
  };

  if (products.length === 0) {
    return (
      <Card className="border-border/80 border-dashed bg-card">
        <CardContent className="p-8 text-center text-xs text-muted-foreground">
          {search
            ? `Tidak ditemukan produk dengan kata kunci "${search}".`
            : "Belum ada produk di database. Tambahkan produk baru di formulir sebelah kiri atau jalankan seed SQL."}
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 md:grid-cols-2 gap-4"
    >
      <AnimatePresence mode="popLayout">
        {products.map((product) => (
          <motion.div
            key={product.id}
            layout={!prefersReducedMotion}
            variants={
              prefersReducedMotion
                ? reducedMotionCardVariants
                : productCardVariants
            }
            exit="exit"
            whileHover={prefersReducedMotion ? undefined : { y: -3 }}
          >
            <Card className="h-full bg-card border-border/80 hover:border-primary/40 hover:shadow-md transition-colors">
              <CardHeader className="p-4 pb-2 flex flex-row items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <span className="text-[11px] font-mono text-muted-foreground block">
                    {product.sku}
                  </span>
                  <CardTitle className="text-sm font-semibold leading-snug">
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="hover:text-primary transition-colors inline-flex items-center gap-1"
                    >
                      <span className="truncate">{product.name}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    </Link>
                  </CardTitle>
                </div>

                <Badge
                  variant="outline"
                  className={`text-[10px] shrink-0 ${getStatusBadgeClass(
                    product.status
                  )}`}
                >
                  {getStatusLabel(product.status)}
                </Badge>
              </CardHeader>

              <CardContent className="p-4 pt-2 flex items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold tracking-tight">
                    {formatRupiah(product.price)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Stok: {product.stock} unit
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        await onToggleStatus(product.id, product.status);
                      })
                    }
                    className="h-8 w-8 cursor-pointer"
                    title="Ubah status tersedia/habis"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </Button>

                  {isAdmin && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isPending}
                      onClick={() => setProductToDelete(product)}
                      className="h-8 w-8 text-destructive hover:text-destructive cursor-pointer"
                      title="Hapus produk (Admin)"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>

      <AnimatedConfirmModal
        isOpen={Boolean(productToDelete)}
        onClose={() => setProductToDelete(null)}
        onConfirm={handleConfirmDelete}
        isPending={isPending}
        title="Hapus Produk Sparepart?"
        description={
          productToDelete
            ? `Apakah Anda yakin ingin menghapus "${productToDelete.name}" (${productToDelete.sku}) dari katalog Toko Komputer Banyuwangi? Tindakan ini tidak dapat dibatalkan.`
            : ""
        }
      />
    </motion.div>
  );
}
