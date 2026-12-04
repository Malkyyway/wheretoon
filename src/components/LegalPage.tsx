"use client";

import { useLocale } from "./LocaleProvider";
import { t, type StringKey } from "@/lib/i18n";

export type LegalSection = {
  headingKey: StringKey;
  bodyKey: StringKey;
};

/** Halaman teks legal (Ketentuan Layanan / Kebijakan Privasi): judul,
    intro, lalu seksi-seksi bernomor. Semua teks lewat t() supaya ikut
    locale aktif. Alamat email kontak (bila ada) dirender sebagai
    tautan mailto di bawah seksi terakhir. */
export default function LegalPage({
  titleKey,
  introKey,
  sections,
  contactEmail,
}: {
  titleKey: StringKey;
  introKey: StringKey;
  sections: LegalSection[];
  contactEmail?: string;
}) {
  const { locale } = useLocale();
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        {t(locale, titleKey)}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-zinc-400">
        {t(locale, introKey)}
      </p>
      {sections.map((section) => (
        <section key={section.headingKey} className="mt-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {t(locale, section.headingKey)}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
            {t(locale, section.bodyKey)}
          </p>
        </section>
      ))}
      {contactEmail ? (
        <p className="mt-8 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
          <a
            href={`mailto:${contactEmail}`}
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-300"
          >
            {contactEmail}
          </a>
        </p>
      ) : null}
    </article>
  );
}
