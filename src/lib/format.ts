import {
  CHANNEL_LABELS,
  PAYMENT_LABELS,
  STATUS_LABELS,
  type Channel,
  type PaymentMethod,
  type TransactionStatus,
} from "./constants";

export const DEFAULT_TIMEZONE = process.env.APP_TIMEZONE || "Asia/Jakarta";

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}Rp ${Math.abs(safe).toLocaleString("id-ID")}`;
}

export function getBusinessDate(date: Date = new Date(), timeZone: string = DEFAULT_TIMEZONE): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date); // YYYY-MM-DD
}

export function getTodayBusinessDate(timeZone: string = DEFAULT_TIMEZONE): string {
  return getBusinessDate(new Date(), timeZone);
}

export function getOffsetBusinessDate(offsetDays: number, timeZone: string = DEFAULT_TIMEZONE): string {
  const now = new Date();
  const shifted = new Date(now.getTime() + offsetDays * 24 * 60 * 60 * 1000);
  return getBusinessDate(shifted, timeZone);
}

export function getCurrentMonth(timeZone: string = DEFAULT_TIMEZONE): string {
  return getTodayBusinessDate(timeZone).slice(0, 7); // YYYY-MM
}

export function formatDateTimeID(
  dateInput: Date | string,
  timeZone: string = DEFAULT_TIMEZONE
): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function formatDateID(dateStr: string): string {
  // Expects YYYY-MM-DD
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function formatShortDateID(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
  }).format(d);
}

/**
 * Normalisasi nomor telepon Indonesia ke format digit 628...
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const normalized = normalizePhone(phone);
  const encoded = encodeURIComponent(message);
  if (!normalized) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${normalized}?text=${encoded}`;
}

export interface ReceiptTemplateInput {
  template: string;
  storeName: string;
  receiptFooter: string;
  invoiceNumber: string;
  createdAt: Date | string;
  timezone: string;
  channel: Channel;
  customerName?: string | null;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  items: Array<{
    productNameSnapshot: string;
    variantSnapshot: string;
    quantity: number;
    unitNormalPrice: number;
    unitFinalPrice: number;
    lineTotal: number;
    warrantyNote?: string | null;
  }>;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  amountPaid: number;
  changeAmount: number;
}

export function renderReceiptMessage(input: ReceiptTemplateInput): string {
  const itemDiscountTotal = input.items.reduce(
    (sum, item) => sum + Math.max(0, (item.unitNormalPrice - item.unitFinalPrice) * item.quantity),
    0
  );
  const combinedDiscount = itemDiscountTotal + input.discountAmount;

  const itemLines = input.items
    .map((item, idx) => {
      const variant = item.variantSnapshot && item.variantSnapshot !== "Standar" ? ` (${item.variantSnapshot})` : "";
      const negoNote =
        item.unitFinalPrice < item.unitNormalPrice
          ? ` ~${formatRupiah(item.unitNormalPrice)}~`
          : "";
      const warrantyLine = item.warrantyNote?.trim()
        ? `\n   Garansi: ${item.warrantyNote.trim()}`
        : "";
      return `${idx + 1}. ${item.productNameSnapshot}${variant}\n   ${item.quantity} x ${formatRupiah(item.unitFinalPrice)}${negoNote} = *${formatRupiah(item.lineTotal)}*${warrantyLine}`;
    })
    .join("\n");

  const channelLabel = CHANNEL_LABELS[input.channel];

  const paymentInfoLines: string[] = [];
  if (input.paymentMethod === "CASH" && input.amountPaid > 0) {
    paymentInfoLines.push(`Bayar Tunai: ${formatRupiah(input.amountPaid)}`);
    paymentInfoLines.push(`Kembalian: ${formatRupiah(input.changeAmount)}`);
  }

  return input.template
    .replaceAll("{{nama_pelanggan}}", input.customerName?.trim() || "Kak")
    .replaceAll("{{nama_toko}}", input.storeName)
    .replaceAll("{{no_nota}}", input.invoiceNumber)
    .replaceAll("{{tanggal}}", formatDateTimeID(input.createdAt, input.timezone))
    .replaceAll("{{kanal}}", channelLabel)
    .replaceAll("{{metode_bayar}}", PAYMENT_LABELS[input.paymentMethod] || input.paymentMethod)
    .replaceAll("{{status}}", STATUS_LABELS[input.status] || input.status)
    .replaceAll("{{daftar_item}}", itemLines)
    .replaceAll("{{subtotal}}", formatRupiah(input.subtotal))
    .replaceAll("{{diskon}}", combinedDiscount > 0 ? `- ${formatRupiah(combinedDiscount)}` : formatRupiah(0))
    .replaceAll("{{total}}", formatRupiah(input.totalAmount))
    .replaceAll("{{info_bayar}}", paymentInfoLines.join("\n"))
    .replaceAll("{{footer}}", input.receiptFooter)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function renderPromoMessage(
  template: string,
  storeName: string,
  customerName: string
): string {
  return template
    .replaceAll("{{nama_pelanggan}}", customerName || "Pelanggan")
    .replaceAll("{{nama_toko}}", storeName);
}

/**
 * Mencegah CSV Formula Injection saat file dibuka di Excel/Google Sheets.
 */
export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (safe.includes(",") || safe.includes('"') || safe.includes("\n") || safe.includes("\r")) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

export function getStockBadge(availableStock: number, reservedStock: number) {
  if (availableStock <= 0 && reservedStock > 0) {
    return { label: "Tertahan Semua", className: "bg-amber-50 text-amber-700 border-amber-200" };
  }
  if (availableStock <= 0) {
    return { label: "Habis", className: "bg-rose-50 text-rose-700 border-rose-200" };
  }
  return { label: "Tersedia", className: "bg-emerald-50 text-emerald-700 border-emerald-200" };
}
