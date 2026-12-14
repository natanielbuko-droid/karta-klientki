import "server-only";

/** Odczyt zmiennej środowiskowej z czytelnym błędem, gdy jej brakuje. */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Brak zmiennej środowiskowej ${name} (zob. .env.example).`);
  return value;
}

export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceRoleKey: () => required("SUPABASE_SERVICE_ROLE_KEY"),
  appUrl: () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  tokenEncryptionKey: () => required("TOKEN_ENCRYPTION_KEY"),
  google: {
    clientId: () => required("GOOGLE_CLIENT_ID"),
    clientSecret: () => required("GOOGLE_CLIENT_SECRET"),
    configured: () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  },
  resend: {
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.EMAIL_FROM,
  },
  timeZone: process.env.APP_TIME_ZONE ?? "Europe/Warsaw",
};

/** Dane salonu (administratora danych) używane w zgodach i e-mailach. */
export const business = {
  name: process.env.BUSINESS_NAME ?? "Studio Rzęs",
  owner: process.env.BUSINESS_OWNER ?? "",
  address: process.env.BUSINESS_ADDRESS ?? "",
  nip: process.env.BUSINESS_NIP ?? "",
  email: process.env.BUSINESS_EMAIL ?? "",
  phone: process.env.BUSINESS_PHONE ?? "",
};
