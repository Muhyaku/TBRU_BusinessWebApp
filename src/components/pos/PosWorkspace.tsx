"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Store,
  Globe,
  UserPlus,
  Tag,
  Banknote,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Clock,
  ShieldCheck,
} from "lucide-react";
import {
  CHANNELS,
  CHANNEL_LABELS,
  PAYMENT_LABELS,
  type Channel,
  type PaymentMethod,
} from "@/lib/constants";
import { formatRupiah, getStockBadge } from "@/lib/format";
import { ReceiptModal, type ReceiptTransactionData } from "@/components/ReceiptModal";

interface StaffProduct {
  id: string;
  sku: string;
  name: string;
  variant: string;
  unit: string;
  sellingPrice: number;
  availableStock: number;
  reservedStock: number;
  totalStock: number;
  category: { id: string; name: string };
}

interface StaffCategory {
  id: string;
  name: string;
}

interface StaffCustomer {
  id: string;
  name: string;
  phone: string;
  notes?: string | null;
}

interface CartItem {
  product: StaffProduct;
  quantity: number;
  unitFinalPrice: number;
  warrantyNote: string;
}

const WARRANTY_PRESETS = [
  "Tanpa Garansi",
  "Garansi Toko 7 Hari",
  "Garansi Toko 1 Bulan",
  "Garansi Toko 6 Bulan",
  "Garansi Resmi 1 Tahun",
];

