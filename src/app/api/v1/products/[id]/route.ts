import { verifyApiAuth } from "@/lib/api-auth";
import { apiError, apiSuccess, corsHeaders } from "@/lib/api-response";
import { productUpdateSchema } from "@/lib/schemas";

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { user, supabase, error: authError } = await verifyApiAuth(request);
  if (authError || !user || !supabase) {
    return apiError(authError ?? "Unauthorized", "UNAUTHORIZED", 401);
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    return apiError(
      `Produk dengan ID "${id}" tidak ditemukan.`,
      "NOT_FOUND",
      404
    );
  }

  return apiSuccess(data);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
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

  const validation = productUpdateSchema.safeParse(body);
  if (!validation.success) {
    return apiError(
      "Validasi pembaruan produk gagal.",
      "VALIDATION_ERROR",
      422,
      validation.error.flatten().fieldErrors
    );
  }

  const { data, error } = await supabase
    .from("products")
    .update(validation.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return apiError(
      error?.message || `Produk dengan ID "${id}" tidak ditemukan.`,
      "NOT_FOUND",
      404
    );
  }

  return apiSuccess(data);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { user, supabase, error: authError } = await verifyApiAuth(request);
  if (authError || !user || !supabase) {
    return apiError(authError ?? "Unauthorized", "UNAUTHORIZED", 401);
  }

  const { error } = await supabase.from("products").delete().eq("id", id);

  if (error) {
    return apiError(error.message, "DATABASE_ERROR", 400);
  }

  return apiSuccess({ deleted: true, id }, undefined, 200);
}
