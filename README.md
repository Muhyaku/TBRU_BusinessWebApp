# TBRU Business Web App

Aplikasi web bisnis terpadu (All-in-One Business Web App) untuk operasional harian toko fisik (**PC Toko / `STAFF`**), pengawasan gudang/kantor (**PC Gudang / `ADMIN`**), dan konsol konfigurasi sistem khusus (**`DEVELOPER`**).

## Akun Login Default (Hasil Seed)
| Role | Username | Email | Password | Arah Workspace |
| --- | --- | --- | --- | --- |
| `STAFF` (PC Toko) | `kasir` | `kasir@tbru.id` | `kasir123` | `/pos` (4 menu terkunci) |
| `ADMIN` (PC Gudang) | `admin` | `admin@tbru.id` | `admin123` | `/admin` (5 menu operasional) |
| `DEVELOPER` | `developer` | `dev@tbru.id` | `DevTbru#2026` | `/developer` (Pengaturan & Akun) |

## Data Produk Awal (Testing Workflow Bersih)
Hanya berisi 3 produk awal tanpa transaksi/mutasi stok dummy:
1. `PCA 5.2` — Power Amplifier (Stok awal: `5`)
2. `ADS 6600K` — Subwoofer (Stok awal: `10`)
3. `The Punch P-881` — Power Amplifier (Stok awal: `15`)

## Pembatasan Peran (RBAC)
- **`STAFF` (`/pos/*`):** Kasir & Order (tanpa field No. Pesanan Marketplace), Cek Stok, Riwayat Transaksi Hari Ini (`READ-ONLY`), Data Pelanggan.
- **`ADMIN` (`/admin/*`):** Dashboard Ringkasan, Pusat Stok & Stock Opname (Harga Jual Normal saja, tanpa HPP dan tanpa Batas Minimum Stok), Laporan & Transaksi, Pelanggan & Promo, Karyawan/Gaji/Jadwal. **Tidak bisa** mengakses Pengaturan & Akun.
- **`DEVELOPER` (`/developer`):** Akses eksklusif untuk mengubah nama usaha/toko, nomor WhatsApp bisnis, alamat lengkap, zona waktu, footer nota, template pesan nota/promo WA, serta manajemen akun login.
