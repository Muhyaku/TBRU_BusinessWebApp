import { requirePageSession } from "@/lib/auth";
import { getStoreSettings } from "@/lib/stock-service";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Validasi ketat di server: hanya role ADMIN yang boleh mengakses /admin
  await requirePageSession(["ADMIN"]);
  const settings = await getStoreSettings();

  return (
    <AdminShell
      storeName={settings.storeName}
      warehouseName={settings.warehouseName}
      userName="Admin"
    >
      {children}
    </AdminShell>
  );
}
