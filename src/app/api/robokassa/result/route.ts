import {
  buildResultSignature,
  extractShp,
  signaturesMatch,
} from "@/lib/robokassa";
import { getRobokassaConfig, PRODUCT } from "@/lib/config";

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  let params = url.searchParams;

  if (request.method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const form = await request.formData();
      params = new URLSearchParams();
      for (const [key, value] of form.entries()) {
        if (typeof value === "string") params.set(key, value);
      }
    } else {
      const text = await request.text();
      params = new URLSearchParams(text);
    }
  }

  const outSum = params.get("OutSum") || "";
  const invId = params.get("InvId") || "";
  const signature = params.get("SignatureValue") || "";
  const shp = extractShp(params);

  if (!outSum || !invId || !signature) {
    return new Response("bad request", { status: 400 });
  }

  const config = getRobokassaConfig();
  if (!config.configured) {
    return new Response("payment not configured", { status: 503 });
  }

  if (Number(outSum) !== PRODUCT.priceRub) {
    return new Response("bad amount", { status: 400 });
  }

  const expected = buildResultSignature({ outSum, invId, shp });
  if (!signaturesMatch(expected, signature)) {
    return new Response("bad signature", { status: 400 });
  }

  // Access is carried in Shp_token and verified again on SuccessURL / PDF.
  return new Response(`OK${invId}`, {
    status: 200,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
