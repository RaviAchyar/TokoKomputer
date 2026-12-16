"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, X } from "lucide-react";
import {
  createCategoryAction,
  updateCategoryAction,
} from "@/actions/categories";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Database } from "@/types/database.types";

type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];

interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  category?: CategoryRow | null;
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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
          : "Simpan Kategori"}
    </Button>
  );
}

export function CategoryFormModal({
  isOpen,
  onClose,
  category,
}: CategoryFormModalProps) {
  const isEdit = Boolean(category);
  const actionFn = isEdit ? updateCategoryAction : createCategoryAction;
  const [state, formAction] = useActionState(actionFn, null);
  const [nameValue, setNameValue] = useState(category?.name ?? "");
  const [slugValue, setSlugValue] = useState(category?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    category?.image_url ?? null
  );

  useEffect(() => {
    setNameValue(category?.name ?? "");
    setSlugValue(category?.slug ?? "");
    setSlugTouched(Boolean(category));
    setPreviewUrl(category?.image_url ?? null);
  }, [category, isOpen]);

  useEffect(() => {
    if (state?.success) {
      const timer = setTimeout(() => {
        onClose();
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [state?.success, onClose]);

  if (!isOpen) return null;

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setNameValue(val);
    if (!slugTouched) {
      setSlugValue(toSlug(val));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-card text-card-foreground shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <div>
            <h2 className="text-base font-semibold">
              {isEdit ? "Edit Kategori Produk" : "Tambah Kategori Baru"}
            </h2>
            <p className="text-xs text-muted-foreground">
              Kategori aktif akan otomatis muncul di formulir produk dan halaman
              toko.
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
          {isEdit && category && (
            <>
              <input type="hidden" name="id" value={category.id} />
              <input
                type="hidden"
                name="existing_image_url"
                value={category.image_url ?? ""}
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

          <div className="space-y-1.5">
            <Label htmlFor="cat-name" className="text-xs font-medium">
              Nama Kategori *
            </Label>
            <Input
              id="cat-name"
              name="name"
              value={nameValue}
              onChange={handleNameChange}
              placeholder="Contoh: Power Supply, Monitor, Casing"
              required
            />
            {state?.errors?.name && (
              <p className="text-xs text-destructive">{state.errors.name[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-slug" className="text-xs font-medium">
              Slug URL (Otomatis dari nama)
            </Label>
            <Input
              id="cat-slug"
              name="slug"
              value={slugValue}
              onChange={(e) => {
                setSlugTouched(true);
                setSlugValue(e.target.value);
              }}
              placeholder="power-supply"
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-active" className="text-xs font-medium">
              Status Kategori
            </Label>
            <select
              id="cat-active"
              name="is_active"
              defaultValue={category?.is_active === false ? "false" : "true"}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="true">Aktif (Tampil di Toko &amp; Form Produk)</option>
              <option value="false">Non-Aktif (Disembunyikan)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-desc" className="text-xs font-medium">
              Deskripsi Kategori
            </Label>
            <Textarea
              id="cat-desc"
              name="description"
              rows={2}
              defaultValue={category?.description ?? ""}
              placeholder="Deskripsi singkat kategori sparepart komputer..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cat-image" className="text-xs font-medium">
              Gambar Kategori (Opsional • JPG, PNG, WebP • Maks. 3 MB)
            </Label>
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-lg border border-border bg-muted/50 flex items-center justify-center overflow-hidden shrink-0">
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Preview kategori"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
              <Input
                id="cat-image"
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
