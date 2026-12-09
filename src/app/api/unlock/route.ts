import { NextResponse } from "next/server";

import { createAccessToken, verifyCheckoutToken, verifyAccessToken } from "@/lib/access-token";
import { getRobokassaConfig, PRODUCT } from "@/lib/config";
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

  if (Number(outSum) !== PRODUCT.priceRub) {
    return NextResponse.json({ error: "Сумма оплаты не совпала" }, { status: 400 });
  }

  const expected = buildSuccessSignature({ outSum, invId, shp });
  if (!signaturesMatch(expected, signature)) {
    return NextResponse.json({ error: "Подпись не совпала" }, { status: 400 });
  }

  const shpToken = shp.Shp_token || shp.Shp_Token;
  const draft = shpToken ? verifyCheckoutToken(shpToken, invId) : null;
  if (!draft) {
    return NextResponse.json({ error: "Нет данных расчёта" }, { status: 400 });
  }

  const token = createAccessToken({
    input: draft.input,
    invId: Number(invId) || draft.invId,
    paidAt: Date.now(),
  });
  const access = verifyAccessToken(token);
  if (!access) {
    return NextResponse.json({ error: "Не удалось открыть доступ" }, { status: 500 });
  }

  return NextResponse.json({
    token,
    payload: {
      ...access,
      email: draft.email,
    },
  });
}
