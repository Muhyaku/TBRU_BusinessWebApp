"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Store,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  Boxes,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";

interface LoginFormProps {
  storeName: string;
  warehouseName: string;
}

export function LoginForm({ storeName, warehouseName }: LoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk ke sistem.");
        setLoading(false);
        return;
      }

      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Koneksi ke server terganggu. Silakan coba lagi.");
      setLoading(false);
    }
  }

  function fillDemo(user: string, pass: string) {
    setIdentifier(user);
    setPassword(pass);
    setError("");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-100 via-teal-50/40 to-slate-200/70">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 bg-white rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-200 overflow-hidden">
        {/* Panel Brand Kiri */}
        <div className="md:col-span-5 bg-gradient-to-br from-slate-900 via-teal-950 to-teal-900 text-white p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2.5 bg-white/10 backdrop-blur border border-white/15 px-3 py-1.5 rounded-full text-xs font-medium text-teal-100 mb-8">
              <Boxes className="w-3.5 h-3.5 text-teal-300" />
              Sistem Terpadu Offline & Online
            </div>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
                <Store className="w-6 h-6 text-teal-300" />
              </div>
              <div>
                <h1 className="text-lg font-bold leading-tight">{storeName}</h1>
                <p className="text-xs text-teal-200/80">{warehouseName}</p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed mt-5">
              Satu aplikasi untuk operasional kasir toko fisik (PC Toko), pencatatan
              order marketplace, nota digital WhatsApp, serta kendali penuh stok gudang
              dan laporan laba (PC Gudang).
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 space-y-3">
            <div className="flex items-center gap-2.5 text-xs text-slate-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Pemisahan akses ketat antara Kasir (`STAFF`), Admin (`ADMIN`), dan Developer.</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-200">
              <Boxes className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Stok siap jual & tertahan terhubung otomatis ke jurnal mutasi.</span>
            </div>
          </div>
        </div>

        {/* Panel Form Login Kanan */}
        <div className="md:col-span-7 p-8 md:p-10 flex flex-col justify-center">
          <div className="mb-7">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Masuk ke Sistem
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Masukkan username atau email dan password Anda. Sistem otomatis mengarahkan
              sesuai peran akun.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-sm text-rose-700"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="identifier"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Username atau Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Contoh: kasir atau admin@tbru.id"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600 focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password Anda"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600 focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 active:bg-teal-900 disabled:opacity-60 text-white font-semibold text-sm py-3 px-4 transition shadow-sm cursor-pointer"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Memverifikasi akun...
                </>
              ) : (
                <>
                  Masuk Sekarang
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Akses Cepat Demo Lokal */}
          <div className="mt-7 pt-5 border-t border-slate-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Akun Demo Uji Coba Lokal
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo("kasir", "kasir123")}
                className="text-left p-3 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 transition cursor-pointer"
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs font-bold text-slate-800">PC Toko (Kasir)</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                    STAFF
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-mono">kasir / kasir123</p>
              </button>

              <button
                type="button"
                onClick={() => fillDemo("admin", "admin123")}
                className="text-left p-3 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 transition cursor-pointer"
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs font-bold text-slate-800">PC Gudang (Admin)</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                    ADMIN
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-mono">admin / admin123</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
