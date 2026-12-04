import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Tujuan balik OAuth (Google / Facebook / Discord) dan link konfirmasi
    email. Tukarkan `code` dari Supabase dengan session, lalu arahkan ke
    `next` (kalau diawali "/") atau ke /list-saya. Code tidak ada atau
    tidak valid -> balik ke /login dengan catatan error. Alasan asli dari
    Supabase (?error_description=..., mis. provider tidak mengembalikan
    email) diteruskan sebagai ?reason= supaya tidak hilang ditelan pesan
    generik di halaman login. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const redirectTo = next && next.startsWith("/") ? next : "/list-saya";

  const fail = (reason?: string | null) =>
    NextResponse.redirect(
      `${origin}/login?error=callback${reason ? `&reason=${encodeURIComponent(reason)}` : ""}`,
    );

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${redirectTo}`);
    }
    return fail(error.message);
  }

  // Supabase mengembalikan ?error=...&error_description=... kalau
  // provider gagal sebelum code dibuat (mis. Facebook tidak
  // mengembalikan email).
  const providerError =
    searchParams.get("error_description") || searchParams.get("error");
  return fail(providerError);
}
