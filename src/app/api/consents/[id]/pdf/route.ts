import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Otwiera PDF zgody przez krótkotrwały podpisany link (60 s). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: consent } = await supabase.from("consents").select("pdf_path").eq("id", id).maybeSingle();
  if (!consent) return NextResponse.json({ error: "Nie znaleziono" }, { status: 404 });
  const { data, error } = await supabase.storage.from("consents").createSignedUrl(consent.pdf_path, 60);
  if (error || !data) return NextResponse.json({ error: "Brak dostępu do pliku" }, { status: 403 });
  return NextResponse.redirect(data.signedUrl);
}
