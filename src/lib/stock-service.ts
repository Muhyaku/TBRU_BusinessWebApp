import { prisma } from "./prisma";
import { getTodayBusinessDate, normalizePhone } from "./format";
import type { Prisma } from "@prisma/client";
import type { Channel, PaymentMethod } from "./constants";

export class BusinessError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "BusinessError";
    this.status = status;
  }
}

export async function getStoreSettings() {
  let settings = await prisma.storeSetting.findUnique({ where: { id: "default" } });
  if (!settings) {
    settings = await prisma.storeSetting.create({ data: { id: "default" } });
  }
  return settings;
}

export async function generateInvoiceNumber(
  tx: Prisma.TransactionClient,
  businessDate: string
): Promise<string> {
  const compact = businessDate.replaceAll("-", "");
  const prefix = `INV-${compact}-`;
  const last = await tx.transaction.findFirst({
    where: { invoiceNumber: { startsWith: prefix } },
    orderBy: { invoiceNumber: "desc" },
    select: { invoiceNumber: true },
  });
  let seq = 1;
  if (last) {
    const suffix = last.invoiceNumber.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsed)) seq = parsed + 1;
  }
  return `${prefix}${String(seq).padStart(4, "0")}`;
}

export async function generateOpnameNumber(
  tx: Prisma.TransactionClient,
  businessDate: string
): Promise<string> {
  const compact = businessDate.replaceAll("-", "");
  const prefix = `OPN-${compact}-`;
  const last = await tx.stockOpname.findFirst({
    where: { opnameNumber: { startsWith: prefix } },
    orderBy: { opnameNumber: "desc" },
    select: { opnameNumber: true },
  });
  let seq = 1;
  if (last) {
    const suffix = last.opnameNumber.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsed)) seq = parsed + 1;
  }
  return `${prefix}${String(seq).padStart(3, "0")}`;
}

export interface CreateTransactionInput {
  channel: Channel;
  customerId?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerNotes?: string | null;
  paymentMethod: PaymentMethod;
  orderMode: "COMPLETED" | "RESERVED";
  discountAmount: number;
  amountPaid: number;
  notes?: string | null;
  businessDate?: string;
  items: Array<{
    productId: string;
    quantity: number;
    unitFinalPrice?: number;
    warrantyNote?: string | null;
  }>;
  userId: string;
  isAdmin: boolean;
}

/**
 * Membuat transaksi secara atomik dengan pengamanan stok kondisional.
 * - Mencegah race condition / overselling dengan conditional updateMany (availableStock >= qty).
 * - Seluruh kalkulasi subtotal, diskon, total, dan kembalian dihitung di sisi server.
 */
