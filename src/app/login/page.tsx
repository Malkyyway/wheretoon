"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/LocaleProvider";
import { t } from "@/lib/i18n";
import OAuthButtons from "@/components/OAuthButtons";

/** Pesan error dari /auth/callback (OAuth gagal / code tidak valid).
    Pakai useSearchParams, jadi harus di dalam <Suspense> agar halaman
    tetap bisa di-prerender. */
function CallbackErrorAlert() {
  const searchParams = useSearchParams();
  const { locale } = useLocale();
  if (searchParams.get("error") !== "callback") return null;
  const reason = searchParams.get("reason");
  return (
    <p
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
    >
      {t(locale, "authCallbackError")}
      {reason ? ` (${reason})` : ""}
    </p>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { locale } = useLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (error) {
      setError(error.message || t(locale, "authErrorDefault"));
      return;
    }
    router.push("/list-saya");
    router.refresh();
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20";

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-white/[0.04]">
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {t(locale, "authTitleLogin")}
        </h1>

        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
              {t(locale, "authEmail")}
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              autoComplete="email"
              className={inputClass}
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                {t(locale, "authPassword")}
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className={inputClass}
              />
            </label>
            <p className="text-right">
              <Link
                href="/forgot-password"
                className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300"
              >
                {t(locale, "authForgotLink")}
              </Link>
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <Suspense>
            <CallbackErrorAlert />
          </Suspense>

          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 dark:bg-emerald-500 dark:text-black dark:hover:bg-emerald-400"
          >
            {loading ? t(locale, "authProcessing") : t(locale, "authSubmitLogin")}
          </button>
        </form>

        <OAuthButtons onError={setError} />

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-zinc-400">
          {t(locale, "authNoAccount")}{" "}
          <Link
            href="/register"
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-300"
          >
            {t(locale, "authRegisterLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
