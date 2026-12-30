import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { stockOpnameSchema } from "@/lib/validators";
import { BusinessError, generateOpnameNumber, getStoreSettings } from "@/lib/stock-service";
import { getTodayBusinessDate } from "@/lib/format";

export async function GET() {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const opnames = await prisma.stockOpname.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        createdByUser: { select: { role: true } },
        items: {
          include: {
            product: { select: { sku: true, name: true, variant: true, unit: true } },
          },
        },
      },
    });
    return NextResponse.json({
      opnames: opnames.map((op) => ({
        ...op,
        actorLabel:
          op.createdByUser.role === "DEVELOPER"
            ? "Developer"
            : op.createdByUser.role === "ADMIN"
            ? "Admin"
            : "Staff Toko",
      })),
    });
  } catch (err) {
    console.error("Opname GET error:", err);
    return NextResponse.json({ error: "Gagal memuat riwayat stock opname." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = stockOpnameSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data stock opname tidak valid." },
        { status: 400 }
      );
    }

    const settings = await getStoreSettings();
    const today = getTodayBusinessDate(settings.timezone);

    const opname = await prisma.$transaction(
      async (tx) => {
        const opnameNumber = await generateOpnameNumber(tx, today);

        const preparedItems: Array<{
          productId: string;
          systemStock: number;
          physicalStock: number;
          difference: number;
          reason: string | null;
          reservedStock: number;
          productName: string;
        }> = [];

        for (const item of parsed.data.items) {
          const product = await tx.product.findUnique({ where: { id: item.productId } });
          if (!product) {
            throw new BusinessError("Salah satu produk opname tidak ditemukan.", 404);
          }
          const systemStock = product.availableStock;
          const difference = item.physicalStock - systemStock;
          preparedItems.push({
            productId: product.id,
            systemStock,
            physicalStock: item.physicalStock,
            difference,
            reason: item.reason?.trim() || null,
            reservedStock: product.reservedStock,
            productName: product.name,
          });
        }

        const created = await tx.stockOpname.create({
          data: {
            opnameNumber,
            notes: parsed.data.notes?.trim() || null,
            createdByUserId: session.user.id,
            items: {
              create: preparedItems.map((it) => ({
                productId: it.productId,
                systemStock: it.systemStock,
                physicalStock: it.physicalStock,
                difference: it.difference,
                reason: it.reason,
              })),
            },
          },
          include: {
            items: {
              include: {
                product: { select: { sku: true, name: true, variant: true, unit: true } },
              },
            },
          },
        });

        // Update availableStock & catat OPNAME_ADJUSTMENT untuk item yang memiliki selisih
        for (const it of preparedItems) {
          if (it.difference === 0) continue;

          await tx.product.update({
            where: { id: it.productId },
            data: { availableStock: it.physicalStock },
          });

          await tx.stockMovement.create({
            data: {
              productId: it.productId,
              type: "OPNAME_ADJUSTMENT",
              quantityDelta: it.difference,
              reservedDelta: 0,
              availableBefore: it.systemStock,
              availableAfter: it.physicalStock,
              reservedBefore: it.reservedStock,
              reservedAfter: it.reservedStock,
              referenceType: "STOCK_OPNAME",
              referenceId: created.id,
              notes: `Opname ${opnameNumber}: fisik ${it.physicalStock}, sistem ${it.systemStock} (${it.difference > 0 ? `+${it.difference}` : it.difference})${it.reason ? ` — ${it.reason}` : ""}`,
              createdByUserId: session.user.id,
            },
          });
        }

        return created;
      },
      { maxWait: 5000, timeout: 15000 }
    );

    return NextResponse.json({ opname }, { status: 201 });
  } catch (err) {
    if (err instanceof BusinessError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Opname POST error:", err);
    return NextResponse.json({ error: "Gagal menyimpan stock opname." }, { status: 500 });
  }
}
