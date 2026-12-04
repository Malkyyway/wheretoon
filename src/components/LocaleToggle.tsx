"use client";

import { useLocale } from "./LocaleProvider";
import { t, type Locale } from "@/lib/i18n";

/** Toggle bahasa ID/EN di navbar: dua tombol kecil dalam satu pil. */
export default function LocaleToggle() {
  const { locale, setLocale } = useLocale();

  const btn = (active: boolean) =>
    `rounded-full px-2.5 py-1 text-xs font-bold transition ${
      active
        ? "bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-black"
        : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
    }`;

  return (
    <div
      className="flex shrink-0 items-center gap-0.5 rounded-full border border-slate-200 bg-slate-100/70 p-0.5 dark:border-white/10 dark:bg-white/5"
      role="group"
      aria-label={t(locale, "localeChoose")}
    >
      {(["id", "en"] as Locale[]).map((loc) => (
        <button
          key={loc}
          type="button"
          onClick={() => setLocale(loc)}
          aria-pressed={locale === loc}
          aria-label={loc === "id" ? "Bahasa Indonesia" : "English"}
          className={btn(locale === loc)}
        >
          {loc.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
