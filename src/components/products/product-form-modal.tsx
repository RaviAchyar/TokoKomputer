"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, X } from "lucide-react";
import { createProductAction, updateProductAction } from "@/actions/products";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Database } from "@/types/database.types";

type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];
type ProductRow = Database["public"]["Tables"]["products"]["Row"];

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CategoryRow[];
  product?: ProductRow | null;
}

function SubmitButton({ isEdit }: { isEdit: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-9 text-xs font-medium gap-2 cursor-pointer"
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {pending
        ? "Menyimpan..."
        : isEdit
          ? "Simpan Perubahan"
          : "Simpan Produk"}
    </Button>
  );
}

export function ProductFormModal({
  isOpen,
  onClose,
  categories,
  product,
}: ProductFormModalProps) {
  const isEdit = Boolean(product);
  const actionFn = isEdit ? updateProductAction : createProductAction;
  const [state, formAction] = useActionState(actionFn, null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    product?.image_url ?? null
  );

  useEffect(() => {
    setPreviewUrl(product?.image_url ?? null);
  }, [product, isOpen]);

  useEffect(() => {
    if (state?.success) {
      const timer = setTimeout(() => {
        onClose();
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [state?.success, onClose]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-card text-card-foreground shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <div>
            <h2 className="text-base font-semibold">
              {isEdit ? "Edit Produk Sparepart" : "Tambah Produk Baru"}
            </h2>
            <p className="text-xs text-muted-foreground">
              Data dan gambar produk akan langsung tersimpan ke Supabase.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form action={formAction} className="p-6 space-y-4">
          {isEdit && product && (
            <>
              <input type="hidden" name="id" value={product.id} />
              <input
                type="hidden"
                name="existing_image_url"
                value={product.image_url ?? ""}
              />
            </>
          )}

          {state?.success && (
            <Alert className="bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription className="text-xs font-medium">
                {state.message}
              </AlertDescription>
            </Alert>
          )}

          {state && !state.success && !state.errors && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs font-medium">
                {state.message}
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="prod-name" className="text-xs font-medium">
                Nama Produk *
              </Label>
              <Input
                id="prod-name"
                name="name"
                defaultValue={product?.name ?? ""}
                placeholder="Contoh: AMD Ryzen 5 5600X 6-Core Processor"
                required
              />
              {state?.errors?.name && (
                <p className="text-xs text-destructive">{state.errors.name[0]}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-category" className="text-xs font-medium">
                Kategori *
              </Label>
              <select
                id="prod-category"
                name="category_id"
                defaultValue={product?.category_id ?? categories.find((c) => c.is_active)?.id ?? ""}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {categories
                  .filter((cat) => cat.is_active || cat.id === product?.category_id)
                  .map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                      {!cat.is_active ? " (Non-Aktif)" : ""}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-brand" className="text-xs font-medium">
                Merek / Brand
              </Label>
              <Input
                id="prod-brand"
                name="brand"
                defaultValue={product?.brand ?? ""}
                placeholder="Contoh: AMD, ASUS, Kingston, Samsung"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-price" className="text-xs font-medium">
                Harga (Rp) *
              </Label>
              <Input
                id="prod-price"
                name="price"
                type="number"
                min={0}
                step={1000}
                defaultValue={product?.price ?? ""}
                placeholder="2150000"
                required
              />
              {state?.errors?.price && (
                <p className="text-xs text-destructive">{state.errors.price[0]}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-stock" className="text-xs font-medium">
                Stok *
              </Label>
              <Input
                id="prod-stock"
                name="stock"
                type="number"
                min={0}
                defaultValue={product?.stock ?? 10}
                required
              />
              {state?.errors?.stock && (
                <p className="text-xs text-destructive">{state.errors.stock[0]}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-sku" className="text-xs font-medium">
                SKU (Opsional)
              </Label>
              <Input
                id="prod-sku"
                name="sku"
                defaultValue={product?.sku ?? ""}
                placeholder="Otomatis jika dikosongkan"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-active" className="text-xs font-medium">
                Status Tampil di Toko
              </Label>
              <select
                id="prod-active"
                name="is_active"
                defaultValue={product?.is_active === false ? "false" : "true"}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="true">Aktif (Tampil di Toko)</option>
                <option value="false">Tidak Aktif (Disembunyikan)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-desc" className="text-xs font-medium">
              Deskripsi Produk
            </Label>
            <Textarea
              id="prod-desc"
              name="description"
              rows={2}
              defaultValue={product?.description ?? ""}
              placeholder="Deskripsi singkat keunggulan produk..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-specs" className="text-xs font-medium">
              Spesifikasi Produk (1 baris per spesifikasi, format Key: Value)
            </Label>
            <Textarea
              id="prod-specs"
              name="specs"
              rows={3}
              defaultValue={product?.specs ?? ""}
              placeholder={"Socket: AM4\nCore / Thread: 6 Core / 12 Thread\nGaransi: Resmi 3 Tahun"}
            />
          </div>

          {/* Upload Gambar ke Supabase Storage */}
          <div className="space-y-2">
            <Label htmlFor="prod-image" className="text-xs font-medium">
              Upload Gambar Produk (JPG, PNG, WebP • Maks. 5 MB)
            </Label>
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 rounded-lg border border-border bg-muted/50 flex items-center justify-center overflow-hidden shrink-0">
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Preview produk"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-6 w-6 text-muted-foreground" />
                )}
              </div>
              <Input
                id="prod-image"
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="text-xs cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-9 text-xs cursor-pointer"
            >
              Batal
            </Button>
            <SubmitButton isEdit={isEdit} />
          </div>
        </form>
      </div>
    </div>
  );
}
