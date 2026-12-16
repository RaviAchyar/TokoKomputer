"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Mail, Sparkles } from "lucide-react";
import { sendMagicLinkAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface MagicLinkFormProps {
  nextPath?: string;
}

export function MagicLinkForm({ nextPath }: MagicLinkFormProps) {
  const [state, formAction, isPending] = useActionState(
    sendMagicLinkAction,
    null
  );

  return (
    <form action={formAction} className="space-y-4">
      {nextPath && <input type="hidden" name="next" value={nextPath} />}

      <div className="space-y-1.5">
        <Label htmlFor="magic-email" className="text-xs font-semibold">
          Alamat Email (Login Tanpa Password)
        </Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="magic-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="pelanggan@gmail.com"
            disabled={isPending}
            className={`pl-9 ${
              state?.errors?.email
                ? "border-destructive focus-visible:ring-destructive"
                : ""
            }`}
          />
        </div>
        {state?.errors?.email && (
          <p className="text-xs text-destructive font-medium flex items-center gap-1">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{state.errors.email[0]}</span>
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
            <span>Mengirim Tautan Magic Link...</span>
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            <span>Kirim Tautan Magic Link</span>
          </>
        )}
      </Button>

      {state?.success && (
        <Alert className="bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" />
          <AlertTitle className="text-xs font-bold">
            Tautan Magic Link Terkirim
          </AlertTitle>
          <AlertDescription className="text-xs">
            {state.message}
          </AlertDescription>
        </Alert>
      )}

      {state && !state.success && !state.errors && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="text-xs font-bold">Gagal Mengirim</AlertTitle>
          <AlertDescription className="text-xs">
            {state.message}
          </AlertDescription>
        </Alert>
      )}
    </form>
  );
}
