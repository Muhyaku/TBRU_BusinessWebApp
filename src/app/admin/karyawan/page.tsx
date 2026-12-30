"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Users,
  CalendarDays,
  Wallet,
  Plus,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { SHIFTS, SHIFT_COLORS, SHIFT_LABELS, type ShiftType } from "@/lib/constants";
import { formatRupiah, formatShortDateID } from "@/lib/format";

interface EmployeeRow {
  id: string;
  employeeCode: string;
  fullName: string;
  position: string;
  phone?: string | null;
  joinDate: string;
  isActive: boolean;
  baseSalary: number;
  notes?: string | null;
  schedules: Array<{ id: string; date: string; shift: string; notes?: string | null }>;
  payrolls: Array<{
    id: string;
    periodMonth: string;
    baseSalary: number;
    commission: number;
    allowance: number;
    deduction: number;
    netSalary: number;
    status: string;
    notes?: string | null;
  }>;
}

type HrTab = "employees" | "schedule" | "payroll";

export default function AdminEmployeesPage() {
  const [tab, setTab] = useState<HrTab>("employees");
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [periodMonth, setPeriodMonth] = useState("");
  const [dates, setDates] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Tambah karyawan
  const [showAdd, setShowAdd] = useState(false);
  const [empForm, setEmpForm] = useState({
    employeeCode: "",
    fullName: "",
    position: "",
    phone: "",
    joinDate: "",
    baseSalary: "",
    notes: "",
  });

  // Payroll modal
  const [payrollTarget, setPayrollTarget] = useState<{
    emp: EmployeeRow;
    baseSalary: number;
    commission: number;
    allowance: number;
    deduction: number;
    status: "UNPAID" | "PAID";
    notes: string;
  } | null>(null);

  const loadData = useCallback(async (month?: string) => {
    const sp = month ? `?periodMonth=${month}` : "";
    const res = await fetch(`/api/admin/employees${sp}`);
    if (res.ok) {
      const data = await res.json();
      setEmployees(data.employees || []);
      if (!month) setPeriodMonth(data.periodMonth);

      // Build list of date strings between scheduleFrom and scheduleTo
      const list: string[] = [];
      const cur = new Date(`${data.scheduleFrom}T00:00:00Z`);
      const end = new Date(`${data.scheduleTo}T00:00:00Z`);
      while (cur <= end && list.length < 14) {
        list.push(cur.toISOString().slice(0, 10));
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
      setDates(list);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddEmployee(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "employee",
        employeeCode: empForm.employeeCode,
        fullName: empForm.fullName,
        position: empForm.position,
        phone: empForm.phone,
        joinDate: empForm.joinDate,
        baseSalary: Number(empForm.baseSalary) || 0,
        notes: empForm.notes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal menambah karyawan." });
      return;
    }
    setShowAdd(false);
    setEmpForm({
      employeeCode: "",
      fullName: "",
      position: "",
      phone: "",
      joinDate: "",
      baseSalary: "",
      notes: "",
    });
    setFeedback({ type: "ok", text: `Karyawan "${data.employee.fullName}" ditambahkan.` });
    loadData(periodMonth);
  }

  async function updateSchedule(employeeId: string, date: string, shift: ShiftType) {
    const res = await fetch("/api/admin/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "schedule", employeeId, date, shift }),
    });
    if (res.ok) {
      setFeedback({ type: "ok", text: `Jadwal ${formatShortDateID(date)} diperbarui ke ${SHIFT_LABELS[shift]}.` });
      loadData(periodMonth);
    }
  }

  async function handleSavePayroll(e: React.FormEvent) {
    e.preventDefault();
    if (!payrollTarget) return;
    const res = await fetch("/api/admin/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "payroll",
        employeeId: payrollTarget.emp.id,
        periodMonth,
        baseSalary: payrollTarget.baseSalary,
        commission: payrollTarget.commission,
        allowance: payrollTarget.allowance,
        deduction: payrollTarget.deduction,
        status: payrollTarget.status,
        notes: payrollTarget.notes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error || "Gagal menyimpan data gaji." });
      return;
    }
    setPayrollTarget(null);
    setFeedback({ type: "ok", text: `Slip gaji ${payrollTarget.emp.fullName} berhasil diperbarui.` });
    loadData(periodMonth);
  }

  const totalNetPayroll = employees.reduce((s, e) => {
    const rec = e.payrolls[0];
    return s + (rec ? rec.netSalary : e.baseSalary);
  }, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Karyawan, Gaji & Jadwal</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Data sensitif internal — terkunci ketat hanya untuk akun <strong>Admin</strong>.
          </p>
        </div>
        {tab === "employees" && (
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            Tambah Karyawan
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

      {/* Tabs */}
      <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200 w-fit">
        {[
          { key: "employees", label: "Data Karyawan", icon: Users },
          { key: "schedule", label: "Jadwal Masuk / Shift", icon: CalendarDays },
          { key: "payroll", label: "Gaji, Komisi & Potongan", icon: Wallet },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as HrTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                tab === t.key ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DATA KARYAWAN */}
      {tab === "employees" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Nama & Jabatan</th>
                  <th className="px-4 py-3">Kontak WA</th>
                  <th className="px-4 py-3">Tgl Gabung</th>
                  <th className="px-4 py-3 text-right">Gaji Pokok</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-slate-700">
                      {e.employeeCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{e.fullName}</p>
                      <p className="text-[11px] text-slate-500">{e.position}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">{e.phone || "-"}</td>
                    <td className="px-4 py-3 text-slate-600">{e.joinDate}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">
                      {formatRupiah(e.baseSalary)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          e.isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-300"
                        }`}
                      >
                        {e.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: JADWAL */}
      {tab === "schedule" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3 min-w-[160px]">Karyawan</th>
                  {dates.map((d) => (
                    <th key={d} className="px-2 py-3 text-center whitespace-nowrap">
                      {formatShortDateID(d)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{e.fullName}</p>
                      <p className="text-[10px] text-slate-500">{e.position}</p>
                    </td>
                    {dates.map((d) => {
                      const entry = e.schedules.find((s) => s.date === d);
                      const shift = (entry?.shift || "LIBUR") as ShiftType;
                      return (
                        <td key={d} className="px-1.5 py-2 text-center">
                          <select
                            value={shift}
                            onChange={(ev) =>
                              updateSchedule(e.id, d, ev.target.value as ShiftType)
                            }
                            className={`text-[10px] font-semibold px-1.5 py-1 rounded-lg border cursor-pointer focus:outline-none ${
                              SHIFT_COLORS[shift] || "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                          >
                            {SHIFTS.map((sh) => (
                              <option key={sh} value={sh}>
                                {SHIFT_LABELS[sh]}
                              </option>
                            ))}
                          </select>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PENGGAJIAN */}
      {tab === "payroll" && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Periode Bulan:</span>
              <input
                type="month"
                value={periodMonth}
                onChange={(e) => {
                  setPeriodMonth(e.target.value);
                  loadData(e.target.value);
                }}
                className="px-3 py-1.5 text-xs rounded-xl border border-slate-300"
              />
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-500">Total Beban Gaji Bulan Ini</p>
              <p className="text-lg font-extrabold text-slate-900 tabular-nums">
                {formatRupiah(totalNetPayroll)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Karyawan</th>
                    <th className="px-4 py-3 text-right">Gaji Pokok</th>
                    <th className="px-4 py-3 text-right">Komisi & Tunj.</th>
                    <th className="px-4 py-3 text-right">Potongan</th>
                    <th className="px-4 py-3 text-right">Gaji Bersih</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-center">Kelola</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((e) => {
                    const p = e.payrolls[0];
                    const base = p?.baseSalary ?? e.baseSalary;
                    const comm = p?.commission ?? 0;
                    const allow = p?.allowance ?? 0;
                    const ded = p?.deduction ?? 0;
                    const net = p?.netSalary ?? base + comm + allow - ded;
                    const paid = p?.status === "PAID";
                    return (
                      <tr key={e.id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{e.fullName}</p>
                          <p className="text-[10px] text-slate-500">{e.position}</p>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(base)}</td>
                        <td className="px-4 py-3 text-right text-emerald-700 tabular-nums">
                          +{formatRupiah(comm + allow)}
                        </td>
                        <td className="px-4 py-3 text-right text-rose-600 tabular-nums">
                          -{formatRupiah(ded)}
                        </td>
                        <td className="px-4 py-3 text-right font-extrabold text-slate-900 tabular-nums">
                          {formatRupiah(net)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                              paid
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {paid ? "Lunas / Dibayar" : "Belum Dibayar"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setPayrollTarget({
                                emp: e,
                                baseSalary: base,
                                commission: comm,
                                allowance: allow,
                                deduction: ded,
                                status: paid ? "PAID" : "UNPAID",
                                notes: p?.notes || "",
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold cursor-pointer"
                          >
                            Atur Slip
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

      {/* MODAL TAMBAH KARYAWAN */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Tambah Karyawan Baru</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddEmployee} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kode *</label>
                  <input
                    required
                    value={empForm.employeeCode}
                    onChange={(e) => setEmpForm({ ...empForm, employeeCode: e.target.value })}
                    placeholder="EMP-004"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tgl Gabung *</label>
                  <input
                    type="date"
                    required
                    value={empForm.joinDate}
                    onChange={(e) => setEmpForm({ ...empForm, joinDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
                <input
                  required
                  value={empForm.fullName}
                  onChange={(e) => setEmpForm({ ...empForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jabatan *</label>
                <input
                  required
                  value={empForm.position}
                  onChange={(e) => setEmpForm({ ...empForm, position: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">No. WA</label>
                  <input
                    value={empForm.phone}
                    onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gaji Pokok (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={empForm.baseSalary}
                    onChange={(e) => setEmpForm({ ...empForm, baseSalary: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-700 text-white font-bold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SLIP GAJI */}
      {payrollTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Slip Gaji — {payrollTarget.emp.fullName}
                </h3>
                <p className="text-xs text-slate-500">Periode {periodMonth}</p>
              </div>
              <button
                type="button"
                onClick={() => setPayrollTarget(null)}
                className="text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePayroll} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gaji Pokok</label>
                  <input
                    type="number"
                    min={0}
                    value={payrollTarget.baseSalary}
                    onChange={(e) =>
                      setPayrollTarget({ ...payrollTarget, baseSalary: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Komisi</label>
                  <input
                    type="number"
                    min={0}
                    value={payrollTarget.commission}
                    onChange={(e) =>
                      setPayrollTarget({ ...payrollTarget, commission: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tunjangan</label>
                  <input
                    type="number"
                    min={0}
                    value={payrollTarget.allowance}
                    onChange={(e) =>
                      setPayrollTarget({ ...payrollTarget, allowance: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Potongan</label>
                  <input
                    type="number"
                    min={0}
                    value={payrollTarget.deduction}
                    onChange={(e) =>
                      setPayrollTarget({ ...payrollTarget, deduction: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex justify-between font-bold">
                <span>Total Gaji Bersih</span>
                <span className="text-teal-800 tabular-nums">
                  {formatRupiah(
                    Math.max(
                      0,
                      payrollTarget.baseSalary +
                        payrollTarget.commission +
                        payrollTarget.allowance -
                        payrollTarget.deduction
                    )
                  )}
                </span>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Pembayaran</label>
                <select
                  value={payrollTarget.status}
                  onChange={(e) =>
                    setPayrollTarget({
                      ...payrollTarget,
                      status: e.target.value as "UNPAID" | "PAID",
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="UNPAID">Belum Dibayar</option>
                  <option value="PAID">Sudah Dibayar (Lunas)</option>
                </select>
              </div>
              <input
                type="text"
                value={payrollTarget.notes}
                onChange={(e) => setPayrollTarget({ ...payrollTarget, notes: e.target.value })}
                placeholder="Catatan pembayaran (mis. Transfer BCA)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayrollTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold cursor-pointer"
                >
                  Simpan Slip Gaji
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
