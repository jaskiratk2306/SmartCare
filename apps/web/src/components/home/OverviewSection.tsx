"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { strings } from "@/lib/i18n";
import { AnimatedSceneImage } from "./AnimatedSceneImage";
import {
  AnimatedCounter,
  FadeSlideIn,
  StaggerGrid,
  StaggerItem,
} from "./MotionPrimitives";

export function OverviewSection() {
  const { overview } = strings.home;

  return (
    <section id="overview" className="scroll-mt-20 bg-home-bg py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeSlideIn className="max-w-3xl">
          <h2 className="text-3xl font-extrabold tracking-tight text-home-ink sm:text-4xl">
            {overview.heading}
          </h2>
          <p className="mt-3 text-base text-home-muted sm:text-lg">
            {overview.subheading}
          </p>
        </FadeSlideIn>

        <div className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Problem & Solution cards */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
            <FadeSlideIn delay={0.05} className="rounded-2xl border border-home-border bg-home-surface p-6 shadow-sm">
              <h3 className="flex items-center gap-2 text-lg font-bold text-home-ink">
                <AlertCircle className="h-5 w-5 text-home-gold" aria-hidden="true" />
                {overview.problemTitle}
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-home-muted">
                {overview.problems.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-home-gold" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </FadeSlideIn>

            <FadeSlideIn delay={0.12} className="rounded-2xl border-2 border-home-green/20 bg-home-surface p-6 shadow-sm">
              <h3 className="flex items-center gap-2 text-lg font-bold text-home-green">
                <CheckCircle2 className="h-5 w-5 text-home-green" aria-hidden="true" />
                {overview.solutionTitle}
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-home-ink">
                {overview.solutions.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-home-green" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </FadeSlideIn>
          </div>

          {/* Rounded frame with farmer-illustration.webp cross-fading to farmer.jpg on hover */}
          <FadeSlideIn delay={0.18} className="lg:col-span-5">
            <div className="group relative overflow-hidden rounded-3xl border-4 border-white bg-home-green-soft shadow-lg">
              <AnimatedSceneImage
                illustrationSrc="/images/farmer-illustration.webp"
                photoSrc="/images/farmer.jpg"
                alt="Farmer harvesting produce in an orchard"
                width={800}
                height={960}
                fallbackVariant="wheat"
                crossfadeOnHover
                animateDrift
                className="aspect-[4/3] w-full"
              />
              <div className="border-t border-home-border bg-home-surface px-4 py-2.5 text-xs font-medium text-home-muted">
                Hover to compare anime illustration with original photograph
              </div>
            </div>
          </FadeSlideIn>
        </div>

        {/* Four animated counters, each labelled "illustrative, not measured data" */}
        <StaggerGrid className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {overview.counters.map((counter) => (
            <StaggerItem
              key={counter.label}
              className="rounded-2xl border border-home-border bg-home-surface p-5 shadow-sm"
            >
              <p className="text-3xl font-black tracking-tight text-home-green">
                <AnimatedCounter target={counter.value} suffix={counter.suffix} />
              </p>
              <p className="mt-1 text-sm font-semibold text-home-ink">{counter.label}</p>
              <p className="mt-2 inline-block rounded bg-home-gold-light px-2 py-0.5 text-[11px] font-medium text-amber-900">
                {overview.illustrativeLabel}
              </p>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
}
