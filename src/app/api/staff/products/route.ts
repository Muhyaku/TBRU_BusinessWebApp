import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["STAFF", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = req.nextUrl;
    const q = searchParams.get("q")?.trim() || "";
    const categoryId = searchParams.get("categoryId")?.trim() || "";
    const stockFilter = searchParams.get("stockFilter")?.trim() || "all";

    const where: Record<string, unknown> = { isActive: true };
    if (categoryId && categoryId !== "all") {
      where.categoryId = categoryId;
    }
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { sku: { contains: q } },
        { variant: { contains: q } },
      ];
    }

    // Proyeksi ketat untuk workspace kasir / cek stok
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: [{ name: "asc" }, { variant: "asc" }],
        select: {
          id: true,
          sku: true,
          name: true,
          variant: true,
          unit: true,
          sellingPrice: true,
          availableStock: true,
          reservedStock: true,
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.category.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
    ]);

    const mapped = products
      .map((p) => ({
        ...p,
        totalStock: p.availableStock + p.reservedStock,
      }))
      .filter((p) => {
        if (stockFilter === "available") return p.availableStock > 0;
        if (stockFilter === "reserved") return p.reservedStock > 0;
        if (stockFilter === "empty") return p.availableStock <= 0;
        return true;
      });

    return NextResponse.json({ products: mapped, categories });
  } catch (err) {
    console.error("Staff products error:", err);
    return NextResponse.json({ error: "Gagal memuat daftar produk." }, { status: 500 });
  }
}
