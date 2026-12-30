"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, RefreshCw, PackageCheck, AlertTriangle, PackageX } from "lucide-react";
import { formatRupiah, getStockBadge } from "@/lib/format";

interface StaffStockRow {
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

export default function StaffStockPage() {
  const [products, setProducts] = useState<StaffStockRow[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (categoryId !== "all") sp.set("categoryId", categoryId);
      if (stockFilter !== "all") sp.set("stockFilter", stockFilter);
      const res = await fetch(`/api/staff/products?${sp.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
        setCategories(data.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }, [q, categoryId, stockFilter]);

  useEffect(() => {
    const t = setTimeout(loadData, 180);
    return () => clearTimeout(t);
  }, [loadData]);

  const countAvailable = products.filter((p) => p.availableStock > 0).length;
  const countReserved = products.filter((p) => p.reservedStock > 0).length;
  const countEmpty = products.filter((p) => p.availableStock <= 0).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Cek Stok Terpadu</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pantau stok real-time gabungan toko offline & marketplace. Pastikan menjual hanya{" "}
            <strong className="text-emerald-700">Stok Siap Jual</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 px-3.5 py-2 rounded-xl transition cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Muat Ulang Stok
        </button>
      </div>

      {/* Ringkasan Cepat */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Produk Stok Aman</p>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums">{countAvailable}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Produk Ada Stok Tertahan</p>
            <p className="text-xl font-extrabold text-amber-700 tabular-nums">{countReserved}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
            <PackageX className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Produk Stok Habis</p>
            <p className="text-xl font-extrabold text-rose-700 tabular-nums">{countEmpty}</p>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari berdasarkan SKU, nama produk, atau varian..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-300 bg-slate-50/50 focus:outline-none focus:border-teal-600 focus:bg-white"
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
        >
          <option value="all">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-teal-600"
        >
          <option value="all">Semua Status Stok</option>
          <option value="available">Siap Jual (&gt; 0)</option>
          <option value="reserved">Ada Stok Tertahan</option>
          <option value="empty">Stok Habis (0)</option>
        </select>
      </div>

      {/* Tabel */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Nama Produk & Varian</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-right">Harga Jual</th>
                <th className="px-4 py-3 text-center">Siap Jual</th>
                <th className="px-4 py-3 text-center">Tertahan</th>
                <th className="px-4 py-3 text-center">Total</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    Memuat data stok...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    Tidak ada produk yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const badge = getStockBadge(p.availableStock, p.reservedStock);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-600">
                        {p.sku}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">Varian: {p.variant}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{p.category.name}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(p.sellingPrice)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center justify-center min-w-10 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 font-bold text-xs tabular-nums">
                          {p.availableStock} {p.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center justify-center min-w-8 px-2 py-0.5 rounded-lg text-xs font-semibold tabular-nums ${
                            p.reservedStock > 0
                              ? "bg-amber-50 text-amber-800"
                              : "text-slate-400"
                          }`}
                        >
                          {p.reservedStock}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-xs font-semibold text-slate-600 tabular-nums">
                        {p.totalStock}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
