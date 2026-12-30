import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth";
import { categorySchema } from "@/lib/validators";

export async function GET() {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Nama kategori tidak valid." },
        { status: 400 }
      );
    }

    const exists = await prisma.category.findUnique({ where: { name: parsed.data.name } });
    if (exists) {
      return NextResponse.json({ error: "Kategori tersebut sudah ada." }, { status: 409 });
    }

    const category = await prisma.category.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
      },
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("Admin category POST error:", err);
    return NextResponse.json({ error: "Gagal membuat kategori." }, { status: 500 });
  }
}
