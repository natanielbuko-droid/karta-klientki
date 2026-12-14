import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { Nav } from "@/components/nav";

/** Układ panelu kosmetyczki – wymaga zalogowania (dodatkowo do middleware). */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/login");
  return (
    <div className="min-h-dvh lg:pl-60">
      <Nav />
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-28 sm:px-6 md:pt-10 lg:pb-12">{children}</main>
    </div>
  );
}
