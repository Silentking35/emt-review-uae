"use server";
import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";

export async function updateName(formData: FormData) {
  const { supabase, user } = await getViewer();
  if (!user) return;
  await supabase.from("profiles").update({ full_name: String(formData.get("full_name") || "").trim().slice(0, 120) }).eq("id", user.id);
  revalidatePath("/account");
}
