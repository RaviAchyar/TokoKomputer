"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import {
  ProductSchema,
  type ActionState,
  type ProductInput,
} from "@/lib/schemas";
import type { Database, Json, ProductStatus } from "@/types/database.types";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = Date.now().toString(36).slice(-5);
  return `${base || "produk"}-${suffix}`;
}

function parseSpecifications(rawSpecs: string): Json {
  const trimmed = rawSpecs.trim();
  if (!trimmed) return {};

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Json;
    }
  } catch {
    // Parse format baris "Key: Value"
  }

  const result: Record<string, string> = {};
  const lines = trimmed.split(/\r?\n/);
  lines.forEach((line, index) => {
    const clean = line.trim();
    if (!clean) return;
    const colonIdx = clean.indexOf(":");
    if (colonIdx > 0) {
      const key = clean.slice(0, colonIdx).trim();
      const val = clean.slice(colonIdx + 1).trim();
      if (key && val) {
        result[key] = val;
      }
    } else {
      result[`Detail ${index + 1}`] = clean;
    }
  });
  return result;
}

async function verifyAdminSession(supabase: SupabaseClient<Database>) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      error: "Sesi login tidak ditemukan. Silakan login sebagai Admin.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return {
      user: null,
      error: "Akses ditolak. Hanya Admin yang diizinkan mengelola produk.",
    };
  }

  return { user, error: null };
}

async function resolveTargetCategoryId(
  supabase: SupabaseClient<Database>,
  userId: string,
  customCategoryId?: string
): Promise<string> {
  if (customCategoryId) {
    const { data: validCat } = await supabase
      .from("categories")
      .select("id, is_active")
      .eq("id", customCategoryId)
      .maybeSingle();

    if (!validCat) {
      throw new Error("Kategori yang dipilih tidak ditemukan atau sudah dihapus.");
    }
    if (!validCat.is_active) {
      throw new Error(
        "Kategori yang dipilih sedang non-aktif. Pilih kategori aktif lainnya."
      );
    }
    return validCat.id;
  }

  const { data: existingCategory } = await supabase
    .from("categories")
    .select("id")
    .eq("is_active", true)
    .order("name", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existingCategory?.id) {
    return existingCategory.id;
  }

  const { data: createdCategory, error } = await supabase
    .from("categories")
    .insert({
      created_by: userId,
      name: "Komponen Umum",
      slug: `komponen-umum-${Date.now()}`,
      description: "Kategori default untuk produk sparepart komputer.",
    })
    .select("id")
    .single();

  if (error || !createdCategory) {
    throw new Error(
      error?.message || "Gagal menyiapkan kategori default produk."
    );
  }

  return createdCategory.id;
}

