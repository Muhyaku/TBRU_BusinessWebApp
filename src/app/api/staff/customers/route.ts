import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { customerSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/format";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["STAFF", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";
    const customers = await prisma.customer.findMany({
      where: q
        ? {
            OR: [{ name: { contains: q } }, { phone: { contains: q.replace(/\D/g, "") || q } }],
          }
        : undefined,
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        phone: true,
        notes: true,
        createdAt: true,
      },
      take: 150,
    });
    return NextResponse.json({ customers });
  } catch (err) {
    console.error("Staff customers GET error:", err);
    return NextResponse.json({ error: "Gagal memuat data pelanggan." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["STAFF", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = customerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pelanggan tidak valid." },
        { status: 400 }
      );
    }

    const phone = normalizePhone(parsed.data.phone);
    if (phone.length < 8) {
      return NextResponse.json(
        { error: "Nomor WhatsApp tidak valid (minimal 8 digit)." },
        { status: 400 }
      );
    }

    const existing = await prisma.customer.findUnique({ where: { phone } });
    if (existing) {
      return NextResponse.json(
        { error: `Nomor WhatsApp ${phone} sudah terdaftar atas nama "${existing.name}".` },
        { status: 409 }
      );
    }

    const customer = await prisma.customer.create({
      data: {
        name: parsed.data.name,
        phone,
        notes: parsed.data.notes || null,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        notes: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    console.error("Staff customers POST error:", err);
    return NextResponse.json({ error: "Gagal menyimpan data pelanggan." }, { status: 500 });
  }
}
