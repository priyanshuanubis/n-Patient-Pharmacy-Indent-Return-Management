"use client";

import React, { useRef, useState, useEffect } from "react";
import { PenTool, KeyRound, RotateCcw, CheckCircle2 } from "lucide-react";

interface SignaturePadProps {
  onChange: (data: { mode: "canvas" | "pin"; signatureData: string | null; pinVerified: boolean }) => void;
}

export default function SignaturePad({ onChange }: SignaturePadProps) {
  const [mode, setMode] = useState<"canvas" | "pin">("canvas");
  const [hasDrawn, setHasDrawn] = useState(false);
  const [pin, setPin] = useState("");
  const [pinVerified, setPinVerified] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [mode]);

  const getCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawingRef.current = true;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasDrawn) setHasDrawn(true);
  };

  const endDrawing = () => {
    if (!drawingRef.current || !canvasRef.current) return;
    drawingRef.current = false;
    const dataUrl = canvasRef.current.toDataURL("image/png");
    onChange({ mode: "canvas", signatureData: dataUrl, pinVerified: false });
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
    onChange({ mode: "canvas", signatureData: null, pinVerified: false });
  };

  const handlePinChange = (val: string) => {
    const cleaned = val.replace(/\D/g, "").slice(0, 4);
    setPin(cleaned);
    const valid = cleaned.length === 4;
    setPinVerified(valid);
    onChange({ mode: "pin", signatureData: null, pinVerified: valid });
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          Nurse E-Signature Sign-Off
        </span>
        <div className="flex gap-1 bg-white rounded-md p-0.5 border border-slate-200">
          <button
            type="button"
            onClick={() => {
              setMode("canvas");
              onChange({ mode: "canvas", signatureData: null, pinVerified: false });
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition ${
              mode === "canvas"
                ? "bg-teal-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <PenTool className="w-3 h-3" />
            Draw
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("pin");
              onChange({ mode: "pin", signatureData: null, pinVerified: pin.length === 4 });
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition ${
              mode === "pin"
                ? "bg-teal-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <KeyRound className="w-3 h-3" />
            4-Digit PIN
          </button>
        </div>
      </div>

      {mode === "canvas" ? (
        <div>
          <div className="relative bg-white border border-dashed border-slate-300 rounded-md overflow-hidden">
            <canvas
              ref={canvasRef}
              width={420}
              height={92}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={endDrawing}
              onMouseLeave={endDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={endDrawing}
              className="w-full h-[92px] cursor-crosshair touch-none"
            />
            {!hasDrawn && (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                Sign here with mouse or touch
              </span>
            )}
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">
              {hasDrawn ? "Signature captured (SHA-256 hashed on submit)" : "Required for NABH/JCI compliance"}
            </span>
            <button
              type="button"
              onClick={clearCanvas}
              className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-md p-3">
          <div className="flex items-center gap-3">
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => handlePinChange(e.target.value)}
              placeholder="Enter 4-digit Nursing PIN (e.g. 4821)"
              className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm tracking-widest focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
            />
            {pinVerified && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                PIN Verified
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            Demo: any 4-digit nursing PIN generates a cryptographic sign-off hash.
          </p>
        </div>
      )}
    </div>
  );
}
