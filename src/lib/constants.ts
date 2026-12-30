export const ROLES = ["STAFF", "ADMIN", "DEVELOPER"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  STAFF: "Staff Toko",
  ADMIN: "Admin",
  DEVELOPER: "Developer",
};

export const CHANNELS = [
  "OFFLINE",
  "SHOPEE",
  "TOKOPEDIA",
  "TIKTOK_SHOP",
  "ONLINE_OTHER",
] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_LABELS: Record<Channel, string> = {
  OFFLINE: "Offline Toko",
  SHOPEE: "Shopee",
  TOKOPEDIA: "Tokopedia",
  TIKTOK_SHOP: "TikTok Shop",
  ONLINE_OTHER: "Online Lainnya",
};

export const CHANNEL_COLORS: Record<Channel, string> = {
  OFFLINE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SHOPEE: "bg-orange-50 text-orange-700 border-orange-200",
  TOKOPEDIA: "bg-green-50 text-green-700 border-green-200",
  TIKTOK_SHOP: "bg-slate-100 text-slate-800 border-slate-300",
  ONLINE_OTHER: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

export const PAYMENT_METHODS = ["CASH", "TRANSFER", "QRIS", "MARKETPLACE"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH: "Tunai (Cash)",
  TRANSFER: "Transfer Bank",
  QRIS: "QRIS",
  MARKETPLACE: "Marketplace",
};

export const TRANSACTION_STATUSES = [
  "COMPLETED",
  "RESERVED",
  "CANCELLED",
  "RETURNED",
] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const STATUS_LABELS: Record<TransactionStatus, string> = {
  COMPLETED: "Selesai",
  RESERVED: "Tertahan (Online)",
  CANCELLED: "Dibatalkan",
  RETURNED: "Retur",
};

export const STATUS_COLORS: Record<TransactionStatus, string> = {
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RESERVED: "bg-amber-50 text-amber-700 border-amber-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
  RETURNED: "bg-purple-50 text-purple-700 border-purple-200",
};

export const STOCK_MOVEMENT_TYPES = [
  "SALE_OFFLINE",
  "SALE_ONLINE",
  "RESERVE_ONLINE",
  "RELEASE_ONLINE",
  "RESTOCK",
  "RETURN",
  "OPNAME_ADJUSTMENT",
  "CANCEL_SALE",
] as const;
export type StockMovementType = (typeof STOCK_MOVEMENT_TYPES)[number];

export const MOVEMENT_LABELS: Record<StockMovementType, string> = {
  SALE_OFFLINE: "Penjualan Offline",
  SALE_ONLINE: "Penjualan Online",
  RESERVE_ONLINE: "Alokasi / Tahan Online",
  RELEASE_ONLINE: "Selesaikan Order Tertahan",
  RESTOCK: "Stok Masuk / Restok",
  RETURN: "Retur Barang",
  OPNAME_ADJUSTMENT: "Penyesuaian Opname",
  CANCEL_SALE: "Batal Transaksi",
};

export const MOVEMENT_COLORS: Record<StockMovementType, string> = {
  SALE_OFFLINE: "bg-sky-50 text-sky-700 border-sky-200",
  SALE_ONLINE: "bg-indigo-50 text-indigo-700 border-indigo-200",
  RESERVE_ONLINE: "bg-amber-50 text-amber-700 border-amber-200",
  RELEASE_ONLINE: "bg-teal-50 text-teal-700 border-teal-200",
  RESTOCK: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RETURN: "bg-purple-50 text-purple-700 border-purple-200",
  OPNAME_ADJUSTMENT: "bg-slate-100 text-slate-700 border-slate-300",
  CANCEL_SALE: "bg-rose-50 text-rose-700 border-rose-200",
};

export const SHIFTS = ["PAGI", "SIANG", "FULL", "LIBUR", "IZIN", "SAKIT"] as const;
export type ShiftType = (typeof SHIFTS)[number];

export const SHIFT_LABELS: Record<ShiftType, string> = {
  PAGI: "Shift Pagi",
  SIANG: "Shift Siang",
  FULL: "Full Day",
  LIBUR: "Libur",
  IZIN: "Izin",
  SAKIT: "Sakit",
};

export const SHIFT_COLORS: Record<ShiftType, string> = {
  PAGI: "bg-sky-50 text-sky-700 border-sky-200",
  SIANG: "bg-amber-50 text-amber-700 border-amber-200",
  FULL: "bg-emerald-50 text-emerald-700 border-emerald-200",
  LIBUR: "bg-slate-100 text-slate-600 border-slate-200",
  IZIN: "bg-indigo-50 text-indigo-700 border-indigo-200",
  SAKIT: "bg-rose-50 text-rose-700 border-rose-200",
};
