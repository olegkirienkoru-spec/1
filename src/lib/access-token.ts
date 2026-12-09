import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

import { getAccessSecret } from "@/lib/config";
import type { CalculatorInput } from "@/lib/pricing";

const CHECKOUT_TTL_MS = 30 * 60 * 1000;
const ACCESS_TTL_MS = 24 * 60 * 60 * 1000;

export type CheckoutPayload = {
  v: 1;
  type: "checkout";
  email: string;
  input: CalculatorInput;
  invId: number;
  iat: number;
  exp: number;
};

export type AccessPayload = {
  v: 1;
  type: "access";
  input: CalculatorInput;
  invId: number;
  paidAt: number;
  exp: number;
};

function getTokenKey(): Buffer | null {
  const secret = getAccessSecret();
  if (!secret) return null;
  return createHash("sha256").update(secret, "utf8").digest();
}

function encrypt(payload: CheckoutPayload | AccessPayload): string {
  const key = getTokenKey();
  if (!key) throw new Error("ACCESS_TOKEN_SECRET is not configured");

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    "v1",
    iv.toString("base64url"),
    ciphertext.toString("base64url"),
    tag.toString("base64url"),
  ].join(".");
}

function decrypt(token: string): unknown | null {
  const key = getTokenKey();
  if (!key) return null;

  const [version, ivText, ciphertextText, tagText] = token.split(".");
  if (version !== "v1" || !ivText || !ciphertextText || !tagText) return null;

  try {
    const iv = Buffer.from(ivText, "base64url");
    const ciphertext = Buffer.from(ciphertextText, "base64url");
    const tag = Buffer.from(tagText, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
    return JSON.parse(plaintext);
  } catch {
    return null;
  }
}

function isFresh(exp: unknown): exp is number {
  return typeof exp === "number" && Number.isFinite(exp) && exp > Date.now();
}

function hasExpectedInvId(payloadInvId: number, invId: string): boolean {
  const received = Buffer.from(String(Number(invId) || 0));
  const expected = Buffer.from(String(payloadInvId));
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function canIssueTokens(): boolean {
  return Boolean(getAccessSecret());
}

export function createCheckoutToken(payload: {
  email: string;
  input: CalculatorInput;
  invId: number;
}): string {
  const now = Date.now();
  return encrypt({
    v: 1,
    type: "checkout",
    ...payload,
    iat: now,
    exp: now + CHECKOUT_TTL_MS,
  });
}

export function verifyCheckoutToken(token: string, invId: string): CheckoutPayload | null {
  const parsed = decrypt(token) as Partial<CheckoutPayload> | null;
  if (
    !parsed ||
    parsed.v !== 1 ||
    parsed.type !== "checkout" ||
    !parsed.input ||
    !parsed.email ||
    typeof parsed.invId !== "number" ||
    !isFresh(parsed.exp) ||
    !hasExpectedInvId(parsed.invId, invId)
  ) {
    return null;
  }
  return parsed as CheckoutPayload;
}

export function createAccessToken(payload: {
  input: CalculatorInput;
  invId: number;
  paidAt: number;
}): string {
  return encrypt({
    v: 1,
    type: "access",
    ...payload,
    exp: Date.now() + ACCESS_TTL_MS,
  });
}

export function verifyAccessToken(token: string): AccessPayload | null {
  const parsed = decrypt(token) as Partial<AccessPayload> | null;
  if (
    !parsed ||
    parsed.v !== 1 ||
    parsed.type !== "access" ||
    !parsed.input ||
    typeof parsed.invId !== "number" ||
    typeof parsed.paidAt !== "number" ||
    !isFresh(parsed.exp)
  ) {
    return null;
  }
  return parsed as AccessPayload;
}
