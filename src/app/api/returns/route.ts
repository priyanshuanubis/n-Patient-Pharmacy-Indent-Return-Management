import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    const returns = await prisma.returnRequest.findMany({
      include: {
        indent: {
          include: { patient: true },
        },
        medication: true,
      },
      orderBy: [{ createdAt: "desc" }],
    });
    return NextResponse.json(returns);
  } catch (error) {
    console.error("GET /api/returns error:", error);
    return NextResponse.json({ error: "Failed to load return requests" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      indentId,
      medicationId,
      qtyReturned,
      reason,
      notes,
      actorName,
    }: {
      indentId: string;
      medicationId: string;
      qtyReturned: number;
      reason: string;
      notes?: string;
      actorName?: string;
    } = body;

    if (!indentId || !medicationId || !qtyReturned || qtyReturned <= 0 || !reason) {
      return NextResponse.json(
        { error: "Indent, medication, positive quantity, and reason are required" },
        { status: 400 }
      );
    }

    const [indent, medication] = await Promise.all([
      prisma.indent.findUnique({ where: { id: indentId }, include: { patient: true } }),
      prisma.medication.findUnique({ where: { id: medicationId } }),
    ]);

    if (!indent || !medication) {
      return NextResponse.json({ error: "Indent or medication not found" }, { status: 404 });
    }

    const count = await prisma.returnRequest.count();
    const returnNumber = `RET-2026-${String(501 + count).padStart(4, "0")}`;
    const creditAmount = Number((Number(qtyReturned) * medication.unitPrice).toFixed(2));
    const actor = actorName?.trim() || "Nurse Priya Nair";

    const created = await prisma.returnRequest.create({
      data: {
        returnNumber,
        indentId,
        medicationId,
        qtyReturned: Number(qtyReturned),
        reason,
        status: "Pending",
        creditAmount,
        notes: notes?.trim() || null,
      },
      include: {
        indent: { include: { patient: true } },
        medication: true,
      },
    });

    await recordAuditLog({
      entityType: "ReturnRequest",
      entityId: created.returnNumber,
      action: "RETURN_INITIATED",
      actorName: actor,
      actorRole: "Ward Nurse",
      metadata: {
        indentNumber: indent.indentNumber,
        patientMrn: indent.patient.mrn,
        medicationCode: medication.code,
        medicationName: medication.name,
        qtyReturned: Number(qtyReturned),
        reason,
        estimatedCredit: creditAmount,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST /api/returns error:", error);
    return NextResponse.json({ error: "Failed to initiate return request" }, { status: 500 });
  }
}
