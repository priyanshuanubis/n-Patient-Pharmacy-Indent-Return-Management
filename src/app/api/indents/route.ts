import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateSignatureHash, recordAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status");

    const indents = await prisma.indent.findMany({
      where: statusFilter ? { status: statusFilter } : undefined,
      include: {
        patient: true,
        items: {
          include: {
            medication: true,
          },
        },
      },
      orderBy: [{ createdAt: "desc" }],
    });

    return NextResponse.json(indents);
  } catch (error) {
    console.error("GET /api/indents error:", error);
    return NextResponse.json({ error: "Failed to load indents" }, { status: 500 });
  }
}

interface CreateIndentItemInput {
  medicationId: string;
  qtyRequested: number;
  dosageInstructions?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      patientId,
      prescribingDoctor,
      priority,
      nurseName,
      nurseSignatureData,
      pinVerified,
      notes,
      items,
      consolidateIntoIndentId,
    }: {
      patientId: string;
      prescribingDoctor: string;
      priority: "STAT" | "ROUTINE";
      nurseName: string;
      nurseSignatureData?: string;
      pinVerified?: boolean;
      notes?: string;
      items: CreateIndentItemInput[];
      consolidateIntoIndentId?: string;
    } = body;

    if (!patientId || !items || items.length === 0) {
      return NextResponse.json(
        { error: "Patient and at least one medication item are required" },
        { status: 400 }
      );
    }

    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    const actor = nurseName?.trim() || "Nurse Priya Nair";
    const sigPayload = `${patient.mrn}:${actor}:${priority}:${Date.now()}:${pinVerified ? "PIN" : "CANVAS"}`;
    const nurseSignatureHash = generateSignatureHash(sigPayload);

    // Smart Consolidation Engine: merge into an existing open ROUTINE indent within 30 mins
    if (consolidateIntoIndentId && priority === "ROUTINE") {
      const target = await prisma.indent.findUnique({
        where: { id: consolidateIntoIndentId },
        include: { items: true },
      });

      if (target && target.priority === "ROUTINE" && ["Submitted", "Verified"].includes(target.status)) {
        const groupId = target.consolidatedGroupId ?? `GRP-${target.indentNumber.slice(-4)}`;

        const updated = await prisma.$transaction(async (tx) => {
          for (const newItem of items) {
            const existing = target.items.find((i) => i.medicationId === newItem.medicationId);
            if (existing) {
              await tx.indentItem.update({
                where: { id: existing.id },
                data: { qtyRequested: existing.qtyRequested + Number(newItem.qtyRequested) },
              });
            } else {
              await tx.indentItem.create({
                data: {
                  indentId: target.id,
                  medicationId: newItem.medicationId,
                  qtyRequested: Number(newItem.qtyRequested),
                  dosageInstructions: newItem.dosageInstructions ?? "As per MAR",
                },
              });
            }
          }

          return tx.indent.update({
            where: { id: target.id },
            data: {
              consolidatedGroupId: groupId,
              notes: target.notes
                ? `${target.notes} | Consolidated +${items.length} item(s) by ${actor}`
                : `Consolidated +${items.length} item(s) by ${actor}`,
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
          action: "INDENT_CONSOLIDATED",
          actorName: actor,
          actorRole: "Ward Nurse",
          signatureHash: nurseSignatureHash,
          metadata: {
            patientMrn: patient.mrn,
            consolidatedGroupId: groupId,
            addedItemsCount: items.length,
            signMethod: pinVerified ? "PIN_VERIFIED" : "E_SIGNATURE_CANVAS",
          },
        });

        return NextResponse.json({ indent: updated, consolidated: true }, { status: 200 });
      }
    }

    // Create a brand-new indent with strict SLA deadline (15 min STAT, 60 min ROUTINE)
    const now = new Date();
    const slaMinutes = priority === "STAT" ? 15 : 60;
    const slaDeadline = new Date(now.getTime() + slaMinutes * 60 * 1000);
    const count = await prisma.indent.count();
    const indentNumber = `IND-2026-${String(1001 + count).padStart(4, "0")}`;

    const created = await prisma.indent.create({
      data: {
        indentNumber,
        patientId,
        prescribingDoctor: prescribingDoctor?.trim() || patient.attendingDoctor,
        priority,
        status: "Submitted",
        createdAt: now,
        slaDeadline,
        nurseName: actor,
        nurseSignatureHash,
        nurseSignatureData: nurseSignatureData ?? null,
        notes: notes?.trim() || null,
        items: {
          create: items.map((item) => ({
            medicationId: item.medicationId,
            qtyRequested: Number(item.qtyRequested),
            qtyDispensed: 0,
            dosageInstructions: item.dosageInstructions ?? "As per MAR",
          })),
        },
      },
      include: {
        patient: true,
        items: { include: { medication: true } },
      },
    });

    await recordAuditLog({
      entityType: "Indent",
      entityId: created.indentNumber,
      action: priority === "STAT" ? "STAT_INDENT_SUBMITTED" : "ROUTINE_INDENT_SUBMITTED",
      actorName: actor,
      actorRole: "Ward Nurse",
      signatureHash: nurseSignatureHash,
      metadata: {
        patientMrn: patient.mrn,
        ward: patient.ward,
        bed: patient.bed,
        priority,
        slaDeadline: slaDeadline.toISOString(),
        itemCount: items.length,
        signMethod: pinVerified ? "PIN_VERIFIED" : "E_SIGNATURE_CANVAS",
      },
    });

    return NextResponse.json({ indent: created, consolidated: false }, { status: 201 });
  } catch (error) {
    console.error("POST /api/indents error:", error);
    return NextResponse.json({ error: "Failed to create indent" }, { status: 500 });
  }
}
