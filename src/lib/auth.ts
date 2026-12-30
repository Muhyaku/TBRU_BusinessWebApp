import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import type { Role } from "./constants";

export const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "tbru_session";
const SESSION_TTL_HOURS = Number(process.env.SESSION_TTL_HOURS || "168"); // 7 hari

export interface AuthSession {
  sessionId: string;
  user: {
    id: string;
    username: string;
    email: string;
    fullName: string;
    role: Role;
    isActive: boolean;
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function createSession(userId: string): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  return { rawToken, expiresAt };
}

export async function setSessionCookie(
  rawToken: string,
  expiresAt: Date,
  isHttps = false
): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    secure: process.env.COOKIE_SECURE === "true" || isHttps,
  });
}

export async function clearSessionCookie(isHttps = false): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: process.env.COOKIE_SECURE === "true" || isHttps,
  });
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    await prisma.session.deleteMany({ where: { tokenHash } });
  }
  await clearSessionCookie();
}

export function getRoleHome(role: Role): string {
  if (role === "DEVELOPER") return "/developer";
  if (role === "ADMIN") return "/admin";
  return "/pos";
}

function normalizeRole(role: string): Role {
  if (role === "DEVELOPER") return "DEVELOPER";
  if (role === "ADMIN") return "ADMIN";
  return "STAFF";
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
        },
      },
    },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  if (!session.user.isActive) return null;

  return {
    sessionId: session.id,
    user: {
      ...session.user,
      role: normalizeRole(session.user.role),
    },
  };
}

/**
 * Guard untuk Server Components / Layouts.
 */
export async function requirePageSession(allowedRoles: Role[]): Promise<AuthSession> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  if (!allowedRoles.includes(session.user.role)) {
    // Redirect ketat ke workspace masing-masing
    redirect(getRoleHome(session.user.role));
  }
  return session;
}

/**
 * Guard untuk API Route Handlers. Mengembalikan session atau NextResponse 401/403.
 */
export async function requireApiRole(
  allowedRoles: Role[]
): Promise<{ session: AuthSession; errorResponse: null } | { session: null; errorResponse: NextResponse }> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Sesi tidak valid atau telah berakhir. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(session.user.role)) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Akses ditolak. Anda tidak memiliki izin untuk membuka sumber daya ini." },
        { status: 403 }
      ),
    };
  }
  return { session, errorResponse: null };
}
