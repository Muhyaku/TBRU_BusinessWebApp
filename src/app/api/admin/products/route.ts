import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { productCreateSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";
    const categoryId = req.nextUrl.searchParams.get("categoryId")?.trim() || "";
    const status = req.nextUrl.searchParams.get("status")?.trim() || "all";

    const where: Record<string, unknown> = {};
    if (categoryId && categoryId !== "all") where.categoryId = categoryId;
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { sku: { contains: q } },
        { variant: { contains: q } },
      ];
    }

    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: [{ name: "asc" }, { variant: "asc" }],
        include: { category: { select: { id: true, name: true } } },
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
        if (status === "empty") return p.isActive && p.availableStock <= 0;
        if (status === "reserved") return p.reservedStock > 0;
        if (status === "inactive") return !p.isActive;
        return true;
      });

    return NextResponse.json({ products: mapped, categories });
  } catch (err) {
    console.error("Admin products GET error:", err);
    return NextResponse.json({ error: "Gagal memuat master produk." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = productCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data produk tidak valid." },
        { status: 400 }
      );
    }

    const existingSku = await prisma.product.findUnique({
      where: { sku: parsed.data.sku.toUpperCase() },
    });
    if (existingSku) {
      return NextResponse.json(
        { error: `SKU "${parsed.data.sku.toUpperCase()}" sudah digunakan.` },
        { status: 409 }
      );
    }

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          sku: parsed.data.sku.toUpperCase(),
          name: parsed.data.name,
          variant: parsed.data.variant || "Standar",
          categoryId: parsed.data.categoryId,
          unit: parsed.data.unit || "pcs",
          sellingPrice: parsed.data.sellingPrice,
          availableStock: parsed.data.availableStock,
          reservedStock: parsed.data.reservedStock,
          isActive: parsed.data.isActive,
        },
        include: { category: { select: { id: true, name: true } } },
      });

      if (created.availableStock > 0 || created.reservedStock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: created.id,
            type: "RESTOCK",
            quantityDelta: created.availableStock,
            reservedDelta: created.reservedStock,
            availableBefore: 0,
            availableAfter: created.availableStock,
            reservedBefore: 0,
            reservedAfter: created.reservedStock,
            referenceType: "MANUAL_RESTOCK",
            notes: "Stok awal saat penambahan master produk",
            createdByUserId: session.user.id,
          },
        });
      }

      return created;
    });

    return NextResponse.json(
      {
        product: {
          ...product,
          totalStock: product.availableStock + product.reservedStock,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Admin products POST error:", err);
    return NextResponse.json({ error: "Gagal menambahkan produk." }, { status: 500 });
  }
}
