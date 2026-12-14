"use client";
import { useActionState, useState } from "react";
import { HEALTH_QUESTIONS, type Health } from "@/lib/domain";
import { FormMessage, SubmitButton } from "../form-bits";
import type { ActionResult } from "@/lib/types";

type Action = (prev: unknown, fd: FormData) => Promise<ActionResult>;

/** Edycja wywiadu zdrowotnego przez kosmetyczkę (np. aktualizacja przy wizycie). */
export function HealthForm({ health, action }: { health: Health; action: Action }) {
  const [state, formAction] = useActionState(action, null);
  const [answers, setAnswers] = useState<Record<string, string>>(
    Object.fromEntries(
      HEALTH_QUESTIONS.map((q) => [q.key, health[q.key]?.answer === true ? "tak" : health[q.key]?.answer === false ? "nie" : ""]),
    ),
  );

  return (
    <form action={formAction} className="space-y-3">
      {HEALTH_QUESTIONS.map((q) => (
        <fieldset key={q.key} className={`card p-4 ${answers[q.key] === "tak" ? (q.risk === "high" ? "border-red-200 bg-red-50/40" : "border-amber-200 bg-amber-50/40") : ""}`}>
          <legend className="sr-only">{q.label}</legend>
          <p className="text-[15px]">{q.label}</p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            {[
              ["nie", "Nie"],
              ["tak", "Tak"],
              ["", "Brak danych"],
            ].map(([v, t]) => (
              <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                <input
                  type="radio"
                  name={`${q.key}.answer`}
                  value={v}
                  checked={answers[q.key] === v}
                  onChange={() => setAnswers((a) => ({ ...a, [q.key]: v }))}
                  className="size-5 accent-accent-600"
                />
                {t}
              </label>
            ))}
          </div>
          {answers[q.key] === "tak" && (
            <input
              name={`${q.key}.details`}
              defaultValue={health[q.key]?.details ?? ""}
              placeholder={q.detailsHint ?? "Szczegóły"}
              className="input mt-2"
              maxLength={500}
            />
          )}
        </fieldset>
      ))}
      <div className="flex items-center gap-4">
        <SubmitButton>Zapisz wywiad</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
