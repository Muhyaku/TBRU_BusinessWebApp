"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Boxes,
  FileBarChart2,
  Users,
  UserCog,
  LogOut,
  Menu,
  X,
  Warehouse,
} from "lucide-react";

interface AdminShellProps {
  storeName: string;
  warehouseName: string;
  userName: string;
  children: React.ReactNode;
}

const ADMIN_MENUS = [
  { href: "/admin", label: "Dashboard Ringkasan", icon: LayoutDashboard },
  { href: "/admin/stok", label: "Pusat Stok & Opname", icon: Boxes },
  { href: "/admin/laporan", label: "Laporan & Transaksi", icon: FileBarChart2 },
  { href: "/admin/pelanggan", label: "Pelanggan & Promo", icon: Users },
  { href: "/admin/karyawan", label: "Karyawan, Gaji & Jadwal", icon: UserCog },
];

export function AdminShell({
  storeName,
  warehouseName,
  userName,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-[#f4f6f9]">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar PC Gudang */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-slate-900 text-slate-200 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="h-16 lg:h-0 px-5 lg:p-0 border-b lg:border-none border-white/10 lg:overflow-hidden flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup menu navigasi"
              className="lg:hidden p-1 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              Panel Kendali Admin
            </p>
            {ADMIN_MENUS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-teal-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Akun Admin */}
        <div className="p-3 border-t border-white/10 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-white/5">
            <p className="text-xs font-semibold text-white truncate">Admin</p>
            <p className="text-[10px] text-teal-300 font-medium mt-0.5">
              ADMIN · PC Gudang
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:text-white hover:bg-rose-600/80 border border-white/10 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar dari Sistem
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 lg:h-0 lg:overflow-hidden lg:border-none bg-white/95 backdrop-blur border-b border-slate-200 px-4 lg:p-0 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            {/* <span className="text-xs font-semibold text-slate-500 hidden sm:inline lg:hidden">
              Manajemen Terpadu · Stok Gabungan Toko & Marketplace
            </span> */}
          </div>
          {/* <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
              Akses Penuh Admin
            </span>
          </div> */}
        </header>
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
