"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Lock, Eye, MessageCircle, RefreshCw, Info } from "lucide-react";
import {
  CHANNEL_COLORS,
  CHANNEL_LABELS,
  PAYMENT_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
  type Channel,
  type PaymentMethod,
  type TransactionStatus,
} from "@/lib/constants";
import { formatDateID, formatDateTimeID, formatRupiah } from "@/lib/format";
import { ReceiptModal, type ReceiptTransactionData } from "@/components/ReceiptModal";

export default function StaffTodayHistoryPage() {
  const [transactions, setTransactions] = useState<ReceiptTransactionData[]>([]);
  const [businessDate, setBusinessDate] = useState("");
  const [storeName, setStoreName] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState<ReceiptTransactionData | null>(null);

  const loadToday = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/staff/transactions");
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
        setBusinessDate(data.businessDate || "");
        setStoreName(data.storeName || "");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadToday();
  }, [loadToday]);

  const totalToday = transactions
    .filter((t) => t.status === "COMPLETED" || t.status === "RESERVED")
    .reduce((s, t) => s + t.totalAmount, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Riwayat Transaksi Hari Ini</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
              <Lock className="w-3 h-3" />
              READ-ONLY
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {businessDate
              ? `Menampilkan transaksi terkunci khusus tanggal ${formatDateID(businessDate)}.`
              : "Menampilkan transaksi khusus hari ini."}
          </p>
        </div>
        <button
          type="button"
          onClick={loadToday}
          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 px-3.5 py-2 rounded-xl transition cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Segarkan Data
        </button>
      </div>

      {/* Catatan Aturan Immutable & Lapor Admin */}
      <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
        <p className="leading-relaxed">
          Halaman ini <strong>terkunci otomatis (Immutable / Read-Only)</strong> dan hanya
          menampilkan transaksi <strong>hari berjalan</strong>. Karyawan tidak dapat mengedit,
          membatalkan, atau menghapus nota. Jika terjadi salah input item, harga, atau kanal,
          mohon segera <strong>lapor & konfirmasi kepada Admin</strong> untuk
          ditindaklanjuti.
        </p>
      </div>

      {/* Ringkasan Singkat Hari Ini */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Jumlah Transaksi Hari Ini</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
            {transactions.length} <span className="text-sm font-medium text-slate-500">nota</span>
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Total Nilai Transaksi Aktif Hari Ini</p>
          <p className="text-2xl font-extrabold text-teal-800 tabular-nums mt-0.5">
            {formatRupiah(totalToday)}
          </p>
        </div>
      </div>

      {/* Tabel Transaksi Hari Ini */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">No. Nota & Waktu</th>
                <th className="px-4 py-3">Kanal</th>
                <th className="px-4 py-3">Pelanggan</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Memuat riwayat transaksi hari ini...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Belum ada transaksi yang tercatat hari ini.
                  </td>
                </tr>
              ) : (
                transactions.map((trx) => (
                  <tr key={trx.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold text-slate-900">
                        {trx.invoiceNumber}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatDateTimeID(trx.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          CHANNEL_COLORS[trx.channel as Channel] ||
                          "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {CHANNEL_LABELS[trx.channel as Channel] || trx.channel}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {PAYMENT_LABELS[trx.paymentMethod as PaymentMethod] || trx.paymentMethod}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-slate-900">
                        {trx.customerNameSnapshot || "-"}
                      </p>
                      {trx.customerPhoneSnapshot && (
                        <p className="font-mono text-[11px] text-slate-500">
                          {trx.customerPhoneSnapshot}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {trx.items.map((it, idx) => (
                        <div key={idx} className="truncate max-w-[220px]">
                          {it.quantity}× {it.productNameSnapshot}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">
                      {formatRupiah(trx.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          STATUS_COLORS[trx.status as TransactionStatus] ||
                          "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {STATUS_LABELS[trx.status as TransactionStatus] || trx.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(trx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Nota
                        </button>
                        <a
                          href={trx.waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition"
                          title="Kirim ulang nota ke WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WA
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

      {selectedTx && (
        <ReceiptModal
          transaction={selectedTx}
          storeName={storeName}
          readOnlyHint
          onClose={() => setSelectedTx(null)}
        />
      )}
    </div>
  );
}
