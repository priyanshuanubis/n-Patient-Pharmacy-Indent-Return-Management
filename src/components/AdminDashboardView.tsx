"use client";

import React from "react";
import {
  Sparkles,
  CheckCircle2,
  FileSpreadsheet,
  Activity,
  AlertTriangle,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import type { AnalyticsData } from "@/types/pharmflow";

interface AdminDashboardViewProps {
  analytics: AnalyticsData | null;
}

export default function AdminDashboardView({ analytics }: AdminDashboardViewProps) {
  if (!analytics) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading live pharmacy telemetry...
      </div>
    );
  }

  const { kpis, wardBreakdown, hourlyForecast, aiRecommendation } = analytics;

  return (
    <div className="space-y-6">
      {/* AI Recommendation Banner */}
      <div
        className={`rounded-xl border p-5 shadow-sm ${
          aiRecommendation.bottleneckLevel === "HIGH"
            ? "border-red-300 bg-gradient-to-r from-red-50 via-white to-amber-50"
            : aiRecommendation.bottleneckLevel === "MODERATE"
            ? "border-amber-300 bg-gradient-to-r from-amber-50 via-white to-teal-50"
            : "border-teal-200 bg-gradient-to-r from-teal-50 via-white to-slate-50"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-[280px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 text-white px-3 py-1 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                AI Workload &amp; TAT Predictor
              </span>
              <span className="text-xs font-medium text-slate-500">
                {aiRecommendation.engine}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  aiRecommendation.bottleneckLevel === "HIGH"
                    ? "bg-red-100 text-red-800"
                    : aiRecommendation.bottleneckLevel === "MODERATE"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {aiRecommendation.bottleneckLevel} BOTTLENECK RISK ({aiRecommendation.riskScore}/100)
              </span>
            </div>

            <h3 className="text-base font-semibold text-slate-900">
              {aiRecommendation.headline}
            </h3>

            <ul className="space-y-1 text-xs text-slate-700">
              {aiRecommendation.actionItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg bg-white/90 border border-slate-200 px-4 py-3 text-xs shrink-0">
            <div className="text-slate-500 font-medium">Forecasted Peak Surge</div>
            <div className="font-semibold text-slate-900 mt-0.5">
              {aiRecommendation.peakWindow}
            </div>
          </div>
        </div>
      </div>

      {/* Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>STAT TAT Compliance</span>
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {kpis.statCompliancePct}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Target: ≤ 15 mins</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Routine TAT Compliance</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {kpis.routineCompliancePct}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Target: ≤ 60 mins</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Pending Indents</span>
            <Activity className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {kpis.activePendingCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            <span className="text-red-600 font-semibold">{kpis.statPendingCount} STAT</span> •{" "}
            {kpis.routinePendingCount} Routine
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Paper Saved (Sheets)</span>
            <FileSpreadsheet className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-teal-700">
            {kpis.paperSavedSheets.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Zero carbon-copy indent slips
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Credits Reconciled</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            ${kpis.totalCreditReconciled.toFixed(2)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {kpis.pendingReturnsCount} return(s) pending
          </div>
        </div>
      </div>

      {/* SLA Risk Strip */}
      {(kpis.statAtRisk > 0 || kpis.routineAtRisk > 0) && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-center gap-3 text-xs text-red-900">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>
            <strong>Live SLA Warning:</strong> {kpis.statAtRisk} STAT indent(s) under 5 minutes
            remaining and {kpis.routineAtRisk} Routine indent(s) under 15 minutes remaining.
          </span>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-1">
            Peak-Hour Workload &amp; Capacity Forecast
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Projected hourly indent/return surge vs. pharmacy counter capacity
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyForecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="hour" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="indents"
                  name="Indents / hr"
                  stroke="#0d9488"
                  fill="#ccfbf1"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="capacity"
                  name="Counter Capacity"
                  stroke="#d97706"
                  fill="none"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="returns"
                  name="Returns / hr"
                  stroke="#6366f1"
                  fill="#e0e7ff"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-1">
            Ward-Wise Indent Volume (STAT vs. Routine)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Live SQLite distribution across hospital nursing units
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wardBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="ward" tick={{ fontSize: 10 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="stat" name="STAT" stackId="a" fill="#dc2626" radius={[0, 0, 0, 0]} />
                <Bar dataKey="routine" name="Routine" stackId="a" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
