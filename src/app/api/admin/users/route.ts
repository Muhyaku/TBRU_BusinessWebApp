import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiRole } from "@/lib/auth";
import { userCreateSchema } from "@/lib/validators";

export async function GET() {
  const { errorResponse } = await requireApiRole(["DEVELOPER"]);
  if (errorResponse) return errorResponse;

  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { username: "asc" }],
    select: {
      id: true,
      username: true,
      email: true,
      fullName: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["DEVELOPER"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = userCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data akun tidak valid." },
        { status: 400 }
      );
    }

    const username = parsed.data.username.toLowerCase();
    const email = parsed.data.email.toLowerCase();

    const dup = await prisma.user.findFirst({
      where: { OR: [{ username }, { email }] },
    });
    if (dup) {
      return NextResponse.json(
        { error: "Username atau email sudah terdaftar." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        username,
        email,
        fullName: parsed.data.fullName,
        role: parsed.data.role,
        passwordHash,
        isActive: parsed.data.isActive,
      },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Admin users POST error:", err);
    return NextResponse.json({ error: "Gagal menambahkan akun pengguna." }, { status: 500 });
  }
}
