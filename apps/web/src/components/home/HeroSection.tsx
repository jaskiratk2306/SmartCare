"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, QrCode, Radio } from "lucide-react";
import { strings } from "@/lib/i18n";
import { AnimatedSceneImage } from "./AnimatedSceneImage";

const MOCK_TICKER_ITEMS = [
  { token: "WHT-0104", centre: "Ludhiana", stage: "Gate In", eta: "6 min" },
  { token: "PDY-0089", centre: "Amritsar", stage: "Weighment", eta: "11 min" },
  { token: "MST-0042", centre: "Patiala", stage: "Quality Assay", eta: "4 min" },
  { token: "WHT-0109", centre: "Ludhiana", stage: "Queued #3", eta: "14 min" },
];

export function HeroSection() {
  const prefersReduced = useReducedMotion();
  const [tickerIdx, setTickerIdx] = useState(0);

  useEffect(() => {
    if (prefersReduced) return;
    const id = setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % MOCK_TICKER_ITEMS.length);
    }, 3200);
    return () => clearInterval(id);
  }, [prefersReduced]);

  const currentTicker = MOCK_TICKER_ITEMS[tickerIdx];

  return (
    <section className="relative overflow-hidden bg-home-green text-white">
      {/* Background anime illustration with slow parallax drift */}
      <div className="absolute inset-0">
        <AnimatedSceneImage
          illustrationSrc="/images/hero-wheat-illustration.webp"
          photoSrc="/images/hero-wheat.jpg"
          alt="Farmland at harvest"
          width={1200}
          height={800}
          fallbackVariant="wheat"
          priority
          animateDrift
          className="h-full w-full"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-home-green/92 via-home-green/80 to-home-green/65"
          aria-hidden="true"
        />
      </div>

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12">
        {/* Left copy & CTAs */}
        <motion.div
          className="lg:col-span-7"
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <span className="inline-flex items-center rounded-full border border-home-gold-light/40 bg-home-green-mid/70 px-3.5 py-1 text-xs font-semibold tracking-wide text-home-gold-light">
            {strings.home.hero.eyebrow}
          </span>

          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            {strings.home.hero.headline}
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-home-green-soft sm:text-lg">
            {strings.home.hero.subtext}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/operator"
              prefetch
              aria-label="Open Operator console"
              className="inline-flex items-center gap-2 rounded-xl bg-home-gold px-6 py-3.5 text-base font-bold text-white shadow-md transition hover:bg-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {strings.home.hero.operatorCta}
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>

            <Link
              href="/officer"
              prefetch
              aria-label="Open Officer dashboard"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-white/80 bg-white/10 px-6 py-3.5 text-base font-bold text-white backdrop-blur-sm transition hover:bg-white hover:text-home-green focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {strings.home.hero.officerCta}
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </motion.div>

        {/* Right floating QR token card + live ticker */}
        <motion.div
          className="flex flex-col gap-4 lg:col-span-5"
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.15, ease: "easeOut" }}
        >
          <motion.div
            animate={prefersReduced ? undefined : { y: [0, -6, 0] }}
            transition={
              prefersReduced ? undefined : { duration: 4.5, repeat: Infinity, ease: "easeInOut" }
            }
            className="rounded-2xl border border-white/20 bg-white/95 p-5 text-home-ink shadow-xl backdrop-blur"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-home-green">
                  {strings.home.hero.tokenCardLabel}
                </p>
                <p className="mt-1 text-2xl font-black tracking-tight text-home-ink">
                  {strings.home.hero.tokenCardSample}
                </p>
                <p className="mt-1 text-sm font-medium text-home-muted">
                  {strings.home.hero.tokenCardSlot}
                </p>
              </div>
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-2 border-home-green/20 bg-home-green-soft text-home-green">
                <QrCode className="h-10 w-10" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-home-border pt-3 text-xs font-semibold text-home-muted">
              <span>Mandi Centre Ludhiana</span>
              <span className="rounded-full bg-home-gold-light px-2.5 py-0.5 text-amber-900">
                Sample token
              </span>
            </div>
          </motion.div>

          {/* Small live-queue ticker with cycling mock numbers */}
          <div
            aria-live="polite"
            className="rounded-xl border border-white/20 bg-home-green/80 px-4 py-3 text-sm text-white backdrop-blur"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-home-gold-light">
                <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                {strings.home.hero.tickerLabel}
              </span>
              <span className="text-[11px] text-home-green-soft">Illustrative</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-semibold">
              <span>
                {currentTicker.token} • {currentTicker.centre}
              </span>
              <span className="rounded-md bg-white/15 px-2 py-0.5 text-xs">
                {currentTicker.stage} ({currentTicker.eta})
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
