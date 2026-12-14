import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getUser } from "@/lib/supabase/server";
import { googleAuthUrl } from "@/lib/google";
import { randomToken } from "@/lib/crypto";
import { env } from "@/lib/env";

/** Start OAuth 2.0: przekierowanie do zgody Google. Stan chroni przed CSRF. */
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.redirect(`${env.appUrl()}/login`);
  if (!env.google.configured()) {
    return NextResponse.redirect(`${env.appUrl()}/ustawienia?google=brak-konfiguracji`);
  }
  const state = randomToken();
  (await cookies()).set("google_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
    path: "/api/google",
  });
  return NextResponse.redirect(googleAuthUrl(state));
}
