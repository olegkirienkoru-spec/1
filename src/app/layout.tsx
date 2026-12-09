import type { Metadata } from "next";
import { Lora, Manrope } from "next/font/google";

import { PRODUCT } from "@/lib/product";

import "./globals.css";

const sans = Manrope({
  variable: "--font-sans",
  subsets: ["latin", "cyrillic"],
});

const display = Lora({
  variable: "--font-display",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: `${PRODUCT.name} — посчитать цену услуги`,
  description:
    "Бесплатно — ставка за час. После оплаты: три цены, ориентир по городу, текст клиенту и PDF.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${sans.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
