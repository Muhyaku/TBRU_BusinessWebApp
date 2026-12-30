import { requirePageSession } from "@/lib/auth";
import { getStoreSettings } from "@/lib/stock-service";
import { DeveloperShell } from "@/components/DeveloperShell";

export default async function DeveloperLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Validasi ketat: HANYA role DEVELOPER yang dapat masuk ke konsol pengaturan & akun
  await requirePageSession(["DEVELOPER"]);
  const settings = await getStoreSettings();

  return (
    <DeveloperShell storeName={settings.storeName}>{children}</DeveloperShell>
  );
}
