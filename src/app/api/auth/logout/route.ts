import { NextRequest, NextResponse } from "next/server";
import { destroyCurrentSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    await destroyCurrentSession();
    const res = NextResponse.json({ ok: true });
    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.url.startsWith("https://");
    res.cookies.set(process.env.SESSION_COOKIE_NAME || "tbru_session", "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
      secure: process.env.COOKIE_SECURE === "true" || isHttps,
    });
    return res;
  } catch (err) {
    console.error("Logout error:", err);
    return NextResponse.json({ error: "Gagal logout." }, { status: 500 });
  }
}
