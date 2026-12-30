import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { settingsUpdateSchema } from "@/lib/validators";
import { getStoreSettings } from "@/lib/stock-service";
import { normalizePhone } from "@/lib/format";

export async function GET() {
  const { errorResponse } = await requireApiRole(["DEVELOPER"]);
  if (errorResponse) return errorResponse;

  const settings = await getStoreSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["DEVELOPER"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = settingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Pengaturan tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.storeSetting.upsert({
      where: { id: "default" },
      update: {
        storeName: parsed.data.storeName,
        warehouseName: parsed.data.warehouseName,
        address: parsed.data.address,
        phone: normalizePhone(parsed.data.phone) || parsed.data.phone,
        timezone: parsed.data.timezone,
        receiptFooter: parsed.data.receiptFooter,
        waReceiptTemplate: parsed.data.waReceiptTemplate,
        waPromoTemplate: parsed.data.waPromoTemplate,
      },
      create: {
        id: "default",
        storeName: parsed.data.storeName,
        warehouseName: parsed.data.warehouseName,
        address: parsed.data.address,
        phone: normalizePhone(parsed.data.phone) || parsed.data.phone,
        timezone: parsed.data.timezone,
        receiptFooter: parsed.data.receiptFooter,
        waReceiptTemplate: parsed.data.waReceiptTemplate,
        waPromoTemplate: parsed.data.waPromoTemplate,
      },
    });

    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error("Admin settings PATCH error:", err);
    return NextResponse.json({ error: "Gagal menyimpan pengaturan sistem." }, { status: 500 });
  }
}
