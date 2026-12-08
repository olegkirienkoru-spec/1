import { Suspense } from "react";

import { SuccessClient } from "@/components/success-client";

async function SuccessBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const normalized: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(raw)) {
    normalized[key] = Array.isArray(value) ? value[0] : value;
  }

  return <SuccessClient searchParams={normalized} />;
}

export default function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-12 sm:px-6">
      <Suspense fallback={<p className="text-[var(--muted-copy)]">Открываю доступ…</p>}>
        <SuccessBody searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
