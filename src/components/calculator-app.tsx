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
  "доход в месяц",
  "рабочие часы",
  "налоги",
  "отмены",
  "длина услуги",
];

const paidDeliverables = [
  "цена за услугу в трёх вариантах",
  "откуда взялась сумма",
  "короткий текст для клиента",
  "PDF, чтобы не пересчитывать заново",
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
            Черновик прайса за пару минут
          </p>
          <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl">
            Посчитайте цену, которую сможете назвать вслух
          </h1>
        </div>
        <div className="max-w-xl space-y-5 lg:pb-2">
          <p className="text-lg leading-8 text-[var(--muted-copy)]">
            Берём вашу цель на месяц, рабочие часы, налоги, отмены и длительность услуги.
            На выходе — ставка за час и цена за одну работу.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="#calculator"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[linear-gradient(90deg,#2bdcff,#8d78ff)] px-6 text-base font-semibold text-[#07101b] shadow-[0_0_34px_rgba(48,217,244,0.35)] transition hover:brightness-110"
            >
              Посчитать
            </a>
            <span className="text-sm text-[var(--muted-copy)]">Бесплатно покажу ставку за час</span>
          </div>
        </div>
      </section>

      <section
        id="calculator"
        className="scroll-mt-6 rounded-[1.75rem] border border-[#26304f] bg-[#0f1220]/95 shadow-[0_24px_70px_rgba(0,0,0,0.35),0_0_0_1px_rgba(48,217,244,0.08)] backdrop-blur"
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
                Данные для расчёта
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[-0.02em]">
                Введите то, что знаете сейчас
              </h2>
              <p className="max-w-2xl text-sm leading-6 text-[var(--muted-copy)]">
                Можно округлять. Если цифры примерные, расчёт всё равно покажет порядок цены.
              </p>
            </div>

            <div className="sticky top-3 z-10 flex items-center justify-between rounded-2xl border border-[#3b4670] bg-[#090d1c] px-4 py-3 text-[#f7f9ff] shadow-[0_14px_34px_rgba(0,0,0,0.45),0_0_20px_rgba(48,217,244,0.16)] sm:col-span-2 lg:hidden">
              <span className="text-sm text-[#94a0c3]">Сейчас база</span>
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
                  className="h-12 rounded-xl border-[#2b3455] bg-[#171b2c] px-3 text-base text-[#f7f9ff] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] placeholder:text-[#8a94b8] md:text-sm"
                  required
                />
                {field.hint ? (
                  <p className="text-sm leading-5 text-[var(--muted-copy)]">{field.hint}</p>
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
                className="h-12 rounded-xl border-[#2b3455] bg-[#171b2c] px-3 text-base text-[#f7f9ff] placeholder:text-[#8a94b8] md:text-sm"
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
                <p className="font-medium">Полный расчёт</p>
                <p className="text-sm text-[var(--muted-copy)]">
                  Цены за услугу, текст для клиента и PDF.
                </p>
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={pending}
                className="h-12 min-w-56 rounded-full bg-[linear-gradient(90deg,#2bdcff,#8d78ff)] px-6 text-base font-semibold text-[#07101b] shadow-[0_0_34px_rgba(48,217,244,0.35)] hover:brightness-110"
              >
                {pending ? "Открываю оплату…" : `Получить расчёт · ${PRODUCT.priceRub} ₽`}
              </Button>
            </div>
          </form>

          <aside className="relative flex min-h-full flex-col justify-between rounded-b-[1.65rem] border-t border-[#26304f] bg-[#151827] p-5 text-[#f7f9ff] sm:p-7 lg:rounded-bl-none lg:rounded-r-[1.65rem] lg:border-l lg:border-t-0 lg:p-8">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.18em] text-[#94a0c3]">Пока бесплатно</p>
                  <p className="mt-3 font-[family-name:var(--font-display)] text-6xl font-semibold tracking-[-0.04em] text-[#36e4ff] drop-shadow-[0_0_18px_rgba(48,217,244,0.45)] sm:text-7xl">
                    {money(freeHourly)}
                  </p>
                  <p className="mt-2 text-lg text-[#b8c2df]">за час, ниже уже тесно</p>
                </div>
                <div className="rounded-full border border-[#2f3a5f] bg-[#111421] px-3 py-1 text-sm text-[#b8c2df]">
                  обновляется
                </div>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <div className="border-t border-[#2f3a5f] pt-4">
                  <p className="text-sm text-[#94a0c3]">Оплачиваемых часов</p>
                  <p className="mt-1 text-3xl font-semibold">{preview.billableHours.toFixed(1)}</p>
                </div>
                <div className="border-t border-[#2f3a5f] pt-4">
                  <p className="text-sm text-[#94a0c3]">Длительность услуги</p>
                  <p className="mt-1 text-3xl font-semibold">{input.serviceMinutes} мин</p>
                </div>
              </div>

              <div className="mt-8 rounded-2xl border border-[#2f3a5f] bg-[#101321] p-4 text-[#f7f9ff]">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#36e4ff]">
                  Пример формулировки
                </p>
                <p className="mt-2 text-sm leading-6 text-[#d7ddf0]">{preview.storyCaption}</p>
              </div>
            </div>

            <div className="mt-8 space-y-5">
              <div>
                <p className="text-sm uppercase tracking-[0.18em] text-[#94a0c3]">В расчёте</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {assumptions.map((item) => (
                    <span key={item} className="rounded-full border border-[#2f3a5f] bg-[#101321] px-3 py-1 text-sm text-[#d7ddf0]">
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid gap-2">
                <p className="text-sm uppercase tracking-[0.18em] text-[#94a0c3]">В полной версии</p>
                {paidDeliverables.map((item, index) => (
                  <div key={item} className="flex items-center gap-3 border-t border-[#2f3a5f] py-3 text-sm text-[#d7ddf0]">
                    <span className="font-[family-name:var(--font-display)] text-xl text-[#8d78ff]">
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
