import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { getStoreSettings } from "@/lib/stock-service";
import { getOffsetBusinessDate, getTodayBusinessDate } from "@/lib/format";
import { CHANNELS, CHANNEL_LABELS, ROLE_LABELS, type Channel, type Role } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const settings = await getStoreSettings();
    const today = getTodayBusinessDate(settings.timezone);
    const defaultFrom = getOffsetBusinessDate(-6, settings.timezone);

    const dateFrom = req.nextUrl.searchParams.get("dateFrom") || defaultFrom;
    const dateTo = req.nextUrl.searchParams.get("dateTo") || today;

    const [todayTxs, rangeTxs, products, recentMovements] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          businessDate: today,
          status: { in: ["COMPLETED", "RESERVED"] },
        },
        include: { items: true },
      }),
      prisma.transaction.findMany({
        where: {
          businessDate: { gte: dateFrom, lte: dateTo },
          status: { in: ["COMPLETED", "RESERVED"] },
        },
        include: { items: true },
        orderBy: { businessDate: "asc" },
      }),
      prisma.product.findMany({
        where: { isActive: true },
        include: { category: { select: { name: true } } },
        orderBy: { availableStock: "asc" },
      }),
      prisma.stockMovement.findMany({
        take: 12,
        orderBy: { createdAt: "desc" },
        include: {
          product: { select: { name: true, sku: true, variant: true } },
          createdByUser: { select: { role: true } },
        },
      }),
    ]);

    const calcMetrics = (txs: typeof rangeTxs) => {
      let revenue = 0;
      let offlineCount = 0;
      let onlineCount = 0;
      let offlineRevenue = 0;
      let onlineRevenue = 0;
      let totalItemsSold = 0;
      let reservedCount = 0;

      for (const tx of txs) {
        revenue += tx.totalAmount;
        if (tx.status === "RESERVED") reservedCount += 1;
        if (tx.channel === "OFFLINE") {
          offlineCount += 1;
          offlineRevenue += tx.totalAmount;
        } else {
          onlineCount += 1;
          onlineRevenue += tx.totalAmount;
        }
        for (const it of tx.items) {
          totalItemsSold += it.quantity;
        }
      }

      return {
        revenue,
        txCount: txs.length,
        offlineCount,
        onlineCount,
        offlineRevenue,
        onlineRevenue,
        totalItemsSold,
        reservedCount,
      };
    };

    const todayMetrics = calcMetrics(todayTxs);
    const rangeMetrics = calcMetrics(rangeTxs);

    const channelTotals = new Map<Channel, { channel: Channel; label: string; revenue: number; count: number }>();
    for (const ch of CHANNELS) {
      channelTotals.set(ch, {
        channel: ch,
        label: CHANNEL_LABELS[ch],
        revenue: 0,
        count: 0,
      });
    }
    for (const tx of rangeTxs) {
      const ch = (CHANNELS.includes(tx.channel as Channel) ? tx.channel : "ONLINE_OTHER") as Channel;
      const entry = channelTotals.get(ch)!;
      entry.revenue += tx.totalAmount;
      entry.count += 1;
    }

    const dailyMap = new Map<string, { date: string; offline: number; online: number; total: number }>();
    for (const tx of rangeTxs) {
      const existing = dailyMap.get(tx.businessDate) ?? {
        date: tx.businessDate,
        offline: 0,
        online: 0,
        total: 0,
      };
      if (tx.channel === "OFFLINE") existing.offline += tx.totalAmount;
      else existing.online += tx.totalAmount;
      existing.total += tx.totalAmount;
      dailyMap.set(tx.businessDate, existing);
    }

    const outOfStockCount = products.filter((p) => p.availableStock <= 0).length;
    const totalAvailableUnits = products.reduce((s, p) => s + p.availableStock, 0);
    const totalReservedUnits = products.reduce((s, p) => s + p.reservedStock, 0);

    return NextResponse.json({
      today,
      dateFrom,
      dateTo,
      timezone: settings.timezone,
      todayMetrics,
      rangeMetrics,
      stockSummary: {
        totalProducts: products.length,
        outOfStockCount,
        totalAvailableUnits,
        totalReservedUnits,
      },
      stockOverview: products.slice(0, 10),
      channelBreakdown: Array.from(channelTotals.values()),
      dailyTrend: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
      recentMovements: recentMovements.map((m) => ({
        ...m,
        actorLabel: ROLE_LABELS[(m.createdByUser.role as Role) || "STAFF"] || "Staff Toko",
      })),
    });
  } catch (err) {
    console.error("Admin dashboard error:", err);
    return NextResponse.json({ error: "Gagal memuat ringkasan dashboard." }, { status: 500 });
  }
}
