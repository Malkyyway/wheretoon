"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  LOCALE_STORAGE_KEY,
  localeFromNavigator,
  type Locale,
} from "@/lib/i18n";

const LocaleContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
}>({
  locale: "id",
  setLocale: () => {},
});

export function useLocale() {
  return useContext(LocaleContext);
}

export default function LocaleProvider({ children }: { children: ReactNode }) {
  // Default "id" agar cocok dengan HTML hasil prerender; nilai tersimpan
  // atau bahasa perangkat dibaca saat mount (pola yang sama seperti tema).
  const [locale, setLocaleState] = useState<Locale>("id");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(
        LOCALE_STORAGE_KEY,
      ) as Locale | null;
      const initial: Locale =
        stored === "id" || stored === "en" ? stored : localeFromNavigator();
      setLocaleState(initial);
      document.documentElement.lang = initial;
    } catch {
      // localStorage tidak tersedia: tetap Indonesia
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // abaikan
    }
    document.documentElement.lang = next;
  }, []);

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}
