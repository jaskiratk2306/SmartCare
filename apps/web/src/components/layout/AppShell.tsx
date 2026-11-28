"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { clearAuth, getAuth, StoredAuth } from "@/lib/auth";
import { strings } from "@/lib/i18n";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

interface AppShellProps {
  children: React.ReactNode;
  title: string;
  navItems?: Array<{ label: string; href: string }>;
}

export function AppShell({ children, title, navItems = [] }: AppShellProps) {
  const router = useRouter();
  const [auth, setAuth] = useState<StoredAuth | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setAuth(getAuth());
  }, []);

  function handleLogout() {
    clearAuth();
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur shadow-sm transition-colors dark:border-navy-700 dark:bg-navy-900/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-pine text-2xl border border-forest-sage text-forest-mint shadow-sm"
              role="img"
              aria-label="Wheat"
            >
              🌾
            </span>
            <div>
              <h1 className="text-base font-extrabold leading-tight text-forest-pine dark:text-gray-100">
                {title}
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">{strings.appSubtitle}</p>
            </div>
          </div>

          <nav className="hidden items-center gap-2 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-forest-mint/50 hover:text-forest-pine dark:text-gray-300 dark:hover:bg-navy-800 dark:hover:text-forest-mint"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            {auth && (
              <span className="hidden text-sm text-gray-600 dark:text-gray-300 md:block">
                <span className="font-bold text-forest-pine dark:text-forest-mint">{auth.username}</span>
                {auth.centreName && (
                  <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">
                    ({auth.centreName})
                  </span>
                )}
              </span>
            )}

            {/* Dark Mode Theme Toggle */}
            <ThemeToggle />

            <button
              onClick={handleLogout}
              className="btn-secondary hidden py-2 text-sm md:inline-flex"
              aria-label={strings.logout}
            >
              <LogOut className="h-4 w-4" />
              {strings.logout}
            </button>
            <button
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-navy-800 md:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-gray-200 bg-white px-4 pb-4 dark:border-navy-700 dark:bg-navy-900 md:hidden">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block py-2 text-sm font-medium text-gray-700 dark:text-gray-200"
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 flex items-center justify-between pt-2 border-t border-gray-100 dark:border-navy-700">
              <span className="text-xs text-gray-500 dark:text-gray-400">Theme</span>
              <ThemeToggle />
            </div>
            <button
              onClick={handleLogout}
              className="mt-3 flex items-center gap-2 text-sm font-semibold text-forest-crimson"
            >
              <LogOut className="h-4 w-4" /> {strings.logout}
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>

      <footer className="border-t border-gray-200 bg-white py-3 text-center text-xs text-gray-500 dark:border-navy-800 dark:bg-navy-900 dark:text-gray-400">
        PS-26032 | Dept. of Consumer Affairs | Government of India
      </footer>
    </div>
  );
}
