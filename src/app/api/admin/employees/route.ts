import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import {
  employeeCreateSchema,
  payrollUpsertSchema,
  scheduleUpsertSchema,
} from "@/lib/validators";
import { getCurrentMonth, getOffsetBusinessDate, normalizePhone } from "@/lib/format";
import { getStoreSettings } from "@/lib/stock-service";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const settings = await getStoreSettings();
    const periodMonth = req.nextUrl.searchParams.get("periodMonth") || getCurrentMonth(settings.timezone);
    const scheduleFrom = req.nextUrl.searchParams.get("scheduleFrom") || getOffsetBusinessDate(-2, settings.timezone);
    const scheduleTo = req.nextUrl.searchParams.get("scheduleTo") || getOffsetBusinessDate(4, settings.timezone);

    const employees = await prisma.employee.findMany({
      orderBy: { employeeCode: "asc" },
      include: {
        schedules: {
          where: { date: { gte: scheduleFrom, lte: scheduleTo } },
          orderBy: { date: "asc" },
        },
        payrolls: {
          where: { periodMonth },
        },
      },
    });

    return NextResponse.json({
      periodMonth,
      scheduleFrom,
      scheduleTo,
      employees,
    });
  } catch (err) {
    console.error("Admin employees GET error:", err);
    return NextResponse.json({ error: "Gagal memuat data karyawan." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const type = body?.type || "employee";

    if (type === "schedule") {
      const parsed = scheduleUpsertSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Jadwal tidak valid." },
          { status: 400 }
        );
      }
      const schedule = await prisma.employeeSchedule.upsert({
        where: {
          employeeId_date: {
            employeeId: parsed.data.employeeId,
            date: parsed.data.date,
          },
        },
        update: {
          shift: parsed.data.shift,
          notes: parsed.data.notes || null,
        },
        create: {
          employeeId: parsed.data.employeeId,
          date: parsed.data.date,
          shift: parsed.data.shift,
          notes: parsed.data.notes || null,
        },
      });
      return NextResponse.json({ schedule });
    }

    if (type === "payroll") {
      const parsed = payrollUpsertSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Data gaji tidak valid." },
          { status: 400 }
        );
      }
      const netSalary = Math.max(
        0,
        parsed.data.baseSalary + parsed.data.commission + parsed.data.allowance - parsed.data.deduction
      );
      const payroll = await prisma.payrollRecord.upsert({
        where: {
          employeeId_periodMonth: {
            employeeId: parsed.data.employeeId,
            periodMonth: parsed.data.periodMonth,
          },
        },
        update: {
          baseSalary: parsed.data.baseSalary,
          commission: parsed.data.commission,
          allowance: parsed.data.allowance,
          deduction: parsed.data.deduction,
          netSalary,
          status: parsed.data.status,
          paidAt: parsed.data.status === "PAID" ? new Date() : null,
          notes: parsed.data.notes || null,
        },
        create: {
          employeeId: parsed.data.employeeId,
          periodMonth: parsed.data.periodMonth,
          baseSalary: parsed.data.baseSalary,
          commission: parsed.data.commission,
          allowance: parsed.data.allowance,
          deduction: parsed.data.deduction,
          netSalary,
          status: parsed.data.status,
          paidAt: parsed.data.status === "PAID" ? new Date() : null,
          notes: parsed.data.notes || null,
        },
      });
      return NextResponse.json({ payroll });
    }

    // Default: tambah karyawan baru
    const parsed = employeeCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data karyawan tidak valid." },
        { status: 400 }
      );
    }

    const exists = await prisma.employee.findUnique({
      where: { employeeCode: parsed.data.employeeCode.toUpperCase() },
    });
    if (exists) {
      return NextResponse.json({ error: "Kode karyawan sudah digunakan." }, { status: 409 });
    }

    const employee = await prisma.employee.create({
      data: {
        employeeCode: parsed.data.employeeCode.toUpperCase(),
        fullName: parsed.data.fullName,
        position: parsed.data.position,
        phone: parsed.data.phone ? normalizePhone(parsed.data.phone) : null,
        joinDate: parsed.data.joinDate,
        isActive: parsed.data.isActive,
        baseSalary: parsed.data.baseSalary,
        notes: parsed.data.notes || null,
      },
    });
    return NextResponse.json({ employee }, { status: 201 });
  } catch (err) {
    console.error("Admin employees POST error:", err);
    return NextResponse.json({ error: "Gagal menyimpan data karyawan." }, { status: 500 });
  }
}
