"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { calculatePricing, type CalculatorInput } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type UnlockResponse = {
  token: string;
  payload: {
    email: string;
    input: CalculatorInput;
    invId: number;
    paidAt: number;
    exp: number;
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
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            OutSum: searchParams.OutSum,
            InvId: searchParams.InvId,
            SignatureValue: searchParams.SignatureValue,
            Shp_token: searchParams.Shp_token,
          }),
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

  async function downloadPdf() {
    if (!data) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      const res = await fetch("/api/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: data.token }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.error || "Не удалось скачать PDF");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `price-mashinist-${data.payload.invId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setDownloadError(e instanceof Error ? e.message : "Не удалось скачать PDF");
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return <p className="text-[var(--muted-copy)]">Проверяю оплату…</p>;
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
      <div>
        <p className="text-sm text-[var(--accent-bright)] uppercase tracking-[0.18em]">Готово</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl sm:text-5xl">
          Расчёт открыт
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
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] px-5 py-4"
          >
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">{tier.label}</p>
                <p className="text-sm text-[var(--muted-copy)]">{tier.blurb}</p>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-[family-name:var(--font-display)] text-2xl">{money(tier.service)}</p>
                <p className="text-sm text-[var(--muted-copy)]">{money(tier.hourly)} / час</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {tier.includes.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-[var(--border)] bg-white/30 px-3 py-1 text-xs text-[var(--muted-copy)]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <p className="text-xs uppercase tracking-wide text-[var(--accent-bright)]">Почему так</p>
        <div className="mt-3 grid gap-2">
          {result.rationale.map((item) => (
            <p key={item} className="text-sm leading-6 text-[var(--muted-copy)]">
              {item}
            </p>
          ))}
        </div>
        <div className="mt-4 border-t border-[var(--border)] pt-4">
          <p className="text-sm font-medium">В цену уже заложено</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {result.packageIncludes.map((item) => (
              <span key={item} className="rounded-full border border-[var(--border)] px-3 py-1 text-xs">
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <p className="text-xs uppercase tracking-wide text-[var(--accent-bright)]">
          Рынок: {result.market.title} · {result.market.niche}
        </p>
        <p className="mt-3 font-[family-name:var(--font-display)] text-3xl">
          {money(result.market.low)} – {money(result.market.high)}
        </p>
        <p className="mt-1 text-sm text-[var(--muted-copy)]">
          середина {money(result.market.mid)} · ваша рабочая цена {result.market.position}
        </p>
        <div className="mt-3 grid gap-2">
          {result.market.notes.map((item) => (
            <p key={item} className="text-sm leading-6 text-[var(--muted-copy)]">
              {item}
            </p>
          ))}
        </div>
        <div className="mt-4 grid gap-2">
          {result.market.checklist.map((item) => (
            <div key={item} className="rounded-xl border border-[var(--border)] bg-white/35 px-3 py-2 text-sm">
              {item}
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs leading-5 text-[var(--muted-copy)]">{result.market.disclaimer}</p>
      </div>

      <div className="rounded-2xl border border-[var(--accent-bright)]/25 bg-[var(--panel)] p-5">
        <p className="text-xs uppercase tracking-wide text-[var(--accent-bright)]">Текст для клиента</p>
        <p className="mt-2 text-lg leading-relaxed">{result.clientMessage}</p>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <p className="text-xs uppercase tracking-wide text-[var(--accent-bright)]">Если говорят дорого</p>
        <p className="mt-2 text-sm leading-6 text-[var(--muted-copy)]">{result.objectionReply}</p>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <p className="text-xs uppercase tracking-wide text-[var(--accent-bright)]">Если брать нижнюю цену</p>
        <p className="mt-2 font-[family-name:var(--font-display)] text-3xl">{money(result.monthlyGap.amount)}</p>
        <p className="mt-2 text-sm leading-6 text-[var(--muted-copy)]">{result.monthlyGap.note}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={downloadPdf}
          disabled={downloading}
          className={cn(buttonVariants({ size: "lg" }))}
        >
          {downloading ? "Готовлю PDF…" : "Скачать PDF"}
        </button>
        <Link href="/" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
          Новый расчёт
        </Link>
      </div>
      {downloadError ? <p className="text-sm text-red-300">{downloadError}</p> : null}
    </div>
  );
}
