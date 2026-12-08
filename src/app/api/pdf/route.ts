import { NextResponse } from "next/server";

import { verifyAccessToken } from "@/lib/access-token";
import { buildPricePdf } from "@/lib/pdf";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") || "";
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
