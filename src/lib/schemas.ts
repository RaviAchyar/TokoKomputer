import { z } from "zod";

export const PRODUCT_STATUS_VALUES = [
  "available",
  "low_stock",
  "out_of_stock",
] as const;

export const ProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama produk minimal harus 3 karakter")
    .max(120, "Nama produk maksimal 120 karakter"),
  sku: z
    .string()
    .trim()
    .max(40, "SKU maksimal 40 karakter")
    .optional(),
  brand: z
    .string()
    .trim()
    .max(60, "Merek maksimal 60 karakter")
    .default(""),
  category_id: z.string().uuid("Pilih kategori produk yang valid").optional(),
  price: z.coerce
    .number({ message: "Harga harus berupa angka" })
    .min(0, "Harga produk tidak boleh negatif"),
  stock: z.coerce
    .number({ message: "Stok harus berupa angka" })
    .int("Stok harus bilangan bulat")
    .min(0, "Stok tidak boleh negatif")
    .default(0),
  status: z
    .enum(PRODUCT_STATUS_VALUES, {
      message: "Pilih status stok yang valid",
    })
    .default("available"),
  is_active: z.boolean().default(true),
  description: z.string().trim().optional(),
  specs: z.string().trim().optional(),
});

export const productUpdateSchema = ProductSchema.partial();

export type ProductInput = z.infer<typeof ProductSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

export const CategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter")
    .max(60, "Nama kategori maksimal 60 karakter"),
  slug: z
    .string()
    .trim()
    .max(80, "Slug maksimal 80 karakter")
    .optional(),
  description: z.string().trim().max(300, "Deskripsi maksimal 300 karakter").optional(),
  is_active: z.boolean().default(true),
});

export type CategoryInput = z.infer<typeof CategorySchema>;

export type ActionState<T = unknown> = {
  success: boolean;
  message: string;
  errors?: Record<string, string[]>;
  data?: T;
};
