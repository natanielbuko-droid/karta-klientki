"use client";
import { useState } from "react";

/** Porównanie przed/po – suwak przesuwany palcem. */
export function BeforeAfter({ before, after }: { before: string; after: string }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="space-y-2">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-stone-100 select-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={after} alt="Po" className="absolute inset-0 size-full object-cover" draggable={false} />
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={before} alt="Przed" className="absolute inset-0 size-full object-cover" draggable={false} />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
          <span className="absolute top-1/2 left-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-accent-700 shadow">
            ⇆
          </span>
        </div>
        <span className="absolute top-3 left-3 chip bg-white/90">Przed</span>
        <span className="absolute top-3 right-3 chip bg-white/90">Po</span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          className="absolute inset-0 size-full cursor-ew-resize opacity-0"
          aria-label="Porównanie przed i po"
        />
      </div>
    </div>
  );
}
