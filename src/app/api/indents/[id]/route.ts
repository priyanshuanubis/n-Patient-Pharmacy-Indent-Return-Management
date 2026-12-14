import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

const VALID_TRANSITIONS: Record<string, string[]> = {
  Submitted: ["Verified"],
  Verified: ["Dispensed"],
  Dispensed: ["Dispatched"],
  Dispatched: ["Received at Ward"],
  "Received at Ward": [],
};

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const {
      nextStatus,
      actorName,
      actorRole,
      barcodeVerified,
      scannedCode,
    }: {
      nextStatus: string;
      actorName?: string;
      actorRole?: "Ward Nurse" | "Pharmacist" | "Pharmacy Admin";
      barcodeVerified?: boolean;
      scannedCode?: string;
    } = body;

    const indent = await prisma.indent.findUnique({
      where: { id },
      include: {
        patient: true,
        items: { include: { medication: true } },
      },
    });

    if (!indent) {
      return NextResponse.json({ error: "Indent not found" }, { status: 404 });
    }

    const allowed = VALID_TRANSITIONS[indent.status] ?? [];
    if (!allowed.includes(nextStatus)) {
      return NextResponse.json(
        { error: `Invalid transition from ${indent.status} to ${nextStatus}` },
        { status: 400 }
      );
    }

    const now = new Date();
    const actor =
      actorName?.trim() ||
      (nextStatus === "Received at Ward" ? indent.nurseName : "Pharm. Karthik Rao");
    const role =
      actorRole || (nextStatus === "Received at Ward" ? "Ward Nurse" : "Pharmacist");

    const updated = await prisma.$transaction(async (tx) => {
      // Decrement medication stock when transitioning to Dispensed
      if (nextStatus === "Dispensed") {
        for (const item of indent.items) {
          await tx.indentItem.update({
            where: { id: item.id },
            data: { qtyDispensed: item.qtyRequested },
          });
          await tx.medication.update({
            where: { id: item.medicationId },
            data: {
              stockQty: {
                decrement: item.qtyRequested,
              },
            },
          });
        }
      }

      return tx.indent.update({
        where: { id },
        data: {
          status: nextStatus,
          pharmacistId: role === "Pharmacist" ? actor : indent.pharmacistId,
          verifiedAt: nextStatus === "Verified" ? now : indent.verifiedAt,
          dispensedAt: nextStatus === "Dispensed" ? now : indent.dispensedAt,
          dispatchedAt: nextStatus === "Dispatched" ? now : indent.dispatchedAt,
          receivedAt: nextStatus === "Received at Ward" ? now : indent.receivedAt,
        },
        include: {
          patient: true,
          items: { include: { medication: true } },
        },
      });
    });

    await recordAuditLog({
      entityType: "Indent",
      entityId: updated.indentNumber,
      action: `INDENT_${nextStatus.toUpperCase().replace(/\s+/g, "_")}`,
      actorName: actor,
      actorRole: role,
      metadata: {
        previousStatus: indent.status,
        newStatus: nextStatus,
        priority: indent.priority,
        barcodeVerified: Boolean(barcodeVerified),
        scannedCode: scannedCode ?? null,
        patientMrn: indent.patient.mrn,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/indents/[id] error:", error);
    return NextResponse.json({ error: "Failed to update indent status" }, { status: 500 });
  }
}
