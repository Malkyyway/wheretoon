"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/LocaleProvider";
import { t } from "@/lib/i18n";
import OAuthButtons from "@/components/OAuthButtons";

/** Username: 3-20 karakter, huruf/angka/underscore saja. */
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

export default function RegisterPage() {
  const router = useRouter();
  const { locale } = useLocale();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!USERNAME_RE.test(username)) {
      setError(t(locale, "authUsernameError"));
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    setLoading(false);
    if (error) {
      setError(error.message || t(locale, "authErrorDefault"));
      return;
    }
    // Konfirmasi email mati: session langsung ada, langsung masuk.
    if (data.session) {
      router.push("/list-saya");
      router.refresh();
      return;
    }
    // Konfirmasi email nyala: belum ada session, tunggu klik link di email.
    setCheckEmail(true);
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20";

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-white/[0.04]">
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {t(locale, "authTitleRegister")}
        </h1>

        {checkEmail ? (
          <p
            role="status"
            className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200"
          >
            {t(locale, "authCheckEmail")}
          </p>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                {t(locale, "authUsername")}
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                autoComplete="username"
                className={inputClass}
              />
              <span className="text-xs text-slate-500 dark:text-zinc-500">
                {t(locale, "authUsernameHint")}
              </span>
            </label>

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

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                {t(locale, "authPassword")}
              </span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className={inputClass}
              />
              <span className="text-xs text-slate-500 dark:text-zinc-500">
                {t(locale, "authPasswordHint")}
              </span>
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 dark:bg-emerald-500 dark:text-black dark:hover:bg-emerald-400"
            >
              {loading ? t(locale, "authProcessing") : t(locale, "authSubmitRegister")}
            </button>
          </form>
        )}

        {!checkEmail && <OAuthButtons onError={setError} />}

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-zinc-400">
          {t(locale, "authHasAccount")}{" "}
          <Link
            href="/login"
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-300"
          >
            {t(locale, "authLoginLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
