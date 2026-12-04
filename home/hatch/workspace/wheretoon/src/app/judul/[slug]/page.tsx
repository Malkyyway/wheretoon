import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  TITLES,
  getRelatedTitles,
  getTitleBySlug,
} from "@/data/titles";
import TitleDetail from "@/components/TitleDetail";

export function generateStaticParams() {
  return TITLES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/judul/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const title = getTitleBySlug(slug);
  if (!title) return { title: "Judul tidak ditemukan" };
  const description = `${title.title} - ${title.synopsis} Baca legal di ${title.links
    .map((l) => l.platform)
    .join(", ")}. Lacak progres bacaanmu di WhereToon.`;
  return {
    title: `${title.title} - Baca Legal & Lacak Progres`,
    description,
    openGraph: {
      title: `${title.title} | WhereToon`,
      description,
      type: "website",
    },
  };
}

export default async function TitleDetailPage({
  params,
}: PageProps<"/judul/[slug]">) {
  const { slug } = await params;
  const title = getTitleBySlug(slug);
  if (!title) notFound();

  const related = getRelatedTitles(title, 6);
  return <TitleDetail title={title} related={related} />;
}
