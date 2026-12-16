"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createProductAction } from "@/actions/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CheckCircle2, AlertCircle, Loader2, PlusCircle } from "lucide-react";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      disabled={pending}
      className="w-full h-9 text-xs font-bold gap-2 cursor-pointer"
    >
      {pending ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Menyimpan ke Server...</span>
        </>
      ) : (
        <span>Simpan Produk</span>
      )}
    </Button>
  );
}

export function CreateProductForm() {
  const [state, formAction] = useActionState(createProductAction, null);

  return (
    <Card className="border border-border/80 shadow-sm bg-card/90 backdrop-blur-sm">
      <CardHeader className="p-5 pb-3">
        <CardTitle className="text-base font-bold flex items-center gap-2">
          <PlusCircle className="w-4 h-4 text-indigo-500" />
          <span>Tambah Produk Sparepart</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5 pt-2">
        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-semibold">
              Nama Produk
            </Label>
            <Input
              id="name"
              name="name"
              placeholder="Contoh: AMD Ryzen 7 7800X3D..."
              className={
                state?.errors?.name
                  ? "border-destructive focus-visible:ring-destructive"
                  : ""
              }
            />
            {state?.errors?.name && (
              <p className="text-xs text-destructive font-medium flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{state.errors.name[0]}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sku" className="text-xs font-semibold">
                SKU (Opsional)
              </Label>
              <Input id="sku" name="sku" placeholder="CPU-AMD-7800X3D" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status" className="text-xs font-semibold">
                Status Stok
              </Label>
              <select
                id="status"
                name="status"
                defaultValue="available"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="available">Tersedia</option>
                <option value="low_stock">Stok Menipis</option>
                <option value="out_of_stock">Habis</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="price" className="text-xs font-semibold">
                Harga (Rp)
              </Label>
              <Input
                id="price"
                name="price"
                type="number"
                min={0}
                step={1000}
                placeholder="2150000"
                className={
                  state?.errors?.price
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }
              />
              {state?.errors?.price && (
                <p className="text-xs text-destructive font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{state.errors.price[0]}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stock" className="text-xs font-semibold">
                Stok
              </Label>
              <Input
                id="stock"
                name="stock"
                type="number"
                min={0}
                defaultValue={10}
                className={
                  state?.errors?.stock
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }
              />
              {state?.errors?.stock && (
                <p className="text-xs text-destructive font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{state.errors.stock[0]}</span>
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="specs" className="text-xs font-semibold">
              Spesifikasi Teknis (Opsional)
            </Label>
            <Textarea
              id="specs"
              name="specs"
              rows={2}
              placeholder="Socket AM5, 8 Core / 16 Thread, Garansi Resmi 3 Tahun"
            />
          </div>

          <SubmitButton />

          {state?.success && (
            <Alert className="bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <AlertTitle className="text-xs font-bold">Berhasil</AlertTitle>
              <AlertDescription className="text-xs">
                {state.message}
              </AlertDescription>
            </Alert>
          )}

          {state && !state.success && !state.errors && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle className="text-xs font-bold">Gagal</AlertTitle>
              <AlertDescription className="text-xs">
                {state.message}
              </AlertDescription>
            </Alert>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
