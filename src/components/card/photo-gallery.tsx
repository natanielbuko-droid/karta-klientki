"use client";
import { useMemo, useState, useTransition } from "react";
import { deletePhoto } from "@/app/actions/photos";
import { formatDate } from "@/lib/format";
import { BeforeAfter } from "./before-after";

export type GalleryPhoto = {
  id: string;
  kind: "przed" | "po";
  url: string;
  taken_at: string;
  treatment_id: string | null;
  treatmentLabel?: string;
};

/** Galeria z trybem porównania: wybierz jedno zdjęcie „przed” i jedno „po”. */
export function PhotoGallery({ photos }: { photos: GalleryPhoto[] }) {
  const [before, setBefore] = useState<string | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [preview, setPreview] = useState<GalleryPhoto | null>(null);
  const [pending, start] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Domyślna para do porównania: najnowsze przed/po z tego samego zabiegu.
  const defaultPair = useMemo(() => {
    for (const p of photos.filter((x) => x.kind === "po")) {
      const b = photos.find((x) => x.kind === "przed" && x.treatment_id && x.treatment_id === p.treatment_id);
      if (b) return { before: b.id, after: p.id };
    }
    const b = photos.find((x) => x.kind === "przed");
    const a = photos.find((x) => x.kind === "po");
    return b && a ? { before: b.id, after: a.id } : null;
  }, [photos]);

  const beforeId = before ?? defaultPair?.before ?? null;
  const afterId = after ?? defaultPair?.after ?? null;
  const beforeUrl = photos.find((p) => p.id === beforeId)?.url;
  const afterUrl = photos.find((p) => p.id === afterId)?.url;

  if (!photos.length) return <p className="muted card text-center">Brak zdjęć.</p>;

  return (
    <div className="space-y-6">
      {beforeUrl && afterUrl && (
        <section className="card space-y-3">
          <h2 className="h2 text-xl">Porównanie</h2>
          <BeforeAfter before={beforeUrl} after={afterUrl} />
          <p className="muted">Wybierz inne zdjęcia przyciskami „ustaw jako przed/po” w galerii.</p>
        </section>
      )}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p) => (
          <li key={p.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <button type="button" className="block w-full" onClick={() => { setPreview(p); setConfirmDelete(false); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Zdjęcie ${p.kind}`} className="aspect-square w-full object-cover" loading="lazy" />
            </button>
            <div className="space-y-1 p-2 text-xs">
              <div className="flex items-center justify-between">
                <span className={`chip ${p.kind === "przed" ? "bg-stone-100" : "bg-accent-100 text-accent-700"}`}>{p.kind}</span>
                <span className="text-stone-400">{formatDate(p.taken_at)}</span>
              </div>
              {p.treatmentLabel && <p className="truncate text-stone-500">{p.treatmentLabel}</p>}
              <div className="flex gap-1">
                <button type="button" className="flex-1 rounded-lg bg-stone-50 py-2 hover:bg-stone-100" onClick={() => (p.kind === "przed" ? setBefore(p.id) : setAfter(p.id))}>
                  ustaw jako {p.kind}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {preview && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4" onClick={() => setPreview(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview.url} alt="" className="m-auto max-h-[80dvh] max-w-full object-contain" />
          <div className="flex justify-center gap-3 pb-[env(safe-area-inset-bottom)]" onClick={(e) => e.stopPropagation()}>
            <button className="btn bg-white/10 text-white" onClick={() => setPreview(null)}>
              Zamknij
            </button>
            <button
              className="btn bg-red-600 text-white"
              disabled={pending}
              onClick={() =>
                confirmDelete
                  ? start(async () => {
                      await deletePhoto(preview.id);
                      setPreview(null);
                    })
                  : setConfirmDelete(true)
              }
            >
              {confirmDelete ? "Potwierdź usunięcie" : "Usuń zdjęcie"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
