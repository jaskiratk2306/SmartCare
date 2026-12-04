"use client";

import { CheckCircle2 } from "lucide-react";
import { strings } from "@/lib/i18n";
import { AnimatedSceneImage } from "./AnimatedSceneImage";
import { FadeSlideIn, StaggerGrid, StaggerItem } from "./MotionPrimitives";

export function ImpactSection() {
  const { impact } = strings.home;

  return (
    <section id="impact" className="relative scroll-mt-20 overflow-hidden bg-home-green py-16 text-white sm:py-20">
      {/* Full-width landscape-banner-illustration.webp behind SDG badges */}
      <div className="absolute inset-0">
        <AnimatedSceneImage
          illustrationSrc="/images/landscape-banner-illustration.webp"
          photoSrc="/images/landscape-banner.jpg"
          alt="Terraced agricultural landscape"
          width={1440}
          height={810}
          fallbackVariant="wheat"
          animateDrift
          className="h-full w-full"
        />
        <div
          className="absolute inset-0 bg-home-green/88"
          aria-hidden="true"
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <FadeSlideIn className="max-w-3xl">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {impact.heading}
          </h2>
          <p className="mt-3 text-base text-home-green-soft sm:text-lg">
            {impact.subheading}
          </p>
        </FadeSlideIn>

        <StaggerGrid className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {impact.sdgs.map((sdg) => (
            <StaggerItem
              key={sdg.num}
              className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm transition-transform hover:-translate-y-1"
            >
              <span className="inline-block rounded-md bg-home-gold px-2.5 py-1 text-xs font-extrabold text-white">
                {sdg.num}
              </span>
              <h3 className="mt-3 text-base font-bold text-white">{sdg.title}</h3>
              <p className="mt-1 text-sm text-home-green-soft">{sdg.desc}</p>
            </StaggerItem>
          ))}
        </StaggerGrid>

        <FadeSlideIn
          delay={0.15}
          className="mt-10 rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur-sm"
        >
          <h3 className="text-lg font-bold text-home-gold-light">{impact.outcomesTitle}</h3>
          <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {impact.outcomes.map((outcome) => (
              <li key={outcome} className="flex items-start gap-2.5 text-sm text-white">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-home-gold-light" aria-hidden="true" />
                <span>{outcome}</span>
              </li>
            ))}
          </ul>
        </FadeSlideIn>
      </div>
    </section>
  );
}
