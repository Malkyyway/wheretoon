"use client";

import Link from "next/link";
import { useLocale } from "./LocaleProvider";
import { t } from "@/lib/i18n";

/** Footer situs (dipindah dari layout agar teksnya ikut locale). */
export default function SiteFooter() {
  const { locale } = useLocale();

  return (
    <footer className="border-t border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-[#0c120f]">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="max-w-md">
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Logo WhereToon" className="h-14 w-14 shrink-0" />
              <p className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Where
                <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
                  Toon
                </span>
              </p>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-zinc-400">
              {t(locale, "footerDesc")}
            </p>
          </div>
          <div className="flex gap-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-500">
                {t(locale, "footerExplore")}
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link href="/" className="text-slate-600 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400">
                    {t(locale, "navHome")}
                  </Link>
                </li>
                <li>
                  <Link href="/update-terbaru" className="text-slate-600 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400">
                    {t(locale, "navLatest")}
                  </Link>
                </li>
                <li>
                  <Link href="/semua-judul" className="text-slate-600 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400">
                    {t(locale, "navAll")}
                  </Link>
                </li>
                <li>
                  <Link href="/populer" className="text-slate-600 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400">
                    {t(locale, "navPopular")}
                  </Link>
                </li>
                <li>
                  <Link href="/list-saya" className="text-slate-600 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400">
                    {t(locale, "navMyList")}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-500">
                {t(locale, "footerPlatform")}
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-zinc-300">
                <li>WEBTOON</li>
                <li>Tappytoon</li>
                <li>Manta</li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-500">
                {t(locale, "footerLegal")}
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link href="/terms" className="text-slate-600 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400">
                    {t(locale, "footerTerms")}
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="text-slate-600 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400">
                    {t(locale, "footerPrivacy")}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-slate-200 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:text-zinc-500">
          <p>{t(locale, "footerMade")}</p>
          <p>{t(locale, "footerRights")}</p>
        </div>
      </div>
    </footer>
  );
}
