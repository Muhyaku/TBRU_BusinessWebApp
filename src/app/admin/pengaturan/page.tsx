import { redirect } from "next/navigation";
import { requirePageSession } from "@/lib/auth";

export default async function RedirectOldSettingsPage() {
  // Pengaturan & Akun hanya dapat diakses oleh role DEVELOPER
  await requirePageSession(["DEVELOPER"]);
  redirect("/developer");
}
