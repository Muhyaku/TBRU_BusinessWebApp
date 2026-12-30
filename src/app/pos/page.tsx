import { getStoreSettings } from "@/lib/stock-service";
import { PosWorkspace } from "@/components/pos/PosWorkspace";

export default async function PosMainPage() {
  const settings = await getStoreSettings();
  return <PosWorkspace storeName={settings.storeName} />;
}
