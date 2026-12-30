import { requirePageSession } from "@/lib/auth";
import { getStoreSettings } from "@/lib/stock-service";
import { formatDateID, getTodayBusinessDate } from "@/lib/format";
import { StaffShell } from "@/components/StaffShell";

export default async function PosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Validasi sesi ketat di sisi server
  await requirePageSession(["STAFF", "ADMIN"]);
  const settings = await getStoreSettings();
  const today = getTodayBusinessDate(settings.timezone);

  return (
    <StaffShell storeName={settings.storeName} todayLabel={formatDateID(today)}>
      {children}
    </StaffShell>
  );
}
