"use client";

import {
  Smartphone,
  CalendarClock,
  QrCode,
  Radio,
  BellRing,
  Wallet,
  BarChart3,
  ClipboardCheck,
  Wifi,
  Cloud,
} from "lucide-react";
import { strings } from "@/lib/i18n";
import { AnimatedSceneImage } from "./AnimatedSceneImage";
import { FadeSlideIn, StaggerGrid, StaggerItem } from "./MotionPrimitives";

const FEATURE_ICONS = [
  Smartphone,
  CalendarClock,
  QrCode,
  Radio,
  BellRing,
  Wallet,
  BarChart3,
  ClipboardCheck,
  Wifi,
  Cloud,
];

export function FeaturesSection() {
  const { features } = strings.home;

  return (
    <section className="bg-home-surface py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <FadeSlideIn className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border-2 border-home-border bg-home-bg shadow-md">
              <AnimatedSceneImage
                illustrationSrc="/images/harvest-equipment-illustration.webp"
                photoSrc="/images/harvest-equipment.jpg"
                alt="Harvest equipment in wheat field"
                width={1024}
                height={850}
                fallbackVariant="truck"
                crossfadeOnHover
                animateDrift
                className="aspect-[5/4] w-full"
              />
            </div>
          </FadeSlideIn>

          <FadeSlideIn delay={0.1} className="lg:col-span-7">
            <span className="inline-block rounded-full bg-home-green-soft px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-home-green">
              {features.heading}
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-home-ink sm:text-4xl">
              {features.statement}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-home-muted sm:text-lg">
              {features.statementDesc}
            </p>
          </FadeSlideIn>
        </div>

        <StaggerGrid className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {features.items.map((item, idx) => {
            const Icon = FEATURE_ICONS[idx] ?? Smartphone;
            return (
              <StaggerItem
                key={item.title}
                className="rounded-2xl border border-home-border bg-home-bg p-4 shadow-sm transition-transform hover:-translate-y-1"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-home-green-soft text-home-green">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-home-ink">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-home-muted">{item.desc}</p>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
