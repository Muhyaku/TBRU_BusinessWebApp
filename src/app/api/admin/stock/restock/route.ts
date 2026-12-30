import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { restockSchema } from "@/lib/validators";
import { BusinessError } from "@/lib/stock-service";

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = restockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data restok tidak valid." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: parsed.data.productId },
      });
      if (!product) {
        throw new BusinessError("Produk tidak ditemukan.", 404);
      }

      const updated = await tx.product.update({
        where: { id: product.id },
        data: { availableStock: { increment: parsed.data.quantity } },
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId: product.id,
          type: "RESTOCK",
          quantityDelta: parsed.data.quantity,
          reservedDelta: 0,
          availableBefore: product.availableStock,
          availableAfter: updated.availableStock,
          reservedBefore: product.reservedStock,
          reservedAfter: updated.reservedStock,
          unitCost: parsed.data.purchasePrice,
          receivedDate: parsed.data.receivedDate,
          referenceType: "MANUAL_RESTOCK",
          notes: parsed.data.notes?.trim() || "Stok masuk / restok gudang",
          createdByUserId: session.user.id,
        },
      });

      return { product: updated, movement };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof BusinessError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Restock error:", err);
    return NextResponse.json({ error: "Gagal mencatat stok masuk." }, { status: 500 });
  }
}
