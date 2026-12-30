import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const type = req.nextUrl.searchParams.get("type")?.trim() || "";
    const productId = req.nextUrl.searchParams.get("productId")?.trim() || "";

    const where: Record<string, unknown> = {};
    if (type && type !== "all") where.type = type;
    if (productId && productId !== "all") where.productId = productId;

    const movements = await prisma.stockMovement.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 150,
      include: {
        product: { select: { id: true, sku: true, name: true, variant: true, unit: true } },
        createdByUser: { select: { role: true } },
      },
    });

    return NextResponse.json({
      movements: movements.map((m) => ({
        ...m,
        actorLabel:
          m.createdByUser.role === "DEVELOPER"
            ? "Developer"
            : m.createdByUser.role === "ADMIN"
            ? "Admin"
            : "Staff Toko",
      })),
    });
  } catch (err) {
    console.error("Stock movements GET error:", err);
    return NextResponse.json({ error: "Gagal memuat jurnal mutasi stok." }, { status: 500 });
  }
}
