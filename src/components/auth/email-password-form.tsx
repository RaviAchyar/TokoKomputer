"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, LogIn, UserPlus } from "lucide-react";
import { loginWithEmailAction, signupWithEmailAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

interface EmailPasswordFormProps {
  nextPath?: string;
}

export function EmailPasswordForm({ nextPath }: EmailPasswordFormProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");

  const [loginState, loginAction, isLoginPending] = useActionState(
    loginWithEmailAction,
    null
  );
  const [signupState, signupAction, isSignupPending] = useActionState(
    signupWithEmailAction,
    null
  );

  const isPending = mode === "login" ? isLoginPending : isSignupPending;
  const activeState = mode === "login" ? loginState : signupState;

  return (
    <div className="space-y-5">
      {/* Toggle Mode Masuk / Daftar */}
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted/70 p-1 border border-border/60">
        <button
          type="button"
          onClick={() => setMode("login")}
          disabled={isPending}
          className={cn(
            "rounded-md py-2 text-xs font-semibold transition-all cursor-pointer",
            mode === "login"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Masuk
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          disabled={isPending}
          className={cn(
            "rounded-md py-2 text-xs font-semibold transition-all cursor-pointer",
            mode === "signup"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Daftar Akun Baru
        </button>
      </div>

      <form
        action={mode === "login" ? loginAction : signupAction}
        className="space-y-4"
      >
        {nextPath && <input type="hidden" name="next" value={nextPath} />}

        {mode === "signup" && (
          <div className="space-y-1.5">
            <Label htmlFor="fullName" className="text-xs font-semibold">
              Nama Lengkap
            </Label>
            <Input
              id="fullName"
              name="fullName"
              type="text"
              placeholder="Contoh: Budi Santoso"
              disabled={isPending}
              className={
                activeState?.errors?.fullName
                  ? "border-destructive focus-visible:ring-destructive"
                  : ""
              }
            />
            {activeState?.errors?.fullName && (
              <p className="text-xs text-destructive font-medium flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{activeState.errors.fullName[0]}</span>
              </p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="identifier" className="text-xs font-semibold">
            Email atau ID Member / Staff
          </Label>
          <Input
            id="identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            placeholder="budi@gmail.com atau TKB001"
            disabled={isPending}
            className={
              activeState?.errors?.identifier
                ? "border-destructive focus-visible:ring-destructive"
                : ""
            }
          />
          {activeState?.errors?.identifier && (
            <p className="text-xs text-destructive font-medium flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{activeState.errors.identifier[0]}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-xs font-semibold">
            Password
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder="Minimal 8 karakter"
            disabled={isPending}
            className={
              activeState?.errors?.password
                ? "border-destructive focus-visible:ring-destructive"
                : ""
            }
          />
          {activeState?.errors?.password && (
            <p className="text-xs text-destructive font-medium flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{activeState.errors.password[0]}</span>
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="w-full h-10 text-xs font-bold gap-2"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{mode === "login" ? "Memverifikasi..." : "Mendaftarkan..."}</span>
            </>
          ) : mode === "login" ? (
            <>
              <LogIn className="h-4 w-4" />
              <span>Masuk ke Toko Komputer Banyuwangi</span>
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              <span>Daftar Akun Baru</span>
            </>
          )}
        </Button>

        {activeState?.success && (
          <Alert className="bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle className="text-xs font-bold">Berhasil</AlertTitle>
            <AlertDescription className="text-xs">
              {activeState.message}
            </AlertDescription>
          </Alert>
        )}

        {activeState && !activeState.success && !activeState.errors && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-xs font-bold">Autentikasi Gagal</AlertTitle>
            <AlertDescription className="text-xs">
              {activeState.message}
            </AlertDescription>
          </Alert>
        )}
      </form>
    </div>
  );
}
