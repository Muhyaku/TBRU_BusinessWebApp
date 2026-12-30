import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { getStoreSettings } from "@/lib/stock-service";
import { buildWhatsAppLink, renderPromoMessage } from "@/lib/format";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const channel = req.nextUrl.searchParams.get("channel")?.trim() || "all";
    const segment = req.nextUrl.searchParams.get("segment")?.trim() || "all";
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";

    const [settings, customers] = await Promise.all([
      getStoreSettings(),
      prisma.customer.findMany({
        where: q
          ? {
              OR: [
                { name: { contains: q } },
                { phone: { contains: q.replace(/\D/g, "") || q } },
              ],
            }
          : undefined,
        orderBy: { updatedAt: "desc" },
        include: {
          transactions: {
            where: { status: { in: ["COMPLETED", "RESERVED"] } },
            orderBy: { createdAt: "desc" },
            include: {
              items: {
                select: {
                  productNameSnapshot: true,
                  quantity: true,
                  lineTotal: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const enriched = customers
      .map((c) => {
        const txCount = c.transactions.length;
        const totalSpend = c.transactions.reduce((s, t) => s + t.totalAmount, 0);
        const channelsUsed = Array.from(new Set(c.transactions.map((t) => t.channel)));
        const lastTransactionDate = c.transactions[0]?.businessDate || null;
        const promoMessage = renderPromoMessage(
          settings.waPromoTemplate,
          settings.storeName,
          c.name
        );

        return {
          id: c.id,
          name: c.name,
          phone: c.phone,
          notes: c.notes,
          createdAt: c.createdAt,
          txCount,
          totalSpend,
          channelsUsed,
          lastTransactionDate,
          promoMessage,
          waPromoLink: buildWhatsAppLink(c.phone, promoMessage),
          recentTransactions: c.transactions.slice(0, 10).map((t) => ({
            id: t.id,
            invoiceNumber: t.invoiceNumber,
            businessDate: t.businessDate,
            channel: t.channel,
            totalAmount: t.totalAmount,
            status: t.status,
            items: t.items,
          })),
        };
      })
      .filter((c) => {
        if (channel !== "all" && !c.channelsUsed.includes(channel)) return false;
        if (segment === "loyal") return c.txCount >= 2;
        if (segment === "vip") return c.totalSpend >= 300000;
        if (segment === "new") return c.txCount <= 1;
        return true;
      });

    return NextResponse.json({
      storeName: settings.storeName,
      waPromoTemplate: settings.waPromoTemplate,
      customers: enriched,
    });
  } catch (err) {
    console.error("Admin customers GET error:", err);
    return NextResponse.json({ error: "Gagal memuat data pelanggan & promo." }, { status: 500 });
  }
}
