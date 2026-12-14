"use client";
import { useActionState } from "react";
import { quickAddClient } from "@/app/actions/clients";
import { FormMessage, SubmitButton } from "./form-bits";

/** Szybkie dodanie klientki – tylko imię i nazwisko; resztę uzupełnia się w karcie lub formularzem. */
export function QuickAddClient() {
  const [state, action] = useActionState(quickAddClient, null);
  return (
    <form action={action} className="card space-y-3">
      <h2 className="h2 text-xl">Nowa klientka</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="firstName" placeholder="Imię" required className="input" autoComplete="off" />
        <input name="lastName" placeholder="Nazwisko" required className="input" autoComplete="off" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Dodawanie…">Dodaj i otwórz kartę</SubmitButton>
    </form>
  );
}
