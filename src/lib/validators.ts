import { z } from "zod";
import { CHANNELS, PAYMENT_METHODS, ROLES, SHIFTS } from "./constants";

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Email atau username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter").max(60),
  description: z.string().trim().max(200).optional().nullable(),
});

export const productCreateSchema = z.object({
  sku: z.string().trim().min(2, "SKU wajib diisi").max(40),
  name: z.string().trim().min(2, "Nama produk wajib diisi").max(120),
  variant: z.string().trim().max(80).default("Standar"),
  categoryId: z.string().min(1, "Kategori wajib dipilih"),
  unit: z.string().trim().min(1).max(20).default("pcs"),
  sellingPrice: z.coerce.number().int().min(0, "Harga jual normal tidak boleh negatif"),
  availableStock: z.coerce.number().int().min(0, "Stok awal tidak boleh negatif").default(0),
  reservedStock: z.coerce.number().int().min(0, "Stok tertahan tidak boleh negatif").default(0),
  isActive: z.boolean().default(true),
});

export const productUpdateSchema = z.object({
  sku: z.string().trim().min(2).max(40).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  variant: z.string().trim().max(80).optional(),
  categoryId: z.string().min(1).optional(),
  unit: z.string().trim().min(1).max(20).optional(),
  sellingPrice: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const customerSchema = z.object({
  name: z.string().trim().min(2, "Nama pelanggan minimal 2 karakter").max(100),
  phone: z.string().trim().min(8, "Nomor WhatsApp minimal 8 digit").max(25),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const transactionItemInputSchema = z.object({
  productId: z.string().min(1, "Produk wajib dipilih"),
  quantity: z.coerce.number().int().min(1, "Jumlah minimal 1").max(99999),
  unitFinalPrice: z.coerce.number().int().min(0, "Harga deal tidak boleh negatif").optional(),
  warrantyNote: z.string().trim().max(160, "Catatan garansi maksimal 160 karakter").optional().nullable(),
});

export const createTransactionSchema = z.object({
  channel: z.enum(CHANNELS),
  customerId: z.string().optional().nullable(),
  customerName: z.string().trim().max(100).optional().nullable(),
  customerPhone: z.string().trim().max(25).optional().nullable(),
  customerNotes: z.string().trim().max(250).optional().nullable(),
  paymentMethod: z.enum(PAYMENT_METHODS),
  orderMode: z.enum(["COMPLETED", "RESERVED"]).default("COMPLETED"),
  discountAmount: z.coerce.number().int().min(0, "Diskon tidak boleh negatif").default(0),
  amountPaid: z.coerce.number().int().min(0).default(0),
  notes: z.string().trim().max(400).optional().nullable(),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), // Hanya dipakai ADMIN untuk nota khusus
  items: z.array(transactionItemInputSchema).min(1, "Minimal pilih 1 produk"),
});

export const restockSchema = z.object({
  productId: z.string().min(1, "Produk wajib dipilih"),
  quantity: z.coerce.number().int().min(1, "Jumlah restok minimal 1").max(99999),
  purchasePrice: z.coerce.number().int().min(0, "Harga beli/modal tidak boleh negatif"),
  receivedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal masuk barang wajib format YYYY-MM-DD"),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const stockOpnameSchema = z.object({
  notes: z.string().trim().max(300).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        physicalStock: z.coerce.number().int().min(0, "Stok fisik tidak boleh negatif"),
        reason: z.string().trim().max(200).optional().nullable(),
      })
    )
    .min(1, "Minimal 1 produk untuk stock opname"),
});

export const transactionActionSchema = z.object({
  action: z.enum(["COMPLETE_RESERVED", "CANCEL", "RETURN"]),
  reason: z.string().trim().min(3, "Alasan wajib diisi minimal 3 karakter").max(300),
});

export const employeeCreateSchema = z.object({
  employeeCode: z.string().trim().min(2).max(30),
  fullName: z.string().trim().min(2, "Nama karyawan wajib diisi").max(100),
  position: z.string().trim().min(2, "Jabatan wajib diisi").max(60),
  phone: z.string().trim().max(25).optional().nullable(),
  joinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal YYYY-MM-DD"),
  isActive: z.boolean().default(true),
  baseSalary: z.coerce.number().int().min(0).default(0),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const scheduleUpsertSchema = z.object({
  employeeId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  shift: z.enum(SHIFTS),
  notes: z.string().trim().max(200).optional().nullable(),
});

export const payrollUpsertSchema = z.object({
  employeeId: z.string().min(1),
  periodMonth: z.string().regex(/^\d{4}-\d{2}$/),
  baseSalary: z.coerce.number().int().min(0),
  commission: z.coerce.number().int().min(0).default(0),
  allowance: z.coerce.number().int().min(0).default(0),
  deduction: z.coerce.number().int().min(0).default(0),
  status: z.enum(["UNPAID", "PAID"]).default("UNPAID"),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const settingsUpdateSchema = z.object({
  storeName: z.string().trim().min(2).max(100),
  warehouseName: z.string().trim().min(2).max(100),
  address: z.string().trim().min(3).max(250),
  phone: z.string().trim().min(6).max(25),
  timezone: z.string().trim().min(3).max(50).default("Asia/Jakarta"),
  receiptFooter: z.string().trim().max(400),
  waReceiptTemplate: z.string().trim().min(10).max(2000),
  waPromoTemplate: z.string().trim().min(10).max(1000),
});

export const userCreateSchema = z.object({
  username: z.string().trim().min(3, "Username minimal 3 karakter").max(40).regex(/^[a-zA-Z0-9._-]+$/, "Username hanya boleh huruf, angka, titik, garis bawah, atau strip"),
  email: z.string().trim().email("Format email tidak valid"),
  fullName: z.string().trim().min(2).max(100),
  role: z.enum(ROLES),
  password: z.string().min(6, "Password minimal 6 karakter").max(100),
  isActive: z.boolean().default(true),
});

export const userUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().optional(),
  role: z.enum(ROLES).optional(),
  password: z.string().min(6).max(100).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});
