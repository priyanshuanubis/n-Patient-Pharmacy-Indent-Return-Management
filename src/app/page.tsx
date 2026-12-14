"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Activity,
  Stethoscope,
  Pill,
  BarChart3,
  RotateCcw,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import type {
  AnalyticsData,
  AuditLog,
  Indent,
  Medication,
  Patient,
  ReturnRequest,
  RoleType,
  TabType,
} from "@/types/pharmflow";
import WardNurseView from "@/components/WardNurseView";
import PharmacistQueueView from "@/components/PharmacistQueueView";
import ReturnsView from "@/components/ReturnsView";
import AdminDashboardView from "@/components/AdminDashboardView";
import AuditTrailView from "@/components/AuditTrailView";

export default function PharmFlowApp() {
  const [role, setRole] = useState<RoleType>("Ward Nurse");
  const [activeTab, setActiveTab] = useState<TabType>("workspace");
  const [preselectedReturnIndentId, setPreselectedReturnIndentId] = useState<string | null>(
    null
  );

  const [patients, setPatients] = useState<Patient[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [indents, setIndents] = useState<Indent[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [patRes, medRes, indRes, retRes, audRes, anaRes] = await Promise.all([
        fetch("/api/patients"),
        fetch("/api/medications"),
        fetch("/api/indents"),
        fetch("/api/returns"),
        fetch("/api/audit-logs"),
        fetch("/api/analytics"),
      ]);

      const [patData, medData, indData, retData, audData, anaData] = await Promise.all([
        patRes.json(),
        medRes.json(),
        indRes.json(),
        retRes.json(),
        audRes.json(),
        anaRes.json(),
      ]);

      setPatients(Array.isArray(patData) ? patData : []);
      setMedications(Array.isArray(medData) ? medData : []);
      setIndents(Array.isArray(indData) ? indData : []);
      setReturns(Array.isArray(retData) ? retData : []);
      setAuditLogs(Array.isArray(audData) ? audData : []);
      setAnalytics(anaData && anaData.kpis ? anaData : null);
    } catch (err) {
      console.error("Failed to load PharmFlow data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRoleSwitch = (newRole: RoleType) => {
    setRole(newRole);
    setActiveTab("workspace");
  };

  const handleSwitchToReturns = (indentId: string) => {
    setPreselectedReturnIndentId(indentId);
    setActiveTab("returns");
  };

  const activeStatCount = indents.filter(
    (i) => i.priority === "STAT" && i.status !== "Received at Ward"
  ).length;
  const pendingReturnsCount = returns.filter((r) => r.status === "Pending").length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Clinical Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-600 flex items-center justify-center text-white shadow-sm">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">
                  PharmFlow AI
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                  NABH / JCI Ready
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                In-Patient Pharmacy Indent, SLA &amp; Return Management
              </p>
            </div>
          </div>

          {/* Role Switcher */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => handleRoleSwitch("Ward Nurse")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  role === "Ward Nurse"
                    ? "bg-white text-teal-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                Ward Nurse
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch("Pharmacist")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  role === "Pharmacist"
                    ? "bg-white text-teal-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Pill className="w-3.5 h-3.5" />
                Pharmacist
                {activeStatCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[10px] font-bold">
                    {activeStatCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch("Pharmacy Admin")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  role === "Pharmacy Admin"
                    ? "bg-white text-teal-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Pharmacy Admin
              </button>
            </div>

            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              title="Sync live database"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Sync
            </button>
          </div>
        </div>

        {/* Secondary Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-6 border-t border-slate-100 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("workspace")}
            className={`py-2.5 border-b-2 transition ${
              activeTab === "workspace"
                ? "border-teal-600 text-teal-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {role === "Ward Nurse"
              ? "Ward Indent & Consolidation"
              : role === "Pharmacist"
              ? "Pharmacy Fulfillment Queue"
              : "AI Workload & TAT Dashboard"}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("returns")}
            className={`py-2.5 border-b-2 inline-flex items-center gap-1.5 transition ${
              activeTab === "returns"
                ? "border-teal-600 text-teal-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Returns &amp; Reconciliation
            {pendingReturnsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[10px]">
                {pendingReturnsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("audit")}
            className={`py-2.5 border-b-2 inline-flex items-center gap-1.5 transition ${
              activeTab === "audit"
                ? "border-teal-600 text-teal-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            NABH/JCI Audit Trail ({auditLogs.length})
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Initializing PharmFlow AI clinical database...
          </div>
        ) : activeTab === "returns" ? (
          <ReturnsView
            indents={indents}
            returns={returns}
            medications={medications}
            preselectedIndentId={preselectedReturnIndentId}
            onRefresh={loadAll}
          />
        ) : activeTab === "audit" ? (
          <AuditTrailView logs={auditLogs} />
        ) : role === "Ward Nurse" ? (
          <WardNurseView
            patients={patients}
            medications={medications}
            indents={indents}
            onRefresh={loadAll}
            onSwitchToReturns={handleSwitchToReturns}
          />
        ) : role === "Pharmacist" ? (
          <PharmacistQueueView indents={indents} onRefresh={loadAll} />
        ) : (
          <AdminDashboardView analytics={analytics} />
        )}
      </main>
    </div>
  );
}
