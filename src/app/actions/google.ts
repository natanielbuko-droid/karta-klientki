"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { disconnect } from "@/lib/google";

export async function disconnectGoogle() {
  const { user } = await requireUser();
  await disconnect(user.id);
  revalidatePath("/ustawienia");
  revalidatePath("/");
}
