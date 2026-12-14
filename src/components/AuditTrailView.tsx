"use client";

import React, { useState, useMemo } from "react";
import { ShieldCheck, Search, Download, Printer } from "lucide-react";
import type { AuditLog } from "@/types/pharmflow";

interface AuditTrailViewProps {
  logs: AuditLog[];
}

export default function AuditTrailView({ logs }: AuditTrailViewProps) {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [entityFilter, setEntityFilter] = useState("ALL");

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((l) => {
      if (roleFilter !== "ALL" && l.actorRole !== roleFilter) return false;
      if (entityFilter !== "ALL" && l.entityType !== entityFilter) return false;
      if (!q) return true;
      return (
        l.entityId.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.actorName.toLowerCase().includes(q) ||
        l.metadataJson.toLowerCase().includes(q) ||
        (l.signatureHash?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [logs, query, roleFilter, entityFilter]);

  const exportCsvUrl = `/api/audit-logs?format=csv&q=${encodeURIComponent(
    query
  )}&role=${encodeURIComponent(roleFilter)}&entityType=${encodeURIComponent(entityFilter)}`;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-6 h-6 text-teal-600" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              NABH / JCI Immutable Digital Audit Trail
            </h2>
            <p className="text-xs text-slate-500">
              Cryptographically hashed record of every indent, dispense, return, and sign-off
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <a
            href={exportCsvUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 no-print">
        <div className="sm:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Indent/Return ID, actor, action, or SHA-256 hash..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="sm:col-span-3">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
          >
            <option value="ALL">All Roles</option>
            <option value="Ward Nurse">Ward Nurse</option>
            <option value="Pharmacist">Pharmacist</option>
            <option value="Pharmacy Admin">Pharmacy Admin</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
          >
            <option value="ALL">All Entities</option>
            <option value="Indent">Indent</option>
            <option value="ReturnRequest">ReturnRequest</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              <th className="py-2.5 px-3">Timestamp</th>
              <th className="py-2.5 px-3">Entity</th>
              <th className="py-2.5 px-3">Action</th>
              <th className="py-2.5 px-3">Actor &amp; Role</th>
              <th className="py-2.5 px-3">IP / Terminal</th>
              <th className="py-2.5 px-3">Signature Hash</th>
              <th className="py-2.5 px-3">Metadata</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {filteredLogs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50/70">
                <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-slate-600">
                  {new Date(log.timestamp).toLocaleString()}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className="font-mono font-semibold text-slate-900">{log.entityId}</span>
                  <div className="text-[10px] text-slate-400">{log.entityType}</div>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      log.action.includes("STAT")
                        ? "bg-red-100 text-red-800"
                        : log.action.includes("RETURN")
                        ? "bg-amber-100 text-amber-800"
                        : "bg-teal-100 text-teal-800"
                    }`}
                  >
                    {log.action}
                  </span>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="font-medium text-slate-800">{log.actorName}</div>
                  <div className="text-[10px] text-slate-500">{log.actorRole}</div>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-slate-500">
                  {log.ipAddress}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-teal-700">
                  {log.signatureHash ?? "—"}
                </td>
                <td className="py-2.5 px-3 max-w-xs truncate font-mono text-[10px] text-slate-500" title={log.metadataJson}>
                  {log.metadataJson}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
