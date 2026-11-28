"use client";
import { AlertTriangle } from "lucide-react";
import { KPIData, CongestionAlertPayload } from "@smartfarmer/contracts";
import { strings } from "@/lib/i18n";

interface CongestionBannerProps {
  kpis: KPIData[];
  liveAlerts: CongestionAlertPayload[];
}

export function CongestionBanner({ kpis, liveAlerts }: CongestionBannerProps) {
  const congestedFromKpis = kpis.filter((k) => k.loadPercent >= 85);

  if (congestedFromKpis.length === 0 && liveAlerts.length === 0) {
    return null;
  }

  return (
    <div
      role="alert"
      className="mb-6 flex items-start gap-3 rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-900 shadow-sm"
    >
      <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
      <div className="space-y-1">
        <p className="text-base font-bold">{strings.congestionAlert}</p>
        <p className="text-sm text-red-800">
          {congestedFromKpis.length > 0
            ? congestedFromKpis
                .map((c) => `${c.centreName}: ${c.loadPercent}% (${c.currentLoad}/${c.capacity})`)
                .join(" • ")
            : liveAlerts[0]?.message ?? strings.congestionMessage}
        </p>
      </div>
    </div>
  );
}
