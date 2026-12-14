"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Podpis rysowany palcem / rysikiem / myszą (Pointer Events).
 * - skalowanie do devicePixelRatio (ostre linie na iPadzie),
 * - wygładzanie krzywymi kwadratowymi,
 * - eksport do PNG (data URL) przez onChange; null = brak podpisu.
 */
export function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const points = useRef<{ x: number; y: number }[]>([]);
  const [empty, setEmpty] = useState(true);

  const setup = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(ratio, ratio);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#1f2a44";
    setEmpty(true);
    onChange(null);
  }, [onChange]);

  useEffect(() => {
    setup();
    // Zmiana orientacji tabletu czyści podpis (inaczej obraz by się zniekształcił).
    window.addEventListener("resize", setup);
    return () => window.removeEventListener("resize", setup);
  }, [setup]);

  function pos(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = pos(e);
    points.current = [p];
    const ctx = e.currentTarget.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = "#1f2a44";
    ctx.fill();
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    e.preventDefault();
    const ctx = e.currentTarget.getContext("2d")!;
    const p = pos(e);
    const pts = points.current;
    pts.push(p);
    if (pts.length >= 3) {
      const [a, b] = [pts[pts.length - 3], pts[pts.length - 2]];
      const mid1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const mid2 = { x: (b.x + p.x) / 2, y: (b.y + p.y) / 2 };
      ctx.beginPath();
      ctx.moveTo(mid1.x, mid1.y);
      ctx.quadraticCurveTo(b.x, b.y, mid2.x, mid2.y);
      ctx.stroke();
    }
  }

  function up() {
    if (!drawing.current) return;
    drawing.current = false;
    setEmpty(false);
    onChange(canvasRef.current!.toDataURL("image/png"));
  }

  return (
    <div className="space-y-2">
      <div className="relative rounded-2xl border-2 border-dashed border-accent-300 bg-white">
        <canvas
          ref={canvasRef}
          className="block h-52 w-full touch-none md:h-60"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={up}
          aria-label="Pole podpisu – podpisz się palcem"
        />
        {empty && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-stone-400">
            Podpisz się tutaj palcem
          </span>
        )}
        <div className="pointer-events-none absolute right-6 bottom-10 left-6 border-b border-stone-300" />
      </div>
      <button type="button" onClick={setup} className="btn-ghost text-xs">
        Wyczyść podpis
      </button>
    </div>
  );
}
