import { createHmac, timingSafeEqual } from "node:crypto";

import { getAccessSecret } from "@/lib/config";
import type { CalculatorInput } from "@/lib/pricing";

export type AccessPayload = {
  v: 1;
  email: string;
  input: CalculatorInput;
  invId: number;
  paidAt: number;
};

function b64urlEncode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function b64urlDecode(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function sign(body: string): string {
  return createHmac("sha256", getAccessSecret()).update(body).digest("base64url");
}

export function createAccessToken(payload: AccessPayload): string {
  const body = b64urlEncode(JSON.stringify(payload));
  return `${body}!${sign(body)}`;
}

export function verifyAccessToken(token: string): AccessPayload | null {
  const sep = token.lastIndexOf("!");
  if (sep <= 0) return null;
  const body = token.slice(0, sep);
  const signature = token.slice(sep + 1);
  if (!body || !signature) return null;

  const expected = sign(body);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(b64urlDecode(body)) as AccessPayload;
    if (parsed.v !== 1 || !parsed.input || !parsed.invId) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Compact token for Robokassa Shp_* (no dots if possible — use single segment). */
export function createShpToken(payload: Omit<AccessPayload, "paidAt"> & { paidAt?: number }): string {
  return createAccessToken({ ...payload, paidAt: payload.paidAt ?? Date.now() });
}
