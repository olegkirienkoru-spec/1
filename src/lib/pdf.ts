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
  let page = pdf.addPage([595, 842]);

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
  const ensureSpace = (size: number) => {
    if (y < 64 + size) {
      page = pdf.addPage([595, 842]);
      y = 780;
    }
  };
  const draw = (text: string, size: number, useBold = false, color = ink) => {
    ensureSpace(size + 10);
    page.drawText(text, {
      x: 48,
      y,
      size,
      font: useBold ? bold : font,
      color,
    });
    y -= size + 10;
  };
  const drawWrapped = (text: string, size: number, useBold = false, color = ink) => {
    const activeFont = useBold ? bold : font;
    const words = text.split(" ");
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (activeFont.widthOfTextAtSize(next, size) > 500) {
        draw(line, size, useBold, color);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) draw(line, size, useBold, color);
  };

  draw("Прайс-машинист", 22, true, accent);
  draw("Мой прайс", 12, false, muted);
  y -= 8;

  const name = payload.input.serviceName.trim() || "Услуга";
  draw(`Услуга: ${name}`, 14, true);
  if (payload.input.location) {
    draw(`Место: ${payload.input.location}`, 12);
  }
  draw(`Цель дохода: ${payload.input.monthlyIncome.toLocaleString("ru-RU")} ₽/мес`, 12);
  draw(
    `Загрузка: ${payload.input.workDaysPerMonth} дн × ${payload.input.hoursPerDay} ч, простой ${payload.input.downtimePercent}%`,
    12,
  );
  draw(`Налоги/расходы: ${payload.input.taxPercent}%`, 12);
  draw(`Длительность услуги: ${payload.input.serviceMinutes} мин`, 12);
  y -= 12;

  draw("Три цены", 14, true, accent);
  for (const tier of result.tiers) {
    draw(
      `${tier.label}: ${tier.service.toLocaleString("ru-RU")} ₽ / услуга · ${tier.hourly.toLocaleString("ru-RU")} ₽/час`,
      12,
      true,
    );
    draw(tier.blurb, 10, false, muted);
    drawWrapped(`Входит: ${tier.includes.join(", ")}`, 9.5, false, muted);
    y -= 4;
  }

  y -= 8;
  draw("Почему так", 14, true, accent);
  for (const item of result.rationale) {
    drawWrapped(item, 10.5, false, muted);
  }
  drawWrapped(`В цену заложено: ${result.packageIncludes.join(", ")}`, 10.5, false, muted);

  y -= 6;
  draw(`Рынок: ${result.market.title} · ${result.market.niche}`, 14, true, accent);
  draw(
    `Ориентир: ${result.market.low.toLocaleString("ru-RU")}–${result.market.high.toLocaleString("ru-RU")} ₽ · середина ${result.market.mid.toLocaleString("ru-RU")} ₽`,
    11,
    true,
  );
  draw(`Рабочая цена: ${result.market.position}`, 11);
  for (const item of [...result.market.notes, ...result.market.checklist]) {
    drawWrapped(`• ${item}`, 10.5, false, muted);
  }
  drawWrapped(result.market.disclaimer, 9, false, muted);

  y -= 6;
  draw("Текст для клиента", 14, true, accent);
  drawWrapped(result.clientMessage, 11);

  y -= 6;
  draw("Если говорят дорого", 14, true, accent);
  drawWrapped(result.objectionReply, 10.5, false, muted);

  y -= 6;
  draw("Если брать нижнюю цену", 14, true, accent);
  drawWrapped(result.monthlyGap.note, 10.5, false, muted);

  y -= 20;
  draw(`Заказ №${payload.invId} · ${new Date(payload.paidAt).toLocaleString("ru-RU")}`, 9, false, muted);

  return pdf.save();
}
