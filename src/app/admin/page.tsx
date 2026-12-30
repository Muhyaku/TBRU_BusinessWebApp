"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ShoppingCart,
  Package,
  Boxes,
  ArrowRight,
  Store,
  Globe,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  MOVEMENT_COLORS,
  MOVEMENT_LABELS,
  type StockMovementType,
} from "@/lib/constants";
import { formatDateID, formatDateTimeID, formatRupiah, formatShortDateID } from "@/lib/format";

interface DashboardData {
  today: string;
  dateFrom: string;
  dateTo: string;
  todayMetrics: {
    revenue: number;
    txCount: number;
    offlineCount: number;
    onlineCount: number;
    offlineRevenue: number;
    onlineRevenue: number;
    totalItemsSold: number;
    reservedCount: number;
  };
  rangeMetrics: {
    revenue: number;
    txCount: number;
    offlineCount: number;
    onlineCount: number;
    offlineRevenue: number;
    onlineRevenue: number;
    totalItemsSold: number;
    reservedCount: number;
  };
  stockSummary: {
    totalProducts: number;
    outOfStockCount: number;
    totalAvailableUnits: number;
    totalReservedUnits: number;
  };
  stockOverview: Array<{
    id: string;
    sku: string;
    name: string;
    variant: string;
    unit: string;
    availableStock: number;
    reservedStock: number;
  }>;
  channelBreakdown: Array<{
    channel: string;
    label: string;
    revenue: number;
    count: number;
  }>;
  dailyTrend: Array<{
    date: string;
    offline: number;
    online: number;
    total: number;
  }>;
  recentMovements: Array<{
    id: string;
    type: string;
    quantityDelta: number;
    reservedDelta: number;
    availableAfter: number;
    unitCost?: number | null;
    receivedDate?: string | null;
    notes?: string | null;
    createdAt: string;
    actorLabel: string;
    product: { name: string; sku: string; variant: string };
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async (from?: string, to?: string) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (from) sp.set("dateFrom", from);
      if (to) sp.set("dateTo", to);
      const res = await fetch(`/api/admin/dashboard?${sp.toString()}`);
      if (res.ok) {
        const json: DashboardData = await res.json();
        setData(json);
        if (!from) setDateFrom(json.dateFrom);
        if (!to) setDateTo(json.dateTo);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const chartData =
    data?.dailyTrend.map((d) => ({
      tanggal: formatShortDateID(d.date),
      "Offline Toko": d.offline,
      Marketplace: d.online,
    })) || [];

  return (
    <div className="space-y-5">
      {/* Header & Filter Rentang Tanggal */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Dashboard Ringkasan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pantauan omzet gabungan toko fisik & marketplace, unit terjual, serta status stok
            gudang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
          />
          <span className="text-xs text-slate-400">s/d</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
          />
          <button
            type="button"
            onClick={() => loadDashboard(dateFrom, dateTo)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Terapkan
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">Omzet Hari Ini</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {data ? formatRupiah(data.todayMetrics.revenue) : "—"}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {data?.todayMetrics.txCount ?? 0} transaksi hari ini ·{" "}
            <span className="text-amber-700 font-semibold">
              {data?.todayMetrics.reservedCount ?? 0} tertahan
            </span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">
              Omzet Periode Terpilih
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-emerald-700 tabular-nums">
            {data ? formatRupiah(data.rangeMetrics.revenue) : "—"}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {data?.rangeMetrics.totalItemsSold ?? 0} unit terjual ({data?.rangeMetrics.txCount ?? 0}{" "}
            nota)
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">
              Transaksi Offline vs Online
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="inline-flex items-center gap-1 text-lg font-extrabold text-teal-800 tabular-nums">
              <Store className="w-4 h-4" />
              {data?.rangeMetrics.offlineCount ?? 0}
            </span>
            <span className="text-slate-300">/</span>
            <span className="inline-flex items-center gap-1 text-lg font-extrabold text-indigo-700 tabular-nums">
              <Globe className="w-4 h-4" />
              {data?.rangeMetrics.onlineCount ?? 0}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Offline {data ? formatRupiah(data.rangeMetrics.offlineRevenue) : "—"} · Online{" "}
            {data ? formatRupiah(data.rangeMetrics.onlineRevenue) : "—"}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">Total Stok Gudang</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {data?.stockSummary.totalAvailableUnits ?? 0}{" "}
            <span className="text-sm font-medium text-slate-500">siap jual</span>
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {data?.stockSummary.totalProducts ?? 0} SKU ·{" "}
            <span className="text-amber-700 font-semibold">
              {data?.stockSummary.totalReservedUnits ?? 0} tertahan
            </span>{" "}
            ·{" "}
            <span className="text-rose-600 font-semibold">
              {data?.stockSummary.outOfStockCount ?? 0} habis
            </span>
          </p>
        </div>
      </div>

      {/* Grafik Tren & Performa per Kanal */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Performa Penjualan Harian per Kanal
              </h2>
              <p className="text-xs text-slate-500">
                Perbandingan omzet Toko Offline dan Marketplace Online
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Belum ada transaksi pada periode tanggal ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="tanggal" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(value: number) => formatRupiah(value)}
                    contentStyle={{
                      borderRadius: "12px",
                      borderColor: "#cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="Offline Toko" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Marketplace" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Rincian per Kanal */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <h2 className="text-sm font-bold text-slate-900 mb-1">Ringkasan per Kanal</h2>
          <p className="text-xs text-slate-500 mb-4">Kontribusi penjualan periode terpilih</p>

          <div className="space-y-3 flex-1">
            {data?.channelBreakdown.map((ch) => {
              const pct =
                data.rangeMetrics.revenue > 0
                  ? Math.round((ch.revenue / data.rangeMetrics.revenue) * 100)
                  : 0;
              return (
                <div key={ch.channel} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{ch.label}</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatRupiah(ch.revenue)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-teal-600 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>{ch.count} transaksi</span>
                    <span className="tabular-nums">{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ringkasan Stok & Mutasi Terbaru */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">Ringkasan Stok Produk</h2>
            <Link
              href="/admin/stok"
              className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
            >
              Kelola Stok <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {!data?.stockOverview.length ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Belum ada produk aktif.
              </p>
            ) : (
              data.stockOverview.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {p.name} ({p.variant})
                    </p>
                    <p className="text-slate-400 font-mono text-[11px]">{p.sku}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-lg font-bold tabular-nums ${
                        p.availableStock <= 0
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {p.availableStock} {p.unit}
                    </span>
                    {p.reservedStock > 0 && (
                      <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-semibold tabular-nums">
                        +{p.reservedStock} tahan
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">Aktivitas Mutasi Stok Terbaru</h2>
            <Link
              href="/admin/stok"
              className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
            >
              Lihat Jurnal <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            {!data?.recentMovements.length ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Belum ada mutasi stok tercatat.
              </p>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2 pr-3">Produk</th>
                    <th className="py-2 px-2">Jenis</th>
                    <th className="py-2 px-2 text-center">Perubahan</th>
                    <th className="py-2 pl-2 text-right">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentMovements.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold text-slate-900 truncate max-w-[190px]">
                          {m.product.name}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">{m.product.sku}</p>
                        {(m.receivedDate || (m.unitCost !== null && m.unitCost !== undefined)) && (
                          <p className="text-[10px] text-teal-700 mt-0.5 tabular-nums">
                            {m.receivedDate ? `Masuk: ${formatDateID(m.receivedDate)}` : ""}
                            {m.receivedDate && m.unitCost !== null && m.unitCost !== undefined ? " · " : ""}
                            {m.unitCost !== null && m.unitCost !== undefined
                              ? `Modal: ${formatRupiah(m.unitCost)}`
                              : ""}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-2">
                        <span
                          className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${
                            MOVEMENT_COLORS[m.type as StockMovementType] ||
                            "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {MOVEMENT_LABELS[m.type as StockMovementType] || m.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold tabular-nums">
                        <span
                          className={
                            m.quantityDelta > 0
                              ? "text-emerald-700"
                              : m.quantityDelta < 0
                              ? "text-rose-700"
                              : "text-slate-500"
                          }
                        >
                          {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                        </span>
                        {m.reservedDelta !== 0 && (
                          <span className="block text-[10px] font-medium text-amber-700">
                            tertahan {m.reservedDelta > 0 ? `+${m.reservedDelta}` : m.reservedDelta}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-slate-500 whitespace-nowrap">
                        {formatDateTimeID(m.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
