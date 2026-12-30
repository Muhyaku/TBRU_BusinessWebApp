"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShoppingCart,
  PackageSearch,
  History,
  Users,
  LogOut,
  Store,
  CalendarDays,
} from "lucide-react";

interface StaffShellProps {
  storeName: string;
  todayLabel: string;
  children: React.ReactNode;
}

/**
 * Workspace Karyawan (PC Toko):
 * Navigasi WAJIB dibatasi HANYA pada 4 menu berikut (tanpa jadwal, profil karyawan,
 * laporan lintas hari, gaji, atau pengaturan sistem).
 */
const STAFF_MENUS = [
  { href: "/pos", label: "Kasir & Order", icon: ShoppingCart },
  { href: "/pos/stok", label: "Cek Stok", icon: PackageSearch },
  { href: "/pos/riwayat", label: "Riwayat Hari Ini", icon: History },
  { href: "/pos/pelanggan", label: "Data Pelanggan", icon: Users },
];

export function StaffShell({ storeName, todayLabel, children }: StaffShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f9]">
      {/* Top Navigation Bar Khusus PC Toko */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-[1600px] mx-auto px-4 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shadow-xs">
              <Store className="w-5 h-5" />
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-slate-900 leading-tight">{storeName}</p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <CalendarDays className="w-3 h-3" />
                {todayLabel}
              </p>
            </div>
          </div>

          {/* 4 Menu Terkunci */}
          <nav className="flex items-center gap-1 overflow-x-auto py-1" aria-label="Menu Kasir">
            {STAFF_MENUS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/pos"
                  ? pathname === "/pos"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                    active
                      ? "bg-teal-700 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Logout */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-xl border border-slate-200 transition cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Keluar</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1600px] w-full mx-auto p-3.5 sm:p-4 lg:p-5">
        {children}
      </main>
    </div>
  );
}
