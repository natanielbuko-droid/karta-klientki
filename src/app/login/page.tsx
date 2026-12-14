import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Logowanie" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-accent-50 p-6">
      <div className="card w-full max-w-sm space-y-6 p-8">
        <div className="text-center">
          <h1 className="h1">Karta Klientki</h1>
          <p className="muted mt-1">Zaloguj się, aby kontynuować</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
