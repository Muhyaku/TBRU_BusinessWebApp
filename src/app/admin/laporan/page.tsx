"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Download,
  Printer,
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  RotateCcw,
  AlertCircle,
  X,
} from "lucide-react";
import {
  CHANNELS,
  CHANNEL_COLORS,
  CHANNEL_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
  TRANSACTION_STATUSES,
  type Channel,
  type TransactionStatus,
} from "@/lib/constants";
import { formatDateTimeID, formatRupiah } from "@/lib/format";
import { ReceiptModal, type ReceiptTransactionData } from "@/components/ReceiptModal";

interface AdminTransaction extends ReceiptTransactionData {
  actorLabel: string;
  cancelReason?: string | null;
}

export default function AdminReportsPage() {
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [storeName, setStoreName] = useState("");
  const [summary, setSummary] = useState({
    count: 0,
    validCount: 0,
    revenue: 0,
    itemsSold: 0,
    discountTotal: 0,
  });

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [channel, setChannel] = useState("all");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedTx, setSelectedTx] = useState<AdminTransaction | null>(null);
  const [actionTarget, setActionTarget] = useState<{
    tx: AdminTransaction;
    action: "COMPLETE_RESERVED" | "CANCEL" | "RETURN";
  } | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (dateFrom) sp.set("dateFrom", dateFrom);
      if (dateTo) sp.set("dateTo", dateTo);
      if (channel !== "all") sp.set("channel", channel);
      if (status !== "all") sp.set("status", status);
      if (q.trim()) sp.set("q", q.trim());

      const res = await fetch(`/api/admin/transactions?${sp.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
        setSummary(data.summary);
        setStoreName(data.storeName || "");
      }
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, channel, status, q]);

  useEffect(() => {
    const t = setTimeout(loadReports, 180);
    return () => clearTimeout(t);
  }, [loadReports]);

  function applyPreset(days: number | "all") {
    if (days === "all") {
      setDateFrom("");
      setDateTo("");
      return;
    }
    const now = new Date();
    const fmt = (d: Date) =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(d);
    const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    setDateFrom(fmt(start));
    setDateTo(fmt(now));
  }

  function exportCsv() {
    const sp = new URLSearchParams();
    if (dateFrom) sp.set("dateFrom", dateFrom);
    if (dateTo) sp.set("dateTo", dateTo);
    if (channel !== "all") sp.set("channel", channel);
    if (status !== "all") sp.set("status", status);
    window.open(`/api/admin/transactions/export?${sp.toString()}`, "_blank");
  }

  async function submitAction(e: React.FormEvent) {
    e.preventDefault();
    if (!actionTarget) return;
    setFeedback(null);

    const res = await fetch(`/api/admin/transactions/${actionTarget.tx.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: actionTarget.action,
        reason: actionReason,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal memproses aksi." });
      return;
    }
    setFeedback({
      type: "ok",
      text: `Transaksi ${actionTarget.tx.invoiceNumber} berhasil diperbarui & mutasi stok tercatat.`,
    });
    setActionTarget(null);
    setActionReason("");
    loadReports();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Laporan & Riwayat Transaksi Custom
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Akses lintas hari, filter fleksibel, koreksi/pembatalan/retur resmi, serta ekspor
            CSV & cetak laporan.
          </p>
        </div>
        <div className="no-print flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor CSV / Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Ringkasan KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Total Nota (Aktif / Total)</p>
          <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
            {summary.validCount} / {summary.count}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Total Omzet Bersih</p>
          <p className="text-xl font-extrabold text-teal-800 tabular-nums mt-0.5">
            {formatRupiah(summary.revenue)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Total Unit Terjual</p>
          <p className="text-xl font-extrabold text-emerald-700 tabular-nums mt-0.5">
            {summary.itemsSold} unit
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Total Diskon / Nego</p>
          <p className="text-xl font-extrabold text-amber-700 tabular-nums mt-0.5">
            {formatRupiah(summary.discountTotal)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: "Hari Ini", value: 0 as const },
            { label: "7 Hari", value: 6 as const },
            { label: "30 Hari", value: 29 as const },
            { label: "Semua Waktu", value: "all" as const },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p.value)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 transition cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-300"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-300"
          />
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
          >
            <option value="all">Semua Kanal</option>
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {CHANNEL_LABELS[c]}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
          >
            <option value="all">Semua Status</option>
            {TRANSACTION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nota / SKU / pembeli..."
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-300"
            />
          </div>
        </div>
      </div>

      {/* Tabel */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Nota & Tanggal</th>
                <th className="px-4 py-3">Kanal</th>
                <th className="px-4 py-3">Pelanggan</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="no-print px-4 py-3 text-center">Aksi Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Memuat laporan transaksi...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Tidak ada transaksi pada filter yang dipilih.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-slate-900">{tx.invoiceNumber}</p>
                      <p className="text-[11px] text-slate-500">
                        {formatDateTimeID(tx.createdAt)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        oleh {tx.actorLabel}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${
                          CHANNEL_COLORS[tx.channel as Channel] ||
                          "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {CHANNEL_LABELS[tx.channel as Channel] || tx.channel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {tx.customerNameSnapshot || "-"}
                      </p>
                    </td>
                    <td className="px-4 py-3 max-w-[200px]">
                      {tx.items.map((it, i) => (
                        <div key={i} className="truncate text-slate-600">
                          {it.quantity}× {it.productNameSnapshot}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">
                      {formatRupiah(tx.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${
                          STATUS_COLORS[tx.status as TransactionStatus] ||
                          "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {STATUS_LABELS[tx.status as TransactionStatus] || tx.status}
                      </span>
                      {tx.cancelReason && (
                        <p className="text-[10px] text-rose-600 mt-1 max-w-[140px] mx-auto truncate">
                          {tx.cancelReason}
                        </p>
                      )}
                    </td>
                    <td className="no-print px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(tx)}
                          title="Lihat Nota"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {tx.status === "RESERVED" && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionTarget({ tx, action: "COMPLETE_RESERVED" });
                              setActionReason("Pesanan online sudah dikirim / selesai");
                            }}
                            title="Selesaikan Order Tertahan"
                            className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {tx.status === "COMPLETED" && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionTarget({ tx, action: "RETURN" });
                              setActionReason("");
                            }}
                            title="Retur Barang"
                            className="p-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {(tx.status === "COMPLETED" || tx.status === "RESERVED") && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionTarget({ tx, action: "CANCEL" });
                              setActionReason("");
                            }}
                            title="Batalkan Transaksi & Kembalikan Stok"
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTx && (
        <ReceiptModal
          transaction={selectedTx}
          storeName={storeName}
          onClose={() => setSelectedTx(null)}
        />
      )}

      {/* Modal Aksi Admin (Selesaikan / Retur / Batal) */}
      {actionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {actionTarget.action === "COMPLETE_RESERVED"
                    ? "Selesaikan Pesanan Tertahan"
                    : actionTarget.action === "RETURN"
                    ? "Proses Retur Transaksi"
                    : "Batalkan Transaksi"}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {actionTarget.tx.invoiceNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {actionTarget.action === "COMPLETE_RESERVED"
                ? "Stok tertahan akan dilepas dan transaksi diubah menjadi Selesai (tercatat di Jurnal Mutasi RELEASE_ONLINE)."
                : "Stok produk pada transaksi ini akan dikembalikan otomatis ke Stok Siap Jual dan dicatat pada Jurnal Mutasi."}
            </p>
            <form onSubmit={submitAction} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alasan / Keterangan Audit *
                </label>
                <textarea
                  required
                  minLength={3}
                  rows={2}
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="Contoh: Salah input jumlah item oleh kasir"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActionTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Konfirmasi & Catat Mutasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
