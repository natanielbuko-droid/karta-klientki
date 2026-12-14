"use client";
import { useEffect } from "react";

/** Rejestruje service worker (public/sw.js) – tylko w produkcji. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* brak SW nie blokuje aplikacji */
    });
  }, []);
  return null;
}
