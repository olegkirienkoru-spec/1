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
  { key: "serviceName", label: "Какая услуга", hint: "Например: консультация, маникюр, урок", type: "text" },
  { key: "monthlyIncome", label: "Сколько хотите зарабатывать в месяц", step: "1000" },
  { key: "workDaysPerMonth", label: "Рабочих дней в месяц", step: "1" },
  { key: "hoursPerDay", label: "Часов в день на клиентов", step: "0.5" },
  { key: "taxPercent", label: "Налоги и расходы, %", step: "1" },
  { key: "downtimePercent", label: "Простой и отмены, %", hint: "Время, которое не оплачивается клиентом", step: "1" },
  { key: "serviceMinutes", label: "Сколько длится услуга, минут", step: "15" },
];

const assumptions = [
  "доход",
  "часы",
  "расходы",
  "простои",
  "длительность",
];

const paidDeliverables = [
  "три уровня цены: минимум, комфорт, премиум",
  "короткое объяснение, почему цена обоснована",
  "текст для сторис или сообщения клиенту",
  "PDF «Мой прайс» для сохранения",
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
          setError(data.error || data.message || "Не удалось начать оплату");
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
    <div className="mx-auto w-full max-w-7xl space-y-8">
      <header className="flex items-center justify-between gap-4 text-sm">
        <div className="font-[family-name:var(--font-display)] text-xl font-semibold">
          {PRODUCT.name}
        </div>
        <a
          href="#calculator"
          className="hidden rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-[var(--muted-copy)] transition hover:border-[var(--primary)] hover:text-foreground sm:inline-flex"
        >
          К расчёту
        </a>
      </header>

      <section className="grid gap-6 lg:grid-cols-[0.95fr_0.75fr] lg:items-end">
        <div>
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.22em] text-[var(--accent-bright)]">
            Мини-аудит цены для услуг
          </p>
          <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl">
            Калькулятор цены услуги — без страха «загнуть»
          </h1>
        </div>
        <div className="max-w-xl space-y-5 lg:pb-2">
          <p className="text-lg leading-8 text-[var(--muted-copy)]">
            Введите реальные вводные — доход, часы, налоги, простой и длительность услуги.
            Калькулятор покажет нижнюю границу цены и соберёт платный прайс-пакет для клиента.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="#calculator"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--primary)] px-6 text-base font-medium text-[var(--primary-foreground)] shadow-[0_16px_34px_rgba(185,86,75,0.22)] transition hover:bg-[#a84c42]"
            >
              Рассчитать цену
            </a>
            <span className="text-sm text-[var(--muted-copy)]">Бесплатно: базовая ставка за час</span>
          </div>
        </div>
      </section>

      <section
        id="calculator"
        className="scroll-mt-6 rounded-[1.75rem] border border-[var(--border)] bg-[var(--card)] shadow-[12px_12px_0_rgba(36,19,4,0.08)]"
      >
        <div className="grid lg:grid-cols-[1.04fr_0.96fr]">
          <form
            className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7 lg:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              checkout();
            }}
          >
            <div className="space-y-2 sm:col-span-2">
              <p className="text-sm font-medium uppercase tracking-[0.18em] text-[var(--accent-bright)]">
                Ваши вводные
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[-0.02em]">
                Семь чисел вместо гадания по рынку
              </h2>
              <p className="max-w-2xl text-sm leading-6 text-[var(--muted-copy)]">
                Чем честнее данные, тем спокойнее итоговая цена. Все расчёты меняются сразу,
                без отправки формы.
              </p>
            </div>

            <div className="sticky top-3 z-10 flex items-center justify-between rounded-2xl bg-[#103c37] px-4 py-3 text-[#fffaf2] shadow-[0_12px_30px_rgba(16,60,55,0.2)] sm:col-span-2 lg:hidden">
              <span className="text-sm text-[#9dd5cf]">Сейчас база</span>
              <span className="font-[family-name:var(--font-display)] text-2xl font-semibold">
                {money(freeHourly)}/час
              </span>
            </div>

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
                  className="h-12 rounded-xl bg-[#fffdf8] px-3 text-base shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] placeholder:text-[#927e6c] md:text-sm"
                  required
                />
                {field.hint ? (
                  <p className="text-xs leading-5 text-[var(--muted-copy)]">{field.hint}</p>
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
                className="h-12 rounded-xl bg-[#fffdf8] px-3 text-base placeholder:text-[#927e6c] md:text-sm"
                required
              />
            </div>

            {error ? (
              <p className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}

            <div className="sm:col-span-2 flex flex-col gap-3 border-t border-[var(--border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">Полный прайс-пакет</p>
                <p className="text-sm text-[var(--muted-copy)]">
                  3 цены, объяснение, текст для клиента и PDF.
                </p>
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={pending}
                className="h-12 min-w-56 rounded-full px-6 text-base shadow-[0_16px_34px_rgba(185,86,75,0.22)]"
              >
                {pending ? "Открываю оплату…" : `Получить полный прайс · ${PRODUCT.priceRub} ₽`}
              </Button>
            </div>
          </form>

          <aside className="relative flex min-h-full flex-col justify-between rounded-b-[1.65rem] bg-[#103c37] p-5 text-[#fffaf2] sm:p-7 lg:rounded-bl-none lg:rounded-r-[1.65rem] lg:p-8">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.18em] text-[#9dd5cf]">Бесплатный расчёт</p>
                  <p className="mt-3 font-[family-name:var(--font-display)] text-6xl font-semibold tracking-[-0.04em] sm:text-7xl">
                    {money(freeHourly)}
                  </p>
                  <p className="mt-2 text-lg text-[#d9eee9]">за час — нижняя граница</p>
                </div>
                <div className="rounded-full border border-white/15 px-3 py-1 text-sm text-[#d9eee9]">
                  обновляется
                </div>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <div className="border-t border-white/18 pt-4">
                  <p className="text-sm text-[#9dd5cf]">Оплачиваемых часов</p>
                  <p className="mt-1 text-3xl font-semibold">{preview.billableHours.toFixed(1)}</p>
                </div>
                <div className="border-t border-white/18 pt-4">
                  <p className="text-sm text-[#9dd5cf]">Длительность услуги</p>
                  <p className="mt-1 text-3xl font-semibold">{input.serviceMinutes} мин</p>
                </div>
              </div>

              <div className="mt-8 rounded-2xl bg-[#fffaf2] p-4 text-[#241304]">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--primary)]">
                  Пример формулировки
                </p>
                <p className="mt-2 text-sm leading-6">{preview.storyCaption}</p>
              </div>
            </div>

            <div className="mt-8 space-y-5">
              <div>
                <p className="text-sm uppercase tracking-[0.18em] text-[#9dd5cf]">Формула учитывает</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {assumptions.map((item) => (
                    <span key={item} className="rounded-full bg-white/10 px-3 py-1 text-sm text-[#e7f6f2]">
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid gap-2">
                <p className="text-sm uppercase tracking-[0.18em] text-[#9dd5cf]">После оплаты</p>
                {paidDeliverables.map((item, index) => (
                  <div key={item} className="flex items-center gap-3 border-t border-white/14 py-3 text-sm text-[#eef8f5]">
                    <span className="font-[family-name:var(--font-display)] text-xl text-[#f4b39b]">
                      {index + 1}
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
