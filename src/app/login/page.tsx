import { redirect } from "next/navigation";
import { getCurrentSession, getRoleHome } from "@/lib/auth";
import { getStoreSettings } from "@/lib/stock-service";
import { LoginForm } from "@/components/LoginForm";

export default async function LoginPage() {
  const session = await getCurrentSession();
  if (session) {
    redirect(getRoleHome(session.user.role));
  }

  const settings = await getStoreSettings();

  return <LoginForm storeName={settings.storeName} warehouseName={settings.warehouseName} />;
}
