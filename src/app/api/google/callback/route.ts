import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { getUser } from "@/lib/supabase/server";
import { exchangeCodeAndStore } from "@/lib/google";
import { env } from "@/lib/env";

/** Powrót z Google: weryfikacja stanu, wymiana kodu na tokeny, zapis zaszyfrowany. */
export async function GET(request: NextRequest) {
  const back = (status: string) => NextResponse.redirect(`${env.appUrl()}/ustawienia?google=${status}`);
  const user = await getUser();
  if (!user) return NextResponse.redirect(`${env.appUrl()}/login`);

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("google_oauth_state")?.value;
  jar.delete({ name: "google_oauth_state", path: "/api/google" });

  if (request.nextUrl.searchParams.get("error")) return back("anulowano");
  if (!code || !state || !expected || state !== expected) return back("blad-stanu");

  try {
    await exchangeCodeAndStore(user.id, code);
    return back("polaczono");
  } catch (e) {
    console.error("Google OAuth callback", e);
    return back("blad");
  }
}
