"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/utils/supabase/server";

export type AuthActionState = {
  success: boolean;
  message: string;
  errors?: Record<string, string[]>;
};

const LoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Email atau ID Member minimal 3 karakter"),
  password: z
    .string()
    .min(8, "Password minimal harus 8 karakter"),
});

const SignupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "Nama lengkap minimal 3 karakter")
    .max(80, "Nama lengkap maksimal 80 karakter"),
  identifier: z
    .string()
    .trim()
    .min(3, "Email atau ID Member minimal 3 karakter"),
  password: z
    .string()
    .min(8, "Password minimal harus 8 karakter"),
});

function resolveEmailIdentifier(identifier: string): string {
  const cleaned = identifier.trim();
  if (cleaned.includes("@")) {
    return cleaned.toLowerCase();
  }
  return `${cleaned.toLowerCase()}@tokokomputerbanyuwangi.id`;
}

export async function loginWithEmailAction(
  prevState: AuthActionState | null,
  formData: FormData
): Promise<AuthActionState> {
  void prevState;

  const rawData = {
    identifier: String(formData.get("identifier") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const nextRaw = String(formData.get("next") ?? "");
  const nextPath = nextRaw.startsWith("/") ? nextRaw : "/";

  const validation = LoginSchema.safeParse(rawData);
  if (!validation.success) {
    return {
      success: false,
      message: "Periksa kembali kredensial yang Anda masukkan.",
      errors: validation.error.flatten().fieldErrors,
    };
  }

  const email = resolveEmailIdentifier(validation.data.identifier);
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: validation.data.password,
  });

  if (error) {
    return {
      success: false,
      message: "Kredensial tidak valid. Periksa kembali Email/ID Member dan password Anda.",
    };
  }

  revalidatePath("/", "layout");
  redirect(nextPath);
}

export async function signupWithEmailAction(
  prevState: AuthActionState | null,
  formData: FormData
): Promise<AuthActionState> {
  void prevState;

  const rawData = {
    fullName: String(formData.get("fullName") ?? ""),
    identifier: String(formData.get("identifier") ?? ""),
    password: String(formData.get("password") ?? ""),
  };

  const validation = SignupSchema.safeParse(rawData);
  if (!validation.success) {
    return {
      success: false,
      message: "Validasi pendaftaran gagal. Periksa kembali input Anda.",
      errors: validation.error.flatten().fieldErrors,
    };
  }

  const email = resolveEmailIdentifier(validation.data.identifier);
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password: validation.data.password,
    options: {
      data: {
        full_name: validation.data.fullName,
      },
    },
  });

  if (error) {
    return {
      success: false,
      message: error.message || "Gagal mendaftarkan akun baru.",
    };
  }

  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/");
  }

  return {
    success: true,
    message:
      "Pendaftaran berhasil! Silakan periksa kotak masuk email Anda untuk verifikasi akun.",
  };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function signInWithGoogleAction(
  nextPath?: string
): Promise<{ url: string | null; error: string | null }> {
  const headerStore = await headers();
  const origin =
    headerStore.get("origin") ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";

  const safeNext = nextPath && nextPath.startsWith("/") ? nextPath : "/";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
      queryParams: {
        access_type: "offline",
        prompt: "select_account",
      },
    },
  });

  if (error || !data.url) {
    return {
      url: null,
      error:
        error?.message ||
        "Gagal memulai autentikasi Google. Pastikan provider Google aktif di Supabase.",
    };
  }

  return { url: data.url, error: null };
}

const MagicLinkSchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid"),
});

export async function sendMagicLinkAction(
  prevState: AuthActionState | null,
  formData: FormData
): Promise<AuthActionState> {
  void prevState;

  const rawEmail = String(formData.get("email") ?? "");
  const nextRaw = String(formData.get("next") ?? "");
  const safeNext = nextRaw.startsWith("/") ? nextRaw : "/";

  const validation = MagicLinkSchema.safeParse({ email: rawEmail });
  if (!validation.success) {
    return {
      success: false,
      message: "Format email tidak valid.",
      errors: validation.error.flatten().fieldErrors,
    };
  }

  const headerStore = await headers();
  const origin =
    headerStore.get("origin") ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: validation.data.email.toLowerCase(),
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
    },
  });

  if (error) {
    return {
      success: false,
      message: error.message || "Gagal mengirimkan tautan Magic Link.",
    };
  }

  return {
    success: true,
    message:
      "Tautan login telah dikirimkan ke email Anda! Silakan periksa kotak masuk email Anda dan klik tautan untuk masuk instan tanpa password.",
  };
}
