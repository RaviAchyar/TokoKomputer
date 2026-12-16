"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import {
  CategorySchema,
  type ActionState,
  type CategoryInput,
} from "@/lib/schemas";
import type { Database } from "@/types/database.types";

const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

async function verifyAdmin(supabase: SupabaseClient<Database>) {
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
      error: "Akses ditolak. Hanya Admin yang diizinkan mengelola kategori.",
    };
  }

  return { user, error: null };
}

async function uploadCategoryImage(
  supabase: SupabaseClient<Database>,
  file: File
): Promise<{ url: string | null; error: string | null }> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      url: null,
      error: "Format gambar kategori harus JPG, PNG, atau WebP.",
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      url: null,
      error: "Ukuran gambar kategori maksimal 3 MB.",
    };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const filePath = `icons/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("categories")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    return {
      url: null,
      error: `Gagal mengunggah gambar kategori: ${uploadError.message}`,
    };
  }

  const { data } = supabase.storage.from("categories").getPublicUrl(filePath);
  return { url: data.publicUrl, error: null };
}

export async function createCategoryAction(
  prevState: ActionState<CategoryInput> | null,
  formData: FormData
): Promise<ActionState<CategoryInput>> {
  void prevState;

  const rawData = {
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? "") || undefined,
    description: String(formData.get("description") ?? "") || undefined,
    is_active: formData.get("is_active") !== "false",
  };

  const validation = CategorySchema.safeParse(rawData);
  if (!validation.success) {
    return {
      success: false,
      message: "Validasi kategori gagal. Periksa kembali input Anda.",
      errors: validation.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { user, error: authError } = await verifyAdmin(supabase);
  if (authError || !user) {
    return { success: false, message: authError ?? "Akses ditolak." };
  }

  let imageUrl: string | null = null;
  const imageEntry = formData.get("image");
  if (imageEntry instanceof File && imageEntry.size > 0) {
    const uploadRes = await uploadCategoryImage(supabase, imageEntry);
    if (uploadRes.error) {
      return { success: false, message: uploadRes.error };
    }
    imageUrl = uploadRes.url;
  }

  const finalSlug = slugify(validation.data.slug || validation.data.name);

  const { error } = await supabase.from("categories").insert({
    created_by: user.id,
    name: validation.data.name,
    slug: finalSlug || `kategori-${Date.now().toString(36)}`,
    description: validation.data.description ?? null,
    image_url: imageUrl,
    is_active: validation.data.is_active,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        message: `Slug "${finalSlug}" sudah digunakan. Gunakan nama atau slug lain.`,
      };
    }
    return {
      success: false,
      message: error.message || "Gagal menambahkan kategori ke Supabase.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");

  return {
    success: true,
    message: `Kategori "${validation.data.name}" berhasil ditambahkan!`,
    data: validation.data,
  };
}

export async function updateCategoryAction(
  prevState: ActionState<CategoryInput> | null,
  formData: FormData
): Promise<ActionState<CategoryInput>> {
  void prevState;

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { success: false, message: "ID kategori tidak ditemukan." };
  }

  const existingImageUrl =
    String(formData.get("existing_image_url") ?? "").trim() || null;

  const rawData = {
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? "") || undefined,
    description: String(formData.get("description") ?? "") || undefined,
    is_active: formData.get("is_active") !== "false",
  };

  const validation = CategorySchema.safeParse(rawData);
  if (!validation.success) {
    return {
      success: false,
      message: "Validasi pembaruan kategori gagal.",
      errors: validation.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { user, error: authError } = await verifyAdmin(supabase);
  if (authError || !user) {
    return { success: false, message: authError ?? "Akses ditolak." };
  }

  let imageUrl: string | null = existingImageUrl;
  const imageEntry = formData.get("image");
  if (imageEntry instanceof File && imageEntry.size > 0) {
    const uploadRes = await uploadCategoryImage(supabase, imageEntry);
    if (uploadRes.error) {
      return { success: false, message: uploadRes.error };
    }
    imageUrl = uploadRes.url;
  }

  const finalSlug = slugify(validation.data.slug || validation.data.name);

  const { error } = await supabase
    .from("categories")
    .update({
      name: validation.data.name,
      slug: finalSlug,
      description: validation.data.description ?? null,
      image_url: imageUrl,
      is_active: validation.data.is_active,
    })
    .eq("id", id);

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        message: `Slug "${finalSlug}" sudah digunakan oleh kategori lain.`,
      };
    }
    return {
      success: false,
      message: error.message || "Gagal memperbarui kategori.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");

  return {
    success: true,
    message: `Kategori "${validation.data.name}" berhasil diperbarui!`,
    data: validation.data,
  };
}

export async function deleteCategoryAction(id: string): Promise<ActionState> {
  const supabase = await createClient();
  const { user, error: authError } = await verifyAdmin(supabase);
  if (authError || !user) {
    return { success: false, message: authError ?? "Akses ditolak." };
  }

  const { error } = await supabase.from("categories").delete().eq("id", id);

  if (error) {
    if (error.code === "23503") {
      return {
        success: false,
        message:
          "Kategori tidak dapat dihapus karena masih digunakan oleh produk. Pindahkan produk terlebih dahulu atau nonaktifkan kategori ini.",
      };
    }
    return {
      success: false,
      message: error.message || "Gagal menghapus kategori.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");

  return {
    success: true,
    message: "Kategori berhasil dihapus.",
  };
}
