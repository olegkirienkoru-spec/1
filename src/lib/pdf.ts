import { readFile } from "node:fs/promises";
import path from "node:path";

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";

import type { AccessPayload } from "@/lib/access-token";
import { calculatePricing } from "@/lib/pricing";

export async function buildPricePdf(payload: AccessPayload): Promise<Uint8Array> {
  const result = calculatePricing(payload.input);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const page = pdf.addPage([595, 842]);

  const fontBytes = await readFile(
    path.join(process.cwd(), "public/fonts/DejaVuSans.ttf"),
  );
  const boldBytes = await readFile(
    path.join(process.cwd(), "public/fonts/DejaVuSans-Bold.ttf"),
  );
  const font = await pdf.embedFont(fontBytes);
  const bold = await pdf.embedFont(boldBytes);

  const ink = rgb(0.08, 0.1, 0.09);
  const muted = rgb(0.35, 0.4, 0.36);
  const accent = rgb(0.45, 0.72, 0.2);

  let y = 780;
  const draw = (text: string, size: number, useBold = false, color = ink) => {
    page.drawText(text, {
      x: 48,
      y,
      size,
      font: useBold ? bold : font,
      color,
    });
    y -= size + 10;
  };

  draw("Прайс-машинист", 22, true, accent);
  draw("Мой прайс — автоматический расчёт", 12, false, muted);
  y -= 8;

  const name = payload.input.serviceName.trim() || "Услуга";
  draw(`Услуга: ${name}`, 14, true);
  draw(`Цель дохода: ${payload.input.monthlyIncome.toLocaleString("ru-RU")} ₽/мес`, 12);
  draw(
    `Загрузка: ${payload.input.workDaysPerMonth} дн × ${payload.input.hoursPerDay} ч, простой ${payload.input.downtimePercent}%`,
    12,
  );
  draw(`Налоги/расходы: ${payload.input.taxPercent}%`, 12);
  draw(`Длительность услуги: ${payload.input.serviceMinutes} мин`, 12);
  y -= 12;

  draw("Рекомендованные цены", 14, true, accent);
  for (const tier of result.tiers) {
    draw(
      `${tier.label}: ${tier.service.toLocaleString("ru-RU")} ₽ / услуга · ${tier.hourly.toLocaleString("ru-RU")} ₽/час`,
      12,
      true,
    );
    draw(tier.blurb, 10, false, muted);
    y -= 4;
  }

  y -= 8;
  draw("Текст для сторис / шапки", 14, true, accent);
  const caption = result.storyCaption;
  const words = caption.split(" ");
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, 11) > 500) {
      draw(line, 11);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) draw(line, 11);

  y -= 20;
  draw(`Заказ №${payload.invId} · ${new Date(payload.paidAt).toLocaleString("ru-RU")}`, 9, false, muted);
  if (payload.email) {
    draw(payload.email, 9, false, muted);
  }

  return pdf.save();
}
