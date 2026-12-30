import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TBRU Bisnis — Kasir Toko & Manajemen Gudang Terpadu",
  description:
    "Aplikasi web bisnis terpadu untuk operasional toko fisik (PC Toko), penjualan marketplace online, dan manajemen stok gudang.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="font-sans antialiased bg-[#f4f6f9] text-slate-900 min-h-screen">
        {children}
      </body>
    </html>
  );
}
