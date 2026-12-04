"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  UserPlus,
  CalendarCheck,
  QrCode,
  ListOrdered,
  Scale,
  BadgeIndianRupee,
} from "lucide-react";
import { strings } from "@/lib/i18n";
import { FadeSlideIn, StaggerGrid, StaggerItem } from "./MotionPrimitives";

const STEP_ICONS = [
  UserPlus,
  CalendarCheck,
  QrCode,
  ListOrdered,
  Scale,
  BadgeIndianRupee,
];

export function HowItWorksSection() {
  const { howItWorks } = strings.home;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 80%", "end 60%"],
  });

  const pathLength = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section id="how-it-works" className="scroll-mt-20 bg-home-surface py-16 sm:py-20">
      <div ref={containerRef} className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeSlideIn className="max-w-3xl">
          <h2 className="text-3xl font-extrabold tracking-tight text-home-ink sm:text-4xl">
            {howItWorks.heading}
          </h2>
          <p className="mt-3 text-base text-home-muted sm:text-lg">
            {howItWorks.subheading}
          </p>
        </FadeSlideIn>

        <div className="relative mt-12">
          {/* Connecting SVG line that draws as you scroll (desktop) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 24"
            preserveAspectRatio="none"
            className="pointer-events-none absolute left-0 right-0 top-10 hidden h-6 w-full lg:block"
          >
            <line
              x1="60"
              y1="12"
              x2="1140"
              y2="12"
              stroke="#E5E7EB"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <motion.line
              x1="60"
              y1="12"
              x2="1140"
              y2="12"
              stroke="#14532D"
              strokeWidth="4"
              strokeLinecap="round"
              style={{ pathLength: prefersReduced ? 1 : pathLength }}
            />
          </svg>

          <StaggerGrid className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-6">
            {howItWorks.steps.map((step, index) => {
              const Icon = STEP_ICONS[index] ?? UserPlus;
              return (
                <StaggerItem
                  key={step.title}
                  className="flex flex-col rounded-2xl border border-home-border bg-home-bg p-5 shadow-sm transition-transform hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-home-green text-white shadow-sm">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-home-gold-light px-2.5 py-0.5 text-xs font-bold text-amber-900">
                      Step {index + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-home-ink">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-home-muted">{step.desc}</p>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </div>
    </section>
  );
}
