"use client";

import React, { useState } from "react";
import {
  X,
  CheckCircle2,
  MessageCircle,
  Copy,
  Check,
  Printer,
  Lock,
} from "lucide-react";
import {
  CHANNEL_LABELS,
  CHANNEL_COLORS,
  PAYMENT_LABELS,
  STATUS_LABELS,
  STATUS_COLORS,
  type Channel,
  type PaymentMethod,
  type TransactionStatus,
} from "@/lib/constants";
import { formatDateTimeID, formatRupiah, normalizePhone } from "@/lib/format";

export interface ReceiptTransactionData {
  id: string;
  invoiceNumber: string;
  channel: string;
  customerNameSnapshot?: string | null;
  customerPhoneSnapshot?: string | null;
  status: string;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  amountPaid: number;
  changeAmount: number;
  notes?: string | null;
  businessDate: string;
  createdAt: string;
  items: Array<{
    id?: string;
    productNameSnapshot: string;
    skuSnapshot: string;
    variantSnapshot: string;
    quantity: number;
    unitNormalPrice: number;
    unitFinalPrice: number;
    itemDiscount: number;
    lineTotal: number;
    warrantyNote?: string | null;
  }>;
  waMessage: string;
  waLink: string;
}

interface ReceiptModalProps {
  transaction: ReceiptTransactionData;
  storeName?: string;
  isNewSuccess?: boolean;
  readOnlyHint?: boolean;
  onClose: () => void;
}

export function ReceiptModal({
  transaction,
  storeName,
  isNewSuccess = false,
  readOnlyHint = false,
  onClose,
}: ReceiptModalProps) {
  const [waPhone, setWaPhone] = useState(transaction.customerPhoneSnapshot || "");
  const [copied, setCopied] = useState(false);

  const normalizedPhone = normalizePhone(waPhone);
  const waHref = normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(transaction.waMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(transaction.waMessage)}`;

  const itemDiscountSum = transaction.items.reduce(
    (s, it) => s + Math.max(0, (it.unitNormalPrice - it.unitFinalPrice) * it.quantity),
    0
  );
  const totalDiscount = itemDiscountSum + transaction.discountAmount;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(transaction.waMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback jika clipboard diblokir browser
      const ta = document.createElement("textarea");
      ta.value = transaction.waMessage;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
      <div className="print-container bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            {isNewSuccess ? (
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-200/80 text-slate-700 flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
            )}
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isNewSuccess ? "Transaksi Berhasil Disimpan!" : "Detail Nota Digital"}
              </h3>
              <p className="text-xs text-slate-500 font-mono">{transaction.invoiceNumber}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="no-print p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Nota */}
        <div className="p-5 overflow-y-auto space-y-4">
          <div className="text-center border-b border-dashed border-slate-300 pb-3.5">
            <p className="text-base font-bold text-slate-900">
              {storeName || "Nota Digital Toko"}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {formatDateTimeID(transaction.createdAt)}
            </p>
            <div className="flex items-center justify-center gap-2 mt-2.5 flex-wrap">
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  CHANNEL_COLORS[transaction.channel as Channel] ||
                  "bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                {CHANNEL_LABELS[transaction.channel as Channel] || transaction.channel}
              </span>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  STATUS_COLORS[transaction.status as TransactionStatus] ||
                  "bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                {STATUS_LABELS[transaction.status as TransactionStatus] || transaction.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-y-2 text-xs">
            <span className="text-slate-500">Pelanggan / Pembeli</span>
            <span className="text-right font-medium text-slate-900">
              {transaction.customerNameSnapshot || "-"}
            </span>
            <span className="text-slate-500">Metode Pembayaran</span>
            <span className="text-right font-medium text-slate-900">
              {PAYMENT_LABELS[transaction.paymentMethod as PaymentMethod] ||
                transaction.paymentMethod}
            </span>
          </div>

          {/* Daftar Item */}
          <div className="border-y border-dashed border-slate-300 py-3 space-y-2.5">
            {transaction.items.map((item, idx) => (
              <div key={item.id || idx} className="flex items-start justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 leading-snug">
                    {item.productNameSnapshot}{" "}
                    {item.variantSnapshot !== "Standar" && (
                      <span className="font-normal text-slate-500">({item.variantSnapshot})</span>
                    )}
                  </p>
                  <p className="text-slate-500 tabular-nums mt-0.5">
                    {item.quantity} × {formatRupiah(item.unitFinalPrice)}
                    {item.unitFinalPrice < item.unitNormalPrice && (
                      <span className="ml-1.5 line-through text-slate-400">
                        {formatRupiah(item.unitNormalPrice)}
                      </span>
                    )}
                  </p>
                  {item.warrantyNote?.trim() && (
                    <p className="inline-block mt-1 text-[11px] font-medium text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
                      Garansi: {item.warrantyNote.trim()}
                    </p>
                  )}
                </div>
                <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                  {formatRupiah(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          {/* Ringkasan Nominal */}
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium">{formatRupiah(transaction.subtotal)}</span>
            </div>
            {totalDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Total Diskon / Nego</span>
                <span className="tabular-nums font-medium">- {formatRupiah(totalDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Total Akhir</span>
              <span className="tabular-nums">{formatRupiah(transaction.totalAmount)}</span>
            </div>
            {transaction.paymentMethod === "CASH" && transaction.amountPaid > 0 && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>Bayar Tunai</span>
                  <span className="tabular-nums">{formatRupiah(transaction.amountPaid)}</span>
                </div>
                <div className="flex justify-between text-slate-900 font-semibold">
                  <span>Kembalian</span>
                  <span className="tabular-nums">{formatRupiah(transaction.changeAmount)}</span>
                </div>
              </>
            )}
          </div>

          {transaction.notes && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Catatan:</span> {transaction.notes}
            </div>
          )}

          {/* Panel Kirim WhatsApp */}
          <div className="no-print rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                Kirim Nota Digital ke WhatsApp
              </span>
            </div>
            <input
              type="tel"
              value={waPhone}
              onChange={(e) => setWaPhone(e.target.value)}
              placeholder="Nomor WA pelanggan (mis. 081234567890)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2.5 px-3 transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Kirim ke WhatsApp
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold py-2.5 px-3 transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Teks Disalin
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Salin Nota
                  </>
                )}
              </button>
            </div>
          </div>

          {readOnlyHint && (
            <div className="no-print rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-800 flex items-start gap-2">
              <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                Transaksi terkunci (<strong>Read-Only</strong>). Jika terdapat kesalahan input,
                mohon laporkan ke <strong>Admin</strong> untuk koreksi resmi.
              </span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="no-print px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 px-3.5 py-2 rounded-lg transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Nota
          </button>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 px-5 py-2 rounded-lg transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
