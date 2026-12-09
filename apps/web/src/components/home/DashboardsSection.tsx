"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { strings } from "@/lib/i18n";
import { FadeSlideIn, StaggerGrid, StaggerItem } from "./MotionPrimitives";

const PreviewSkeleton = () => (
  <div className="h-28 w-full animate-pulse rounded-xl bg-home-border/60" />
);

const FarmerBookingPreview = dynamic(
  () => import("./DashboardMiniPreviews").then((m) => m.FarmerBookingPreview),
  { ssr: false, loading: PreviewSkeleton }
);
const OperatorConsolePreview = dynamic(
  () => import("./DashboardMiniPreviews").then((m) => m.OperatorConsolePreview),
  { ssr: false, loading: PreviewSkeleton }
);
const LiveQueuePreview = dynamic(
  () => import("./DashboardMiniPreviews").then((m) => m.LiveQueuePreview),
  { ssr: false, loading: PreviewSkeleton }
);
const OfficerDashboardPreview = dynamic(
  () => import("./DashboardMiniPreviews").then((m) => m.OfficerDashboardPreview),
  { ssr: false, loading: PreviewSkeleton }
);
const SmartSchedulerPreview = dynamic(
  () => import("./DashboardMiniPreviews").then((m) => m.SmartSchedulerPreview),
  { ssr: false, loading: PreviewSkeleton }
);
const NotificationsPreview = dynamic(
  () => import("./DashboardMiniPreviews").then((m) => m.NotificationsPreview),
  { ssr: false, loading: PreviewSkeleton }
);

export function DashboardsSection() {
  const { dashboards } = strings.home;

  const cards = [
    {
      key: "farmerBooking",
      ...dashboards.cards.farmerBooking,
      available: true,
      href: "/farmer/book-slot",
      preview: <FarmerBookingPreview />,
    },
    {
      key: "operatorConsole",
      ...dashboards.cards.operatorConsole,
      available: true,
      href: "/operator",
      preview: <OperatorConsolePreview />,
    },
    {
      key: "liveQueue",
      ...dashboards.cards.liveQueue,
      available: true,
      href: "/farmer/queue",
      preview: <LiveQueuePreview />,
    },
    {
      key: "officerDashboard",
      ...dashboards.cards.officerDashboard,
      available: true,
      href: "/officer",
      preview: <OfficerDashboardPreview />,
    },
    {
      key: "smartScheduler",
      ...dashboards.cards.smartScheduler,
      available: false,
      href: undefined,
      preview: <SmartSchedulerPreview />,
    },
    {
      key: "notificationsIvr",
      ...dashboards.cards.notificationsIvr,
      available: true,
      href: "/farmer/notifications",
      preview: <NotificationsPreview />,
    },
  ];

  return (
    <section id="dashboards" className="scroll-mt-20 bg-home-bg py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeSlideIn className="max-w-3xl">
          <h2 className="text-3xl font-extrabold tracking-tight text-home-ink sm:text-4xl">
            {dashboards.heading}
          </h2>
          <p className="mt-3 text-base text-home-muted sm:text-lg">
            {dashboards.subheading}
          </p>
        </FadeSlideIn>

        <StaggerGrid className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <StaggerItem
              key={card.key}
              className="flex flex-col justify-between rounded-2xl border border-home-border bg-home-surface p-6 shadow-sm transition-transform duration-300 hover:-translate-y-1 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-bold text-home-ink">{card.title}</h3>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      card.available
                        ? "bg-home-green-soft text-home-green"
                        : "bg-home-gold-light text-amber-900"
                    }`}
                  >
                    {card.available ? dashboards.availableBadge : dashboards.inDevBadge}
                  </span>
                </div>

                <ul className="mt-3 space-y-1.5 text-sm text-home-muted">
                  {card.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-home-green"
                        aria-hidden="true"
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4">{card.preview}</div>
              </div>

              {card.available && card.href && (
                <div className="mt-4 border-t border-home-border pt-3">
                  <Link
                    href={card.href}
                    prefetch
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-home-green hover:underline focus-visible:outline-2 focus-visible:outline-home-green"
                  >
                    {dashboards.openRoute}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
}
