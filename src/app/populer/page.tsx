import { Suspense } from "react";
import type { Metadata } from "next";
import { TITLES } from "@/data/titles";
import { sortTitles } from "@/lib/filterTitles";
import { PAGE_SIZE, paginate, parsePageParam } from "@/lib/pagination";
import Pagination from "@/components/Pagination";
import TitleCard from "@/components/TitleCard";
import PageHeader, { CountLine } from "@/components/PageHeader";

export const metadata: Metadata = {
  title: { absolute: "Populer | WhereToon" },
  description:
    "Judul komik dengan tayangan terbanyak di WhereToon, dengan tautan baca resmi dari WEBTOON, Tappytoon, dan Manta.",
};

type SearchParams = Promise<{
  [key: string]: string | string[] | undefined;
}>;

/**
 * `searchParams` dibaca di dalam anak Suspense agar cangkang halaman
 * (judul + layout) tetap bisa di-prerender statis; hanya isi daftar
 * yang di-render per permintaan sesuai `?page=N`. Daftar diurutkan
 * dari tayangan terbanyak lintas sumber (max WEBTOON views, Manga
 * Plus views); judul tanpa statistik tayangan ada paling akhir.
 */
function getRankedTitles() {
  return sortTitles(TITLES, "populer");
}

async function PageCount({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const popular = getRankedTitles();
  const { start, end, total } = paginate(
    popular,
    parsePageParam(params.page),
  );
  return <CountLine start={start} end={end} total={total} />;
}

async function PopularGrid({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { items, page, totalPages } = paginate(
    getRankedTitles(),
    parsePageParam(params.page),
  );
  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((t) => (
          <TitleCard key={t.slug} title={t} />
        ))}
      </div>
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        basePath="/populer"
      />
    </>
  );
}

function GridSkeleton() {
  return (
    <div
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6"
      aria-hidden="true"
    >
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="aspect-[3/4] animate-pulse rounded-2xl bg-slate-200 dark:bg-white/5"
        />
      ))}
    </div>
  );
}

export default function PopulerPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const total = getRankedTitles().length;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <PageHeader titleKey="pagePopularTitle" descKey="pagePopularDesc" />
        <Suspense
          fallback={<CountLine start={1} end={PAGE_SIZE} total={total} />}
        >
          <PageCount searchParams={searchParams} />
        </Suspense>
      </div>

      <Suspense fallback={<GridSkeleton />}>
        <PopularGrid searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
