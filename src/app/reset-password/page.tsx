"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/LocaleProvider";
import { t } from "@/lib/i18n";

/** Halaman reset password: dibuka lewat link di email reset.
    Browser client mengambil session recovery dari URL secara otomatis
    (hash #access_token=... atau ?code=... untuk PKCE), lalu halaman ini
    mengecek session itu sebelum menampilkan form password baru. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const { locale } = useLocale();
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let settled = false;
    const settle = (ok: boolean) => {
      if (settled) return;
      settled = true;
      setHasSession(ok);
      setChecking(false);
    };
    // Link recovery bisa dua bentuk: hash token (implicit) atau ?code= (PKCE).
    const code = new URLSearchParams(window.location.search).get("code");
    const init = code
      ? supabase.auth
          .exchangeCodeForSession(code)
          .then(({ data }) => data.session)
      : supabase.auth.getSession().then(({ data }) => data.session);
    init.then((session) => {
      if (session) {
        settle(true);
      } else {
        // Beri waktu listener PASSWORD_RECOVERY menyusul sebelum menyimpulkan
        // tidak ada session, supaya tidak sempat menampilkan pesan yang salah.
        setTimeout(() => settle(false), 1500);
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") &&
        session
      ) {
        settle(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(t(locale, "authResetTooShort"));
      return;
    }
    if (password !== confirm) {
      setError(t(locale, "authResetMismatch"));
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError(error.message || t(locale, "authErrorDefault"));
      return;
    }
    setDone(true);
    setTimeout(() => {
      router.push("/login");
      router.refresh();
    }, 2500);
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20";

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-white/[0.04]">
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {t(locale, "authTitleReset")}
        </h1>

        {checking ? (
          <p className="mt-5 text-sm text-slate-600 dark:text-zinc-400">
            {t(locale, "authProcessing")}
          </p>
        ) : done ? (
          <p
            role="status"
            className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200"
          >
            {t(locale, "authResetSuccess")}
          </p>
        ) : !hasSession ? (
          <div className="mt-5 flex flex-col gap-4">
            <p
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200"
            >
              {t(locale, "authResetNoSession")}
            </p>
            <Link
              href="/forgot-password"
              className="rounded-full bg-emerald-600 px-4 py-2.5 text-center text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 dark:bg-emerald-500 dark:text-black dark:hover:bg-emerald-400"
            >
              {t(locale, "authResetRequestLink")}
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                {t(locale, "authNewPassword")}
              </span>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className={inputClass}
              />
              <span className="text-xs text-slate-500 dark:text-zinc-500">
                {t(locale, "authResetHint")}
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                {t(locale, "authConfirmPassword")}
              </span>
              <input
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                className={inputClass}
              />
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
              {loading ? t(locale, "authProcessing") : t(locale, "authResetSubmit")}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-zinc-400">
          <Link
            href="/login"
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-300"
          >
            {t(locale, "authForgotBack")}
          </Link>
        </p>
      </div>
    </div>
  );
}