export async function executeCreateTransaction(input: CreateTransactionInput) {
  const settings = await getStoreSettings();
  const todayBusinessDate = getTodayBusinessDate(settings.timezone);
  const businessDate =
    input.isAdmin && input.businessDate ? input.businessDate : todayBusinessDate;

  const isMarketplace = input.channel !== "OFFLINE";

  // Status RESERVED hanya relevan untuk pesanan marketplace aktif
  const finalStatus = isMarketplace && input.orderMode === "RESERVED" ? "RESERVED" : "COMPLETED";

  // Gabungkan duplikasi productId jika ada agar pemotongan stok akurat
  const mergedItemsMap = new Map<
    string,
    { productId: string; quantity: number; unitFinalPrice?: number; warrantyNote?: string | null }
  >();
  for (const rawItem of input.items) {
    const existing = mergedItemsMap.get(rawItem.productId);
    if (existing) {
      existing.quantity += rawItem.quantity;
      if (rawItem.unitFinalPrice !== undefined) {
        existing.unitFinalPrice = rawItem.unitFinalPrice;
      }
      if (rawItem.warrantyNote?.trim()) {
        existing.warrantyNote = rawItem.warrantyNote.trim();
      }
    } else {
      mergedItemsMap.set(rawItem.productId, { ...rawItem });
    }
  }
  const mergedItems = Array.from(mergedItemsMap.values());

  return prisma.$transaction(
    async (tx) => {
      // 1. Kelola profil pelanggan jika diisi
      let resolvedCustomerId: string | null = input.customerId || null;
      let resolvedCustomerName: string | null = input.customerName?.trim() || null;
      let resolvedCustomerPhone: string | null = input.customerPhone
        ? normalizePhone(input.customerPhone)
        : null;

      if (resolvedCustomerId) {
        const existingCustomer = await tx.customer.findUnique({
          where: { id: resolvedCustomerId },
        });
        if (!existingCustomer) {
          throw new BusinessError("Data pelanggan tidak ditemukan.", 404);
        }
        resolvedCustomerName = existingCustomer.name;
        resolvedCustomerPhone = existingCustomer.phone;
      } else if (resolvedCustomerPhone && resolvedCustomerPhone.length >= 8 && resolvedCustomerName) {
        const upsertedCustomer = await tx.customer.upsert({
          where: { phone: resolvedCustomerPhone },
          update: {
            name: resolvedCustomerName,
            ...(input.customerNotes?.trim() ? { notes: input.customerNotes.trim() } : {}),
          },
          create: {
            name: resolvedCustomerName,
            phone: resolvedCustomerPhone,
            notes: input.customerNotes?.trim() || null,
          },
        });
        resolvedCustomerId = upsertedCustomer.id;
      }

      // 2. Validasi produk, hitung ulang total, & potong stok secara atomik
      const preparedItems: Array<{
        productId: string;
        productNameSnapshot: string;
        skuSnapshot: string;
        variantSnapshot: string;
        quantity: number;
        unitNormalPrice: number;
        unitFinalPrice: number;
        itemDiscount: number;
        lineTotal: number;
        warrantyNote: string | null;
        availableBefore: number;
        availableAfter: number;
        reservedBefore: number;
        reservedAfter: number;
        reservedDelta: number;
      }> = [];

      let subtotal = 0;

      for (const item of mergedItems) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });
        if (!product || !product.isActive) {
          throw new BusinessError(
            "Salah satu produk tidak ditemukan atau sudah dinonaktifkan.",
            404
          );
        }

        const unitNormalPrice = product.sellingPrice;
        const unitFinalPrice =
          item.unitFinalPrice !== undefined ? item.unitFinalPrice : unitNormalPrice;

        if (unitFinalPrice < 0) {
          throw new BusinessError(`Harga deal untuk ${product.name} tidak valid.`, 400);
        }

        // Atomic conditional stock decrement (anti race condition / overselling)
        const reserveMode = finalStatus === "RESERVED";
        const updated = await tx.product.updateMany({
          where: {
            id: product.id,
            isActive: true,
            availableStock: { gte: item.quantity },
          },
          data: reserveMode
            ? {
                availableStock: { decrement: item.quantity },
                reservedStock: { increment: item.quantity },
              }
            : {
                availableStock: { decrement: item.quantity },
              },
        });

        if (updated.count !== 1) {
          throw new BusinessError(
            `Stok Siap Jual tidak mencukupi untuk "${product.name} (${product.variant})". Tersisa ${product.availableStock} ${product.unit}.`,
            409
          );
        }

        const itemDiscount = Math.max(0, (unitNormalPrice - unitFinalPrice) * item.quantity);
        const lineTotal = unitFinalPrice * item.quantity;
        subtotal += lineTotal;

        const reservedDelta = reserveMode ? item.quantity : 0;
        preparedItems.push({
          productId: product.id,
          productNameSnapshot: product.name,
          skuSnapshot: product.sku,
          variantSnapshot: product.variant,
          quantity: item.quantity,
          unitNormalPrice,
          unitFinalPrice,
          itemDiscount,
          lineTotal,
          warrantyNote: item.warrantyNote?.trim() || null,
          availableBefore: product.availableStock,
          availableAfter: product.availableStock - item.quantity,
          reservedBefore: product.reservedStock,
          reservedAfter: product.reservedStock + reservedDelta,
          reservedDelta,
        });
      }

      const discountAmount = Math.min(Math.max(0, input.discountAmount), subtotal);
      const totalAmount = Math.max(0, subtotal - discountAmount);

      // Hitung pembayaran & kembalian
      let amountPaid = input.amountPaid;
      let changeAmount = 0;
      if (input.paymentMethod === "CASH") {
        if (amountPaid <= 0) {
          amountPaid = totalAmount;
        }
        if (amountPaid < totalAmount) {
          throw new BusinessError(
            "Nominal pembayaran tunai kurang dari total transaksi.",
            400
          );
        }
        changeAmount = amountPaid - totalAmount;
      } else {
        amountPaid = totalAmount;
        changeAmount = 0;
      }

      const invoiceNumber = await generateInvoiceNumber(tx, businessDate);

      // 3. Simpan header & item transaksi
      const createdTx = await tx.transaction.create({
        data: {
          invoiceNumber,
          channel: input.channel,
          customerId: resolvedCustomerId,
          customerNameSnapshot: resolvedCustomerName,
          customerPhoneSnapshot: resolvedCustomerPhone,
          status: finalStatus,
          paymentMethod: isMarketplace ? "MARKETPLACE" : input.paymentMethod,
          subtotal,
          discountAmount,
          totalAmount,
          amountPaid,
          changeAmount,
          notes: input.notes?.trim() || null,
          businessDate,
          createdByUserId: input.userId,
          items: {
            create: preparedItems.map((it) => ({
              productId: it.productId,
              productNameSnapshot: it.productNameSnapshot,
              skuSnapshot: it.skuSnapshot,
              variantSnapshot: it.variantSnapshot,
              quantity: it.quantity,
              unitNormalPrice: it.unitNormalPrice,
              unitFinalPrice: it.unitFinalPrice,
              itemDiscount: it.itemDiscount,
              lineTotal: it.lineTotal,
              warrantyNote: it.warrantyNote,
            })),
          },
        },
        include: {
          items: true,
        },
      });

      // 4. Catat jurnal mutasi stok (stock_movements)
      const movementType =
        finalStatus === "RESERVED"
          ? "RESERVE_ONLINE"
          : input.channel === "OFFLINE"
          ? "SALE_OFFLINE"
          : "SALE_ONLINE";

      await tx.stockMovement.createMany({
        data: preparedItems.map((it) => ({
          productId: it.productId,
          type: movementType,
          quantityDelta: -it.quantity,
          reservedDelta: it.reservedDelta,
          availableBefore: it.availableBefore,
          availableAfter: it.availableAfter,
          reservedBefore: it.reservedBefore,
          reservedAfter: it.reservedAfter,
          referenceType: "TRANSACTION",
          referenceId: createdTx.id,
          notes:
            finalStatus === "RESERVED"
              ? `Tahan stok ${invoiceNumber} (${input.channel})`
              : `Penjualan ${invoiceNumber} (${input.channel})`,
          createdByUserId: input.userId,
        })),
      });

      return createdTx;
    },
    {
      maxWait: 5000,
      timeout: 15000,
    }
  );
}

