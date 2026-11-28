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
      className="mb-6 flex items-start gap-3 rounded-xl border-2 border-forest-crimson bg-forest-crimson/15 dark:bg-forest-cardinal/30 p-4 text-forest-cardinal dark:text-forest-crimson shadow-sm"
    >
      <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-forest-crimson" />
      <div className="space-y-1">
        <p className="text-base font-extrabold text-forest-cardinal dark:text-white">{strings.congestionAlert}</p>
        <p className="text-sm font-semibold text-forest-cardinal dark:text-forest-mint">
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
