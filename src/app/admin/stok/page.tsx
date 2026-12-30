"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Boxes,
  Plus,
  PackagePlus,
  ClipboardCheck,
  ScrollText,
  Edit3,
  AlertCircle,
  CheckCircle2,
  X,
  Search,
} from "lucide-react";
import {
  MOVEMENT_COLORS,
  MOVEMENT_LABELS,
  STOCK_MOVEMENT_TYPES,
  type StockMovementType,
} from "@/lib/constants";
import { formatDateID, formatDateTimeID, formatRupiah, getStockBadge } from "@/lib/format";

interface AdminProduct {
  id: string;
  sku: string;
  name: string;
  variant: string;
  categoryId: string;
  unit: string;
  sellingPrice: number;
  availableStock: number;
  reservedStock: number;
  totalStock: number;
  isActive: boolean;
  category: { id: string; name: string };
}

interface MovementRow {
  id: string;
  type: string;
  quantityDelta: number;
  reservedDelta: number;
  availableBefore: number;
  availableAfter: number;
  reservedBefore: number;
  reservedAfter: number;
  unitCost?: number | null;
  receivedDate?: string | null;
  notes?: string | null;
  createdAt: string;
  actorLabel: string;
  product: { sku: string; name: string; variant: string; unit: string };
  createdByUser: { role: string };
}

interface OpnameRow {
  id: string;
  opnameNumber: string;
  notes?: string | null;
  createdAt: string;
  actorLabel: string;
  createdByUser: { role: string };
  items: Array<{
    id: string;
    systemStock: number;
    physicalStock: number;
    difference: number;
    reason?: string | null;
    product: { sku: string; name: string; variant: string; unit: string };
  }>;
}

type StockTab = "master" | "restock" | "opname" | "movements";