export function PosWorkspace({ storeName }: { storeName: string }) {
  const [products, setProducts] = useState<StaffProduct[]>([]);
  const [categories, setCategories] = useState<StaffCategory[]>([]);
  const [customers, setCustomers] = useState<StaffCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");

  // Form transaksi (kolom kanan)
  const [cart, setCart] = useState<CartItem[]>([]);
  const [channel, setChannel] = useState<Channel>("OFFLINE");
  const [orderMode, setOrderMode] = useState<"COMPLETED" | "RESERVED">("COMPLETED");

  // Data pelanggan (Offline)
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);

  // Diskon & pembayaran
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [amountPaid, setAmountPaid] = useState<string>("");
  const [txNotes, setTxNotes] = useState("");

  // Submit & receipt state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [receiptData, setReceiptData] = useState<ReceiptTransactionData | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (categoryId !== "all") params.set("categoryId", categoryId);
      const res = await fetch(`/api/staff/products?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
        setCategories(data.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, categoryId]);

  const fetchCustomers = useCallback(async () => {
    const res = await fetch("/api/staff/customers");
    if (res.ok) {
      const data = await res.json();
      setCustomers(data.customers || []);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const isMarketplace = channel !== "OFFLINE";

  useEffect(() => {
    if (isMarketplace) {
      setPaymentMethod("MARKETPLACE");
    } else if (paymentMethod === "MARKETPLACE") {
      setPaymentMethod("CASH");
      setOrderMode("COMPLETED");
    }
  }, [isMarketplace, paymentMethod]);

  function addToCart(product: StaffProduct) {
    setErrorMsg("");
    if (product.availableStock <= 0) {
      setErrorMsg(`Stok Siap Jual untuk "${product.name} (${product.variant})" sedang habis.`);
      return;
    }

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.product.id === product.id);
      if (idx >= 0) {
        const current = prev[idx];
        if (current.quantity >= product.availableStock) {
          setErrorMsg(
            `Maksimal pembelian sesuai Stok Siap Jual (${product.availableStock} ${product.unit}).`
          );
          return prev;
        }
        const copy = [...prev];
        copy[idx] = { ...current, quantity: current.quantity + 1 };
        return copy;
      }
      return [
        ...prev,
        { product, quantity: 1, unitFinalPrice: product.sellingPrice, warrantyNote: "" },
      ];
    });
  }

  function updateQty(productId: string, nextQty: number) {
    setErrorMsg("");
    setCart((prev) => {
      if (nextQty <= 0) return prev.filter((c) => c.product.id !== productId);
      return prev.map((c) => {
        if (c.product.id !== productId) return c;
        const clamped = Math.min(nextQty, c.product.availableStock);
        if (nextQty > c.product.availableStock) {
          setErrorMsg(`Stok Siap Jual tersisa ${c.product.availableStock} ${c.product.unit}.`);
        }
        return { ...c, quantity: clamped };
      });
    });
  }

  function updateDealPrice(productId: string, price: number) {
    const safePrice = Number.isFinite(price) && price >= 0 ? Math.round(price) : 0;
    setCart((prev) =>
      prev.map((c) => (c.product.id === productId ? { ...c, unitFinalPrice: safePrice } : c))
    );
  }

  function updateWarrantyNote(productId: string, warrantyNote: string) {
    setCart((prev) =>
      prev.map((c) => (c.product.id === productId ? { ...c, warrantyNote } : c))
    );
  }

  function removeItem(productId: string) {
    setCart((prev) => prev.filter((c) => c.product.id !== productId));
  }

  function resetForm() {
    setCart([]);
    setSelectedCustomerId("");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerNotes("");
    setCustomerSearch("");
    setDiscountAmount(0);
    setAmountPaid("");
    setTxNotes("");
    setOrderMode("COMPLETED");
    setErrorMsg("");
  }

  function selectCustomer(c: StaffCustomer) {
    setSelectedCustomerId(c.id);
    setCustomerName(c.name);
    setCustomerPhone(c.phone);
    setCustomerNotes(c.notes || "");
    setShowCustomerPicker(false);
    setCustomerSearch("");
  }

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers.slice(0, 8);
    return customers
      .filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q))
      .slice(0, 8);
  }, [customers, customerSearch]);

  const subtotal = useMemo(
    () => cart.reduce((s, c) => s + c.unitFinalPrice * c.quantity, 0),
    [cart]
  );

  const itemDiscountTotal = useMemo(
    () =>
      cart.reduce(
        (s, c) => s + Math.max(0, (c.product.sellingPrice - c.unitFinalPrice) * c.quantity),
        0
      ),
    [cart]
  );

  const safeTxDiscount = Math.min(Math.max(0, discountAmount), subtotal);
  const totalAmount = Math.max(0, subtotal - safeTxDiscount);
  const numericPaid = amountPaid === "" ? totalAmount : Number(amountPaid) || 0;
  const changeAmount =
    !isMarketplace && paymentMethod === "CASH" ? numericPaid - totalAmount : 0;

  async function handleSubmitTransaction(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (cart.length === 0) {
      setErrorMsg("Keranjang masih kosong. Pilih minimal 1 produk dari katalog.");
      return;
    }
    if (!isMarketplace && paymentMethod === "CASH" && numericPaid < totalAmount) {
      setErrorMsg("Nominal uang tunai yang diterima kurang dari total akhir.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/staff/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          customerId: !isMarketplace && selectedCustomerId ? selectedCustomerId : null,
          customerName: customerName.trim() || null,
          customerPhone: customerPhone.trim() || null,
          customerNotes: customerNotes.trim() || null,
          paymentMethod: isMarketplace ? "MARKETPLACE" : paymentMethod,
          orderMode: isMarketplace ? orderMode : "COMPLETED",
          discountAmount: safeTxDiscount,
          amountPaid: !isMarketplace && paymentMethod === "CASH" ? numericPaid : totalAmount,
          notes: txNotes.trim() || null,
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
            unitFinalPrice: c.unitFinalPrice,
            warrantyNote: c.warrantyNote.trim() || null,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal menyimpan transaksi.");
        return;
      }

      setReceiptData(data.transaction);
      resetForm();
      fetchProducts();
      fetchCustomers();
    } catch {
      setErrorMsg("Koneksi ke server gagal. Periksa jaringan lalu coba kembali.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* ==================== KOLOM KIRI: KATALOG & PENCARIAN ==================== */}
      <section className="lg:col-span-7 xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col overflow-hidden lg:h-[calc(100vh-108px)]">
        <div className="p-4 border-b border-slate-200 space-y-3 bg-white">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-base font-bold text-slate-900">Katalog Produk Siap Jual</h1>
              <p className="text-xs text-slate-500">
                Stok terpadu toko offline & marketplace. Utamakan angka{" "}
                <strong className="text-emerald-700">Siap Jual</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchProducts}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Segarkan
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama produk, SKU, atau varian..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 focus:bg-white transition"
            />
          </div>

          {/* Filter Kategori */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setCategoryId("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
                categoryId === "all"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Semua Kategori
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
                  categoryId === cat.id
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Grid Produk */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="h-32 rounded-xl border border-slate-200 bg-slate-100/70 animate-pulse"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="h-60 flex flex-col items-center justify-center text-center text-slate-400">
              <ShoppingBag className="w-10 h-10 mb-2 opacity-50" />
              <p className="text-sm font-semibold text-slate-600">Produk tidak ditemukan</p>
              <p className="text-xs mt-0.5">Coba kata kunci atau kategori lain.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {products.map((product) => {
                const badge = getStockBadge(
                  product.availableStock,
                  product.reservedStock
                );
                const inCart = cart.find((c) => c.product.id === product.id);
                const disabled = product.availableStock <= 0;

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => addToCart(product)}
                    className={`group text-left p-3.5 rounded-xl border transition flex flex-col justify-between gap-3 ${
                      disabled
                        ? "border-slate-200 bg-slate-50 opacity-65 cursor-not-allowed"
                        : inCart
                        ? "border-teal-600 bg-teal-50/40 ring-1 ring-teal-600/20 cursor-pointer"
                        : "border-slate-200 bg-white hover:border-teal-500 hover:shadow-sm cursor-pointer"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-mono font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                          {product.sku}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-teal-800">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {product.variant} · {product.category.name}
                      </p>
                    </div>

                    <div className="flex items-end justify-between gap-2 pt-2 border-t border-slate-100">
                      <div>
                        <p className="text-sm font-extrabold text-teal-800 tabular-nums">
                          {formatRupiah(product.sellingPrice)}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] font-semibold text-slate-700 tabular-nums">
                            Siap Jual:{" "}
                            <span
                              className={
                                product.availableStock <= 0
                                  ? "text-rose-600"
                                  : "text-emerald-700"
                              }
                            >
                              {product.availableStock}
                            </span>{" "}
                            {product.unit}
                          </span>
                          {product.reservedStock > 0 && (
                            <span className="text-[10px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded tabular-nums">
                              Tertahan: {product.reservedStock}
                            </span>
                          )}
                        </div>
                      </div>

                      {inCart ? (
                        <span className="w-7 h-7 rounded-lg bg-teal-700 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {inCart.quantity}
                        </span>
                      ) : (
                        <span className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-teal-700 group-hover:text-white text-slate-600 flex items-center justify-center shrink-0 transition">
                          <Plus className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ==================== KOLOM KANAN: FORM TRANSAKSI & NOTA ==================== */}
      <section className="lg:col-span-5 xl:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col overflow-hidden lg:h-[calc(100vh-108px)]">
        <form onSubmit={handleSubmitTransaction} className="flex flex-col h-full">
          {/* Header Kanal */}
          <div className="p-4 border-b border-slate-200 space-y-3 bg-slate-50/60">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Transaksi Baru</h2>
              <span className="text-xs font-semibold text-teal-700 tabular-nums">
                {cart.reduce((s, c) => s + c.quantity, 0)} item
              </span>
            </div>

            {/* Pilihan Kanal */}
            <div className="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setChannel("OFFLINE")}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  !isMarketplace
                    ? "bg-white text-teal-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                Offline Toko
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isMarketplace) setChannel("SHOPEE");
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  isMarketplace
                    ? "bg-white text-indigo-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                Marketplace
              </button>
            </div>

            {/* Detail Kanal */}
            {!isMarketplace ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Data Pelanggan (Nota Digital WA)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCustomerPicker((p) => !p)}
                    className="text-[11px] font-semibold text-teal-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    {showCustomerPicker ? "Tutup Pencarian" : "Pilih Pelanggan"}
                  </button>
                </div>

                {showCustomerPicker && (
                  <div className="rounded-xl border border-teal-200 bg-white p-2 space-y-1.5 shadow-xs">
                    <input
                      type="text"
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder="Cari nama / nomor WA pelanggan..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-teal-600"
                    />
                    <div className="max-h-32 overflow-y-auto divide-y divide-slate-100">
                      {filteredCustomers.length === 0 ? (
                        <p className="text-[11px] text-slate-400 p-2 text-center">
                          Tidak ditemukan. Isi manual di bawah.
                        </p>
                      ) : (
                        filteredCustomers.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => selectCustomer(c)}
                            className="w-full text-left px-2.5 py-1.5 hover:bg-teal-50 rounded flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className="font-semibold text-slate-800">{c.name}</span>
                            <span className="text-slate-500 font-mono text-[11px]">
                              {c.phone}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setSelectedCustomerId("");
                      setCustomerName(e.target.value);
                    }}
                    placeholder="Nama pelanggan"
                    className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => {
                      setSelectedCustomerId("");
                      setCustomerPhone(e.target.value);
                    }}
                    placeholder="No. WA (08...)"
                    className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as Channel)}
                    className="w-full px-2.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
                  >
                    {CHANNELS.filter((c) => c !== "OFFLINE").map((ch) => (
                      <option key={ch} value={ch}>
                        {CHANNEL_LABELS[ch]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOrderMode("COMPLETED")}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                      orderMode === "COMPLETED"
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    Langsung Selesai
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderMode("RESERVED")}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                      orderMode === "RESERVED"
                        ? "bg-amber-50 border-amber-300 text-amber-800"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    Tahan Stok (Aktif)
                  </button>
                </div>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama pembeli online (opsional)"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
                />
              </div>
            )}
          </div>

          {/* Daftar Keranjang */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[160px]">
            {cart.length === 0 ? (
              <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-center text-slate-400">
                <ShoppingBag className="w-8 h-8 mb-1.5 opacity-40" />
                <p className="text-xs font-medium text-slate-500">Keranjang belum terisi</p>
                <p className="text-[11px] mt-0.5">Klik produk di sebelah kiri untuk menambahkan.</p>
              </div>
            ) : (
              cart.map((item) => {
                const isNego = item.unitFinalPrice < item.product.sellingPrice;
                return (
                  <div
                    key={item.product.id}
                    className="rounded-xl border border-slate-200 p-2.5 bg-white space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 leading-snug truncate">
                          {item.product.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {item.product.variant} · Normal{" "}
                          <span className="tabular-nums">
                            {formatRupiah(item.product.sellingPrice)}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.product.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {/* Stepper Qty */}
                      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, item.quantity - 1)}
                          className="p-1.5 hover:bg-slate-200/70 rounded-l-lg text-slate-700 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={item.product.availableStock}
                          value={item.quantity}
                          onChange={(e) =>
                            updateQty(item.product.id, Number.parseInt(e.target.value, 10) || 1)
                          }
                          className="w-10 text-center text-xs font-bold bg-transparent focus:outline-none tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, item.quantity + 1)}
                          className="p-1.5 hover:bg-slate-200/70 rounded-r-lg text-slate-700 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Harga Deal / Nego per Item */}
                      <div className="flex items-center gap-1">
                        <Tag className="w-3 h-3 text-slate-400" />
                        <input
                          type="number"
                          min={0}
                          value={item.unitFinalPrice}
                          onChange={(e) =>
                            updateDealPrice(item.product.id, Number(e.target.value))
                          }
                          title="Harga deal satuan (bisa diubah untuk nego)"
                          className={`w-24 text-right px-2 py-1 text-xs font-semibold rounded-lg border tabular-nums focus:outline-none ${
                            isNego
                              ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                              : "border-slate-200 bg-slate-50 text-slate-800 focus:border-teal-600"
                          }`}
                        />
                      </div>
                    </div>

                    {/* Input Garansi Fleksibel per Item */}
                    <div className="space-y-1.5 pt-1 border-t border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                        <input
                          type="text"
                          value={item.warrantyNote}
                          onChange={(e) => updateWarrantyNote(item.product.id, e.target.value)}
                          placeholder="Ket. garansi (mis. Resmi 1 Tahun / Toko 7 Hari)"
                          list={`warranty-presets-${item.product.id}`}
                          maxLength={160}
                          className="w-full px-2 py-1 text-[11px] rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-teal-600"
                        />
                        <datalist id={`warranty-presets-${item.product.id}`}>
                          {WARRANTY_PRESETS.map((preset) => (
                            <option key={preset} value={preset} />
                          ))}
                        </datalist>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {WARRANTY_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => updateWarrantyNote(item.product.id, preset)}
                            className={`text-[10px] px-1.5 py-0.5 rounded border transition cursor-pointer ${
                              item.warrantyNote === preset
                                ? "bg-teal-50 border-teal-300 text-teal-800 font-semibold"
                                : "bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700"
                            }`}
                          >
                            {preset.replace("Garansi ", "")}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                      <span className={isNego ? "text-emerald-700 font-medium" : "text-slate-400"}>
                        {isNego
                          ? `Nego hemat ${formatRupiah(
                              (item.product.sellingPrice - item.unitFinalPrice) * item.quantity
                            )}`
                          : "Harga normal"}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {formatRupiah(item.unitFinalPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Ringkasan & Pembayaran */}
          <div className="p-4 border-t border-slate-200 bg-slate-50/80 space-y-3">
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold tabular-nums">{formatRupiah(subtotal)}</span>
              </div>
              {itemDiscountTotal > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Hemat dari Nego Item</span>
                  <span className="tabular-nums">- {formatRupiah(itemDiscountTotal)}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Diskon / Nego Tambahan</span>
                <input
                  type="number"
                  min={0}
                  max={subtotal}
                  value={discountAmount || ""}
                  onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="w-28 text-right px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-300 bg-white tabular-nums focus:outline-none focus:border-teal-600"
                />
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Akhir</span>
                <span className="text-teal-800 tabular-nums">{formatRupiah(totalAmount)}</span>
              </div>
            </div>

            {!isMarketplace && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  {(["CASH", "QRIS", "TRANSFER"] as PaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        paymentMethod === m
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {m === "CASH" ? "Cash" : PAYMENT_LABELS[m]}
                    </button>
                  ))}
                </div>

                {paymentMethod === "CASH" && (
                  <div className="rounded-xl bg-white border border-slate-200 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                        <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                        Uang Diterima
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(e.target.value)}
                        placeholder={String(totalAmount)}
                        className="w-32 text-right px-2 py-1 text-xs font-bold rounded-lg border border-slate-300 tabular-nums focus:outline-none focus:border-teal-600"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setAmountPaid(String(totalAmount))}
                          className="text-[10px] font-semibold px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        >
                          Uang Pas
                        </button>
                        <button
                          type="button"
                          onClick={() => setAmountPaid("50000")}
                          className="text-[10px] font-semibold px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        >
                          50rb
                        </button>
                        <button
                          type="button"
                          onClick={() => setAmountPaid("100000")}
                          className="text-[10px] font-semibold px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        >
                          100rb
                        </button>
                      </div>
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          changeAmount < 0 ? "text-rose-600" : "text-emerald-700"
                        }`}
                      >
                        Kembali: {formatRupiah(changeAmount)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            <input
              type="text"
              value={txNotes}
              onChange={(e) => setTxNotes(e.target.value)}
              placeholder="Catatan transaksi singkat (opsional)"
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-teal-600"
            />

            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 active:bg-teal-900 disabled:opacity-50 text-white font-bold text-sm py-3 transition shadow-sm cursor-pointer"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Menyimpan & memotong stok...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  {isMarketplace && orderMode === "RESERVED"
                    ? "Simpan & Tahan Stok Order"
                    : "Simpan Transaksi & Buat Nota"}
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {receiptData && (
        <ReceiptModal
          transaction={receiptData}
          storeName={storeName}
          isNewSuccess
          onClose={() => setReceiptData(null)}
        />
      )}
    </div>
  );
}
