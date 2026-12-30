import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { transactionActionSchema } from "@/lib/validators";
import { BusinessError, executeAdminTransactionAction } from "@/lib/stock-service";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = transactionActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Aksi transaksi tidak valid." },
        { status: 400 }
      );
    }

    const updated = await executeAdminTransactionAction({
      transactionId: id,
      action: parsed.data.action,
      reason: parsed.data.reason,
      userId: session.user.id,
    });

    return NextResponse.json({ transaction: updated });
  } catch (err) {
    if (err instanceof BusinessError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Admin transaction PATCH error:", err);
    return NextResponse.json(
      { error: "Gagal memproses koreksi/aksi transaksi." },
      { status: 500 }
    );
  }
}
