import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { productUpdateSchema } from "@/lib/validators";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = productUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pembaruan produk tidak valid." },
        { status: 400 }
      );
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
    }

    const nextSku = parsed.data.sku ? parsed.data.sku.toUpperCase() : undefined;
    if (nextSku && nextSku !== existing.sku) {
      const dup = await prisma.product.findUnique({ where: { sku: nextSku } });
      if (dup) {
        return NextResponse.json({ error: `SKU "${nextSku}" sudah digunakan.` }, { status: 409 });
      }
    }

    const updateData: Record<string, unknown> = {};
    if (nextSku !== undefined) updateData.sku = nextSku;
    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.variant !== undefined) updateData.variant = parsed.data.variant;
    if (parsed.data.categoryId !== undefined) updateData.categoryId = parsed.data.categoryId;
    if (parsed.data.unit !== undefined) updateData.unit = parsed.data.unit;
    if (parsed.data.sellingPrice !== undefined) updateData.sellingPrice = parsed.data.sellingPrice;
    if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;

    const updated = await prisma.product.update({
      where: { id },
      data: updateData,
      include: { category: { select: { id: true, name: true } } },
    });

    return NextResponse.json({
      product: {
        ...updated,
        totalStock: updated.availableStock + updated.reservedStock,
      },
    });
  } catch (err) {
    console.error("Admin product PATCH error:", err);
    return NextResponse.json({ error: "Gagal memperbarui produk." }, { status: 500 });
  }
}
