"use client";

import React, { useState, useMemo } from "react";
import {
  AlertTriangle,
  Plus,
  Trash2,
  Layers,
  CheckCircle2,
  Clock,
  Send,
  ShieldAlert,
  PackageCheck,
  Search,
} from "lucide-react";
import type { Indent, Medication, Patient } from "@/types/pharmflow";
import SignaturePad from "./SignaturePad";

interface WardNurseViewProps {
  patients: Patient[];
  medications: Medication[];
  indents: Indent[];
  onRefresh: () => Promise<void>;
  onSwitchToReturns: (indentId: string) => void;
}

interface DraftItem {
  medicationId: string;
  qtyRequested: number;
  dosageInstructions: string;
}

export default function WardNurseView({
  patients,
  medications,
  indents,
  onRefresh,
  onSwitchToReturns,
}: WardNurseViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    patients[3]?.id ?? patients[0]?.id ?? ""
  );
  const [prescribingDoctor, setPrescribingDoctor] = useState<string>(
    patients[3]?.attendingDoctor ?? patients[0]?.attendingDoctor ?? "Dr. S. Iyer"
  );
  const [nurseName, setNurseName] = useState<string>("Nurse Priya Nair");
  const [priority, setPriority] = useState<"STAT" | "ROUTINE">("STAT");
  const [notes, setNotes] = useState<string>("");
  const [medSearch, setMedSearch] = useState<string>("");
  const [draftItems, setDraftItems] = useState<DraftItem[]>([
    { medicationId: medications[0]?.id ?? "", qtyRequested: 2, dosageInstructions: "IV STAT per MAR" },
  ]);
  const [sigState, setSigState] = useState<{
    mode: "canvas" | "pin";
    signatureData: string | null;
    pinVerified: boolean;
  }>({ mode: "canvas", signatureData: null, pinVerified: false });

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) ?? null,
    [patients, selectedPatientId]
  );

  // Smart Consolidation Engine: check if patient has an open ROUTINE indent within last 30 mins
  const consolidationCandidate = useMemo(() => {
    if (!selectedPatientId || priority !== "ROUTINE") return null;
    const thirtyMinsAgo = Date.now() - 30 * 60 * 1000;
    return (
      indents.find(
        (ind) =>
          ind.patientId === selectedPatientId &&
          ind.priority === "ROUTINE" &&
          ["Submitted", "Verified"].includes(ind.status) &&
          new Date(ind.createdAt).getTime() >= thirtyMinsAgo
      ) ?? null
    );
  }, [indents, selectedPatientId, priority]);

  const filteredMeds = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    if (!q) return medications;
    return medications.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
    );
  }, [medications, medSearch]);

  const handlePatientChange = (id: string) => {
    setSelectedPatientId(id);
    const p = patients.find((pt) => pt.id === id);
    if (p) setPrescribingDoctor(p.attendingDoctor);
  };

  const addDraftItem = () => {
    const fallbackMed = filteredMeds[0] ?? medications[0];
    if (!fallbackMed) return;
    setDraftItems((prev) => [
      ...prev,
      { medicationId: fallbackMed.id, qtyRequested: 1, dosageInstructions: "As per MAR" },
    ]);
  };

  const removeDraftItem = (idx: number) => {
    setDraftItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateDraftItem = (idx: number, patch: Partial<DraftItem>) => {
    setDraftItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const submitIndent = async (consolidateIntoIndentId?: string) => {
    setFeedback(null);
    if (!selectedPatientId) {
      setFeedback({ type: "error", text: "Please select an in-patient." });
      return;
    }
    if (draftItems.length === 0 || draftItems.some((d) => !d.medicationId || d.qtyRequested <= 0)) {
      setFeedback({ type: "error", text: "Add at least one valid medication and quantity." });
      return;
    }
    if (!sigState.signatureData && !sigState.pinVerified) {
      setFeedback({
        type: "error",
        text: "Digital E-Signature (draw on pad or enter 4-digit PIN) is required before submitting.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/indents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedPatientId,
          prescribingDoctor,
          priority,
          nurseName,
          nurseSignatureData: sigState.signatureData,
          pinVerified: sigState.pinVerified,
          notes,
          items: draftItems,
          consolidateIntoIndentId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit indent");
      }

      setFeedback({
        type: "success",
        text: data.consolidated
          ? `Consolidated into ${data.indent.indentNumber} (${data.indent.consolidatedGroupId}) — saved duplicate pharmacy picking!`
          : `${priority} Indent ${data.indent.indentNumber} submitted! ${
              priority === "STAT" ? "15-min live SLA timer started." : "60-min Routine SLA started."
            }`,
      });
      setNotes("");
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Submission failed",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const confirmWardReceipt = async (indentId: string) => {
    try {
      const res = await fetch(`/api/indents/${indentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nextStatus: "Received at Ward",
          actorName: nurseName,
          actorRole: "Ward Nurse",
        }),
      });
      if (res.ok) {
        await onRefresh();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const wardIndents = useMemo(() => {
    return indents.slice(0, 12);
  }, [indents]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Digital Indent Form */}
      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Create Digital Ward Indent
            </h2>
            <p className="text-xs text-slate-500">
              Paperless ward-to-pharmacy requisition with automatic SLA & consolidation checks
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
              priority === "STAT"
                ? "bg-red-50 text-red-700 border-red-200"
                : "bg-teal-50 text-teal-700 border-teal-200"
            }`}
          >
            {priority === "STAT" ? "15-Min STAT SLA" : "60-Min Routine SLA"}
          </span>
        </div>

        {/* Patient & Priority */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              In-Patient (MRN / Ward / Bed)
            </label>
            <select
              value={selectedPatientId}
              onChange={(e) => handlePatientChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.mrn}) — {p.ward} / {p.bed}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Priority Level
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPriority("STAT")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold border transition ${
                  priority === "STAT"
                    ? "bg-red-600 text-white border-red-600 shadow-sm"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-red-50"
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
                STAT (15m)
              </button>
              <button
                type="button"
                onClick={() => setPriority("ROUTINE")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold border transition ${
                  priority === "ROUTINE"
                    ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-teal-50"
                }`}
              >
                <Clock className="w-4 h-4" />
                ROUTINE (60m)
              </button>
            </div>
          </div>
        </div>

        {/* Selected Patient Banner */}
        {selectedPatient && (
          <div className="mb-4 rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span>
                <strong className="text-slate-700">Ward/Bed:</strong>{" "}
                <span className="text-teal-700 font-semibold">
                  {selectedPatient.ward} • {selectedPatient.bed}
                </span>
              </span>
              <span>
                <strong className="text-slate-700">MRN:</strong> {selectedPatient.mrn}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-slate-600 font-medium">Prescriber:</label>
              <input
                type="text"
                value={prescribingDoctor}
                onChange={(e) => setPrescribingDoctor(e.target.value)}
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 w-36"
              />
            </div>
          </div>
        )}

        {/* Smart Consolidation Engine Alert */}
        {consolidationCandidate && (
          <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3.5">
            <div className="flex items-start gap-2.5">
              <Layers className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-amber-900">
                    Smart Consolidation Engine: Open Routine Indent Detected
                  </h4>
                  <span className="text-[11px] font-mono bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                    {consolidationCandidate.indentNumber}
                  </span>
                </div>
                <p className="text-xs text-amber-800 mt-1">
                  This patient already has an active <strong>ROUTINE</strong> indent (
                  {consolidationCandidate.items.length} item(s), status:{" "}
                  {consolidationCandidate.status}) submitted within the last 30 minutes.
                  Consolidate to avoid duplicate picking &amp; reduce pharmacist load.
                </p>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitIndent(consolidationCandidate.id)}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-semibold shadow-sm transition disabled:opacity-50"
                >
                  <Layers className="w-3.5 h-3.5" />
                  1-Click Consolidate into {consolidationCandidate.indentNumber}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Medication List */}
        <div className="mb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Medications ({draftItems.length})
            </label>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={medSearch}
                  onChange={(e) => setMedSearch(e.target.value)}
                  placeholder="Filter drug name/code..."
                  className="rounded-md border border-slate-300 pl-8 pr-2.5 py-1 text-xs focus:border-teal-600 focus:outline-none w-44"
                />
              </div>
              <button
                type="button"
                onClick={addDraftItem}
                className="inline-flex items-center gap-1 rounded-md bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 px-2.5 py-1 text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Drug
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {draftItems.map((item, idx) => {
              const med = medications.find((m) => m.id === item.medicationId);
              return (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center rounded-lg border border-slate-200 bg-slate-50/50 p-2"
                >
                  <div className="col-span-12 sm:col-span-6">
                    <select
                      value={item.medicationId}
                      onChange={(e) => updateDraftItem(idx, { medicationId: e.target.value })}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
                    >
                      {filteredMeds.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.isHighAlert ? "⚠ [HIGH-ALERT] " : ""}
                          {m.name} ({m.dosageForm}) — Stock: {m.stockQty}
                        </option>
                      ))}
                    </select>
                    {med?.isHighAlert && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-red-700">
                        <ShieldAlert className="w-3 h-3" />
                        High-Alert Medication: Double verification required
                      </span>
                    )}
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={item.qtyRequested}
                      onChange={(e) =>
                        updateDraftItem(idx, { qtyRequested: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-center font-semibold"
                      title="Quantity"
                    />
                  </div>
                  <div className="col-span-6 sm:col-span-3">
                    <input
                      type="text"
                      value={item.dosageInstructions}
                      onChange={(e) =>
                        updateDraftItem(idx, { dosageInstructions: e.target.value })
                      }
                      placeholder="Dosage / Route"
                      className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeDraftItem(idx)}
                      disabled={draftItems.length === 1}
                      className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Nurse Name & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Requesting Ward Nurse
            </label>
            <input
              type="text"
              value={nurseName}
              onChange={(e) => setNurseName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Clinical Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Pre-op prophylaxis, patient NPO..."
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Digital E-Signature */}
        <div className="mb-4">
          <SignaturePad onChange={setSigState} />
        </div>

        {feedback && (
          <div
            className={`mb-4 rounded-lg px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${
              feedback.type === "success"
                ? "bg-teal-50 text-teal-800 border border-teal-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback.text}
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={() => submitIndent()}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-lg py-2.5 px-4 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 ${
            priority === "STAT"
              ? "bg-red-600 hover:bg-red-700"
              : "bg-teal-600 hover:bg-teal-700"
          }`}
        >
          <Send className="w-4 h-4" />
          {submitting
            ? "Submitting Digital Indent..."
            : `Submit ${priority} Indent with E-Signature`}
        </button>
      </div>

      {/* Right: Ward Live Indent Tracker */}
      <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col">
        <div className="border-b border-slate-100 pb-3 mb-4">
          <h3 className="text-base font-semibold text-slate-900">
            Ward Requisition &amp; Delivery Tracker
          </h3>
          <p className="text-xs text-slate-500">
            Confirm bedside receipt for dispatched medications or initiate returns
          </p>
        </div>

        <div className="space-y-3 overflow-y-auto max-h-[680px] pr-1">
          {wardIndents.map((ind) => (
            <div
              key={ind.id}
              className={`rounded-lg border p-3 transition ${
                ind.priority === "STAT" && ind.status !== "Received at Ward"
                  ? "border-red-200 bg-red-50/30"
                  : "border-slate-200 bg-slate-50/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-800">
                    {ind.indentNumber}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      ind.priority === "STAT"
                        ? "bg-red-100 text-red-700"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {ind.priority}
                  </span>
                  {ind.consolidatedGroupId && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                      Consolidated
                    </span>
                  )}
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    ind.status === "Received at Ward"
                      ? "bg-emerald-100 text-emerald-800"
                      : ind.status === "Dispatched"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {ind.status}
                </span>
              </div>

              <div className="text-xs text-slate-700 font-medium">
                {ind.patient.name} •{" "}
                <span className="text-slate-500">
                  {ind.patient.ward} ({ind.patient.bed})
                </span>
              </div>

              <div className="mt-1.5 text-[11px] text-slate-600">
                {ind.items.map((it) => `${it.medication.name} ×${it.qtyRequested}`).join(", ")}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                <span className="text-[10px] font-mono text-slate-400">
                  Sig: {ind.nurseSignatureHash}
                </span>
                <div className="flex gap-2">
                  {ind.status === "Dispatched" && (
                    <button
                      type="button"
                      onClick={() => confirmWardReceipt(ind.id)}
                      className="inline-flex items-center gap-1 rounded bg-teal-600 hover:bg-teal-700 text-white px-2.5 py-1 text-[11px] font-semibold"
                    >
                      <PackageCheck className="w-3 h-3" />
                      Confirm Received
                    </button>
                  )}
                  {ind.status === "Received at Ward" && (
                    <button
                      type="button"
                      onClick={() => onSwitchToReturns(ind.id)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 px-2.5 py-1 text-[11px] font-semibold"
                    >
                      Initiate Return
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
