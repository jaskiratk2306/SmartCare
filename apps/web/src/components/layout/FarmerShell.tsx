
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  UserCircle,
  FileBadge,
  CalendarPlus,
  CalendarCheck,
  Clock,
  Bell,
  History,
  IndianRupee,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAuth } from "@/hooks/useAuth";
import { notificationsApi } from "@/lib/api";
import { strings } from "@/lib/i18n";
import { useLang } from "@/lib/LanguageContext";
import type { TranslationKey } from "@/lib/translations";
import { cn } from "@/lib/utils";

interface FarmerShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

const FARMER_NAV_ITEMS: { labelKey: TranslationKey; href: string; icon: any }[] = [
  { labelKey: "navDashboard", href: "/farmer/dashboard", icon: LayoutDashboard },
  { labelKey: "navProfile", href: "/farmer/profile", icon: UserCircle },
  { labelKey: "navDetails", href: "/farmer/details", icon: FileBadge },
  { labelKey: "navBook", href: "/farmer/book-slot", icon: CalendarPlus },
  { labelKey: "navBookings", href: "/farmer/bookings", icon: CalendarCheck },
  { labelKey: "navQueue", href: "/farmer/queue", icon: Clock },
  { labelKey: "navNotifications", href: "/farmer/notifications", icon: Bell },
  { labelKey: "navHistory", href: "/farmer/history", icon: History },
  { labelKey: "navPayments", href: "/farmer/payments", icon: IndianRupee },
];

export function FarmerShell({ title, subtitle, children }: FarmerShellProps) {
  const pathname = usePathname();
  const { t } = useLang();
  const { auth, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  useEffect(() => {
    let active = true;
    async function fetchUnread() {
      try {
        const res = await notificationsApi.getAll();
        if (active) setUnreadCount(res.unreadCount || 0);
      } catch {
        // Ignore silent badge refresh error
      }
    }
    if (auth?.role === "farmer") {
      void fetchUnread();
    }
    return () => {
      active = false;
    };
  }, [auth?.role, pathname]);

  return (
    <RoleGuard role="farmer">
      <div className="flex min-h-screen flex-col bg-stone-50 dark:bg-navy-950">
        {/* Top Header */}
        <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 shadow-sm backdrop-blur transition-colors dark:border-navy-700 dark:bg-navy-900/95">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-navy-800 lg:hidden"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label="Toggle Menu"
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <Link href="/farmer/dashboard" className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-forest-sage bg-forest-pine text-2xl text-forest-mint shadow-sm"
                  role="img"
                  aria-label="Wheat"
                >
                  🌾
                </span>
                <div>
                  <h1 className="text-base font-extrabold leading-tight text-forest-pine dark:text-gray-100">
                    SmartCare Farmer Portal
                  </h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {strings.appSubtitle}
                  </p>
                </div>
              </Link>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/farmer/notifications"
                className="relative rounded-lg p-2 text-gray-600 transition hover:bg-forest-mint/40 hover:text-forest-pine dark:text-gray-300 dark:hover:bg-navy-800"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-forest-crimson px-1 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>

              {auth && (
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-bold text-forest-pine dark:text-forest-mint">
                    {auth.username}
                  </p>
                  <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                    {t("registeredFarmer")}
                  </p>
                </div>
              )}

              <LanguageSwitcher />
              <ThemeToggle />

              <button
                onClick={logout}
                className="btn-secondary hidden py-2 text-sm md:inline-flex"
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" />
                {t("logout")}
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6">
          {/* Desktop Sidebar Navigation */}
          <aside className="hidden w-64 shrink-0 lg:block">
            <nav className="sticky top-24 flex flex-col gap-1 rounded-xl border border-gray-200 bg-white p-3 shadow-sm dark:border-navy-700 dark:bg-navy-800">
              {FARMER_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition",
                      active
                        ? "bg-forest-pine text-white shadow-sm dark:bg-forest-pine"
                        : "text-gray-700 hover:bg-forest-mint/40 hover:text-forest-pine dark:text-gray-300 dark:hover:bg-navy-750 dark:hover:text-forest-mint"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      {t(item.labelKey)}
                    </span>
                    {item.href === "/farmer/notifications" && unreadCount > 0 && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-bold",
                          active
                            ? "bg-white text-forest-pine"
                            : "bg-forest-crimson text-white"
                        )}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                );
              })}

              <button
                onClick={logout}
                className="mt-2 flex items-center gap-3 rounded-lg border-t border-gray-100 px-3.5 py-2.5 pt-3 text-left text-sm font-semibold text-forest-crimson transition hover:bg-forest-crimson/10 dark:border-navy-700"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {t("logout")}
              </button>
            </nav>
          </aside>

          {/* Mobile Drawer */}
          {menuOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-black/40"
                onClick={() => setMenuOpen(false)}
              />
              <div className="relative z-10 flex w-72 flex-col bg-white p-4 shadow-xl dark:bg-navy-900">
                <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3 dark:border-navy-700">
                  <span className="font-extrabold text-forest-pine dark:text-forest-mint">
                    Farmer Navigation
                  </span>
                  <button
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-navy-800"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
                  {FARMER_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition",
                          active
                            ? "bg-forest-pine text-white"
                            : "text-gray-700 hover:bg-forest-mint/40 dark:text-gray-200 dark:hover:bg-navy-800"
                        )}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="h-4 w-4" />
                          {t(item.labelKey)}
                        </span>
                        {item.href === "/farmer/notifications" && unreadCount > 0 && (
                          <span className="rounded-full bg-forest-crimson px-2 py-0.5 text-[11px] font-bold text-white">
                            {unreadCount}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </nav>
                <button
                  onClick={logout}
                  className="mt-4 flex items-center gap-3 rounded-lg border-t border-gray-100 px-3.5 py-3 text-sm font-bold text-forest-crimson dark:border-navy-700"
                >
                  <LogOut className="h-4 w-4" />
                  {t("logout")}
                </button>
              </div>
            </div>
          )}

          {/* Main Content Area */}
          <main className="min-w-0 flex-1">
            <div className="mb-6">
              <h2 className="text-2xl font-black tracking-tight text-gray-900 dark:text-gray-50">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{subtitle}</p>
              )}
            </div>
            {children}
          </main>
        </div>

        <footer className="border-t border-gray-200 bg-white py-3 text-center text-xs text-gray-500 dark:border-navy-800 dark:bg-navy-900 dark:text-gray-400">
          PS-26032 | Dept. of Consumer Affairs | SmartCare Farmer Portal
        </footer>
      </div>
    </RoleGuard>
  );
}
