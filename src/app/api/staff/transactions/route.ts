import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { createTransactionSchema } from "@/lib/validators";
import { BusinessError, executeCreateTransaction, getStoreSettings } from "@/lib/stock-service";
import { buildWhatsAppLink, getTodayBusinessDate, renderReceiptMessage } from "@/lib/format";
import type { Channel, PaymentMethod, TransactionStatus } from "@/lib/constants";

/**
 * GET: HANYA mengembalikan transaksi HARI INI (businessDate === TODAY)
 * dalam zona waktu operasional bisnis. Parameter tanggal dari client DIABAIKAN sepenuhnya.
 */
export async function GET() {
  const { errorResponse } = await requireApiRole(["STAFF", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const settings = await getStoreSettings();
    const today = getTodayBusinessDate(settings.timezone);

    const transactions = await prisma.transaction.findMany({
      where: {
        businessDate: today,
      },
      orderBy: { createdAt: "desc" },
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

    const enriched = transactions.map((trx) => {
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
      return {
        ...trx,
        waMessage,
        waLink: buildWhatsAppLink(trx.customerPhoneSnapshot || "", waMessage),
      };
    });

    return NextResponse.json({
      businessDate: today,
      timezone: settings.timezone,
      storeName: settings.storeName,
      transactions: enriched,
    });
  } catch (err) {
    console.error("Staff transactions GET error:", err);
    return NextResponse.json(
      { error: "Gagal memuat riwayat transaksi hari ini." },
      { status: 500 }
    );
  }
}

/**
 * POST: Membuat transaksi baru secara atomik.
 * Tidak membutuhkan pemilihan nama penginput di form karyawan.
 * CATATAN: Sengaja TIDAK ada endpoint PATCH / PUT / DELETE bagi role STAFF (IMMUTABLE).
 */
export async function POST(req: NextRequest) {
  const { session, errorResponse } = await requireApiRole(["STAFF", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = createTransactionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data transaksi tidak valid." },
        { status: 400 }
      );
    }

    const trx = await executeCreateTransaction({
      ...parsed.data,
      businessDate: undefined, // STAFF selalu menggunakan tanggal hari ini (server-enforced)
      userId: session.user.id,
      isAdmin: false,
    });

    const settings = await getStoreSettings();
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

    // Kembalikan data transaksi aman untuk nota digital
    const safeTransaction = {
      id: trx.id,
      invoiceNumber: trx.invoiceNumber,
      channel: trx.channel,
      customerNameSnapshot: trx.customerNameSnapshot,
      customerPhoneSnapshot: trx.customerPhoneSnapshot,
      status: trx.status,
      paymentMethod: trx.paymentMethod,
      subtotal: trx.subtotal,
      discountAmount: trx.discountAmount,
      totalAmount: trx.totalAmount,
      amountPaid: trx.amountPaid,
      changeAmount: trx.changeAmount,
      notes: trx.notes,
      businessDate: trx.businessDate,
      createdAt: trx.createdAt,
      items: trx.items.map((it) => ({
        id: it.id,
        productNameSnapshot: it.productNameSnapshot,
        skuSnapshot: it.skuSnapshot,
        variantSnapshot: it.variantSnapshot,
        quantity: it.quantity,
        unitNormalPrice: it.unitNormalPrice,
        unitFinalPrice: it.unitFinalPrice,
        itemDiscount: it.itemDiscount,
        lineTotal: it.lineTotal,
        warrantyNote: it.warrantyNote,
      })),
      waMessage,
      waLink: buildWhatsAppLink(trx.customerPhoneSnapshot || "", waMessage),
    };

    return NextResponse.json({ transaction: safeTransaction }, { status: 201 });
  } catch (err) {
    if (err instanceof BusinessError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Staff transactions POST error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan transaksi." },
      { status: 500 }
    );
  }
}
