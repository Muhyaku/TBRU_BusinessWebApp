"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, MessageCircle, History, Sparkles, X } from "lucide-react";
import {
  CHANNEL_COLORS,
  CHANNEL_LABELS,
  CHANNELS,
  type Channel,
} from "@/lib/constants";
import { formatDateID, formatRupiah } from "@/lib/format";

interface AdminCustomer {
  id: string;
  name: string;
  phone: string;
  notes?: string | null;
  txCount: number;
  totalSpend: number;
  channelsUsed: string[];
  lastTransactionDate: string | null;
  promoMessage: string;
  waPromoLink: string;
  recentTransactions: Array<{
    id: string;
    invoiceNumber: string;
    businessDate: string;
    channel: string;
    totalAmount: number;
    status: string;
    items: Array<{ productNameSnapshot: string; quantity: number; lineTotal: number }>;
  }>;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [storeName, setStoreName] = useState("");
  const [channel, setChannel] = useState("all");
  const [segment, setSegment] = useState("all");
  const [q, setQ] = useState("");
  const [customPromo, setCustomPromo] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomer | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (channel !== "all") sp.set("channel", channel);
      if (segment !== "all") sp.set("segment", segment);
      if (q.trim()) sp.set("q", q.trim());
      const res = await fetch(`/api/admin/customers?${sp.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setCustomers(data.customers || []);
        setStoreName(data.storeName || "");
        setCustomPromo((prev) => prev || data.waPromoTemplate || "");
      }
    } finally {
      setLoading(false);
    }
  }, [channel, segment, q]);

  useEffect(() => {
    const t = setTimeout(loadData, 180);
    return () => clearTimeout(t);
  }, [loadData]);

  function buildPromoHref(c: AdminCustomer) {
    const msg = customPromo
      .replaceAll("{{nama_pelanggan}}", c.name)
      .replaceAll("{{nama_toko}}", storeName);
    return `https://wa.me/${c.phone}?text=${encodeURIComponent(msg)}`;
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pelanggan & Promo WhatsApp</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Analisis riwayat belanja per pelanggan, segmentasi audiens, dan kirim pesan promo
          langsung ke WhatsApp.
        </p>
      </div>

      {/* Penyusun Pesan Promo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          Pesan Promo WhatsApp Cepat
        </div>
        <textarea
          rows={3}
          value={customPromo}
          onChange={(e) => setCustomPromo(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-slate-50/50 focus:outline-none focus:border-teal-600 focus:bg-white"
        />
        <p className="text-[11px] text-slate-400">
          Variabel otomatis: <code className="bg-slate-100 px-1 rounded">{"{{nama_pelanggan}}"}</code>{" "}
          dan <code className="bg-slate-100 px-1 rounded">{"{{nama_toko}}"}</code>.
        </p>
      </div>

      {/* Filter & Segmentasi */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama atau nomor WA..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300"
          />
        </div>
        <select
          value={segment}
          onChange={(e) => setSegment(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
        >
          <option value="all">Semua Segmen</option>
          <option value="loyal">Repeat Order (≥ 2 transaksi)</option>
          <option value="vip">VIP (Belanja ≥ Rp 300.000)</option>
          <option value="new">Pelanggan Baru (≤ 1 transaksi)</option>
        </select>
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
        >
          <option value="all">Semua Kanal Belanja</option>
          {CHANNELS.map((c) => (
            <option key={c} value={c}>
              {CHANNEL_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      {/* Tabel */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Pelanggan</th>
                <th className="px-4 py-3">Kanal Dipakai</th>
                <th className="px-4 py-3 text-center">Frekuensi</th>
                <th className="px-4 py-3 text-right">Total Belanja</th>
                <th className="px-4 py-3">Transaksi Terakhir</th>
                <th className="px-4 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Memuat data pelanggan...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Tidak ada pelanggan pada filter ini.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">{c.phone}</p>
                      {c.notes && (
                        <p className="text-[11px] text-slate-400 truncate max-w-xs">{c.notes}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {c.channelsUsed.length === 0 ? (
                          <span className="text-slate-400">Belum ada</span>
                        ) : (
                          c.channelsUsed.map((ch) => (
                            <span
                              key={ch}
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                                CHANNEL_COLORS[ch as Channel] ||
                                "bg-slate-100 text-slate-700 border-slate-200"
                              }`}
                            >
                              {CHANNEL_LABELS[ch as Channel] || ch}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-slate-900 tabular-nums">
                      {c.txCount}×
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-teal-800 tabular-nums">
                      {formatRupiah(c.totalSpend)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.lastTransactionDate ? formatDateID(c.lastTransactionDate) : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5" />
                          Riwayat
                        </button>
                        <a
                          href={buildPromoHref(c)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Promo WA
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Riwayat Pelanggan */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Riwayat Belanja — {selectedCustomer.name}
                </h3>
                <p className="text-xs text-slate-500 font-mono">{selectedCustomer.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">
              {selectedCustomer.recentTransactions.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Belum ada riwayat transaksi untuk pelanggan ini.
                </p>
              ) : (
                selectedCustomer.recentTransactions.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-200 p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900">
                        {t.invoiceNumber}
                      </span>
                      <span className="font-bold text-teal-800 tabular-nums">
                        {formatRupiah(t.totalAmount)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {formatDateID(t.businessDate)} ·{" "}
                      {CHANNEL_LABELS[t.channel as Channel] || t.channel}
                    </p>
                    <div className="text-slate-600 pt-1 border-t border-slate-100">
                      {t.items.map((it, idx) => (
                        <div key={idx}>
                          {it.quantity}× {it.productNameSnapshot} ({formatRupiah(it.lineTotal)})
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
