"use client";

import { useMemo, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  calculatePricing,
  defaultInput,
  type CalculatorInput,
} from "@/lib/pricing";
import { PRODUCT } from "@/lib/product";

type Field = {
  key: keyof CalculatorInput;
  label: string;
  hint?: string;
  type?: "text" | "number";
  step?: string;
};

const fields: Field[] = [
  { key: "serviceName", label: "Название услуги", type: "text" },
  { key: "monthlyIncome", label: "Желаемый доход, ₽/мес", step: "1000" },
  { key: "workDaysPerMonth", label: "Рабочих дней в месяц", step: "1" },
  { key: "hoursPerDay", label: "Часов в день на услуги", step: "0.5" },
  { key: "taxPercent", label: "Налоги и расходы, %", step: "1" },
  { key: "downtimePercent", label: "Простой / отмены, %", hint: "Сколько времени не оплачивается", step: "1" },
  { key: "serviceMinutes", label: "Длительность услуги, мин", step: "15" },
];

function money(value: number) {
  return `${value.toLocaleString("ru-RU")} ₽`;
}

export function CalculatorApp() {
  const [input, setInput] = useState<CalculatorInput>(defaultInput);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const preview = useMemo(() => calculatePricing(input), [input]);
  const freeHourly = Math.round(preview.costPerHour);

  function updateField(key: keyof CalculatorInput, raw: string) {
    setInput((prev) => {
      if (key === "serviceName") return { ...prev, serviceName: raw };
      const num = Number(raw.replace(",", "."));
      return { ...prev, [key]: Number.isFinite(num) ? num : prev[key] };
    });
  }

  function checkout() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, input }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Не удалось начать оплату");
          return;
        }

        if (data.mode === "mock") {
          window.location.href = data.redirectUrl;
          return;
        }

        const form = document.createElement("form");
        form.method = "POST";
        form.action = data.action;
        for (const [key, value] of Object.entries(data.fields as Record<string, string>)) {
          const hidden = document.createElement("input");
          hidden.type = "hidden";
          hidden.name = key;
          hidden.value = value;
          form.appendChild(hidden);
        }
        document.body.appendChild(form);
        form.submit();
      } catch {
        setError("Сеть недоступна. Попробуйте ещё раз.");
      }
    });
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="space-y-6">
        <div className="space-y-3">
          <p className="font-[family-name:var(--font-display)] text-sm tracking-[0.2em] text-[var(--accent-bright)] uppercase">
            Онлайн-продукт
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-4xl leading-[1.05] text-balance sm:text-5xl md:text-6xl">
            {PRODUCT.name}
          </h1>
          <p className="max-w-xl text-base text-[var(--muted-copy)] sm:text-lg">
            Считай минимальную, комфортную и премиум-цену услуги с налогами и простоем.
            После оплаты — полный расчёт и PDF без ручной выдачи.
          </p>
        </div>

        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            checkout();
          }}
        >
          {fields.map((field) => (
            <div
              key={field.key}
              className={field.key === "serviceName" ? "sm:col-span-2 space-y-2" : "space-y-2"}
            >
              <Label htmlFor={field.key}>{field.label}</Label>
              <Input
                id={field.key}
                type={field.type || "number"}
                step={field.step}
                value={String(input[field.key])}
                onChange={(e) => updateField(field.key, e.target.value)}
                required
              />
              {field.hint ? (
                <p className="text-xs text-[var(--muted-copy)]">{field.hint}</p>
              ) : null}
            </div>
          ))}

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="email">Email для чека и доступа</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {error ? (
            <p className="sm:col-span-2 text-sm text-red-300" role="alert">
              {error}
            </p>
          ) : null}

          <div className="sm:col-span-2 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              type="submit"
              size="lg"
              disabled={pending}
              className="h-12 min-w-56 px-5 text-base"
            >
              {pending ? "Открываю оплату…" : `Открыть полный прайс · ${PRODUCT.priceRub} ₽`}
            </Button>
            <p className="text-xs text-[var(--muted-copy)]">
              Оплата через Робокассу. Пока секреты не заданы — тестовая выдача без списания.
            </p>
          </div>
        </form>
      </section>

      <aside className="relative overflow-hidden rounded-[1.5rem] border border-white/10 bg-[var(--panel)] p-6 shadow-[0_30px_80px_rgba(0,0,0,0.35)] sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[var(--accent-bright)]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />

        <p className="text-sm text-[var(--muted-copy)]">Бесплатный превью-слой</p>
        <p className="mt-2 font-[family-name:var(--font-display)] text-5xl tracking-tight">
          {money(freeHourly)}
          <span className="ml-2 text-lg text-[var(--muted-copy)]">/час · база</span>
        </p>
        <p className="mt-3 text-sm text-[var(--muted-copy)]">
          Полный доступ открывает 3 пакета цены, формулировку для сторис и PDF «Мой прайс».
        </p>

        <div className="mt-8 space-y-3 opacity-50 blur-[2px] select-none" aria-hidden>
          {preview.tiers.map((tier) => (
            <div
              key={tier.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-4 py-3"
            >
              <span>{tier.label}</span>
              <span className="font-medium">{money(tier.service)}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-xl border border-[var(--accent-bright)]/30 bg-black/30 p-4">
          <p className="text-xs tracking-wide text-[var(--accent-bright)] uppercase">После оплаты</p>
          <p className="mt-2 text-sm leading-relaxed text-white/90">{preview.storyCaption}</p>
        </div>
      </aside>
    </div>
  );
}
