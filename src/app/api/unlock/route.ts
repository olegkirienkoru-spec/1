import { NextResponse } from "next/server";

import { createAccessToken, verifyAccessToken } from "@/lib/access-token";
import { getRobokassaConfig } from "@/lib/config";
import { rejectCrossSiteMutation } from "@/lib/csrf";
import {
  buildSuccessSignature,
  extractShp,
  signaturesMatch,
} from "@/lib/robokassa";

export async function POST(request: Request) {
  const blocked = rejectCrossSiteMutation(request);
  if (blocked) return blocked;

  let body: Record<string, string>;
  try {
    body = (await request.json()) as Record<string, string>;
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  // Mock / sample path: token already signed by us
  if (body.token && (body.sample === "1" || body.sample === "true")) {
    const payload = verifyAccessToken(body.token);
    if (!payload) {
      return NextResponse.json({ error: "Токен недействителен" }, { status: 401 });
    }
    return NextResponse.json({ token: body.token, sample: true, payload });
  }

  const outSum = String(body.OutSum || "");
  const invId = String(body.InvId || "");
  const signature = String(body.SignatureValue || "");
  const shp = extractShp(body);

  if (!outSum || !invId || !signature) {
    return NextResponse.json({ error: "Нет данных оплаты" }, { status: 400 });
  }

  const config = getRobokassaConfig();
  if (!config.configured) {
    return NextResponse.json({ error: "Робокасса не настроена" }, { status: 503 });
  }

  const expected = buildSuccessSignature({ outSum, invId, shp });
  if (!signaturesMatch(expected, signature)) {
    return NextResponse.json({ error: "Подпись не совпала" }, { status: 400 });
  }

  const shpToken = shp.Shp_token || shp.Shp_Token;
  const draft = shpToken ? verifyAccessToken(shpToken) : null;
  if (!draft) {
    return NextResponse.json({ error: "Нет данных расчёта" }, { status: 400 });
  }

  const token = createAccessToken({
    ...draft,
    invId: Number(invId) || draft.invId,
    paidAt: Date.now(),
  });

  return NextResponse.json({ token, sample: false, payload: verifyAccessToken(token) });
}
