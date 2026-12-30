"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Store,
  ShieldCheck,
  Plus,
  CheckCircle2,
  AlertCircle,
  X,
  KeyRound,
} from "lucide-react";
import { formatDateTimeID } from "@/lib/format";
import type { Role } from "@/lib/constants";

interface UserRow {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  lastLoginAt?: string | null;
}

export default function DeveloperSettingsPage() {
  const [settings, setSettings] = useState({
    storeName: "",
    warehouseName: "",
    address: "",
    phone: "",
    timezone: "Asia/Jakarta",
    receiptFooter: "",
    waReceiptTemplate: "",
    waPromoTemplate: "",
  });
  const [users, setUsers] = useState<UserRow[]>([]);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [newUser, setNewUser] = useState({
    username: "",
    email: "",
    fullName: "",
    role: "STAFF" as Role,
    password: "",
  });
  const [resetTarget, setResetTarget] = useState<{ user: UserRow; password: string } | null>(null);

  const loadAll = useCallback(async () => {
    const [sRes, uRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/admin/users"),
    ]);
    if (sRes.ok) {
      const sd = await sRes.json();
      setSettings(sd.settings);
    }
    if (uRes.ok) {
      const ud = await uRes.json();
      setUsers(ud.users || []);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal menyimpan pengaturan." });
      return;
    }
    setFeedback({ type: "ok", text: "Profil toko & template WhatsApp berhasil diperbarui." });
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal menambahkan akun." });
      return;
    }
    setNewUser({ username: "", email: "", fullName: "", role: "STAFF", password: "" });
    setFeedback({ type: "ok", text: `Akun "${data.user.username}" berhasil dibuat.` });
    loadAll();
  }

  async function toggleUserActive(u: UserRow) {
    setFeedback(null);
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal memperbarui status akun." });
      return;
    }
    setFeedback({
      type: "ok",
      text: `Akun "${u.username}" kini ${!u.isActive ? "Aktif" : "Nonaktif"}.`,
    });
    loadAll();
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    const res = await fetch(`/api/admin/users/${resetTarget.user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: resetTarget.password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal mereset password." });
      return;
    }
    setFeedback({
      type: "ok",
      text: `Password untuk "${resetTarget.user.username}" diperbarui & sesi lama dicabut.`,
    });
    setResetTarget(null);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pengaturan Sistem & Akun</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Area terkunci khusus <strong>Developer</strong> — mengelola identitas usaha, nomor
          WhatsApp bisnis, alamat, template nota/promo, dan akun login (`STAFF`, `ADMIN`,
          `DEVELOPER`).
        </p>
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
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Profil Toko & Template WA */}
        <section className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Store className="w-4 h-4 text-violet-700" />
            Profil Toko, Gudang & Template WhatsApp
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Usaha / Toko</label>
                <input
                  required
                  value={settings.storeName}
                  onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Gudang</label>
                <input
                  required
                  value={settings.warehouseName}
                  onChange={(e) => setSettings({ ...settings, warehouseName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">No. WA Bisnis</label>
                <input
                  required
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Zona Waktu Operasional
                </label>
                <select
                  value={settings.timezone}
                  onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="Asia/Jakarta">WIB (Asia/Jakarta)</option>
                  <option value="Asia/Makassar">WITA (Asia/Makassar)</option>
                  <option value="Asia/Jayapura">WIT (Asia/Jayapura)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Alamat Lengkap</label>
              <input
                required
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Footer Nota Digital</label>
              <textarea
                rows={2}
                value={settings.receiptFooter}
                onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Template Nota Digital WhatsApp
              </label>
              <textarea
                rows={7}
                value={settings.waReceiptTemplate}
                onChange={(e) => setSettings({ ...settings, waReceiptTemplate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-[11px]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Template Pesan Promo WhatsApp
              </label>
              <textarea
                rows={3}
                value={settings.waPromoTemplate}
                onChange={(e) => setSettings({ ...settings, waPromoTemplate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-[11px]"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-bold cursor-pointer"
            >
              Simpan Pengaturan Sistem
            </button>
          </form>
        </section>

        {/* Manajemen Akun Login */}
        <section className="xl:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Plus className="w-4 h-4 text-violet-700" />
              Buat Akun Login Baru
            </div>
            <form onSubmit={handleCreateUser} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={newUser.username}
                  onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                  placeholder="Username"
                  className="px-3 py-2 rounded-xl border border-slate-300"
                />
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value as Role })}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="STAFF">STAFF (PC Toko)</option>
                  <option value="ADMIN">ADMIN (PC Gudang)</option>
                  <option value="DEVELOPER">DEVELOPER</option>
                </select>
              </div>
              <input
                required
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="Email"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                required
                value={newUser.fullName}
                onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                placeholder="Label Tampilan Akun (mis. Admin)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                required
                type="password"
                minLength={6}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="Password (min. 6 karakter)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
              >
                Tambahkan Akun Login
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-violet-700" />
              Daftar Akun Terdaftar
            </div>
            <div className="divide-y divide-slate-100">
              {users.map((u) => (
                <div key={u.id} className="py-3 flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-900">{u.fullName}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                          u.role === "DEVELOPER"
                            ? "bg-violet-50 text-violet-700 border-violet-200"
                            : u.role === "ADMIN"
                            ? "bg-teal-50 text-teal-700 border-teal-200"
                            : "bg-sky-50 text-sky-700 border-sky-200"
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                      {u.username} · {u.email}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Login terakhir: {u.lastLoginAt ? formatDateTimeID(u.lastLoginAt) : "Belum pernah"}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 items-end shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleUserActive(u)}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${
                        u.isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      {u.isActive ? "Aktif" : "Nonaktif"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetTarget({ user: u, password: "" })}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" /> Reset PW
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Modal Reset Password */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Reset Password — {resetTarget.user.username}
            </h3>
            <form onSubmit={handleResetPassword} className="space-y-3 text-xs">
              <input
                type="password"
                required
                minLength={6}
                value={resetTarget.password}
                onChange={(e) => setResetTarget({ ...resetTarget, password: e.target.value })}
                placeholder="Password baru (min. 6 karakter)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-violet-700 text-white font-bold cursor-pointer"
                >
                  Simpan Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
