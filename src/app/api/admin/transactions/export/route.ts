import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { escapeCsvCell, formatDateTimeID } from "@/lib/format";
import { CHANNEL_LABELS, PAYMENT_LABELS, STATUS_LABELS, type Channel, type PaymentMethod, type TransactionStatus } from "@/lib/constants";
import { getStoreSettings } from "@/lib/stock-service";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const sp = req.nextUrl.searchParams;
    const dateFrom = sp.get("dateFrom")?.trim() || "";
    const dateTo = sp.get("dateTo")?.trim() || "";
    const channel = sp.get("channel")?.trim() || "all";
    const status = sp.get("status")?.trim() || "all";

    const where: Record<string, unknown> = {};
    if (dateFrom || dateTo) {
      const dateCond: Record<string, string> = {};
      if (dateFrom) dateCond.gte = dateFrom;
      if (dateTo) dateCond.lte = dateTo;
      where.businessDate = dateCond;
    }
    if (channel && channel !== "all") where.channel = channel;
    if (status && status !== "all") where.status = status;

    const [settings, transactions] = await Promise.all([
      getStoreSettings(),
      prisma.transaction.findMany({
        where,
        orderBy: [{ businessDate: "desc" }, { createdAt: "desc" }],
        include: { items: true },
      }),
    ]);

    const headers = [
      "No Nota",
      "Tanggal Bisnis",
      "Waktu Input",
      "Kanal",
      "Pelanggan",
      "No WhatsApp",
      "Status",
      "Metode Bayar",
      "Daftar Item",
      "Subtotal",
      "Diskon Transaksi",
      "Total Akhir",
      "Catatan",
    ];

    const rows = transactions.map((tx) => {
      const itemSummary = tx.items
        .map((it) => {
          const w = it.warrantyNote?.trim() ? ` [Garansi: ${it.warrantyNote.trim()}]` : "";
          return `${it.productNameSnapshot} (${it.variantSnapshot}) x${it.quantity}${w}`;
        })
        .join("; ");
      return [
        tx.invoiceNumber,
        tx.businessDate,
        formatDateTimeID(tx.createdAt, settings.timezone),
        CHANNEL_LABELS[tx.channel as Channel] || tx.channel,
        tx.customerNameSnapshot || "",
        tx.customerPhoneSnapshot || "",
        STATUS_LABELS[tx.status as TransactionStatus] || tx.status,
        PAYMENT_LABELS[tx.paymentMethod as PaymentMethod] || tx.paymentMethod,
        itemSummary,
        tx.subtotal,
        tx.discountAmount,
        tx.totalAmount,
        tx.notes || "",
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    const csvContent = "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="laporan-transaksi-${dateFrom || "semua"}-${dateTo || "terbaru"}.csv"`,
      },
    });
  } catch (err) {
    console.error("CSV export error:", err);
    return NextResponse.json({ error: "Gagal mengekspor laporan CSV." }, { status: 500 });
  }
}
