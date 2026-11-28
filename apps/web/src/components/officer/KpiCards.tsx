"use client";
import { Activity, Clock, Gauge, Users } from "lucide-react";
import { KPIData } from "@smartfarmer/contracts";
import { strings } from "@/lib/i18n";
import { cn, formatMinutes } from "@/lib/utils";

interface KpiCardsProps {
  kpis: KPIData[];
}

export function KpiCards({ kpis }: KpiCardsProps) {
  const totalLoad = kpis.reduce((sum, k) => sum + k.currentLoad, 0);
  const totalCapacity = kpis.reduce((sum, k) => sum + k.capacity, 0);
  const loadPercent = totalCapacity > 0 ? Math.round((totalLoad / totalCapacity) * 100) : 0;
  const totalThroughput =
    Math.round(kpis.reduce((sum, k) => sum + k.throughputPerHour, 0) * 10) / 10;
  const avgWait =
    kpis.length > 0
      ? Math.round(kpis.reduce((sum, k) => sum + k.avgWaitingTimeMinutes, 0) / kpis.length)
      : 0;
  const totalQueue = kpis.reduce((sum, k) => sum + k.queueLength, 0);

  const cards = [
    {
      label: strings.kpiCentreLoad,
      value: `${loadPercent}%`,
      sub: `${totalLoad} / ${totalCapacity} active`,
      icon: Gauge,
      highlight: loadPercent >= 85 ? "text-red-600" : "text-brand-700",
    },
    {
      label: strings.kpiThroughput,
      value: `${totalThroughput}`,
      sub: "tokens / hr",
      icon: Activity,
      highlight: "text-blue-700",
    },
    {
      label: strings.kpiAvgWait,
      value: formatMinutes(avgWait),
      sub: "current average",
      icon: Clock,
      highlight: "text-amber-700",
    },
    {
      label: strings.kpiQueueLength,
      value: `${totalQueue}`,
      sub: "tokens in progress",
      icon: Users,
      highlight: "text-purple-700",
    },
  ];

  return (
    <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="card flex items-start justify-between p-5">
            <div>
              <p className="text-sm font-medium text-gray-500">{card.label}</p>
              <p className={cn("mt-2 text-3xl font-extrabold tracking-tight", card.highlight)}>
                {card.value}
              </p>
              <p className="mt-1 text-xs text-gray-500">{card.sub}</p>
            </div>
            <div className="rounded-lg bg-gray-100 p-2.5 text-gray-600">
              <Icon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
    </section>
  );
}
