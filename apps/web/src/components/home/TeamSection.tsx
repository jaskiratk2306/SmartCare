"use client";

import { strings } from "@/lib/i18n";
import { FadeSlideIn, StaggerGrid, StaggerItem } from "./MotionPrimitives";

export function TeamSection() {
  const { team } = strings.home;

  return (
    <section id="team" className="scroll-mt-20 bg-home-bg py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeSlideIn className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-home-ink sm:text-4xl">
              {team.heading}
            </h2>
          </div>

          <div className="rounded-xl border border-home-border bg-home-surface px-4 py-2.5 text-sm shadow-sm">
            <span className="text-home-muted">{team.submittedToLabel}: </span>
            <span className="font-bold text-home-green">{team.facultyName}</span>
          </div>
        </FadeSlideIn>

        <StaggerGrid className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {team.members.map((member) => (
            <StaggerItem
              key={member.name}
              className="flex items-center gap-4 rounded-2xl border border-home-border bg-home-surface p-5 shadow-sm transition-transform hover:-translate-y-1"
            >
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-home-green text-sm font-extrabold text-home-gold-light"
              >
                {member.initials}
              </div>
              <div>
                <h3 className="text-base font-bold text-home-ink">{member.name}</h3>
                <p className="mt-0.5 text-sm text-home-muted">{member.module}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
}
