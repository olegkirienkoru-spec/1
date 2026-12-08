import { createHash } from "node:crypto";

import { formatOutSum, getRobokassaConfig, PRODUCT } from "@/lib/config";

function md5(value: string): string {
  return createHash("md5").update(value, "utf8").digest("hex");
}

function sortShp(params: Record<string, string>): string[] {
  return Object.keys(params)
    .filter((key) => key.toLowerCase().startsWith("shp_"))
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .map((key) => `${key}=${params[key]}`);
}

export function buildPaymentSignature(args: {
  outSum: string;
  invId: number;
  shp: Record<string, string>;
}): string {
  const { merchantLogin, password1 } = getRobokassaConfig();
  const shpPart = sortShp(args.shp);
  const base = [merchantLogin, args.outSum, String(args.invId), password1, ...shpPart].join(
    ":",
  );
  return md5(base);
}

export function buildResultSignature(args: {
  outSum: string;
  invId: string;
  shp: Record<string, string>;
}): string {
  const { password2 } = getRobokassaConfig();
  const shpPart = sortShp(args.shp);
  const base = [args.outSum, args.invId, password2, ...shpPart].join(":");
  return md5(base);
}

export function buildSuccessSignature(args: {
  outSum: string;
  invId: string;
  shp: Record<string, string>;
}): string {
  const { password1 } = getRobokassaConfig();
  const shpPart = sortShp(args.shp);
  const base = [args.outSum, args.invId, password1, ...shpPart].join(":");
  return md5(base);
}

export function signaturesMatch(expected: string, received: string): boolean {
  return expected.toUpperCase() === received.toUpperCase();
}

export function createPaymentFormFields(args: {
  invId: number;
  shp: Record<string, string>;
  email?: string;
  description?: string;
}) {
  const config = getRobokassaConfig();
  const outSum = formatOutSum(PRODUCT.priceRub);
  const signature = buildPaymentSignature({
    outSum,
    invId: args.invId,
    shp: args.shp,
  });

  const fields: Record<string, string> = {
    MerchantLogin: config.merchantLogin,
    OutSum: outSum,
    InvId: String(args.invId),
    Description: args.description || PRODUCT.description,
    SignatureValue: signature,
    Culture: "ru",
    Encoding: "utf-8",
  };

  if (config.isTest) {
    fields.IsTest = "1";
  }

  for (const [key, value] of Object.entries(args.shp)) {
    fields[key] = value;
  }

  if (args.email) {
    fields.Email = args.email;
  }

  return { action: config.paymentUrl, fields };
}

export function extractShp(params: URLSearchParams | Record<string, string>): Record<string, string> {
  const entries =
    params instanceof URLSearchParams ? Object.fromEntries(params.entries()) : params;
  const shp: Record<string, string> = {};
  for (const [key, value] of Object.entries(entries)) {
    if (key.toLowerCase().startsWith("shp_") && typeof value === "string") {
      shp[key] = value;
    }
  }
  return shp;
}