async function uploadProductImage(
  supabase: SupabaseClient<Database>,
  file: File
): Promise<{ url: string | null; error: string | null }> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      url: null,
      error: "Format gambar harus JPG, PNG, atau WebP.",
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      url: null,
      error: "Ukuran gambar maksimal 5 MB.",
    };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const filePath = `items/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("products")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    return {
      url: null,
      error: `Gagal mengunggah gambar: ${uploadError.message}`,
    };
  }

  const { data } = supabase.storage.from("products").getPublicUrl(filePath);
  return { url: data.publicUrl, error: null };
}

export async function createProductAction(
  prevState: ActionState<ProductInput> | null,
  formData: FormData
): Promise<ActionState<ProductInput>> {
  void prevState;

  const rawCategoryId = String(formData.get("category_id") ?? "").trim();
  const rawSku = String(formData.get("sku") ?? "").trim();
  const rawSpecs = String(formData.get("specs") ?? "");
  const stockNum = Number(formData.get("stock") ?? 0);
  const derivedStatus: ProductStatus =
    stockNum <= 0 ? "out_of_stock" : stockNum <= 5 ? "low_stock" : "available";

  const rawData = {
    name: String(formData.get("name") ?? ""),
    sku: rawSku || undefined,
    brand: String(formData.get("brand") ?? ""),
    category_id: rawCategoryId || undefined,
    price: formData.get("price"),
    stock: formData.get("stock") ?? 0,
    status: String(formData.get("status") || derivedStatus),
    is_active: formData.get("is_active") !== "false",
    description: String(formData.get("description") ?? "") || undefined,
    specs: rawSpecs || undefined,
  };

  const validation = ProductSchema.safeParse(rawData);
  if (!validation.success) {
    return {
      success: false,
      message: "Validasi formulir gagal. Periksa kembali data produk Anda.",
      errors: validation.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { user, error: authError } = await verifyAdminSession(supabase);
  if (authError || !user) {
    return { success: false, message: authError ?? "Akses ditolak." };
  }

  // Upload gambar jika dipilih
  let imageUrl: string | null = null;
  const imageEntry = formData.get("image");
  if (imageEntry instanceof File && imageEntry.size > 0) {
    const uploadRes = await uploadProductImage(supabase, imageEntry);
    if (uploadRes.error) {
      return { success: false, message: uploadRes.error };
    }
    imageUrl = uploadRes.url;
  }

  try {
    const categoryId = await resolveTargetCategoryId(
      supabase,
      user.id,
      validation.data.category_id
    );
    const sku =
      validation.data.sku || `TKB-${Date.now().toString(36).toUpperCase()}`;
    const slug = generateSlug(validation.data.name);

    const { error } = await supabase.from("products").insert({
      category_id: categoryId,
      sku,
      slug,
      name: validation.data.name,
      brand: validation.data.brand,
      price: validation.data.price,
      stock: validation.data.stock,
      status: validation.data.status,
      is_active: validation.data.is_active,
      description: validation.data.description ?? null,
      specs: validation.data.specs ?? null,
      specifications: parseSpecifications(rawSpecs),
      image_url: imageUrl,
    });

    if (error) {
      return {
        success: false,
        message: error.message || "Gagal menyimpan produk ke Supabase.",
      };
    }

    revalidatePath("/");
    revalidatePath("/admin/products");

    return {
      success: true,
      message: `Produk "${validation.data.name}" berhasil ditambahkan dan langsung tampil di toko!`,
      data: validation.data,
    };
  } catch (err) {
    return {
      success: false,
      message:
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan produk.",
    };
  }
}

export async function updateProductAction(
  prevState: ActionState<ProductInput> | null,
  formData: FormData
): Promise<ActionState<ProductInput>> {
  void prevState;

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { success: false, message: "ID produk tidak ditemukan." };
  }

  const rawCategoryId = String(formData.get("category_id") ?? "").trim();
  const rawSku = String(formData.get("sku") ?? "").trim();
  const rawSpecs = String(formData.get("specs") ?? "");
  const existingImageUrl =
    String(formData.get("existing_image_url") ?? "").trim() || null;

  const stockNum = Number(formData.get("stock") ?? 0);
  const derivedStatus: ProductStatus =
    stockNum <= 0 ? "out_of_stock" : stockNum <= 5 ? "low_stock" : "available";

  const rawData = {
    name: String(formData.get("name") ?? ""),
    sku: rawSku || undefined,
    brand: String(formData.get("brand") ?? ""),
    category_id: rawCategoryId || undefined,
    price: formData.get("price"),
    stock: formData.get("stock") ?? 0,
    status: String(formData.get("status") || derivedStatus),
    is_active: formData.get("is_active") !== "false",
    description: String(formData.get("description") ?? "") || undefined,
    specs: rawSpecs || undefined,
  };

  const validation = ProductSchema.safeParse(rawData);
  if (!validation.success) {
    return {
      success: false,
      message: "Validasi pembaruan gagal. Periksa kembali input Anda.",
      errors: validation.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { user, error: authError } = await verifyAdminSession(supabase);
  if (authError || !user) {
    return { success: false, message: authError ?? "Akses ditolak." };
  }

  let imageUrl: string | null = existingImageUrl;
  const imageEntry = formData.get("image");
  if (imageEntry instanceof File && imageEntry.size > 0) {
    const uploadRes = await uploadProductImage(supabase, imageEntry);
    if (uploadRes.error) {
      return { success: false, message: uploadRes.error };
    }
    imageUrl = uploadRes.url;
  }

  const { error } = await supabase
    .from("products")
    .update({
      ...(validation.data.category_id
        ? { category_id: validation.data.category_id }
        : {}),
      ...(validation.data.sku ? { sku: validation.data.sku } : {}),
      name: validation.data.name,
      brand: validation.data.brand,
      price: validation.data.price,
      stock: validation.data.stock,
      status: validation.data.status,
      is_active: validation.data.is_active,
      description: validation.data.description ?? null,
      specs: validation.data.specs ?? null,
      specifications: parseSpecifications(rawSpecs),
      image_url: imageUrl,
    })
    .eq("id", id);

  if (error) {
    return {
      success: false,
      message: error.message || "Gagal memperbarui data produk.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin/products");
  revalidatePath(`/products/${id}`);

  return {
    success: true,
    message: `Produk "${validation.data.name}" berhasil diperbarui!`,
    data: validation.data,
  };
}

export async function deleteProductAction(id: string): Promise<ActionState> {
  const supabase = await createClient();
  const { user, error: authError } = await verifyAdminSession(supabase);
  if (authError || !user) {
    return { success: false, message: authError ?? "Akses ditolak." };
  }

  const { error } = await supabase.from("products").delete().eq("id", id);

  if (error) {
    if (error.code === "23503") {
      return {
        success: false,
        message:
          "Produk tidak dapat dihapus karena masih terhubung dengan data transaksi. Nonaktifkan produk sebagai gantinya.",
      };
    }
    return {
      success: false,
      message: error.message || "Gagal menghapus produk.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin/products");

  return {
    success: true,
    message: "Produk berhasil dihapus dari katalog.",
  };
}

export async function toggleProductStatusAction(
  id: string,
  currentStatus: ProductStatus
): Promise<ActionState> {
  const supabase = await createClient();
  const { user, error: authError } = await verifyAdminSession(supabase);
  if (authError || !user) {
    return { success: false, message: authError ?? "Akses ditolak." };
  }

  const nextStatus: ProductStatus =
    currentStatus === "available" ? "out_of_stock" : "available";

  const { error } = await supabase
    .from("products")
    .update({ status: nextStatus })
    .eq("id", id);

  if (error) {
    return {
      success: false,
      message: error.message || "Gagal memperbarui status produk.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin/products");

  return {
    success: true,
    message: `Status produk diperbarui menjadi ${nextStatus}.`,
  };
}
