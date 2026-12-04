"use client";

import RandomButton from "./RandomButton";
import { useLocale } from "./LocaleProvider";
import { t } from "@/lib/i18n";

/** Header /semua-judul (client, agar judul ikut locale). */
export default function SemuaJudulHeader({ slugs }: { slugs: string[] }) {
  const { locale } = useLocale();
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {t(locale, "pageAllTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
          {t(locale, "pageAllDesc")}
        </p>
      </div>
      <RandomButton slugs={slugs} />
    </div>
  );
}

/** Fallback Suspense /semua-judul selagi BrowserLoader dimuat. */
export function SemuaJudulFallback() {
  const { locale } = useLocale();
  return (
    <p className="text-sm text-slate-500 dark:text-zinc-400">
      {t(locale, "pageAllLoading")}
    </p>
  );
}
