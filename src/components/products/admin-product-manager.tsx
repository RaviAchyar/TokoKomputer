"use client";

import { useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { deleteProductAction } from "@/actions/products";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProductFormModal } from "@/components/products/product-form-modal";
import { AnimatedConfirmModal } from "@/components/products/animated-confirm-modal";
import type { Database } from "@/types/database.types";

type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];
type ProductRow = Database["public"]["Tables"]["products"]["Row"];

interface AdminProductManagerProps {
  products: ProductRow[];
  categories: CategoryRow[];
  isAdmin: boolean;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function AdminProductManager({
  products,
  categories,
  isAdmin,
}: AdminProductManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductRow | null>(null);
  const [productToDelete, setProductToDelete] = useState<ProductRow | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((cat) => map.set(cat.id, cat.name));
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCat =
        selectedCategory === "all" || item.category_id === selectedCategory;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, searchQuery, selectedCategory]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
  };

  const openEditModal = (product: ProductRow) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!productToDelete) return;
    const id = productToDelete.id;
    startDeleteTransition(async () => {
      const result = await deleteProductAction(id);
      setProductToDelete(null);
      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });
    });
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <Alert
          variant={feedback.type === "error" ? "destructive" : "default"}
          className={
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
              : ""
          }
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <AlertDescription className="text-xs font-medium">
            {feedback.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Bilah Pencarian, Filter Kategori, dan Tombol Tambah Produk */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama produk, merek, SKU..."
              className="pl-9 h-9 text-xs"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter kategori produk"
            className="h-9 rounded-md border border-input bg-background px-3 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {isAdmin && (
          <Button
            type="button"
            size="sm"
            onClick={openCreateModal}
            className="h-9 text-xs font-medium gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            Tambah Produk
          </Button>
        )}
      </div>

      {/* Tabel Daftar Produk */}
      <Card className="border-border bg-card overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs w-16">Foto</TableHead>
                <TableHead className="text-xs">Nama Produk</TableHead>
                <TableHead className="text-xs">Kategori</TableHead>
                <TableHead className="text-xs">Harga</TableHead>
                <TableHead className="text-xs">Stok</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-32 text-center text-xs text-muted-foreground"
                  >
                    Belum ada produk yang cocok. Klik{" "}
                    <strong>Tambah Produk</strong> untuk menambahkan sparepart
                    baru ke database Supabase.
                  </TableCell>
                </TableRow>
              ) : (
                filteredProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="py-2.5">
                      <div className="h-11 w-11 rounded-md border border-border bg-muted/50 flex items-center justify-center overflow-hidden">
                        {product.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Cpu className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="py-2.5">
                      <p className="text-xs font-semibold leading-snug">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {product.brand ? `${product.brand} • ` : ""}
                        <span className="font-mono">{product.sku}</span>
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      {categoryMap.get(product.category_id) ?? "Umum"}
                    </TableCell>
                    <TableCell className="text-xs font-semibold">
                      {formatRupiah(product.price)}
                    </TableCell>
                    <TableCell className="text-xs">{product.stock}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          product.is_active
                            ? "text-[11px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                            : "text-[11px] bg-muted text-muted-foreground border-border"
                        }
                      >
                        {product.is_active ? "Aktif" : "Non-Aktif"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {isAdmin ? (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditModal(product)}
                            className="h-8 w-8 cursor-pointer"
                            title="Edit produk"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setProductToDelete(product)}
                            className="h-8 w-8 text-destructive hover:text-destructive cursor-pointer"
                            title="Hapus produk"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          Read-only
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modal Tambah / Edit Produk */}
      <ProductFormModal
        key={editingProduct?.id ?? "create"}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categories={categories}
        product={editingProduct}
      />

      {/* Modal Konfirmasi Hapus */}
      <AnimatedConfirmModal
        isOpen={Boolean(productToDelete)}
        onClose={() => setProductToDelete(null)}
        onConfirm={handleConfirmDelete}
        isPending={isDeleting}
        title="Hapus Produk?"
        description={
          productToDelete
            ? `Apakah Anda yakin ingin menghapus "${productToDelete.name}" dari katalog Toko Komputer Banyuwangi?`
            : ""
        }
      />
    </div>
  );
}
