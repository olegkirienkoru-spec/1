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

const valuePoints = [
  "покажет нижнюю границу, ниже которой вы работаете в минус",
  "учтёт налоги, простой, отмены и реальное клиентское время",
  "даст 3 уровня цены и текст, как спокойно объявить прайс",
];

const formulaPoints = [
  "цель по доходу",
  "рабочие часы",
  "налоги и расходы",
  "простой между клиентами",
  "длительность услуги",
];

const paidDeliverables = [
  "3 цены: минимум, комфорт, премиум",
  "обоснование, почему цена не взята «с потолка»",
  "готовая формулировка для сторис или сообщения клиенту",
  "PDF «Мой прайс», который можно сохранить",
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
    <div className="mx-auto grid w-full max-w-7xl gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
      <section className="space-y-6">
        <div className="rounded-[2rem] border border-[var(--border)] bg-[var(--panel)] p-6 shadow-[0_24px_70px_rgba(95,65,35,0.14)] backdrop-blur sm:p-8">
          <div className="mb-5 inline-flex rounded-full border border-[var(--border)] bg-white/55 px-3 py-1 text-xs font-medium text-[var(--accent-bright)]">
            Для мастеров, экспертов, репетиторов и фрилансеров
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl leading-[1.06] text-balance sm:text-4xl md:text-5xl">
            Сколько должна стоить ваша услуга?
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-[var(--muted-copy)] sm:text-lg">
            {PRODUCT.name} показывает нижнюю границу цены и помогает собрать уверенный прайс:
            с налогами, простоем, длительностью услуги и текстом, как назвать цену клиенту.
          </p>

          <div className="mt-5 rounded-2xl border border-[var(--accent-bright)]/30 bg-[#fff3e8] p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--accent-bright)]">
              Пример результата
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground">{preview.storyCaption}</p>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="#calculator"
              className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--primary)] px-5 text-base font-medium text-[var(--primary-foreground)] shadow-[0_14px_30px_rgba(49,95,67,0.22)] transition hover:bg-[color-mix(in_oklch,var(--primary),black_10%)]"
            >
              Рассчитать мою цену
            </a>
            <p className="text-sm text-[var(--muted-copy)]">
              Бесплатно покажем базовую ставку за час.
            </p>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {valuePoints.map((point) => (
              <div key={point} className="rounded-2xl border border-[var(--border)] bg-white/65 p-4 text-sm leading-6">
                {point}
              </div>
            ))}
          </div>
        </div>

        <div id="calculator" className="scroll-mt-6 grid gap-4 rounded-[2rem] border border-[var(--border)] bg-white/70 p-5 shadow-[0_18px_50px_rgba(95,65,35,0.1)] sm:p-6">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[var(--accent-bright)]">
              Диагностика цены
            </p>
            <div className="mt-2 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl">
                  Заполните 7 полей — получите нижнюю границу цены бесплатно
                </h2>
                <p className="mt-2 text-sm text-[var(--muted-copy)]">
                  Формула учитывает не только часы работы, но и то, что обычно забывают: налоги,
                  отмены, простой и цель по доходу.
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--primary)]/20 bg-[var(--primary)] px-4 py-3 text-[var(--primary-foreground)]">
                <p className="text-xs opacity-80">Сейчас база</p>
                <p className="font-[family-name:var(--font-display)] text-2xl">{money(freeHourly)}/час</p>
              </div>
            </div>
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
                  className="h-11 bg-white/80 px-3"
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
                className="h-11 bg-white/80 px-3"
                required
              />
            </div>

            {error ? (
              <p className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}

            <div className="sm:col-span-2 flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--muted)]/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">После оплаты откроется полный прайс-пакет</p>
                <p className="text-sm text-[var(--muted-copy)]">
                  3 уровня цены, аргументация, текст для сторис и PDF.
                </p>
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={pending}
                className="h-12 min-w-60 px-5 text-base shadow-[0_14px_30px_rgba(49,95,67,0.22)]"
              >
                {pending ? "Открываю оплату…" : `Открыть за ${PRODUCT.priceRub} ₽`}
              </Button>
            </div>
          </form>
        </div>
      </section>

      <aside className="relative overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--panel)] p-6 shadow-[0_30px_80px_rgba(95,65,35,0.18)] sm:p-8 lg:sticky lg:top-6">
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[var(--accent-bright)]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[var(--primary)]/12 blur-3xl" />

        <div className="relative">
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-[var(--accent-bright)]">
            Бесплатный ориентир
          </p>
          <p className="mt-3 font-[family-name:var(--font-display)] text-5xl tracking-tight sm:text-6xl">
            {money(freeHourly)}
            <span className="ml-2 align-middle text-lg font-normal text-[var(--muted-copy)]">/час</span>
          </p>
          <p className="mt-3 text-sm leading-6 text-[var(--muted-copy)]">
            Это базовая часовая ставка: ниже неё цель по доходу не сходится с вашей загрузкой.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--border)] bg-white/60 p-4">
              <p className="text-xs text-[var(--muted-copy)]">Оплачиваемых часов</p>
              <p className="mt-1 text-2xl font-semibold">{preview.billableHours.toFixed(1)}</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-white/60 p-4">
              <p className="text-xs text-[var(--muted-copy)]">Услуга сейчас</p>
              <p className="mt-1 text-2xl font-semibold">{input.serviceMinutes} мин</p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-[var(--border)] bg-white/65 p-4">
            <p className="text-sm font-medium">Что входит в формулу</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {formulaPoints.map((point) => (
                <span key={point} className="rounded-full bg-[var(--muted)] px-3 py-1 text-xs text-[var(--muted-copy)]">
                  {point}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">В полном прайсе</p>
              <span className="rounded-full bg-[var(--primary)] px-3 py-1 text-xs text-[var(--primary-foreground)]">
                после оплаты
              </span>
            </div>
            {paidDeliverables.map((item) => (
              <div key={item} className="flex gap-3 rounded-xl border border-[var(--border)] bg-white/55 px-4 py-3 text-sm">
                <span className="mt-1 h-2 w-2 rounded-full bg-[var(--accent-bright)]" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-[var(--accent-bright)]/30 bg-[#fff3e8] p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--accent-bright)]">
              Формулировка обновится в PDF
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground">{preview.storyCaption}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
