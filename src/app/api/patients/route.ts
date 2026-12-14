import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
    const patients = await prisma.patient.findMany({
      orderBy: { ward: "asc" },
      include: {
        indents: {
          where: {
            priority: "ROUTINE",
            status: { in: ["Submitted", "Verified"] },
            createdAt: { gte: thirtyMinsAgo },
          },
          include: {
            items: {
              include: { medication: true },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
    return NextResponse.json(patients);
  } catch (error) {
    console.error("GET /api/patients error:", error);
    return NextResponse.json({ error: "Failed to load patients" }, { status: 500 });
  }
}
