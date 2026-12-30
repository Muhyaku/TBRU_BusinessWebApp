import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Memulai reset & seeding data bersih TBRU Business Web App...");

  // 1. Bersihkan seluruh data transaksi, mutasi stok, opname, produk & kategori dummy
  await prisma.stockOpnameItem.deleteMany({});
  await prisma.stockOpname.deleteMany({});
  await prisma.stockMovement.deleteMany({});
  await prisma.transactionItem.deleteMany({});
  await prisma.transaction.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.category.deleteMany({});
  await prisma.session.deleteMany({});

  // 2. Pengaturan Toko (hanya dapat diubah oleh role DEVELOPER)
  await prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      storeName: "Toko Audio Mobil TBRU",
      warehouseName: "Gudang Utama",
      address: "Jl. Raya Soekarno-Hatta No. 128, Bandung",
      phone: "6281234567890",
      timezone: "Asia/Jakarta",
      receiptFooter:
        "Terima kasih telah berbelanja! Simpan nota digital ini sebagai bukti transaksi resmi.",
    },
  });

  // 3. Akun Login Default (STAFF, ADMIN, DEVELOPER)
  const adminHash = await bcrypt.hash("admin123", 10);
  const staffHash = await bcrypt.hash("kasir123", 10);
  const devHash = await bcrypt.hash("DevTbru#2026", 10);

  await prisma.user.upsert({
    where: { username: "admin" },
    update: {
      fullName: "Admin",
      role: "ADMIN",
      isActive: true,
    },
    create: {
      username: "admin",
      email: "admin@tbru.id",
      passwordHash: adminHash,
      fullName: "Admin",
      role: "ADMIN",
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { username: "kasir" },
    update: {
      fullName: "Staff Toko",
      role: "STAFF",
      isActive: true,
    },
    create: {
      username: "kasir",
      email: "kasir@tbru.id",
      passwordHash: staffHash,
      fullName: "Staff Toko",
      role: "STAFF",
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { username: "developer" },
    update: {
      fullName: "Developer",
      role: "DEVELOPER",
      isActive: true,
    },
    create: {
      username: "developer",
      email: "dev@tbru.id",
      passwordHash: devHash,
      fullName: "Developer",
      role: "DEVELOPER",
      isActive: true,
    },
  });

  // 4. Kategori Produk (khusus 3 produk testing)
  const powerAmpCategory = await prisma.category.create({
    data: {
      name: "Power Amplifier",
      description: "Power amplifier audio",
    },
  });

  const subwooferCategory = await prisma.category.create({
    data: {
      name: "Subwoofer",
      description: "Speaker subwoofer audio",
    },
  });

  // 5. HANYA 3 Produk Awal (kondisi pure baru selesai input stok awal — tanpa transaksi & mutasi dummy)
  const productsSeed = [
    {
      sku: "PCA-52",
      name: "PCA 5.2",
      variant: "Standar",
      categoryId: powerAmpCategory.id,
      unit: "pcs",
      sellingPrice: 850000,
      availableStock: 5,
      reservedStock: 0,
    },
    {
      sku: "ADS-6600K",
      name: "ADS 6600K",
      variant: "Standar",
      categoryId: subwooferCategory.id,
      unit: "pcs",
      sellingPrice: 1150000,
      availableStock: 10,
      reservedStock: 0,
    },
    {
      sku: "PUNCH-P881",
      name: "The Punch P-881",
      variant: "Standar",
      categoryId: powerAmpCategory.id,
      unit: "pcs",
      sellingPrice: 1450000,
      availableStock: 15,
      reservedStock: 0,
    },
  ];

  for (const p of productsSeed) {
    await prisma.product.create({ data: p });
  }

  console.log("Seeding bersih selesai!");
  console.log("Produk awal (3 item): PCA 5.2 (5), ADS 6600K (10), The Punch P-881 (15)");
  console.log("Transaksi, Mutasi Stok, Stock Opname: KOSONG (0 data)");
  console.log("Akun STAFF     : kasir / kasir@tbru.id       | password: kasir123");
  console.log("Akun ADMIN     : admin / admin@tbru.id       | password: admin123");
  console.log("Akun DEVELOPER : developer / dev@tbru.id     | password: DevTbru#2026");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
