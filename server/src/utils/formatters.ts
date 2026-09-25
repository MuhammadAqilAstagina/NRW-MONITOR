import type { Response } from "express";

function safeFloat(v: unknown): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = Number.parseFloat(String(v));
  return Number.isNaN(n) ? null : n;
}

interface ApiResponseOptions {
  success?: boolean;
  data?: unknown;
  message?: string | null;
  error?: string | null;
  status?: number;
  meta?: unknown;
}

interface ResponsePayload {
  success: boolean;
  data?: unknown;
  message?: unknown;
  error?: unknown;
  meta?: unknown;
}

function apiResponse(
  res: Response,
  {
    success = true,
    data = null,
    message = null,
    error = null,
    status = 200,
    meta = null,
  }: ApiResponseOptions = {}
): Response {
  const payload: ResponsePayload = { success };
  if (data !== null) payload.data = data;
  if (message !== null) payload.message = message;
  if (error !== null) payload.error = error;
  if (meta !== null) payload.meta = meta;
  return res.status(status).json(payload);
}

export { safeFloat, apiResponse };
