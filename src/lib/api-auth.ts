import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export interface ApiAuthResult {
  user: User | null;
  supabase: SupabaseClient<Database> | null;
  error: string | null;
}

export async function verifyApiAuth(request: Request): Promise<ApiAuthResult> {
  const authHeader = request.headers.get("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      user: null,
      supabase: null,
      error: "Header Authorization dengan format Bearer <token> wajib disertakan.",
    };
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    return {
      user: null,
      supabase: null,
      error: "Bearer token kosong.",
    };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      user: null,
      supabase: null,
      error: "Konfigurasi environment Supabase belum lengkap di server.",
    };
  }

  // WAJIB: Gunakan ANON_KEY + Bearer Token user agar RLS PostgreSQL tetap aktif
  const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    return {
      user: null,
      supabase: null,
      error: "Token invalid atau kedaluwarsa.",
    };
  }

  return {
    user,
    supabase,
    error: null,
  };
}
