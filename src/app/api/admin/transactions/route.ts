import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { createTransactionSchema } from "@/lib/validators";
import { BusinessError, executeCreateTransaction, getStoreSettings } from "@/lib/stock-service";
import { buildWhatsAppLink, renderReceiptMessage } from "@/lib/format";
import { ROLE_LABELS, type Channel, type PaymentMethod, type Role, type TransactionStatus } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const sp = req.nextUrl.searchParams;
    const dateFrom = sp.get("dateFrom")?.trim() || "";
    const dateTo = sp.get("dateTo")?.trim() || "";
    const channel = sp.get("channel")?.trim() || "all";
    const status = sp.get("status")?.trim() || "all";
    const customerId = sp.get("customerId")?.trim() || "";
    const productId = sp.get("productId")?.trim() || "";
    const q = sp.get("q")?.trim() || "";

    const where: Record<string, unknown> = {};
    if (dateFrom || dateTo) {
      const dateCond: Record<string, string> = {};
      if (dateFrom) dateCond.gte = dateFrom;
      if (dateTo) dateCond.lte = dateTo;
      where.businessDate = dateCond;
    }
    if (channel && channel !== "all") where.channel = channel;
    if (status && status !== "all") where.status = status;
    if (customerId) where.customerId = customerId;
    if (productId) {
      where.items = { some: { productId } };
    }
    if (q) {
      where.OR = [
        { invoiceNumber: { contains: q } },
        { customerNameSnapshot: { contains: q } },
        { customerPhoneSnapshot: { contains: q } },
        { items: { some: { productNameSnapshot: { contains: q } } } },
        { items: { some: { skuSnapshot: { contains: q } } } },
      ];
    }

    const [settings, transactions] = await Promise.all([
      getStoreSettings(),
      prisma.transaction.findMany({
        where,
        orderBy: [{ businessDate: "desc" }, { createdAt: "desc" }],
        take: 300,
        include: {
          items: true,
          createdByUser: { select: { role: true } },
        },
      }),
    ]);

    const summary = {
      count: transactions.length,
      validCount: 0,
      revenue: 0,
      itemsSold: 0,
      discountTotal: 0,
    };

    const enriched = transactions.map((trx) => {
      const itemDiscSum = trx.items.reduce((s, it) => s + it.itemDiscount, 0);
      const itemQtySum = trx.items.reduce((s, it) => s + it.quantity, 0);

      if (trx.status === "COMPLETED" || trx.status === "RESERVED") {
        summary.validCount += 1;
        summary.revenue += trx.totalAmount;
        summary.itemsSold += itemQtySum;
        summary.discountTotal += trx.discountAmount + itemDiscSum;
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

      return {
        ...trx,
        actorLabel: ROLE_LABELS[(trx.createdByUser.role as Role) || "STAFF"] || "Staff Toko",
        waMessage,
        waLink: buildWhatsAppLink(trx.customerPhoneSnapshot || "", waMessage),
      };
    });

    return NextResponse.json({
      storeName: settings.storeName,
      timezone: settings.timezone,
      summary,
      transactions: enriched,
    });
  } catch (err) {
    console.error("Admin transactions GET error:", err);
    return NextResponse.json({ error: "Gagal memuat riwayat transaksi." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await requireApiRole(["ADMIN"]);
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
      userId: session.user.id,
      isAdmin: true,
    });

    return NextResponse.json({ transaction: trx }, { status: 201 });
  } catch (err) {
    if (err instanceof BusinessError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Admin transactions POST error:", err);
    return NextResponse.json({ error: "Gagal membuat transaksi khusus." }, { status: 500 });
  }
}
