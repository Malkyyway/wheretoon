"use client";

import { useLocale } from "./LocaleProvider";
import { t, type StringKey } from "@/lib/i18n";

/** Judul + subjudul halaman daftar (Populer, Update Terbaru, Semua Judul). */
export default function PageHeader({
  titleKey,
  descKey,
}: {
  titleKey: StringKey;
  descKey: StringKey;
}) {
  const { locale } = useLocale();
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        {t(locale, titleKey)}
      </h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
        {t(locale, descKey)}
      </p>
    </div>
  );
}

/** Baris "Menampilkan X-Y dari Z judul" untuk halaman daftar. */
export function CountLine({
  start,
  end,
  total,
}: {
  start: number;
  end: number;
  total: number;
}) {
  const { locale } = useLocale();
  return (
    <p className="text-sm text-slate-500 dark:text-zinc-400">
      {t(locale, "showing")}{" "}
      <span className="font-bold text-slate-900 dark:text-white">
        {start}-{end}
      </span>{" "}
      {t(locale, "showingOf")} {total} {t(locale, "showingTitles")}
    </p>
  );
}
