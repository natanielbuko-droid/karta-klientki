"use client";
import { useActionState } from "react";
import { FormMessage, SubmitButton } from "../form-bits";
import type { ActionResult, Client } from "@/lib/types";

type Action = (prev: unknown, fd: FormData) => Promise<ActionResult>;

export function ContactForm({ client, action }: { client: Client; action: Action }) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="h2 text-xl">Dane klientki</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="label">Imię</span>
          <input name="firstName" defaultValue={client.first_name} required className="input" />
        </label>
        <label>
          <span className="label">Nazwisko</span>
          <input name="lastName" defaultValue={client.last_name} required className="input" />
        </label>
        <label>
          <span className="label">Telefon</span>
          <input name="phone" type="tel" defaultValue={client.phone ?? ""} className="input" />
        </label>
        <label>
          <span className="label">E-mail</span>
          <input name="email" type="email" defaultValue={client.email ?? ""} className="input" />
        </label>
        <label>
          <span className="label">Data urodzenia</span>
          <input name="birthDate" type="date" defaultValue={client.birth_date ?? ""} className="input" />
        </label>
      </div>
      <div className="flex items-center gap-4">
        <SubmitButton>Zapisz dane</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
