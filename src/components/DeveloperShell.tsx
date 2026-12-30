"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Code2, LogOut, ShieldCheck } from "lucide-react";

interface DeveloperShellProps {
  storeName: string;
  children: React.ReactNode;
}

export function DeveloperShell({ storeName, children }: DeveloperShellProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f9]">
      <header className="sticky top-0 z-30 h-16 bg-slate-950 text-white border-b border-white/10 px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-400/40 flex items-center justify-center shrink-0">
            <Code2 className="w-5 h-5 text-violet-300" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight truncate">
              Konsol Developer — Pengaturan & Akun
            </p>
            <p className="text-[11px] text-slate-400 truncate">{storeName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-200 border border-violet-400/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            Akses Khusus Developer
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-200 hover:text-white hover:bg-rose-600/80 px-3 py-2 rounded-xl border border-white/15 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 lg:p-6">
        {children}
      </main>
    </div>
  );
}
