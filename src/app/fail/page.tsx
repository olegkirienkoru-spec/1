import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function FailPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 py-16">
      <p className="text-sm uppercase tracking-[0.18em] text-[var(--accent-bright)]">Оплата</p>
      <h1 className="font-[family-name:var(--font-display)] text-4xl">Платёж не завершён</h1>
      <p className="text-[var(--muted-copy)]">
        Можно вернуться и попробовать снова — расчёт на сайте сохранится, пока вы не обновите
        страницу.
      </p>
      <Link href="/" className={cn(buttonVariants({ size: "lg" }), "w-fit")}>
        Вернуться к калькулятору
      </Link>
    </main>
  );
}
