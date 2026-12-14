import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const medications = await prisma.medication.findMany({
      orderBy: [{ isHighAlert: "desc" }, { name: "asc" }],
    });
    return NextResponse.json(medications);
  } catch (error) {
    console.error("GET /api/medications error:", error);
    return NextResponse.json({ error: "Failed to load medications" }, { status: 500 });
  }
}
