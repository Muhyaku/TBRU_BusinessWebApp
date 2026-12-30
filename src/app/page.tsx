import { redirect } from "next/navigation";
import { getCurrentSession, getRoleHome } from "@/lib/auth";

export default async function HomePage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  redirect(getRoleHome(session.user.role));
}
