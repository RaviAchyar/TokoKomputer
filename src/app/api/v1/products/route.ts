import type { SupabaseClient } from "@supabase/supabase-js";
import { verifyApiAuth } from "@/lib/api-auth";
import { apiError, apiSuccess, corsHeaders } from "@/lib/api-response";
import { ProductSchema } from "@/lib/schemas";
import type { Database } from "@/types/database.types";

async function resolveApiCategoryId(
  supabase: SupabaseClient<Database>,
  userId: string,
  customCategoryId?: string
): Promise<string> {
  if (customCategoryId) {
    return customCategoryId;
  }

  const { data: existingCategory } = await supabase
    .from("categories")
    .select("id")
    .order("created_at", { ascending: true })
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
      description: "Kategori default otomatis via REST API.",
    })
    .select("id")
    .single();

  if (error || !createdCategory) {
    throw new Error(error?.message || "Gagal menyiapkan kategori default.");
  }

  return createdCategory.id;
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function GET(request: Request) {
  const { user, supabase, error: authError } = await verifyApiAuth(request);
  if (authError || !user || !supabase) {
    return apiError(authError ?? "Unauthorized", "UNAUTHORIZED", 401);
  }

  const url = new URL(request.url);
  const search = url.searchParams.get("search")?.trim() ?? "";
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(url.searchParams.get("limit") ?? "10", 10) || 10)
  );
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("products")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (search) {
    query = query.ilike("name", `%${search}%`);
  }

  const { data, count, error } = await query;

  if (error) {
    return apiError(error.message, "DATABASE_ERROR", 500);
  }

  return apiSuccess(data ?? [], {
    page,
    limit,
    total: count ?? 0,
  });
}

export async function POST(request: Request) {
  const { user, supabase, error: authError } = await verifyApiAuth(request);
  if (authError || !user || !supabase) {
    return apiError(authError ?? "Unauthorized", "UNAUTHORIZED", 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Body JSON tidak valid.", "INVALID_JSON", 400);
  }

  const validation = ProductSchema.safeParse(body);
  if (!validation.success) {
    return apiError(
      "Validasi payload produk gagal.",
      "VALIDATION_ERROR",
      422,
      validation.error.flatten().fieldErrors
    );
  }

  try {
    const categoryId = await resolveApiCategoryId(
      supabase,
      user.id,
      validation.data.category_id
    );
    const sku =
      validation.data.sku ||
      `TKB-${Date.now().toString(36).toUpperCase()}`;
    const slug = `${validation.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)}-${Date.now().toString(36).slice(-5)}`;

    const { data, error } = await supabase
      .from("products")
      .insert({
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
      })
      .select("*")
      .single();

    if (error) {
      return apiError(error.message, "DATABASE_ERROR", 400);
    }

    return apiSuccess(data, undefined, 201);
  } catch (err) {
    return apiError(
      err instanceof Error ? err.message : "Gagal menyimpan produk.",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
}
