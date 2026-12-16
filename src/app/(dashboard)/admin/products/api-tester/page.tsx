"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  KeyRound,
  Loader2,
  Send,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/utils/supabase/client";
import { cn } from "@/lib/utils";

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

const METHODS: HttpMethod[] = ["GET", "POST", "PUT", "DELETE"];

const DEFAULT_BODY = JSON.stringify(
  {
    name: "ASUS TUF Gaming B650M-PLUS WiFi",
    sku: "MB-ASUS-B650M",
    price: 3250000,
    stock: 8,
    status: "available",
    specs: "Socket AM5, DDR5, PCIe 4.0, WiFi 6, Micro-ATX",
  },
  null,
  2
);

function getStatusBadgeStyle(status: number): string {
  if (status >= 200 && status < 300) {
    return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
  }
  if (status >= 400 && status < 500) {
    return "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30";
  }
  return "bg-destructive/15 text-destructive border-destructive/30";
}

export default function ApiTesterPage() {
  const [method, setMethod] = useState<HttpMethod>("GET");
  const [endpoint, setEndpoint] = useState("/api/v1/products");
  const [bearerToken, setBearerToken] = useState("");
  const [requestBody, setRequestBody] = useState(DEFAULT_BODY);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingToken, setIsLoadingToken] = useState(false);

  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [responseJson, setResponseJson] = useState<string>("");

  const handleUseSessionToken = async () => {
    setIsLoadingToken(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (token) {
        setBearerToken(token);
      } else {
        setResponseJson(
          JSON.stringify(
            {
              info: "Tidak ada sesi login aktif di browser. Silakan login di /login terlebih dahulu.",
            },
            null,
            2
          )
        );
      }
    } catch {
      setResponseJson(
        JSON.stringify(
          {
            error: "Gagal membaca sesi Supabase. Pastikan .env.local sudah terkonfigurasi.",
          },
          null,
          2
        )
      );
    } finally {
      setIsLoadingToken(false);
    }
  };

  const handleSendRequest = async () => {
    setIsSending(true);
    setResponseStatus(null);
    setLatencyMs(null);

    const startTime = performance.now();
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (bearerToken.trim()) {
        headers.Authorization = `Bearer ${bearerToken.trim()}`;
      }

      const init: RequestInit = {
        method,
        headers,
      };

      if (method === "POST" || method === "PUT") {
        init.body = requestBody;
      }

      const res = await fetch(endpoint, init);
      const elapsed = Math.round(performance.now() - startTime);
      setResponseStatus(res.status);
      setLatencyMs(elapsed);

      const rawText = await res.text();
      try {
        const parsed: unknown = JSON.parse(rawText);
        setResponseJson(JSON.stringify(parsed, null, 2));
      } catch {
        setResponseJson(rawText || "(Empty response body)");
      }
    } catch (err) {
      const elapsed = Math.round(performance.now() - startTime);
      setLatencyMs(elapsed);
      setResponseStatus(0);
      setResponseJson(
        JSON.stringify(
          {
            error:
              err instanceof Error ? err.message : "Network request failed",
          },
          null,
          2
        )
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Dashboard Produk
          </Link>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Terminal className="h-5 w-5 text-indigo-500" />
            Mobile REST API Sandbox Tester
          </h1>
          <p className="text-xs text-muted-foreground">
            Uji langsung endpoint Universal REST API{" "}
            <code className="font-mono text-foreground">/api/v1/products</code>{" "}
            dengan Bearer Token JWT &amp; kontrak error RFC 7807.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Panel Request */}
        <Card className="border-border/80 bg-card">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-sm font-bold">HTTP Request Builder</CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-2 space-y-4">
            {/* Pemilih Method */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">HTTP Method</Label>
              <div className="grid grid-cols-4 gap-1.5">
                {METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={cn(
                      "rounded-md py-1.5 text-xs font-bold border transition-all cursor-pointer",
                      method === m
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-muted/50 text-muted-foreground border-border hover:text-foreground"
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* URL Endpoint */}
            <div className="space-y-1.5">
              <Label htmlFor="endpoint" className="text-xs font-semibold">
                URL Endpoint
              </Label>
              <Input
                id="endpoint"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="/api/v1/products atau /api/v1/products/<uuid>"
                className="font-mono text-xs"
              />
            </div>

            {/* Bearer Token */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="token" className="text-xs font-semibold">
                  Authorization Bearer Token
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleUseSessionToken}
                  disabled={isLoadingToken}
                  className="h-7 text-[11px] gap-1.5 cursor-pointer"
                >
                  {isLoadingToken ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <KeyRound className="h-3 w-3" />
                  )}
                  Gunakan Token Sesi Saya
                </Button>
              </div>
              <Input
                id="token"
                type="password"
                value={bearerToken}
                onChange={(e) => setBearerToken(e.target.value)}
                placeholder="Tempel JWT access_token Supabase..."
                className="font-mono text-xs"
              />
            </div>

            {/* JSON Request Body */}
            {(method === "POST" || method === "PUT") && (
              <div className="space-y-1.5">
                <Label htmlFor="body" className="text-xs font-semibold">
                  JSON Request Body
                </Label>
                <Textarea
                  id="body"
                  rows={8}
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            )}

            <Button
              type="button"
              onClick={handleSendRequest}
              disabled={isSending}
              className="w-full h-10 text-xs font-bold gap-2 cursor-pointer"
            >
              {isSending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mengirim Request...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Kirim Request HTTP</span>
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Panel Inspeksi Respons */}
        <Card className="border-border/80 bg-card">
          <CardHeader className="p-5 pb-3 flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-sm font-bold">Response Inspector</CardTitle>
            <div className="flex items-center gap-2">
              {responseStatus !== null && (
                <Badge
                  variant="outline"
                  className={cn(
                    "font-mono text-xs font-bold",
                    getStatusBadgeStyle(responseStatus)
                  )}
                >
                  HTTP {responseStatus}
                </Badge>
              )}
              {latencyMs !== null && (
                <Badge
                  variant="secondary"
                  className="font-mono text-xs inline-flex items-center gap-1"
                >
                  <Clock className="h-3 w-3" />
                  {latencyMs} ms
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-2">
            <pre className="min-h-[320px] max-h-[480px] overflow-auto rounded-lg border border-border bg-muted/50 p-4 font-mono text-xs leading-relaxed text-foreground">
              {responseJson ||
                '// Klik "Kirim Request HTTP" untuk melihat respons JSON / RFC 7807 di sini.'}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
