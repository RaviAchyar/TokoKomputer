"use client";

import { AlertCircle, Cpu, Info, KeyRound, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { GoogleLoginButton } from "@/components/auth/google-login-button";
import { EmailPasswordForm } from "@/components/auth/email-password-form";
import { MagicLinkForm } from "@/components/auth/magic-link-form";

interface UnifiedAuthCardProps {
  nextPath?: string;
  oauthError?: boolean;
  authRequired?: boolean;
}

export function UnifiedAuthCard({
  nextPath,
  oauthError = false,
  authRequired = false,
}: UnifiedAuthCardProps) {
  return (
    <Card className="bg-card text-card-foreground border-border shadow-md">
      <CardHeader className="space-y-2 pb-4">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
            <Cpu className="h-4 w-4" />
          </span>
          <span className="font-semibold text-sm">
            Toko Komputer Banyuwangi
          </span>
        </div>

        <div className="space-y-1">
          <CardTitle className="text-xl font-semibold">
            Masuk atau Daftar Akun
          </CardTitle>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Gunakan akun Google atau email &amp; password Anda untuk melihat
            detail produk, menggunakan keranjang belanja, dan memantau pesanan.
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-0 space-y-5">
        {authRequired && (
          <Alert className="bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300">
            <Info className="h-4 w-4" />
            <AlertDescription className="text-xs font-medium">
              Silakan login atau buat akun terlebih dahulu untuk mengakses fitur
              ini.
            </AlertDescription>
          </Alert>
        )}

        {oauthError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Autentikasi Google gagal atau dibatalkan. Silakan coba lagi.
            </AlertDescription>
          </Alert>
        )}

        {/* Opsi Akses Instan: Google OAuth */}
        <GoogleLoginButton nextPath={nextPath} />

        <div className="relative flex items-center py-0.5">
          <Separator className="flex-1" />
          <span className="px-3 text-xs text-muted-foreground shrink-0">
            Atau masuk dengan email
          </span>
          <Separator className="flex-1" />
        </div>

        {/* Tab Switcher: Email & Password vs Magic Link */}
        <Tabs defaultValue="credentials" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger
              value="credentials"
              className="text-xs gap-1.5 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Email &amp; Password</span>
            </TabsTrigger>
            <TabsTrigger
              value="magic-link"
              className="text-xs gap-1.5 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Magic Link</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="credentials" className="mt-0">
            <EmailPasswordForm nextPath={nextPath} />
          </TabsContent>

          <TabsContent value="magic-link" className="mt-0">
            <MagicLinkForm nextPath={nextPath} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
