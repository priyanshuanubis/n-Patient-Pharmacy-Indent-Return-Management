import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

function sigHash(seed: string) {
  return crypto.createHash("sha256").update(seed).digest("hex").slice(0, 16).toUpperCase();
}

function minsAgo(mins: number) {
  return new Date(Date.now() - mins * 60 * 1000);
}

function minsFromNow(mins: number) {
  return new Date(Date.now() + mins * 60 * 1000);
}

async function main() {
  console.log("Cleaning existing database...");
  await prisma.auditLog.deleteMany();
  await prisma.returnRequest.deleteMany();
  await prisma.indentItem.deleteMany();
  await prisma.indent.deleteMany();
  await prisma.medication.deleteMany();
  await prisma.patient.deleteMany();

  console.log("Seeding 15 in-patients...");
  const patientsData = [
    { mrn: "MRN-2026-1001", name: "Aarav Mehta", ward: "ICU-A", bed: "ICU-01", attendingDoctor: "Dr. R. Deshmukh", admissionDate: minsAgo(60 * 24 * 4) },
    { mrn: "MRN-2026-1002", name: "Kavita Krishnan", ward: "ICU-A", bed: "ICU-04", attendingDoctor: "Dr. R. Deshmukh", admissionDate: minsAgo(60 * 24 * 2) },
    { mrn: "MRN-2026-1003", name: "Rohan Verma", ward: "Cardiology", bed: "CARD-12", attendingDoctor: "Dr. S. Iyer", admissionDate: minsAgo(60 * 24 * 3) },
    { mrn: "MRN-2026-1004", name: "Meenakshi Sundaram", ward: "Cardiology", bed: "CARD-08", attendingDoctor: "Dr. S. Iyer", admissionDate: minsAgo(60 * 24 * 5) },
    { mrn: "MRN-2026-1005", name: "Vikramaditya Rao", ward: "Oncology", bed: "ONC-03", attendingDoctor: "Dr. N. Kapoor", admissionDate: minsAgo(60 * 24 * 7) },
    { mrn: "MRN-2026-1006", name: "Fatima Begum", ward: "Oncology", bed: "ONC-11", attendingDoctor: "Dr. N. Kapoor", admissionDate: minsAgo(60 * 24 * 1) },
    { mrn: "MRN-2026-1007", name: "Siddharth Joshi", ward: "Orthopedics", bed: "ORTHO-05", attendingDoctor: "Dr. V. Malhotra", admissionDate: minsAgo(60 * 24 * 6) },
    { mrn: "MRN-2026-1008", name: "Ananya Chatterjee", ward: "Orthopedics", bed: "ORTHO-14", attendingDoctor: "Dr. V. Malhotra", admissionDate: minsAgo(60 * 24 * 2) },
    { mrn: "MRN-2026-1009", name: "Harpreet Singh", ward: "General Surgery", bed: "SURG-02", attendingDoctor: "Dr. A. Kulkarni", admissionDate: minsAgo(60 * 24 * 3) },
    { mrn: "MRN-2026-1010", name: "Lakshmi Narayanan", ward: "General Surgery", bed: "SURG-09", attendingDoctor: "Dr. A. Kulkarni", admissionDate: minsAgo(60 * 24 * 4) },
    { mrn: "MRN-2026-1011", name: "Devika Menon", ward: "Medical Ward 3", bed: "MED3-06", attendingDoctor: "Dr. P. Bhatia", admissionDate: minsAgo(60 * 24 * 5) },
    { mrn: "MRN-2026-1012", name: "Arjun Nair", ward: "Medical Ward 3", bed: "MED3-15", attendingDoctor: "Dr. P. Bhatia", admissionDate: minsAgo(60 * 24 * 1) },
    { mrn: "MRN-2026-1013", name: "Zoya Khan", ward: "NICU", bed: "NICU-02", attendingDoctor: "Dr. M. Sengupta", admissionDate: minsAgo(60 * 24 * 8) },
    { mrn: "MRN-2026-1014", name: "Prakash Rajagopal", ward: "ICU-B", bed: "ICUB-07", attendingDoctor: "Dr. R. Deshmukh", admissionDate: minsAgo(60 * 24 * 2) },
    { mrn: "MRN-2026-1015", name: "Sunita Deshpande", ward: "Medical Ward 2", bed: "MED2-10", attendingDoctor: "Dr. P. Bhatia", admissionDate: minsAgo(60 * 24 * 3) },
  ];

  const patients: Awaited<ReturnType<typeof prisma.patient.create>>[] = [];
  for (const p of patientsData) {
    patients.push(await prisma.patient.create({ data: p }));
  }

  console.log("Seeding 30 medications...");
  const medsData = [
    { code: "MED-001", name: "Noradrenaline 4mg/2mL", dosageForm: "IV Ampoule", category: "Vasopressor", stockQty: 140, unitPrice: 18.5, isHighAlert: true },
    { code: "MED-002", name: "Heparin Sodium 5000 IU/mL", dosageForm: "IV Vial", category: "Anticoagulant", stockQty: 220, unitPrice: 12.0, isHighAlert: true },
    { code: "MED-003", name: "Insulin Regular 100 IU/mL", dosageForm: "SubQ/IV Vial", category: "Endocrine", stockQty: 185, unitPrice: 15.75, isHighAlert: true },
    { code: "MED-004", name: "Potassium Chloride 15% 10mL", dosageForm: "IV Concentrate", category: "Electrolyte", stockQty: 95, unitPrice: 4.5, isHighAlert: true },
    { code: "MED-005", name: "Fentanyl Citrate 100mcg/2mL", dosageForm: "IV Ampoule", category: "Analgesic", stockQty: 65, unitPrice: 24.0, isHighAlert: true },
    { code: "MED-006", name: "Meropenem 1g", dosageForm: "IV Powder Vial", category: "Antibiotic", stockQty: 310, unitPrice: 28.0, isHighAlert: false },
    { code: "MED-007", name: "Piperacillin + Tazobactam 4.5g", dosageForm: "IV Vial", category: "Antibiotic", stockQty: 420, unitPrice: 19.5, isHighAlert: false },
    { code: "MED-008", name: "Ceftriaxone 1g", dosageForm: "IV Vial", category: "Antibiotic", stockQty: 540, unitPrice: 7.25, isHighAlert: false },
    { code: "MED-009", name: "Vancomycin 500mg", dosageForm: "IV Vial", category: "Antibiotic", stockQty: 160, unitPrice: 22.0, isHighAlert: true },
    { code: "MED-010", name: "Pantoprazole 40mg", dosageForm: "IV Vial", category: "GI", stockQty: 600, unitPrice: 3.8, isHighAlert: false },
    { code: "MED-011", name: "Ondansetron 4mg/2mL", dosageForm: "IV Ampoule", category: "Antiemetic", stockQty: 480, unitPrice: 2.9, isHighAlert: false },
    { code: "MED-012", name: "Paracetamol 1g/100mL", dosageForm: "IV Infusion", category: "Analgesic", stockQty: 520, unitPrice: 5.5, isHighAlert: false },
    { code: "MED-013", name: "Enoxaparin 40mg/0.4mL", dosageForm: "Pre-filled Syringe", category: "Anticoagulant", stockQty: 260, unitPrice: 14.2, isHighAlert: true },
    { code: "MED-014", name: "Furosemide 20mg/2mL", dosageForm: "IV Ampoule", category: "Diuretic", stockQty: 390, unitPrice: 2.1, isHighAlert: false },
    { code: "MED-015", name: "Amiodarone 150mg/3mL", dosageForm: "IV Ampoule", category: "Antiarrhythmic", stockQty: 110, unitPrice: 16.4, isHighAlert: true },
    { code: "MED-016", name: "Atorvastatin 40mg", dosageForm: "Oral Tablet", category: "Cardiovascular", stockQty: 800, unitPrice: 1.2, isHighAlert: false },
    { code: "MED-017", name: "Clopidogrel 75mg", dosageForm: "Oral Tablet", category: "Antiplatelet", stockQty: 750, unitPrice: 1.5, isHighAlert: false },
    { code: "MED-018", name: "Metoprolol Succinate 50mg", dosageForm: "Oral Tablet", category: "Cardiovascular", stockQty: 640, unitPrice: 1.8, isHighAlert: false },
    { code: "MED-019", name: "Levetiracetam 500mg/5mL", dosageForm: "IV Vial", category: "Anticonvulsant", stockQty: 195, unitPrice: 13.0, isHighAlert: false },
    { code: "MED-020", name: "Hydrocortisone 100mg", dosageForm: "IV Vial", category: "Corticosteroid", stockQty: 340, unitPrice: 4.9, isHighAlert: false },
    { code: "MED-021", name: "Dexamethasone 4mg/mL", dosageForm: "IV Vial", category: "Corticosteroid", stockQty: 410, unitPrice: 3.1, isHighAlert: false },
    { code: "MED-022", name: "Magnesium Sulfate 50% 2mL", dosageForm: "IV Ampoule", category: "Electrolyte", stockQty: 230, unitPrice: 2.75, isHighAlert: true },
    { code: "MED-023", name: "Human Albumin 20% 100mL", dosageForm: "IV Bottle", category: "Plasma Expander", stockQty: 85, unitPrice: 68.0, isHighAlert: false },
    { code: "MED-024", name: "Linezolid 600mg/300mL", dosageForm: "IV Bag", category: "Antibiotic", stockQty: 130, unitPrice: 26.5, isHighAlert: false },
    { code: "MED-025", name: "Dexmedetomidine 200mcg/2mL", dosageForm: "IV Vial", category: "Sedative", stockQty: 75, unitPrice: 32.0, isHighAlert: true },
    { code: "MED-026", name: "Paclitaxel 100mg", dosageForm: "IV Concentrate", category: "Oncology", stockQty: 40, unitPrice: 95.0, isHighAlert: true },
    { code: "MED-027", name: "Filgrastim 300mcg", dosageForm: "Pre-filled Syringe", category: "Oncology", stockQty: 55, unitPrice: 74.0, isHighAlert: false },
    { code: "MED-028", name: "Sodium Chloride 0.9% 500mL", dosageForm: "IV Fluid Bag", category: "IV Fluid", stockQty: 1200, unitPrice: 1.9, isHighAlert: false },
    { code: "MED-029", name: "Ringer Lactate 500mL", dosageForm: "IV Fluid Bag", category: "IV Fluid", stockQty: 980, unitPrice: 2.1, isHighAlert: false },
    { code: "MED-030", name: "Morphine Sulfate 10mg/mL", dosageForm: "IV Ampoule", category: "Opioid", stockQty: 48, unitPrice: 19.0, isHighAlert: true },
  ];

  const meds: Awaited<ReturnType<typeof prisma.medication.create>>[] = [];
  for (const m of medsData) {
    meds.push(await prisma.medication.create({ data: m }));
  }

  console.log("Seeding 40 indents (active + historical)...");
  const nurses = [
    "Nurse Priya Nair",
    "Nurse Anjali Menon",
    "Nurse Rahul Sharma",
    "Nurse Deepa Thomas",
    "Nurse Sneha Kulkarni",
  ];
  const pharmacists = [
    "Pharm. Karthik Rao",
    "Pharm. Neha Verma",
    "Pharm. Suresh Babu",
  ];

  const createdIndents = [];

  // 10 Active Indents (mix of STAT and ROUTINE with varying live SLA timers)
  const activeConfigs = [
    // Urgent STAT indents (<5 min remaining or just created)
    { pIdx: 0, priority: "STAT", status: "Submitted", createdMinsAgo: 12, slaMins: 15, medIdxs: [0, 3], qtys: [2, 4] },
    { pIdx: 13, priority: "STAT", status: "Verified", createdMinsAgo: 11, slaMins: 15, medIdxs: [14, 1], qtys: [2, 3] },
    { pIdx: 2, priority: "STAT", status: "Submitted", createdMinsAgo: 6, slaMins: 15, medIdxs: [14, 12], qtys: [1, 2] },
    { pIdx: 12, priority: "STAT", status: "Dispensed", createdMinsAgo: 4, slaMins: 15, medIdxs: [8, 27], qtys: [1, 2] },
    // Active ROUTINE indents (including one created 10 mins ago for pIdx 3 so Smart Consolidation triggers!)
    { pIdx: 3, priority: "ROUTINE", status: "Submitted", createdMinsAgo: 10, slaMins: 60, medIdxs: [15, 16, 17], qtys: [5, 5, 5] },
    { pIdx: 4, priority: "ROUTINE", status: "Submitted", createdMinsAgo: 48, slaMins: 60, medIdxs: [25, 10], qtys: [1, 4] },
    { pIdx: 6, priority: "ROUTINE", status: "Verified", createdMinsAgo: 35, slaMins: 60, medIdxs: [11, 7], qtys: [4, 3] },
    { pIdx: 8, priority: "ROUTINE", status: "Dispensed", createdMinsAgo: 25, slaMins: 60, medIdxs: [6, 9], qtys: [3, 4] },
    { pIdx: 10, priority: "ROUTINE", status: "Dispatched", createdMinsAgo: 20, slaMins: 60, medIdxs: [18, 27], qtys: [2, 3] },
    { pIdx: 1, priority: "ROUTINE", status: "Submitted", createdMinsAgo: 8, slaMins: 60, medIdxs: [2, 21], qtys: [2, 3] },
  ];

  for (let i = 0; i < activeConfigs.length; i++) {
    const cfg = activeConfigs[i];
    const pat = patients[cfg.pIdx];
    const createdAt = minsAgo(cfg.createdMinsAgo);
    const slaDeadline = new Date(createdAt.getTime() + cfg.slaMins * 60 * 1000);
    const indentNumber = `IND-2026-${String(1001 + i).padStart(4, "0")}`;
    const nurseName = nurses[i % nurses.length];
    const nurseSignatureHash = sigHash(`${indentNumber}-${nurseName}-${pat.mrn}`);
    const pharmacistId = cfg.status !== "Submitted" ? pharmacists[i % pharmacists.length] : null;

    const indent = await prisma.indent.create({
      data: {
        indentNumber,
        patientId: pat.id,
        prescribingDoctor: pat.attendingDoctor,
        priority: cfg.priority,
        status: cfg.status,
        createdAt,
        slaDeadline,
        verifiedAt: ["Verified", "Dispensed", "Dispatched", "Received at Ward"].includes(cfg.status)
          ? new Date(createdAt.getTime() + 3 * 60 * 1000)
          : null,
        dispensedAt: ["Dispensed", "Dispatched", "Received at Ward"].includes(cfg.status)
          ? new Date(createdAt.getTime() + 6 * 60 * 1000)
          : null,
        dispatchedAt: ["Dispatched", "Received at Ward"].includes(cfg.status)
          ? new Date(createdAt.getTime() + 9 * 60 * 1000)
          : null,
        nurseName,
        nurseSignatureHash,
        pharmacistId,
        notes: cfg.priority === "STAT" ? "Immediate bedside administration required" : "Standard ward round indent",
        items: {
          create: cfg.medIdxs.map((mIdx, j) => ({
            medicationId: meds[mIdx].id,
            qtyRequested: cfg.qtys[j],
            qtyDispensed: ["Dispensed", "Dispatched", "Received at Ward"].includes(cfg.status) ? cfg.qtys[j] : 0,
            dosageInstructions: "As per MAR chart",
          })),
        },
      },
      include: { items: true },
    });
    createdIndents.push(indent);
  }

  // 30 Historical Indents (Received at Ward, spread over last 24 hours for realistic KPI & charts)
  for (let i = 10; i < 40; i++) {
    const pat = patients[i % patients.length];
    const isStat = i % 4 === 0;
    const priority = isStat ? "STAT" : "ROUTINE";
    const slaMins = isStat ? 15 : 60;
    const createdMinsAgo = 70 + (i - 10) * 35;
    const createdAt = minsAgo(createdMinsAgo);
    const slaDeadline = new Date(createdAt.getTime() + slaMins * 60 * 1000);
    // Most met SLA, a couple breached slightly for realistic ~93% compliance
    const completionMins = isStat
      ? i === 16 ? 17 : 7 + (i % 6)
      : i === 29 ? 66 : 22 + (i % 28);
    const receivedAt = new Date(createdAt.getTime() + completionMins * 60 * 1000);
    const indentNumber = `IND-2026-${String(1001 + i).padStart(4, "0")}`;
    const nurseName = nurses[i % nurses.length];
    const pharmacistId = pharmacists[i % pharmacists.length];
    const m1 = meds[i % meds.length];
    const m2 = meds[(i + 7) % meds.length];
    const q1 = 1 + (i % 4);
    const q2 = 2 + (i % 3);

    const indent = await prisma.indent.create({
      data: {
        indentNumber,
        patientId: pat.id,
        prescribingDoctor: pat.attendingDoctor,
        priority,
        status: "Received at Ward",
        createdAt,
        slaDeadline,
        verifiedAt: new Date(createdAt.getTime() + 3 * 60 * 1000),
        dispensedAt: new Date(createdAt.getTime() + Math.floor(completionMins * 0.6) * 60 * 1000),
        dispatchedAt: new Date(createdAt.getTime() + Math.floor(completionMins * 0.85) * 60 * 1000),
        receivedAt,
        consolidatedGroupId: i % 6 === 0 ? `GRP-${100 + Math.floor(i / 6)}` : null,
        nurseName,
        nurseSignatureHash: sigHash(`${indentNumber}-${nurseName}-${pat.mrn}`),
        pharmacistId,
        items: {
          create: [
            { medicationId: m1.id, qtyRequested: q1, qtyDispensed: q1, dosageInstructions: "IV/Oral per protocol" },
            { medicationId: m2.id, qtyRequested: q2, qtyDispensed: q2, dosageInstructions: "BD / TID" },
          ],
        },
      },
      include: { items: true },
    });
    createdIndents.push(indent);
  }

  console.log("Seeding 12 return requests...");
  const reasons = ["Discharged", "Dose Changed", "Expired", "Therapy Stopped", "Patient Refused"];
  for (let i = 0; i < 12; i++) {
    const indent = createdIndents[10 + i * 2];
    const item = indent.items[0];
    const med = meds.find((m) => m.id === item.medicationId)!;
    const isVerified = i < 7;
    const qtyReturned = Math.max(1, Math.min(item.qtyDispensed, 1 + (i % 2)));
    const creditAmount = Number((qtyReturned * med.unitPrice).toFixed(2));
    const returnNumber = `RET-2026-${String(501 + i).padStart(4, "0")}`;

    await prisma.returnRequest.create({
      data: {
        returnNumber,
        indentId: indent.id,
        medicationId: med.id,
        qtyReturned,
        reason: reasons[i % reasons.length],
        status: isVerified ? "Verified" : "Pending",
        createdAt: minsAgo(40 + i * 25),
        reconciledAt: isVerified ? minsAgo(15 + i * 20) : null,
        reconciledBy: isVerified ? pharmacists[i % pharmacists.length] : null,
        creditAmount,
        notes: isVerified ? "Restocked to main pharmacy bin; patient ledger credited" : "Awaiting pharmacist physical inspection",
      },
    });
  }

  console.log("Seeding initial NABH/JCI audit trail...");
  for (let i = 0; i < 15; i++) {
    const ind = createdIndents[i];
    await prisma.auditLog.create({
      data: {
        entityType: "Indent",
        entityId: ind.indentNumber,
        action: `INDENT_${ind.status.toUpperCase().replace(/\s+/g, "_")}`,
        actorName: ind.pharmacistId ?? ind.nurseName,
        actorRole: ind.pharmacistId ? "Pharmacist" : "Ward Nurse",
        timestamp: ind.createdAt,
        ipAddress: `10.24.18.${30 + i}`,
        signatureHash: ind.nurseSignatureHash,
        metadataJson: JSON.stringify({
          priority: ind.priority,
          status: ind.status,
          slaDeadline: ind.slaDeadline.toISOString(),
        }),
      },
    });
  }

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
