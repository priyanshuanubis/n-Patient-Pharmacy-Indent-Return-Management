"use client";

import React, { useState, useMemo } from "react";
import { RotateCcw, CheckCircle2, XCircle, PackagePlus, DollarSign } from "lucide-react";
import type { Indent, Medication, ReturnRequest } from "@/types/pharmflow";

interface ReturnsViewProps {
  indents: Indent[];
  returns: ReturnRequest[];
  medications: Medication[];
  preselectedIndentId?: string | null;
  onRefresh: () => Promise<void>;
}

const RETURN_REASONS = [
  "Discharged",
  "Dose Changed",
  "Expired",
  "Therapy Stopped",
  "Patient Refused",
];

export default function ReturnsView({
  indents,
  returns,
  medications,
  preselectedIndentId,
  onRefresh,
}: ReturnsViewProps) {
  const eligibleIndents = useMemo(
    () => indents.filter((i) => i.items.length > 0),
    [indents]
  );

  const [selectedIndentId, setSelectedIndentId] = useState<string>(
    preselectedIndentId || eligibleIndents[0]?.id || ""
  );
  const selectedIndent = useMemo(
    () => eligibleIndents.find((i) => i.id === selectedIndentId) ?? eligibleIndents[0],
    [eligibleIndents, selectedIndentId]
  );

  const [selectedMedId, setSelectedMedId] = useState<string>(
    selectedIndent?.items[0]?.medicationId ?? medications[0]?.id ?? ""
  );
  const [qtyReturned, setQtyReturned] = useState<number>(1);
  const [reason, setReason] = useState<string>("Discharged");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const selectedMed = useMemo(
    () => medications.find((m) => m.id === selectedMedId),
    [medications, selectedMedId]
  );
  const estimatedCredit = selectedMed
    ? (selectedMed.unitPrice * qtyReturned).toFixed(2)
    : "0.00";

  const handleIndentChange = (id: string) => {
    setSelectedIndentId(id);
    const ind = eligibleIndents.find((i) => i.id === id);
    if (ind && ind.items[0]) {
      setSelectedMedId(ind.items[0].medicationId);
    }
  };

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIndent || !selectedMedId) return;
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          indentId: selectedIndent.id,
          medicationId: selectedMedId,
          qtyReturned,
          reason,
          notes,
        }),
      });
      if (res.ok) {
        setMsg("Return request logged and queued for pharmacist bin reconciliation.");
        setNotes("");
        await onRefresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReconcile = async (id: string, decision: "Verified" | "Rejected") => {
    const res = await fetch(`/api/returns/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, actorName: "Pharm. Karthik Rao" }),
    });
    if (res.ok) {
      await onRefresh();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Initiate Return Form */}
      <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
          <RotateCcw className="w-5 h-5 text-teal-600" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Initiate Medication Return
            </h2>
            <p className="text-xs text-slate-500">
              Automated billing credit calculation &amp; inventory restocking
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateReturn} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Source Indent
            </label>
            <select
              value={selectedIndent?.id ?? ""}
              onChange={(e) => handleIndentChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              {eligibleIndents.slice(0, 25).map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.indentNumber} — {ind.patient.name} ({ind.patient.ward})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Medication to Return
            </label>
            <select
              value={selectedMedId}
              onChange={(e) => setSelectedMedId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              {(selectedIndent?.items ?? []).map((it) => (
                <option key={it.id} value={it.medicationId}>
                  {it.medication.name} (Dispensed/Req: {it.qtyDispensed || it.qtyRequested}) — $
                  {it.medication.unitPrice.toFixed(2)}/unit
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Quantity Returned
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={qtyReturned}
                onChange={(e) => setQtyReturned(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Return Reason Code
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                {RETURN_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Inspection Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Intact blister / unopened vial..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="rounded-lg bg-teal-50 border border-teal-200 px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-teal-900 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-teal-700" />
              Estimated Patient Billing Credit:
            </span>
            <span className="text-sm font-bold text-teal-800">${estimatedCredit}</span>
          </div>

          {msg && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 font-medium">
              {msg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-teal-600 hover:bg-teal-700 text-white py-2.5 text-sm font-semibold shadow-sm transition disabled:opacity-50"
          >
            {submitting ? "Logging Return..." : "Submit Return Request"}
          </button>
        </form>
      </div>

      {/* Return Reconciliation Queue */}
      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Return Reconciliation &amp; Restocking Ledger
            </h3>
            <p className="text-xs text-slate-500">
              Pharmacist verification restocks non-expired items &amp; posts patient credits
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            {returns.filter((r) => r.status === "Pending").length} Pending
          </span>
        </div>

        <div className="space-y-3 overflow-y-auto max-h-[560px] pr-1">
          {returns.map((ret) => (
            <div
              key={ret.id}
              className="rounded-lg border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900">
                    {ret.returnNumber}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-200 text-slate-700">
                    {ret.reason}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      ret.status === "Verified"
                        ? "bg-emerald-100 text-emerald-800"
                        : ret.status === "Rejected"
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {ret.status}
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-800">
                  {ret.medication.name} ×{ret.qtyReturned}{" "}
                  <span className="text-slate-500 font-normal">
                    (Stock now: {ret.medication.stockQty})
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Patient: {ret.indent.patient.name} ({ret.indent.patient.mrn}) • Credit:{" "}
                  <strong className="text-teal-700">${ret.creditAmount.toFixed(2)}</strong>
                </div>
              </div>

              {ret.status === "Pending" ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleReconcile(ret.id, "Verified")}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    Verify &amp; Restock
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReconcile(ret.id, "Rejected")}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              ) : (
                <div className="text-right text-[11px] text-slate-500">
                  <div className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {ret.status === "Verified"
                      ? ret.reason === "Expired"
                        ? "Quarantined"
                        : "Restocked & Credited"
                      : "Rejected"}
                  </div>
                  <div>{ret.reconciledBy}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
