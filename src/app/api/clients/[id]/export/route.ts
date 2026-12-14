import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Eksport wszystkich danych klientki (art. 15 i 20 RODO) jako JSON.
 * Pliki (zdjęcia, PDF zgód) – jako linki ważne 7 dni.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Brak autoryzacji" }, { status: 401 });

  const { data: client } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!client) return NextResponse.json({ error: "Nie znaleziono" }, { status: 404 });

  const [treatments, consents, photos, recommendations, notes] = await Promise.all([
    supabase.from("treatments").select("*").eq("client_id", id).order("starts_at"),
    supabase.from("consents").select("*").eq("client_id", id).order("signed_at"),
    supabase.from("photos").select("*").eq("client_id", id).order("taken_at"),
    supabase.from("recommendations").select("*").eq("client_id", id).order("created_at"),
    supabase.from("notes").select("*").eq("client_id", id).order("created_at"),
  ]);

  const week = 60 * 60 * 24 * 7;
  const sign = async (bucket: string, paths: string[]) => {
    if (!paths.length) return {} as Record<string, string>;
    const { data } = await supabase.storage.from(bucket).createSignedUrls(paths, week);
    return Object.fromEntries((data ?? []).map((d) => [d.path ?? "", d.signedUrl]));
  };
  const photoUrls = await sign("photos", (photos.data ?? []).map((p) => p.storage_path));
  const pdfUrls = await sign("consents", (consents.data ?? []).map((c) => c.pdf_path));

  const body = {
    exported_at: new Date().toISOString(),
    note: "Eksport danych osobowych klientki. Linki do plików są ważne 7 dni.",
    client,
    treatments: treatments.data,
    consents: (consents.data ?? []).map((c) => ({ ...c, pdf_url: pdfUrls[c.pdf_path] })),
    photos: (photos.data ?? []).map((p) => ({ ...p, url: photoUrls[p.storage_path] })),
    recommendations: recommendations.data,
    notes: notes.data,
  };

  const filename = `klientka-${client.last_name}-${client.first_name}-${new Date().toISOString().slice(0, 10)}.json`
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9.-]/g, "_");

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
