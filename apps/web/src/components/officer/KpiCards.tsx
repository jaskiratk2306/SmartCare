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
      highlight: loadPercent >= 85 ? "text-forest-crimson" : "text-forest-pine dark:text-forest-mint",
      iconBg: "bg-forest-mint text-forest-pine dark:bg-navy-900 dark:text-forest-mint",
    },
    {
      label: strings.kpiThroughput,
      value: `${totalThroughput}`,
      sub: "tokens / hr",
      icon: Activity,
      highlight: "text-forest-sage dark:text-forest-sage",
      iconBg: "bg-forest-mint/50 text-forest-sage dark:bg-navy-900 dark:text-forest-sage",
    },
    {
      label: strings.kpiAvgWait,
      value: formatMinutes(avgWait),
      sub: "current average",
      icon: Clock,
      highlight: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-100 text-amber-700 dark:bg-navy-900 dark:text-amber-400",
    },
    {
      label: strings.kpiQueueLength,
      value: `${totalQueue}`,
      sub: "tokens in progress",
      icon: Users,
      highlight: "text-forest-pine dark:text-forest-mint",
      iconBg: "bg-forest-mint text-forest-pine dark:bg-navy-900 dark:text-forest-mint",
    },
  ];

  return (
    <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="card border-2 border-gray-200/90 dark:border-navy-700 flex items-start justify-between p-5"
          >
            <div>
              <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">{card.label}</p>
              <p className={cn("mt-2 text-3xl font-black tracking-tight", card.highlight)}>
                {card.value}
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{card.sub}</p>
            </div>
            <div className={cn("rounded-xl p-3 border border-transparent dark:border-navy-700 shadow-sm", card.iconBg)}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
    </section>
  );
}
