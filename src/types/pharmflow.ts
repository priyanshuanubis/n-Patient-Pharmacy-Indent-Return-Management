export type RoleType = "Ward Nurse" | "Pharmacist" | "Pharmacy Admin";

export type TabType =
  | "workspace"
  | "returns"
  | "audit";

export interface Medication {
  id: string;
  code: string;
  name: string;
  dosageForm: string;
  category: string;
  stockQty: number;
  unitPrice: number;
  isHighAlert: boolean;
}

export interface IndentItem {
  id: string;
  indentId: string;
  medicationId: string;
  qtyRequested: number;
  qtyDispensed: number;
  dosageInstructions: string | null;
  medication: Medication;
}

export interface Patient {
  id: string;
  mrn: string;
  name: string;
  ward: string;
  bed: string;
  attendingDoctor: string;
  admissionDate: string;
  indents?: Indent[];
}

export interface Indent {
  id: string;
  indentNumber: string;
  patientId: string;
  patient: Patient;
  prescribingDoctor: string;
  priority: "STAT" | "ROUTINE";
  status:
    | "Submitted"
    | "Verified"
    | "Dispensed"
    | "Dispatched"
    | "Received at Ward";
  createdAt: string;
  slaDeadline: string;
  verifiedAt: string | null;
  dispensedAt: string | null;
  dispatchedAt: string | null;
  receivedAt: string | null;
  consolidatedGroupId: string | null;
  nurseName: string;
  nurseSignatureHash: string;
  nurseSignatureData: string | null;
  pharmacistId: string | null;
  notes: string | null;
  items: IndentItem[];
}

export interface ReturnRequest {
  id: string;
  returnNumber: string;
  indentId: string;
  indent: Indent;
  medicationId: string;
  medication: Medication;
  qtyReturned: number;
  reason: string;
  status: "Pending" | "Verified" | "Rejected";
  createdAt: string;
  reconciledAt: string | null;
  reconciledBy: string | null;
  creditAmount: number;
  notes: string | null;
}

export interface AuditLog {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actorName: string;
  actorRole: string;
  timestamp: string;
  ipAddress: string;
  signatureHash: string | null;
  metadataJson: string;
}

export interface AnalyticsData {
  kpis: {
    statCompliancePct: number;
    routineCompliancePct: number;
    paperSavedSheets: number;
    activePendingCount: number;
    statPendingCount: number;
    routinePendingCount: number;
    statAtRisk: number;
    routineAtRisk: number;
    totalCreditReconciled: number;
    pendingReturnsCount: number;
    lowStockMeds: number;
    totalIndents: number;
    totalReturns: number;
  };
  wardBreakdown: {
    ward: string;
    stat: number;
    routine: number;
    total: number;
  }[];
  hourlyForecast: {
    hour: string;
    indents: number;
    returns: number;
    capacity: number;
    predictedSurge: boolean;
  }[];
  aiRecommendation: {
    engine: string;
    bottleneckLevel: "HIGH" | "MODERATE" | "LOW";
    riskScore: number;
    peakWindow: string;
    headline: string;
    actionItems: string[];
  };
}
