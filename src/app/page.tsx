import { CalculatorApp } from "@/components/calculator-app";

export default function HomePage() {
  return (
    <main className="relative flex-1 px-4 py-10 sm:px-6 sm:py-16">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[linear-gradient(90deg,transparent,rgba(215,255,90,0.08),transparent)]" />
      <CalculatorApp />
      <footer className="mx-auto mt-16 max-w-6xl border-t border-white/10 pt-6 text-sm text-[var(--muted-copy)]">
        Автоматическая выдача после оплаты. ResultURL Робокассы:{" "}
        <code className="text-white/80">/api/robokassa/result</code>
      </footer>
    </main>
  );
}
