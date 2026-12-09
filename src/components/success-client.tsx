"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { calculatePricing, type CalculatorInput } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type UnlockResponse = {
  token: string;
  sample?: boolean;
  payload: {
    email: string;
    input: CalculatorInput;
    invId: number;
  };
};

function money(value: number) {
  return `${value.toLocaleString("ru-RU")} ₽`;
}

export function SuccessClient({
  searchParams,
}: {
  searchParams: Record<string, string | undefined>;
}) {
  const [data, setData] = useState<UnlockResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      setError(null);
      try {
        const body =
          searchParams.token && searchParams.sample
            ? { token: searchParams.token, sample: "1" }
            : {
                OutSum: searchParams.OutSum,
                InvId: searchParams.InvId,
                SignatureValue: searchParams.SignatureValue,
                Shp_token: searchParams.Shp_token,
              };

        const res = await fetch("/api/unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Не удалось открыть доступ");
        if (!cancelled) setData(json);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Ошибка доступа");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const result = useMemo(
    () => (data ? calculatePricing(data.payload.input) : null),
    [data],
  );

  if (loading) {
    return <p className="text-[var(--muted-copy)]">Проверяю оплату и собираю прайс…</p>;
  }

  if (error || !data || !result) {
    return (
      <div className="space-y-4">
        <p className="text-red-300">{error || "Доступ не открыт"}</p>
        <Link href="/" className={cn(buttonVariants({ variant: "secondary" }))}>
          Вернуться к калькулятору
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {data.sample ? (
        <div className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
          Тестовая выдача без Робокассы (sample data). Для боевых платежей задайте секреты магазина.
        </div>
      ) : null}

      <div>
        <p className="text-sm text-[var(--accent-bright)] uppercase tracking-[0.18em]">Готово</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl sm:text-5xl">
          Ваш прайс открыт
        </h1>
        <p className="mt-3 text-[var(--muted-copy)]">
          Заказ №{data.payload.invId}
          {data.payload.email ? ` · ${data.payload.email}` : ""}
        </p>
      </div>

      <div className="grid gap-3">
        {result.tiers.map((tier) => (
          <div
            key={tier.id}
            className="flex flex-col gap-1 rounded-2xl border border-white/10 bg-black/25 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-medium">{tier.label}</p>
              <p className="text-sm text-[var(--muted-copy)]">{tier.blurb}</p>
            </div>
            <div className="text-left sm:text-right">
              <p className="font-[family-name:var(--font-display)] text-2xl">{money(tier.service)}</p>
              <p className="text-sm text-[var(--muted-copy)]">{money(tier.hourly)} / час</p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--accent-bright)]/25 bg-[var(--panel)] p-5">
        <p className="text-xs uppercase tracking-wide text-[var(--accent-bright)]">Для сторис</p>
        <p className="mt-2 text-lg leading-relaxed">{result.storyCaption}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <a
          href={`/api/pdf?token=${encodeURIComponent(data.token)}`}
          className={cn(buttonVariants({ size: "lg" }))}
        >
          Скачать PDF
        </a>
        <Link href="/" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
          Новый расчёт
        </Link>
      </div>
    </div>
  );
}
