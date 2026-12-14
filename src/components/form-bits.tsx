"use client";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/types";

/** Przycisk wysyłki formularza z automatycznym stanem „Zapisywanie…”. */
export function SubmitButton({
  children,
  pendingText = "Zapisywanie…",
  className = "btn-primary",
  name,
  value,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Komunikat sukcesu/błędu zwrócony przez akcję serwerową. */
export function FormMessage({ state }: { state: ActionResult | null | undefined }) {
  if (!state) return null;
  if (!state.ok) return <p className="text-sm text-red-700" role="alert">{state.error}</p>;
  if (state.message) return <p className="text-sm text-emerald-700" role="status">{state.message}</p>;
  return null;
}
