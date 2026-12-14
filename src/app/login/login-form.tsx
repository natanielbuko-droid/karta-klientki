"use client";
import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";
import { SubmitButton } from "@/components/form-bits";

export function LoginForm() {
  const [state, action] = useActionState(signIn, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="label">E-mail</span>
        <input name="email" type="email" required autoComplete="username" className="input" />
      </label>
      <label className="block">
        <span className="label">Hasło</span>
        <input name="password" type="password" required autoComplete="current-password" className="input" />
      </label>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <SubmitButton className="btn-primary w-full" pendingText="Logowanie…">
        Zaloguj
      </SubmitButton>
    </form>
  );
}
