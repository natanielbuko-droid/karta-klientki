"use client";
import { useState } from "react";
import { ConsentForm, type ConsentFormInitial } from "./consent-form";
import type { ConsentSection } from "@/lib/templates/consents";
import type { ActionResult } from "@/lib/types";

/** Formularz zgód + ekran podziękowania po wysłaniu. */
export function ConsentFlow({
  sections,
  initial,
  submit,
  doneTitle,
  doneText,
  doneHref,
  doneLinkText,
}: {
  sections: ConsentSection[];
  initial?: ConsentFormInitial;
  submit: (payload: unknown) => Promise<ActionResult>;
  doneTitle: string;
  doneText: string;
  doneHref?: string;
  doneLinkText?: string;
}) {
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <div className="card space-y-4 py-12 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-accent-100 text-2xl text-accent-700">✓</div>
        <h2 className="h2">{doneTitle}</h2>
        <p className="muted mx-auto max-w-md">{doneText}</p>
        {doneHref && (
          <a href={doneHref} className="btn-primary">
            {doneLinkText ?? "Dalej"}
          </a>
        )}
      </div>
    );
  }
  return <ConsentForm sections={sections} initial={initial} submit={submit} onDone={() => setDone(true)} />;
}
