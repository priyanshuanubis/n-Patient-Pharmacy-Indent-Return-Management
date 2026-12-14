import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
    const role = searchParams.get("role")?.trim() ?? "";
    const entityType = searchParams.get("entityType")?.trim() ?? "";
    const format = searchParams.get("format")?.trim() ?? "json";

    const logs = await prisma.auditLog.findMany({
      where: {
        ...(role && role !== "ALL" ? { actorRole: role } : {}),
        ...(entityType && entityType !== "ALL" ? { entityType } : {}),
      },
      orderBy: { timestamp: "desc" },
      take: 250,
    });

    const filtered = q
      ? logs.filter(
          (l) =>
            l.entityId.toLowerCase().includes(q) ||
            l.action.toLowerCase().includes(q) ||
            l.actorName.toLowerCase().includes(q) ||
            l.metadataJson.toLowerCase().includes(q) ||
            (l.signatureHash?.toLowerCase().includes(q) ?? false)
        )
      : logs;

    if (format === "csv") {
      const header = [
        "Timestamp",
        "EntityType",
        "EntityID",
        "Action",
        "ActorName",
        "ActorRole",
        "IPAddress",
        "SignatureHash",
        "Metadata",
      ].join(",");

      const rows = filtered.map((l) =>
        [
          l.timestamp.toISOString(),
          l.entityType,
          l.entityId,
          l.action,
          `"${l.actorName.replace(/"/g, '""')}"`,
          l.actorRole,
          l.ipAddress,
          l.signatureHash ?? "",
          `"${l.metadataJson.replace(/"/g, '""')}"`,
        ].join(",")
      );

      const csv = [header, ...rows].join("\n");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="pharmflow-nabh-audit-${new Date()
            .toISOString()
            .slice(0, 10)}.csv"`,
        },
      });
    }

    return NextResponse.json(filtered);
  } catch (error) {
    console.error("GET /api/audit-logs error:", error);
    return NextResponse.json({ error: "Failed to load audit logs" }, { status: 500 });
  }
}