export default function AdminStockPage() {
  const [tab, setTab] = useState<StockTab>("master");
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [opnames, setOpnames] = useState<OpnameRow[]>([]);
  const [q, setQ] = useState("");
  const [mvType, setMvType] = useState("all");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Modal Product Form
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [prodForm, setProdForm] = useState({
    sku: "",
    name: "",
    variant: "Standar",
    categoryId: "",
    unit: "pcs",
    sellingPrice: "",
    availableStock: "0",
    isActive: true,
  });

  // Form Category quick add
  const [newCatName, setNewCatName] = useState("");

  // Form Restock
  const todayLocalDate = () =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  const [restockProductId, setRestockProductId] = useState("");
  const [restockQty, setRestockQty] = useState("");
  const [restockPurchasePrice, setRestockPurchasePrice] = useState("");
  const [restockReceivedDate, setRestockReceivedDate] = useState(todayLocalDate);
  const [restockNotes, setRestockNotes] = useState("");

  // Form Opname
  const [opnameCounts, setOpnameCounts] = useState<Record<string, string>>({});
  const [opnameReasons, setOpnameReasons] = useState<Record<string, string>>({});
  const [opnameNotes, setOpnameNotes] = useState("");

  const loadProducts = useCallback(async () => {
    const sp = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
    const res = await fetch(`/api/admin/products${sp}`);
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products || []);
      setCategories(data.categories || []);
    }
  }, [q]);

  const loadMovements = useCallback(async () => {
    const sp = mvType !== "all" ? `?type=${mvType}` : "";
    const res = await fetch(`/api/admin/stock/movements${sp}`);
    if (res.ok) {
      const data = await res.json();
      setMovements(data.movements || []);
    }
  }, [mvType]);

  const loadOpnames = useCallback(async () => {
    const res = await fetch("/api/admin/stock/opname");
    if (res.ok) {
      const data = await res.json();
      setOpnames(data.opnames || []);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (tab === "movements") loadMovements();
    if (tab === "opname") loadOpnames();
  }, [tab, loadMovements, loadOpnames]);

  function openCreateProduct() {
    setEditingProduct(null);
    setProdForm({
      sku: "",
      name: "",
      variant: "Standar",
      categoryId: categories[0]?.id || "",
      unit: "pcs",
      sellingPrice: "",
      availableStock: "0",
      isActive: true,
    });
    setShowProductModal(true);
  }

  function openEditProduct(p: AdminProduct) {
    setEditingProduct(p);
    setProdForm({
      sku: p.sku,
      name: p.name,
      variant: p.variant,
      categoryId: p.categoryId,
      unit: p.unit,
      sellingPrice: String(p.sellingPrice),
      availableStock: String(p.availableStock),
      isActive: p.isActive,
    });
    setShowProductModal(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const url = editingProduct
      ? `/api/admin/products/${editingProduct.id}`
      : "/api/admin/products";
    const method = editingProduct ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku: prodForm.sku,
        name: prodForm.name,
        variant: prodForm.variant,
        categoryId: prodForm.categoryId,
        unit: prodForm.unit,
        sellingPrice: Number(prodForm.sellingPrice),
        isActive: prodForm.isActive,
        ...(editingProduct ? {} : { availableStock: Number(prodForm.availableStock) }),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal menyimpan produk." });
      return;
    }
    setFeedback({
      type: "ok",
      text: editingProduct
        ? `Produk "${data.product.name}" berhasil diperbarui.`
        : `Produk baru "${data.product.name}" berhasil ditambahkan.`,
    });
    setShowProductModal(false);
    loadProducts();
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal menambah kategori." });
      return;
    }
    setNewCatName("");
    setFeedback({ type: "ok", text: `Kategori "${data.category.name}" ditambahkan.` });
    loadProducts();
  }

  async function handleRestock(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/stock/restock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: restockProductId,
        quantity: Number(restockQty),
        purchasePrice: Number(restockPurchasePrice),
        receivedDate: restockReceivedDate,
        notes: restockNotes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal mencatat restok." });
      return;
    }
    const qtyNum = Number(restockQty) || 0;
    const costNum = Number(restockPurchasePrice) || 0;
    setFeedback({
      type: "ok",
      text: `Restok berhasil (${formatDateID(restockReceivedDate)})! +${qtyNum} ${data.product.unit} @ ${formatRupiah(costNum)} — stok siap jual kini ${data.product.availableStock} ${data.product.unit}.`,
    });
    setRestockQty("");
    setRestockPurchasePrice("");
    setRestockReceivedDate(todayLocalDate());
    setRestockNotes("");
    loadProducts();
    if (tab === "movements") loadMovements();
  }

  const selectedRestockProduct = products.find((p) => p.id === restockProductId) || null;
  const restockQtyNum = Number(restockQty) || 0;
  const restockUnitCostNum = restockPurchasePrice === "" ? null : Number(restockPurchasePrice);
  const restockTotalCost =
    restockUnitCostNum !== null && restockQtyNum > 0 ? restockUnitCostNum * restockQtyNum : 0;
  const restockMarginEstimate =
    selectedRestockProduct && restockUnitCostNum !== null
      ? selectedRestockProduct.sellingPrice - restockUnitCostNum
      : null;

  async function handleSubmitOpname(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    const itemsToSubmit = products
      .filter((p) => opnameCounts[p.id] !== undefined && opnameCounts[p.id] !== "")
      .map((p) => ({
        productId: p.id,
        physicalStock: Math.max(0, Number.parseInt(opnameCounts[p.id], 10) || 0),
        reason: opnameReasons[p.id] || "",
      }));

    if (itemsToSubmit.length === 0) {
      setFeedback({
        type: "err",
        text: "Isi minimal 1 angka hitung fisik produk sebelum menyimpan Stock Opname.",
      });
      return;
    }

    const res = await fetch("/api/admin/stock/opname", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: opnameNotes, items: itemsToSubmit }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal menyimpan stock opname." });
      return;
    }
    setFeedback({
      type: "ok",
      text: `Stock Opname ${data.opname.opnameNumber} tersimpan & mutasi penyesuaian otomatis tercatat.`,
    });
    setOpnameCounts({});
    setOpnameReasons({});
    setOpnameNotes("");
    loadProducts();
    loadOpnames();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pusat Stok & Stock Opname</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola stok gabungan online + offline, harga jual normal, restok, opname fisik,
            dan jurnal mutasi audit.
          </p>
        </div>
        {tab === "master" && (
          <button
            type="button"
            onClick={openCreateProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs transition cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            Tambah Produk Baru
          </button>
        )}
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

      {/* Tabs */}
      <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200 overflow-x-auto w-fit">
        {[
          { key: "master", label: "Master Produk", icon: Boxes },
          { key: "restock", label: "Stok Masuk / Restok", icon: PackagePlus },
          { key: "opname", label: "Stock Opname", icon: ClipboardCheck },
          { key: "movements", label: "Jurnal Mutasi Stok", icon: ScrollText },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as StockTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                active
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MASTER PRODUK */}
      {tab === "master" && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari SKU, nama produk, atau varian..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-slate-50/50 focus:outline-none focus:border-teal-600 focus:bg-white"
              />
            </div>

            <form onSubmit={handleAddCategory} className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nama kategori baru..."
                className="px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                + Kategori
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Produk & Varian</th>
                    <th className="px-4 py-3 text-right">Harga Jual Normal</th>
                    <th className="px-4 py-3 text-center">Siap Jual</th>
                    <th className="px-4 py-3 text-center">Tertahan</th>
                    <th className="px-4 py-3 text-center">Total</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-center">Ubah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => {
                    const badge = getStockBadge(p.availableStock, p.reservedStock);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                          {p.sku}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{p.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {p.variant} · {p.category.name}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatRupiah(p.sellingPrice)}
                        </td>
                        <td className="px-4 py-3 text-center font-bold text-emerald-800 tabular-nums">
                          {p.availableStock}
                        </td>
                        <td className="px-4 py-3 text-center font-semibold text-amber-700 tabular-nums">
                          {p.reservedStock}
                        </td>
                        <td className="px-4 py-3 text-center font-semibold text-slate-700 tabular-nums">
                          {p.totalStock}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                              p.isActive
                                ? badge.className
                                : "bg-slate-100 text-slate-500 border-slate-300"
                            }`}
                          >
                            {p.isActive ? badge.label : "Nonaktif"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 transition cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RESTOK */}
      {tab === "restock" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-xl shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Catat Stok Masuk / Restok</h2>
            <p className="text-xs text-slate-500">
              Stok siap jual bertambah otomatis, sedangkan harga beli/modal dan tanggal masuk
              barang tercatat rapi di Jurnal Mutasi (<code>RESTOCK</code>).
            </p>
          </div>
          <form onSubmit={handleRestock} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pilih Produk *
              </label>
              <select
                required
                value={restockProductId}
                onChange={(e) => setRestockProductId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="">-- Pilih Produk --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.name} ({p.variant}) [Siap Jual: {p.availableStock}]
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jumlah Masuk *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  placeholder="Mis. 20"
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Masuk Barang *
                </label>
                <input
                  type="date"
                  required
                  value={restockReceivedDate}
                  onChange={(e) => setRestockReceivedDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Harga Beli / Modal per Unit (Rp) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={restockPurchasePrice}
                onChange={(e) => setRestockPurchasePrice(e.target.value)}
                placeholder="Mis. 650000"
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600 tabular-nums"
              />
              {selectedRestockProduct && (
                <div className="mt-2 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Harga Jual Normal saat ini</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(selectedRestockProduct.sellingPrice)}
                    </span>
                  </div>
                  {restockUnitCostNum !== null && (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <span>Selisih Jual − Beli (per unit)</span>
                        <span
                          className={`font-bold tabular-nums ${
                            (restockMarginEstimate ?? 0) < 0
                              ? "text-rose-600"
                              : "text-emerald-700"
                          }`}
                        >
                          {formatRupiah(restockMarginEstimate ?? 0)}
                        </span>
                      </div>
                      {restockQtyNum > 0 && (
                        <div className="flex justify-between pt-1 border-t border-slate-200 text-slate-800 font-bold">
                          <span>Total Nilai Pembelian Restok</span>
                          <span className="tabular-nums text-teal-800">
                            {formatRupiah(restockTotalCost)}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan Supplier / No. SJ
              </label>
              <input
                type="text"
                value={restockNotes}
                onChange={(e) => setRestockNotes(e.target.value)}
                placeholder="Contoh: Restok dari Supplier Jakarta, SJ-0912"
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold transition cursor-pointer"
            >
              Simpan Stok Masuk
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: STOCK OPNAME */}
      {tab === "opname" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitOpname}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
          >
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Form Stock Opname Fisik</h2>
                <p className="text-xs text-slate-500">
                  Masukkan jumlah hitung fisik pada produk yang dicek. Sistem menghitung selisih{" "}
                  <strong>Fisik − Sistem</strong> otomatis.
                </p>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition cursor-pointer self-start"
              >
                Simpan Penyesuaian Opname
              </button>
            </div>

            <div className="p-4 border-b border-slate-100">
              <input
                type="text"
                value={opnameNotes}
                onChange={(e) => setOpnameNotes(e.target.value)}
                placeholder="Catatan sesi opname (mis. Stock Opname Mingguan Gudang Utama)"
                className="w-full max-w-lg px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3 text-center">Stok Sistem (Siap Jual)</th>
                    <th className="px-4 py-3 text-center">Hitung Fisik</th>
                    <th className="px-4 py-3 text-center">Selisih (Fisik − Sistem)</th>
                    <th className="px-4 py-3">Alasan / Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => {
                    const raw = opnameCounts[p.id];
                    const hasVal = raw !== undefined && raw !== "";
                    const phys = hasVal ? Number.parseInt(raw, 10) || 0 : p.availableStock;
                    const diff = hasVal ? phys - p.availableStock : 0;

                    return (
                      <tr key={p.id}>
                        <td className="px-4 py-2.5">
                          <p className="font-bold text-slate-900">
                            {p.name} ({p.variant})
                          </p>
                          <p className="font-mono text-[10px] text-slate-400">{p.sku}</p>
                        </td>
                        <td className="px-4 py-2.5 text-center font-bold tabular-nums text-slate-700">
                          {p.availableStock} {p.unit}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <input
                            type="number"
                            min={0}
                            value={raw ?? ""}
                            onChange={(e) =>
                              setOpnameCounts((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            placeholder={String(p.availableStock)}
                            className="w-24 text-center px-2 py-1.5 rounded-lg border border-slate-300 font-semibold tabular-nums focus:outline-none focus:border-teal-600"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-center font-bold tabular-nums">
                          {!hasVal ? (
                            <span className="text-slate-300">—</span>
                          ) : (
                            <span
                              className={`px-2 py-0.5 rounded-lg ${
                                diff > 0
                                  ? "bg-emerald-50 text-emerald-700"
                                  : diff < 0
                                  ? "bg-rose-50 text-rose-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {diff > 0 ? `+${diff}` : diff}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="text"
                            value={opnameReasons[p.id] ?? ""}
                            onChange={(e) =>
                              setOpnameReasons((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            placeholder="Opsional (rusak/selisih/bonus)"
                            className="w-full min-w-[180px] px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-teal-600"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </form>

          {/* Riwayat Stock Opname */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Riwayat Sesi Stock Opname</h3>
            {opnames.length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada sesi opname yang tercatat.</p>
            ) : (
              <div className="space-y-2.5">
                {opnames.map((op) => (
                  <div
                    key={op.id}
                    className="rounded-xl border border-slate-200 p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900">
                        {op.opnameNumber}
                      </span>
                      <span className="text-slate-500">
                        {formatDateTimeID(op.createdAt)} · {op.actorLabel}
                      </span>
                    </div>
                    {op.notes && <p className="text-slate-600">{op.notes}</p>}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {op.items.map((it) => (
                        <span
                          key={it.id}
                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 tabular-nums"
                        >
                          {it.product.sku}: {it.systemStock} → {it.physicalStock} (
                          {it.difference > 0 ? `+${it.difference}` : it.difference})
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: JURNAL MUTASI STOK */}
      {tab === "movements" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Jurnal Mutasi Stok (Audit)</h2>
              <p className="text-xs text-slate-500">
                Setiap perubahan stok siap jual dan stok tertahan tercatat rapi.
              </p>
            </div>
            <select
              value={mvType}
              onChange={(e) => setMvType(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
            >
              <option value="all">Semua Jenis Mutasi</option>
              {STOCK_MOVEMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {MOVEMENT_LABELS[type]}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Waktu Catat</th>
                  <th className="px-4 py-3">Tgl Masuk</th>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3">Jenis Mutasi</th>
                  <th className="px-4 py-3 text-center">Δ Siap Jual</th>
                  <th className="px-4 py-3 text-center">Δ Tertahan</th>
                  <th className="px-4 py-3 text-center">Saldo Sesudah</th>
                  <th className="px-4 py-3 text-right">Harga Beli / Modal</th>
                  <th className="px-4 py-3">Keterangan</th>
                  <th className="px-4 py-3">Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-10 text-center text-slate-400">
                      Belum ada riwayat mutasi stok yang tercatat.
                    </td>
                  </tr>
                ) : (
                  movements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                        {formatDateTimeID(m.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-700 font-medium">
                        {m.receivedDate ? formatDateID(m.receivedDate) : "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-slate-900">{m.product.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {m.product.sku} · {m.product.variant}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${
                            MOVEMENT_COLORS[m.type as StockMovementType] ||
                            "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {MOVEMENT_LABELS[m.type as StockMovementType] || m.type}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-bold tabular-nums">
                        <span
                          className={
                            m.quantityDelta > 0
                              ? "text-emerald-700"
                              : m.quantityDelta < 0
                              ? "text-rose-700"
                              : "text-slate-400"
                          }
                        >
                          {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-semibold text-amber-700 tabular-nums">
                        {m.reservedDelta > 0 ? `+${m.reservedDelta}` : m.reservedDelta}
                      </td>
                      <td className="px-4 py-2.5 text-center text-slate-600 tabular-nums">
                        {m.availableAfter} / <span className="text-amber-700">{m.reservedAfter}</span>
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">
                        {m.unitCost !== null && m.unitCost !== undefined ? (
                          <div>
                            <p className="font-semibold text-slate-900">
                              {formatRupiah(m.unitCost)}
                              <span className="text-[10px] font-normal text-slate-500">
                                /{m.product.unit}
                              </span>
                            </p>
                            {m.quantityDelta > 0 && (
                              <p className="text-[10px] text-teal-700 font-medium">
                                Total: {formatRupiah(m.unitCost * m.quantityDelta)}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 max-w-xs truncate">
                        {m.notes || "-"}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {m.actorLabel}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT PRODUK */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingProduct ? "Edit Master Produk" : "Tambah Produk Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={prodForm.sku}
                    onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kategori *</label>
                  <select
                    required
                    value={prodForm.categoryId}
                    onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Produk *</label>
                <input
                  type="text"
                  required
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Varian</label>
                  <input
                    type="text"
                    value={prodForm.variant}
                    onChange={(e) => setProdForm({ ...prodForm, variant: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Satuan</label>
                  <input
                    type="text"
                    value={prodForm.unit}
                    onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Harga Jual Normal (Rp) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={prodForm.sellingPrice}
                  onChange={(e) => setProdForm({ ...prodForm, sellingPrice: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 tabular-nums"
                />
              </div>

              {!editingProduct && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Stok Awal Siap Jual
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={prodForm.availableStock}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, availableStock: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>
              )}

              <label className="inline-flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodForm.isActive}
                  onChange={(e) => setProdForm({ ...prodForm, isActive: e.target.checked })}
                  className="rounded accent-teal-700"
                />
                <span className="font-medium text-slate-700">Produk aktif tampil di kasir</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold cursor-pointer"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
