import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { getStoreSettings } from "@/lib/stock-service";
import { buildWhatsAppLink, getTodayBusinessDate, renderReceiptMessage } from "@/lib/format";
import type { Channel, PaymentMethod, TransactionStatus } from "@/lib/constants";

/**
 * GET detail 1 transaksi — terkunci ketat hanya untuk transaksi HARI INI.
 * Sengaja tidak memiliki handler PATCH/PUT/DELETE (immutable bagi STAFF).
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiRole(["STAFF", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const settings = await getStoreSettings();
    const today = getTodayBusinessDate(settings.timezone);

    const trx = await prisma.transaction.findFirst({
      where: {
        id,
        businessDate: today,
      },
      select: {
        id: true,
        invoiceNumber: true,
        channel: true,
        customerNameSnapshot: true,
        customerPhoneSnapshot: true,
        status: true,
        paymentMethod: true,
        subtotal: true,
        discountAmount: true,
        totalAmount: true,
        amountPaid: true,
        changeAmount: true,
        notes: true,
        businessDate: true,
        createdAt: true,
        items: {
          select: {
            id: true,
            productNameSnapshot: true,
            skuSnapshot: true,
            variantSnapshot: true,
            quantity: true,
            unitNormalPrice: true,
            unitFinalPrice: true,
            itemDiscount: true,
            lineTotal: true,
            warrantyNote: true,
          },
        },
      },
    });

    if (!trx) {
      return NextResponse.json(
        { error: "Transaksi tidak ditemukan atau berada di luar tanggal hari ini." },
        { status: 404 }
      );
    }

    const waMessage = renderReceiptMessage({
      template: settings.waReceiptTemplate,
      storeName: settings.storeName,
      receiptFooter: settings.receiptFooter,
      invoiceNumber: trx.invoiceNumber,
      createdAt: trx.createdAt,
      timezone: settings.timezone,
      channel: trx.channel as Channel,
      customerName: trx.customerNameSnapshot,
      paymentMethod: trx.paymentMethod as PaymentMethod,
      status: trx.status as TransactionStatus,
      items: trx.items,
      subtotal: trx.subtotal,
      discountAmount: trx.discountAmount,
      totalAmount: trx.totalAmount,
      amountPaid: trx.amountPaid,
      changeAmount: trx.changeAmount,
    });

    return NextResponse.json({
      transaction: {
        ...trx,
        waMessage,
        waLink: buildWhatsAppLink(trx.customerPhoneSnapshot || "", waMessage),
      },
    });
  } catch (err) {
    console.error("Staff transaction detail GET error:", err);
    return NextResponse.json({ error: "Gagal memuat detail transaksi." }, { status: 500 });
  }
}
