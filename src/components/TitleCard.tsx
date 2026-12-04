"use client";

import Link from "next/link";
import type { Title } from "@/data/titles";
import CoverArt from "./CoverArt";
import QuickAddButton from "./QuickAddButton";
import { useLocale } from "./LocaleProvider";
import { formatCompact, formatDateShort, statusLabel, t } from "@/lib/i18n";

const STATUS_STYLE: Record<string, string> = {
  ongoing: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  completed: "bg-slate-500/15 text-slate-500 dark:text-zinc-400",
  hiatus: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
};

const STATUS_DOT: Record<string, string> = {
  ongoing: "bg-emerald-500",
  completed: "bg-zinc-400",
  hiatus: "bg-amber-500",
};

export default function TitleCard({ title }: { title: Title }) {
  const { locale } = useLocale();
  const views = Math.max(title.webtoonViews ?? 0, title.mangaPlusViews ?? 0);
  return (
    <article className="group relative overflow-hidden rounded-2xl bg-white transition duration-200 hover:ring-1 hover:ring-emerald-500/60 dark:bg-white/[0.04] dark:hover:ring-emerald-400/60">
      <Link href={`/judul/${title.slug}`} className="block">
        <CoverArt
          slug={title.slug}
          title={title.title}
          overlay="catalog"
          platform={title.links[0]?.platform}
          episodes={title.episodes}
          className="rounded-t-2xl"
        />
        <div className="p-3">
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${STATUS_STYLE[title.status]}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[title.status]}`} />
              {statusLabel(locale, title.status)}
            </span>
            <span className="text-slate-500 dark:text-zinc-400">{title.year}</span>
            {title.updatedAt && (
              <span className="ml-auto text-slate-500 dark:text-zinc-400">
                {formatDateShort(title.updatedAt, locale)}
              </span>
            )}
          </div>
          <h3 className="mt-2 line-clamp-1 font-bold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-300">
            {title.title}
          </h3>
          <p className="mt-1.5 flex flex-wrap gap-1.5">
            {views > 0 && (
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {formatCompact(views, locale)} {t(locale, "detailViews")}
              </span>
            )}
            {title.genres.slice(0, 2).map((g) => (
              <span
                key={g}
                className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/5 dark:text-zinc-300"
              >
                {g}
              </span>
            ))}
          </p>
        </div>
      </Link>
      <QuickAddButton slug={title.slug} title={title.title} />
    </article>
  );
}
