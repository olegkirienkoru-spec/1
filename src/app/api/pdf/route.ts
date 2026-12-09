import { NextResponse } from "next/server";

import { verifyAccessToken } from "@/lib/access-token";
import { rejectCrossSiteMutation } from "@/lib/csrf";
import { buildPricePdf } from "@/lib/pdf";

export async function POST(request: Request) {
  const blocked = rejectCrossSiteMutation(request);
  if (blocked) return blocked;

  let body: Record<string, string>;
  try {
    body = (await request.json()) as Record<string, string>;
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  const token = String(body.token || "");
  const payload = verifyAccessToken(token);
  if (!payload) {
    return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  }

  const bytes = await buildPricePdf(payload);
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="price-mashinist-${payload.invId}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
