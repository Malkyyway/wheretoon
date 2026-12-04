"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/LocaleProvider";
import { t, type StringKey } from "@/lib/i18n";

type Provider = "google" | "facebook" | "discord";

const PROVIDERS: { provider: Provider; labelKey: StringKey }[] = [
  { provider: "google", labelKey: "authContinueGoogle" },
  { provider: "facebook", labelKey: "authContinueFacebook" },
  { provider: "discord", labelKey: "authContinueDiscord" },
];

/** Tombol "lanjut dengan" Google / Facebook / Discord. Dipakai di halaman
    login dan register. Provider OAuth-nya harus diaktifkan dulu di
    dashboard Supabase (Authentication -> Providers). */
export default function OAuthButtons({
  onError,
}: {
  onError: (message: string) => void;
}) {
  const { locale } = useLocale();
  const [busy, setBusy] = useState<Provider | null>(null);

  const onOAuth = async (provider: Provider) => {
    setBusy(provider);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setBusy(null);
      onError(error.message || t(locale, "authErrorDefault"));
    }
    // Sukses: browser pindah ke halaman provider, jadi tidak ada setBusy(null).
  };

  const buttonClass =
    "w-full rounded-full border border-emerald-600/30 bg-emerald-600/10 px-4 py-2.5 text-sm font-bold text-emerald-700 transition hover:bg-emerald-600/20 disabled:opacity-60 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200 dark:hover:bg-emerald-500/20";

  return (
    <div className="mt-5">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
        <span className="text-xs text-slate-500 dark:text-zinc-500">
          {t(locale, "authOrContinue")}
        </span>
        <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
      </div>
      <div className="mt-4 flex flex-col gap-2.5">
        {PROVIDERS.map(({ provider, labelKey }) => (
          <button
            key={provider}
            type="button"
            disabled={busy !== null}
            onClick={() => onOAuth(provider)}
            className={buttonClass}
          >
            {t(locale, labelKey)}
          </button>
        ))}
      </div>
    </div>
  );
}
