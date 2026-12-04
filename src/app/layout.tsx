import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import ReadingListSync from "@/components/ReadingListSync";
import ThemeProvider from "@/components/ThemeProvider";
import LocaleProvider from "@/components/LocaleProvider";
import SiteFooter from "@/components/SiteFooter";
import { createClient } from "@/lib/supabase/server";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://wheretoon.vercel.app"),
  title: {
    default: "WhereToon - Cari & Lacak Komik Legal",
    template: "%s | WhereToon",
  },
  description:
    "WhereToon membantu kamu menemukan komik di platform resmi (WEBTOON, Tappytoon, dan lainnya) dan melacak progres bacaanmu. Tanpa konten bajakan.",
  keywords: [
    "komik",
    "baca komik legal",
    "webtoon",
    "tappytoon",
    "tracker komik",
    "wheretoon",
  ],
  manifest: "/manifest.json",
  icons: {
    icon: "/logo-192.png",
    apple: "/logo-192.png",
  },
  openGraph: {
    type: "website",
    siteName: "WhereToon",
    title: "WhereToon - Cari & Lacak Komik Legal",
    description:
      "Temukan komik di platform resmi dan lacak progres bacaanmu di satu tempat.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0d9488",
  width: "device-width",
  initialScale: 1,
};

// Dipasang sebelum render agar tema gelap (default) tidak berkedip saat muat.
const themeScript = `(function(){try{var t=localStorage.getItem("wheretoon:theme")||"dark";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

// Pasang atribut lang lebih dulu (pilihan tersimpan, kalau tidak ada ikut
// bahasa perangkat: id -> id, lainnya -> en), agar pembaca layar dan
// mesin pencari melihat bahasa yang benar sebelum hydration.
const localeScript = `(function(){try{var s=localStorage.getItem("wheretoon:locale");var l=(s==="id"||s==="en")?s:(((navigator.language||"").toLowerCase().indexOf("id")===0)?"id":"en");document.documentElement.lang=l;}catch(e){}})();`;

/** Navbar dengan status login (server): getUser() membaca cookie, jadi
    harus di dalam <Suspense> agar halaman statis tetap bisa di-prerender.
    Nama yang ditampilkan: username (daftar email) -> full_name (OAuth)
    -> potongan email sebelum @ (akun lama tanpa username). */
function displayNameFor(
  user: { email?: string; user_metadata?: Record<string, unknown> } | null
): string | null {
  if (!user) return null;
  const meta = user.user_metadata ?? {};
  if (typeof meta.username === "string" && meta.username) return meta.username;
  if (typeof meta.full_name === "string" && meta.full_name)
    return meta.full_name;
  const localPart = (user.email ?? "").split("@")[0];
  return localPart || null;
}

async function NavbarWithUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return <Navbar displayName={displayNameFor(user)} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white text-slate-900 dark:bg-[#0a0f0d] dark:text-zinc-100">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: localeScript }} />
        <ThemeProvider>
          <LocaleProvider>
            <Suspense fallback={<Navbar displayName={null} />}>
              <NavbarWithUser />
            </Suspense>
            <ReadingListSync />

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>

            <SiteFooter />
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
