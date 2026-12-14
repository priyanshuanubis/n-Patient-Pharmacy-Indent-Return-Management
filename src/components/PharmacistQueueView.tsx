"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  AlertCircle,
  Clock,
  CheckCircle2,
  QrCode,
  Truck,
  ShieldCheck,
  ShieldAlert,
  X,
  ScanLine,
  Layers,
} from "lucide-react";
import type { Indent } from "@/types/pharmflow";

interface PharmacistQueueViewProps {
  indents: Indent[];
  onRefresh: () => Promise<void>;
}

const NEXT_ACTION: Record<
  string,
  { nextStatus: string; label: string; color: string } | undefined
> = {
  Submitted: {
    nextStatus: "Verified",
    label: "Verify Order",
    color: "bg-teal-600 hover:bg-teal-700 text-white",
  },
  Verified: {
    nextStatus: "Dispensed",
    label: "Scan & Dispense",
    color: "bg-indigo-600 hover:bg-indigo-700 text-white",
  },
  Dispensed: {
    nextStatus: "Dispatched",
    label: "Dispatch to Ward",
    color: "bg-blue-600 hover:bg-blue-700 text-white",
  },
  Dispatched: {
    nextStatus: "Received at Ward",
    label: "Mark Ward Received",
    color: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
};

function formatRemaining(ms: number): string {
  const neg = ms < 0;
  const absSec = Math.floor(Math.abs(ms) / 1000);
  const mins = Math.floor(absSec / 60);
  const secs = absSec % 60;
  const str = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return neg ? `-${str} BREACH` : str;
}

export default function PharmacistQueueView({
  indents,
  onRefresh,
}: PharmacistQueueViewProps) {
  const [now, setNow] = useState<number>(() => Date.now());
  const [pharmacistName, setPharmacistName] = useState("Pharm. Karthik Rao");
  const [filterMode, setFilterMode] = useState<"ACTIVE" | "ALL">("ACTIVE");
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Barcode / QR Verification Modal state
  const [barcodeModalIndent, setBarcodeModalIndent] = useState<Indent | null>(null);
  const [scannedItemIds, setScannedItemIds] = useState<Record<string, boolean>>({});
  const [manualScanInput, setManualScanInput] = useState("");

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const sortedQueue = useMemo(() => {
    const list =
      filterMode === "ACTIVE"
        ? indents.filter((i) => i.status !== "Received at Ward")
        : indents;

    return [...list].sort((a, b) => {
      // Completed items go to bottom
      const aDone = a.status === "Received at Ward" ? 1 : 0;
      const bDone = b.status === "Received at Ward" ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;

      // STAT pinned to top
      if (a.priority !== b.priority) {
        return a.priority === "STAT" ? -1 : 1;
      }

      // Earliest SLA deadline first
      return new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime();
    });
  }, [indents, filterMode]);

  const advanceStatus = async (
    indent: Indent,
    nextStatus: string,
    barcodeVerified = false,
    scannedCode?: string
  ) => {
    setProcessingId(indent.id);
    try {
      const res = await fetch(`/api/indents/${indent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nextStatus,
          actorName: pharmacistName,
          actorRole: "Pharmacist",
          barcodeVerified,
          scannedCode,
        }),
      });
      if (res.ok) {
        await onRefresh();
      }
    } finally {
      setProcessingId(null);
    }
  };

  const handleActionClick = (indent: Indent, nextStatus: string) => {
    if (nextStatus === "Dispensed") {
      // Open simulated Barcode/QR verification modal
      setBarcodeModalIndent(indent);
      setScannedItemIds({});
      setManualScanInput("");
      return;
    }
    void advanceStatus(indent, nextStatus);
  };

  const handleManualBarcodeScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeModalIndent) return;
    const code = manualScanInput.trim().toUpperCase();
    const matched = barcodeModalIndent.items.find(
      (it) => it.medication.code.toUpperCase() === code
    );
    if (matched) {
      setScannedItemIds((prev) => ({ ...prev, [matched.id]: true }));
      setManualScanInput("");
    }
  };

  const simulateScanAll = () => {
    if (!barcodeModalIndent) return;
    const all: Record<string, boolean> = {};
    for (const it of barcodeModalIndent.items) {
      all[it.id] = true;
    }
    setScannedItemIds(all);
  };

  const allItemsScanned =
    barcodeModalIndent !== null &&
    barcodeModalIndent.items.every((it) => scannedItemIds[it.id]);

  const confirmDispenseWithBarcode = async () => {
    if (!barcodeModalIndent || !allItemsScanned) return;
    const target = barcodeModalIndent;
    const codes = target.items.map((i) => i.medication.code).join(",");
    setBarcodeModalIndent(null);
    await advanceStatus(target, "Dispensed", true, codes);
  };

  const activeStatCount = indents.filter(
    (i) => i.priority === "STAT" && i.status !== "Received at Ward"
  ).length;
  const activeRoutineCount = indents.filter(
    (i) => i.priority === "ROUTINE" && i.status !== "Received at Ward"
  ).length;

  return (
    <div className="space-y-4">
      {/* Queue Header Controls */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Real-Time Pharmacy Fulfillment Queue
          </h2>
          <p className="text-xs text-slate-500">
            STAT requests pinned to top • Live SLA countdowns (Red alert &lt;5m STAT, &lt;15m Routine)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 font-semibold">
              {activeStatCount} Active STAT
            </span>
            <span className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 font-semibold">
              {activeRoutineCount} Active Routine
            </span>
          </div>

          <input
            type="text"
            value={pharmacistName}
            onChange={(e) => setPharmacistName(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-800 w-40"
            title="Active Pharmacist"
          />

          <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-100">
            <button
              type="button"
              onClick={() => setFilterMode("ACTIVE")}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                filterMode === "ACTIVE"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              Active Queue
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("ALL")}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                filterMode === "ALL"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              All Indents ({indents.length})
            </button>
          </div>
        </div>
      </div>

      {/* Queue Cards */}
      <div className="space-y-3">
        {sortedQueue.map((indent) => {
          const isCompleted = indent.status === "Received at Ward";
          const deadlineMs = new Date(indent.slaDeadline).getTime();
          const remainingMs = deadlineMs - now;
          const remainingMins = remainingMs / 60000;
          const isSlaRed =
            !isCompleted &&
            ((indent.priority === "STAT" && remainingMins < 5) ||
              (indent.priority === "ROUTINE" && remainingMins < 15));
          const isSlaAmber =
            !isCompleted &&
            !isSlaRed &&
            ((indent.priority === "STAT" && remainingMins < 10) ||
              (indent.priority === "ROUTINE" && remainingMins < 30));

          const action = NEXT_ACTION[indent.status];
          const hasHighAlert = indent.items.some((i) => i.medication.isHighAlert);

          return (
            <div
              key={indent.id}
              className={`rounded-xl border bg-white p-4 shadow-sm transition ${
                isSlaRed
                  ? "border-red-400 ring-1 ring-red-200 bg-red-50/20"
                  : indent.priority === "STAT" && !isCompleted
                  ? "border-red-200"
                  : "border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                {/* Left Metadata */}
                <div className="space-y-1.5 flex-1 min-w-[260px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {indent.indentNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                        indent.priority === "STAT"
                          ? "bg-red-600 text-white"
                          : "bg-teal-100 text-teal-800"
                      }`}
                    >
                      {indent.priority}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                      {indent.status}
                    </span>
                    {indent.consolidatedGroupId && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                        <Layers className="w-3 h-3" />
                        {indent.consolidatedGroupId}
                      </span>
                    )}
                    {hasHighAlert && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                        <ShieldAlert className="w-3 h-3" />
                        High-Alert Med
                      </span>
                    )}
                  </div>

                  <div className="text-sm text-slate-800">
                    <strong>{indent.patient.name}</strong>{" "}
                    <span className="text-slate-500 text-xs">
                      ({indent.patient.mrn}) • {indent.patient.ward} /{" "}
                      {indent.patient.bed} • {indent.prescribingDoctor}
                    </span>
                  </div>

                  {/* Medication Pills */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {indent.items.map((item) => (
                      <span
                        key={item.id}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs ${
                          item.medication.isHighAlert
                            ? "border-red-200 bg-red-50 text-red-900 font-medium"
                            : "border-slate-200 bg-slate-50 text-slate-800"
                        }`}
                      >
                        <span className="font-mono text-[10px] text-slate-500">
                          {item.medication.code}
                        </span>
                        <span>{item.medication.name}</span>
                        <span className="font-bold text-teal-700">
                          ×{item.qtyRequested}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right SLA Timer & Workflow Action */}
                <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
                  {!isCompleted ? (
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-sm font-bold border ${
                        isSlaRed
                          ? "bg-red-600 text-white border-red-700 animate-pulse"
                          : isSlaAmber
                          ? "bg-amber-100 text-amber-900 border-amber-300"
                          : "bg-slate-100 text-slate-800 border-slate-200"
                      }`}
                    >
                      {isSlaRed ? (
                        <AlertCircle className="w-4 h-4" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                      {formatRemaining(remainingMs)}
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                      <CheckCircle2 className="w-4 h-4" />
                      Completed at Ward
                    </span>
                  )}

                  {action && (
                    <button
                      type="button"
                      disabled={processingId === indent.id}
                      onClick={() => handleActionClick(indent, action.nextStatus)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold shadow-sm transition disabled:opacity-50 ${action.color}`}
                    >
                      {action.nextStatus === "Dispensed" && <QrCode className="w-4 h-4" />}
                      {action.nextStatus === "Dispatched" && <Truck className="w-4 h-4" />}
                      {action.nextStatus === "Verified" && (
                        <ShieldCheck className="w-4 h-4" />
                      )}
                      {processingId === indent.id ? "Updating..." : action.label}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Simulated Barcode / QR Verification Modal */}
      {barcodeModalIndent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between bg-slate-900 text-white px-5 py-3.5">
              <div className="flex items-center gap-2">
                <ScanLine className="w-5 h-5 text-teal-400" />
                <div>
                  <h3 className="text-sm font-semibold">
                    Barcode / QR Dispensing Verification
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {barcodeModalIndent.indentNumber} • {barcodeModalIndent.patient.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBarcodeModalIndent(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <form onSubmit={handleManualBarcodeScan} className="flex gap-2">
                <input
                  type="text"
                  value={manualScanInput}
                  onChange={(e) => setManualScanInput(e.target.value)}
                  placeholder="Scan or type drug code (e.g. MED-001)..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-slate-800 hover:bg-slate-900 text-white px-3.5 py-2 text-xs font-semibold"
                >
                  Verify Code
                </button>
              </form>

              <div className="space-y-2">
                {barcodeModalIndent.items.map((item) => {
                  const verified = Boolean(scannedItemIds[item.id]);
                  return (
                    <div
                      key={item.id}
                      onClick={() =>
                        setScannedItemIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className={`cursor-pointer flex items-center justify-between rounded-lg border p-3 transition ${
                        verified
                          ? "border-emerald-300 bg-emerald-50"
                          : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-900">
                          {item.medication.name} (Qty: {item.qtyRequested})
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Barcode: {item.medication.code} • Stock: {item.medication.stockQty}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          verified
                            ? "bg-emerald-600 text-white"
                            : "bg-white text-slate-600 border border-slate-300"
                        }`}
                      >
                        {verified ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Scanned
                          </>
                        ) : (
                          "Click to Scan"
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={simulateScanAll}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  Simulate Scan All Barcodes
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setBarcodeModalIndent(null)}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!allItemsScanned}
                    onClick={confirmDispenseWithBarcode}
                    className="rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white px-4 py-2 text-xs font-semibold"
                  >
                    Confirm Dispense &amp; Deduct Stock
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
