import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const {
      decision,
      actorName,
    }: {
      decision: "Verified" | "Rejected";
      actorName?: string;
    } = body;

    if (!["Verified", "Rejected"].includes(decision)) {
      return NextResponse.json({ error: "Decision must be Verified or Rejected" }, { status: 400 });
    }

    const existing = await prisma.returnRequest.findUnique({
      where: { id },
      include: {
        indent: { include: { patient: true } },
        medication: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Return request not found" }, { status: 404 });
    }

    if (existing.status !== "Pending") {
      return NextResponse.json(
        { error: `Return request already ${existing.status}` },
        { status: 400 }
      );
    }

    const now = new Date();
    const actor = actorName?.trim() || "Pharm. Karthik Rao";
    const shouldRestock = decision === "Verified" && existing.reason !== "Expired";

    const updated = await prisma.$transaction(async (tx) => {
      if (shouldRestock) {
        await tx.medication.update({
          where: { id: existing.medicationId },
          data: {
            stockQty: {
              increment: existing.qtyReturned,
            },
          },
        });
      }

      return tx.returnRequest.update({
        where: { id },
        data: {
          status: decision,
          reconciledAt: now,
          reconciledBy: actor,
          creditAmount: decision === "Verified" ? existing.creditAmount : 0,
        },
        include: {
          indent: { include: { patient: true } },
          medication: true,
        },
      });
    });

    await recordAuditLog({
      entityType: "ReturnRequest",
      entityId: updated.returnNumber,
      action:
        decision === "Verified"
          ? shouldRestock
            ? "RETURN_VERIFIED_RESTOCKED"
            : "RETURN_VERIFIED_QUARANTINED"
          : "RETURN_REJECTED",
      actorName: actor,
      actorRole: "Pharmacist",
      metadata: {
        medicationCode: existing.medication.code,
        qtyReturned: existing.qtyReturned,
        restocked: shouldRestock,
        creditAmount: updated.creditAmount,
        patientMrn: existing.indent.patient.mrn,
        reason: existing.reason,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/returns/[id] error:", error);
    return NextResponse.json({ error: "Failed to reconcile return" }, { status: 500 });
  }
}
