import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";
import { createSession, getRoleHome, setSessionCookie, verifyPassword } from "@/lib/auth";
import type { Role } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input login tidak valid." },
        { status: 400 }
      );
    }

    const identifier = parsed.data.identifier.trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Username/email atau password salah, atau akun tidak aktif." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Username/email atau password salah." },
        { status: 401 }
      );
    }

    const { rawToken, expiresAt } = await createSession(user.id);
    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.url.startsWith("https://");
    await setSessionCookie(rawToken, expiresAt, isHttps);

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const role: Role =
      user.role === "DEVELOPER"
        ? "DEVELOPER"
        : user.role === "ADMIN"
        ? "ADMIN"
        : "STAFF";
    return NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: role === "ADMIN" ? "Admin" : user.fullName,
        role,
      },
      redirectTo: getRoleHome(role),
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat login." },
      { status: 500 }
    );
  }
}
