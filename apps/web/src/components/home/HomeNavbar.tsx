"use client";

import { useState } from "react";
import { Menu, X, Wheat } from "lucide-react";
import { strings } from "@/lib/i18n";

const NAV_LINKS = [
  { href: "#overview", label: strings.home.nav.overview },
  { href: "#how-it-works", label: strings.home.nav.howItWorks },
  { href: "#dashboards", label: strings.home.nav.dashboards },
  { href: "#impact", label: strings.home.nav.impact },
  { href: "#team", label: strings.home.nav.team },
];

export function HomeNavbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-home-border bg-home-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <a
          href="#"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-green"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-home-green text-home-gold-light">
            <Wheat className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-bold leading-tight text-home-ink sm:text-base">
              {strings.home.brandTitle}
            </span>
            <span className="text-[11px] font-semibold tracking-wide text-home-green">
              {strings.home.brandBadge} • {strings.home.footer.dept}
            </span>
          </div>
        </a>

        <nav aria-label="Primary sections" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-home-muted transition-colors hover:bg-home-green-soft/60 hover:text-home-green focus-visible:outline-2 focus-visible:outline-home-green"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-home-border bg-home-surface text-home-ink hover:bg-home-bg md:hidden"
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <nav
          aria-label="Mobile sections"
          className="border-t border-home-border bg-home-surface px-4 py-3 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-home-ink hover:bg-home-green-soft/60 hover:text-home-green"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
