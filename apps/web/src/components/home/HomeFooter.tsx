import Link from "next/link";
import { strings } from "@/lib/i18n";

export function HomeFooter() {
  const { footer, hero } = strings.home;

  return (
    <footer className="border-t border-home-border bg-home-surface py-10 text-home-ink">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="text-base font-bold text-home-ink">{footer.title}</p>
          <p className="mt-1 text-sm text-home-muted">
            {footer.ps} • {footer.dept} • {footer.note}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/operator"
            prefetch
            className="rounded-lg bg-home-green px-4 py-2 text-sm font-bold text-white transition hover:bg-home-green-mid focus-visible:outline-2 focus-visible:outline-home-green"
          >
            {hero.operatorCta}
          </Link>
          <Link
            href="/officer"
            prefetch
            className="rounded-lg border border-home-green px-4 py-2 text-sm font-bold text-home-green transition hover:bg-home-green-soft focus-visible:outline-2 focus-visible:outline-home-green"
          >
            {hero.officerCta}
          </Link>
        </div>
      </div>
    </footer>
  );
}
