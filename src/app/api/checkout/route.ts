import { NextResponse } from "next/server";

import { canIssueTokens, createCheckoutToken } from "@/lib/access-token";
import { getRobokassaConfig, PRODUCT } from "@/lib/config";
import { rejectCrossSiteMutation } from "@/lib/csrf";
import { createPaymentFormFields } from "@/lib/robokassa";
import { checkoutSchema } from "@/lib/validation";

function nextInvId(): number {
  return Number(`${Date.now() % 1_000_000_000}${Math.floor(Math.random() * 90 + 10)}`);
}

export async function POST(request: Request) {
  const blocked = rejectCrossSiteMutation(request);
  if (blocked) return blocked;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Проверьте поля формы" }, { status: 400 });
  }

  const invId = nextInvId();
  const { email, input } = parsed.data;
  const config = getRobokassaConfig();

  if (!config.configured || !canIssueTokens()) {
    return NextResponse.json({
      mode: "unavailable" as const,
      message:
        "Оплата Робокассой настраивается. После публикации добавьте URL магазина и секреты, затем повторите оплату.",
      amount: PRODUCT.priceRub,
    }, { status: 503 });
  }

  const token = createCheckoutToken({ email, input, invId });

  const form = createPaymentFormFields({
    invId,
    email,
    shp: { Shp_token: token },
    description: `${PRODUCT.name}: ${input.serviceName}`,
  });

  return NextResponse.json({
    mode: "robokassa" as const,
    amount: PRODUCT.priceRub,
    ...form,
  });
}
