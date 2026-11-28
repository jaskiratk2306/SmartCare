"use client";
import { useState, useEffect, useRef, FormEvent } from "react";
import { QrCode, Search, Camera, CameraOff } from "lucide-react";
import { z } from "zod";
import { strings } from "@/lib/i18n";

const tokenInputSchema = z.object({
  tokenQuery: z.string().trim().min(1, "Enter a token number or ID"),
});

interface QrScannerPanelProps {
  onLookup: (tokenIdOrNumber: string) => Promise<void>;
  loading: boolean;
}

export function QrScannerPanel({ onLookup, loading }: QrScannerPanelProps) {
  const [tokenQuery, setTokenQuery] = useState("");
  const [validationError, setValidationError] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const readerElementId = "qr-reader-container";

  useEffect(() => {
    let cancelled = false;

    async function startScanner() {
      if (!cameraActive) return;
      setCameraError("");
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const qr = new Html5Qrcode(readerElementId);
        scannerRef.current = qr;
        await qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            setTokenQuery(decodedText);
            setCameraActive(false);
            void onLookup(decodedText.trim());
          },
          () => {
            // Ignore per-frame decode misses
          }
        );
      } catch {
        if (!cancelled) {
          setCameraError(strings.cameraError);
          setCameraActive(false);
        }
      }
    }

    if (cameraActive) {
      void startScanner();
    }

    return () => {
      cancelled = true;
      const instance = scannerRef.current;
      if (instance) {
        scannerRef.current = null;
        instance
          .stop()
          .then(() => instance.clear())
          .catch(() => {
            // Ignore cleanup errors
          });
      }
    };
  }, [cameraActive, onLookup]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setValidationError("");
    const parsed = tokenInputSchema.safeParse({ tokenQuery });
    if (!parsed.success) {
      setValidationError(parsed.error.errors[0].message);
      return;
    }
    await onLookup(parsed.data.tokenQuery);
  }

  return (
    <section className="card border-2 border-gray-200/90 dark:border-navy-700">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <QrCode className="h-6 w-6 text-agri-crop dark:text-agri-gold" />
          <h2 className="text-lg font-black text-gray-900 dark:text-gray-100">{strings.scanQR}</h2>
        </div>

        <button
          type="button"
          onClick={() => setCameraActive((prev) => !prev)}
          className={
            cameraActive
              ? "btn-danger py-2.5 text-sm"
              : "btn-secondary py-2.5 text-sm dark:border-navy-700 dark:text-agri-yellow"
          }
        >
          {cameraActive ? (
            <>
              <CameraOff className="h-4 w-4" />
              {strings.stopCamera}
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" />
              {strings.startCamera}
            </>
          )}
        </button>
      </div>

      {cameraError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-amber-300 bg-amber-50 dark:bg-navy-900 dark:border-amber-700 p-3 text-sm font-medium text-amber-900 dark:text-agri-gold"
        >
          {cameraError}
        </div>
      )}

      {cameraActive && (
        <div className="mb-4 overflow-hidden rounded-xl border-2 border-agri-crop dark:border-agri-gold bg-black">
          <div id={readerElementId} className="mx-auto max-w-sm" />
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <label htmlFor="manual-token-input" className="sr-only">
            {strings.enterTokenManually}
          </label>
          <input
            id="manual-token-input"
            type="text"
            className="input text-lg font-bold uppercase tracking-wider"
            placeholder={strings.tokenPlaceholder}
            value={tokenQuery}
            onChange={(e) => {
              setTokenQuery(e.target.value);
              if (validationError) setValidationError("");
            }}
          />
          {validationError && (
            <p className="mt-1 text-sm font-semibold text-red-600 dark:text-red-400">
              {validationError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary min-h-[52px] px-8 text-lg font-black"
        >
          <Search className="h-5 w-5" />
          {strings.lookupToken}
        </button>
      </form>
    </section>
  );
}
