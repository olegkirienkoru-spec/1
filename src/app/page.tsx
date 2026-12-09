import { CalculatorApp } from "@/components/calculator-app";

export default function HomePage() {
  return (
    <main className="relative flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <CalculatorApp />
      <footer className="mx-auto mt-16 max-w-7xl border-t border-[var(--border)] pt-6 text-sm text-[var(--muted-copy)]">
        Прайс-машинист помогает назначать цену спокойнее: с учётом времени, расходов и реальной загрузки.
      </footer>
    </main>
  );
}
