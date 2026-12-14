"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { registerPhoto } from "@/app/actions/photos";

/**
 * Zmniejsza zdjęcie w przeglądarce (maks. 1800 px, JPEG 85%) przed wysyłką –
 * szybszy upload z tabletu i mniejsze zużycie miejsca. Usuwa też metadane EXIF (GPS).
 */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const max = 1800;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Nie udało się przetworzyć zdjęcia"))), "image/jpeg", 0.85),
  );
}

export function PhotoUploader({
  ownerId,
  clientId,
  treatments,
}: {
  ownerId: string;
  clientId: string;
  treatments: { id: string; label: string }[];
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<"przed" | "po">("przed");
  const [treatmentId, setTreatmentId] = useState(treatments[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    try {
      for (const file of Array.from(files)) {
        const blob = await compress(file);
        const path = `${ownerId}/${clientId}/${crypto.randomUUID()}.jpg`;
        const { error: upErr } = await supabase.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
        if (upErr) throw upErr;
        const res = await registerPhoto({ clientId, storagePath: path, kind, treatmentId: treatmentId || null });
        if (!res.ok) throw new Error(res.error);
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Błąd wysyłania zdjęcia.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="card space-y-4">
      <h2 className="h2 text-xl">Dodaj zdjęcia</h2>
      <div className="flex flex-wrap gap-4">
        <div className="flex rounded-full bg-stone-100 p-1 text-sm">
          {(["przed", "po"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`rounded-full px-5 py-2 ${kind === k ? "bg-white shadow-sm" : "text-stone-500"}`}
            >
              {k === "przed" ? "Przed" : "Po"}
            </button>
          ))}
        </div>
        {treatments.length > 0 && (
          <select value={treatmentId} onChange={(e) => setTreatmentId(e.target.value)} className="input w-auto min-w-56">
            <option value="">— bez przypisania do zabiegu —</option>
            {treatments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
      />
      <button type="button" className="btn-primary" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Wysyłanie…" : `Zrób / wybierz zdjęcie „${kind}”`}
      </button>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
