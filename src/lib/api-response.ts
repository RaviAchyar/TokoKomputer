import { NextResponse } from "next/server";

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
}

export function apiSuccess<T>(data: T, meta?: ApiMeta, status = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
      ...(meta ? { meta } : {}),
    },
    {
      status,
      headers: corsHeaders,
    }
  );
}

export function apiError(
  detail: string,
  code = "BAD_REQUEST",
  status = 400,
  errors?: Record<string, string[]>
) {
  return NextResponse.json(
    {
      type: `https://tokokomputerbanyuwangi.id/errors/${code.toLowerCase()}`,
      title: code,
      status,
      detail,
      ...(errors ? { errors } : {}),
    },
    {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/problem+json",
      },
    }
  );
}