/**
 * Aksi Admin pada transaksi: COMPLETE_RESERVED, CANCEL, atau RETURN.
 */
export async function executeAdminTransactionAction(params: {
  transactionId: string;
  action: "COMPLETE_RESERVED" | "CANCEL" | "RETURN";
  reason: string;
  userId: string;
}) {
  return prisma.$transaction(
    async (tx) => {
      const trx = await tx.transaction.findUnique({
        where: { id: params.transactionId },
        include: { items: true },
      });
      if (!trx) {
        throw new BusinessError("Transaksi tidak ditemukan.", 404);
      }

      if (params.action === "COMPLETE_RESERVED") {
        if (trx.status !== "RESERVED") {
          throw new BusinessError(
            "Hanya transaksi berstatus Tertahan (Online) yang dapat diselesaikan.",
            400
          );
        }

        for (const item of trx.items) {
          const product = await tx.product.findUnique({ where: { id: item.productId } });
          if (!product) continue;

          const updated = await tx.product.updateMany({
            where: { id: product.id, reservedStock: { gte: item.quantity } },
            data: { reservedStock: { decrement: item.quantity } },
          });
          if (updated.count !== 1) {
            throw new BusinessError(
              `Stok tertahan untuk "${product.name}" tidak mencukupi untuk diselesaikan.`,
              409
            );
          }

          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: "RELEASE_ONLINE",
              quantityDelta: 0,
              reservedDelta: -item.quantity,
              availableBefore: product.availableStock,
              availableAfter: product.availableStock,
              reservedBefore: product.reservedStock,
              reservedAfter: product.reservedStock - item.quantity,
              referenceType: "TRANSACTION",
              referenceId: trx.id,
              notes: `Pelepasan stok tertahan & selesai ${trx.invoiceNumber}: ${params.reason}`,
              createdByUserId: params.userId,
            },
          });
        }

        return tx.transaction.update({
          where: { id: trx.id },
          data: { status: "COMPLETED" },
          include: { items: true },
        });
      }

      // CANCEL or RETURN
      if (trx.status === "CANCELLED" || trx.status === "RETURNED") {
        throw new BusinessError("Transaksi sudah pernah dibatalkan atau diretur.", 400);
      }
      if (params.action === "RETURN" && trx.status !== "COMPLETED") {
        throw new BusinessError("Hanya transaksi Selesai yang dapat diretur.", 400);
      }

      const wasReserved = trx.status === "RESERVED";
      const nextStatus = params.action === "CANCEL" ? "CANCELLED" : "RETURNED";
      const movementType = params.action === "CANCEL" ? "CANCEL_SALE" : "RETURN";

      for (const item of trx.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) continue;

        if (wasReserved) {
          const updated = await tx.product.updateMany({
            where: { id: product.id, reservedStock: { gte: item.quantity } },
            data: {
              availableStock: { increment: item.quantity },
              reservedStock: { decrement: item.quantity },
            },
          });
          if (updated.count !== 1) {
            throw new BusinessError(
              `Gagal mengembalikan stok tertahan untuk "${product.name}".`,
              409
            );
          }

          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: movementType,
              quantityDelta: item.quantity,
              reservedDelta: -item.quantity,
              availableBefore: product.availableStock,
              availableAfter: product.availableStock + item.quantity,
              reservedBefore: product.reservedStock,
              reservedAfter: product.reservedStock - item.quantity,
              referenceType: "RETURN",
              referenceId: trx.id,
              notes: `${params.action === "CANCEL" ? "Batal pesanan tertahan" : "Retur"} ${trx.invoiceNumber}: ${params.reason}`,
              createdByUserId: params.userId,
            },
          });
        } else {
          await tx.product.update({
            where: { id: product.id },
            data: { availableStock: { increment: item.quantity } },
          });

          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: movementType,
              quantityDelta: item.quantity,
              reservedDelta: 0,
              availableBefore: product.availableStock,
              availableAfter: product.availableStock + item.quantity,
              reservedBefore: product.reservedStock,
              reservedAfter: product.reservedStock,
              referenceType: "RETURN",
              referenceId: trx.id,
              notes: `${params.action === "CANCEL" ? "Batal transaksi" : "Retur barang"} ${trx.invoiceNumber}: ${params.reason}`,
              createdByUserId: params.userId,
            },
          });
        }
      }

      return tx.transaction.update({
        where: { id: trx.id },
        data: {
          status: nextStatus,
          cancelledAt: new Date(),
          cancelReason: params.reason,
        },
        include: { items: true },
      });
    },
    { maxWait: 5000, timeout: 15000 }
  );
}
