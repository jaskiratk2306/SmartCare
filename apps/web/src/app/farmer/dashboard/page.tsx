
"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  IndianRupee,
  Bell,
  CalendarPlus,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Spinner } from "@/components/ui/Spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { farmersApi, ApiError } from "@/lib/api";
import { useLang } from "@/lib/LanguageContext";

export default function FarmerDashboardPage() {
  const { t } = useLang();
  const [data, setData] = useState<Awaited<ReturnType<typeof farmersApi.getDashboard>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await farmersApi.getDashboard();
      setData(res);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <FarmerShell title={t("dashTitle")} subtitle={t("dashSubtitle")}>
      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadDashboard} />
      ) : data ? (
        <div className="flex flex-col gap-6">
          {/* Welcome Banner */}
          <div className="card border-2 border-forest-sage/40 bg-gradient-to-r from-forest-pine to-[#00582D] text-white dark:border-navy-600 dark:from-navy-800 dark:to-navy-900">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-forest-mint">
                  {t("welcomeBack")} · {data.farmer.registrationId || t("registeredFarmer")}
                </p>
                <h3 className="mt-1 text-2xl font-black">
                  {t("namaste")}, {data.farmer.farmerName}!
                </h3>
                <p className="mt-1 text-sm text-forest-mint/90">
                  {data.farmer.village}, {data.farmer.district}, {data.farmer.state} · Khasra No:{" "}
                  <span className="font-mono font-bold">{data.farmer.landRecordNumber}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={loadDashboard}
                  className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/25"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> {t("refresh")}
                </button>
                <Link
                  href="/farmer/book-slot"
                  className="inline-flex items-center gap-2 rounded-lg bg-forest-mint px-4 py-2 text-sm font-black text-forest-pine shadow transition hover:bg-white"
                >
                  <CalendarPlus className="h-4 w-4" /> {t("navBook")}
                </Link>
              </div>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card flex items-start justify-between p-5">
              <div>
                <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  {t("totalBookings")}
                </p>
                <p className="mt-2 text-3xl font-black text-gray-900 dark:text-white">
                  {data.stats.totalBookings}
                </p>
                <Link
                  href="/farmer/bookings"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-forest-pine hover:underline dark:text-forest-mint"
                >
                  {t("viewAll")} <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="rounded-xl bg-forest-mint/50 p-3 text-forest-pine dark:bg-navy-700 dark:text-forest-mint">
                <CalendarCheck className="h-6 w-6" />
              </div>
            </div>

            <div className="card flex items-start justify-between p-5">
              <div>
                <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  {t("completedProcurements")}
                </p>
                <p className="mt-2 text-3xl font-black text-gray-900 dark:text-white">
                  {data.stats.completedProcurements}
                </p>
                <Link
                  href="/farmer/history"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-forest-pine hover:underline dark:text-forest-mint"
                >
                  {t("viewHistory")} <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            </div>

            <div className="card flex items-start justify-between p-5">
              <div>
                <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  {t("pendingVerification")}
                </p>
                <p className="mt-2 text-3xl font-black text-gray-900 dark:text-white">
                  {data.stats.pendingVerificationCount}
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {data.stats.pendingVerificationCount === 0
                    ? t("allVerified")
                    : data.stats.pendingVerificationItems.join(", ")}
                </p>
                <Link
                  href="/farmer/details"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-forest-pine hover:underline dark:text-forest-mint"
                >
                  {t("verifyNow")} <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div
                className={`rounded-xl p-3 ${
                  data.stats.pendingVerificationCount > 0
                    ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                }`}
              >
                <AlertTriangle className="h-6 w-6" />
              </div>
            </div>

            <div className="card flex items-start justify-between p-5">
              <div>
                <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  {t("paymentStatusLabel")}
                </p>
                <p className="mt-2 text-xl font-black text-gray-900 dark:text-white">
                  ₹{data.stats.releasedAmount.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {t("statusLabel")}:{" "}
                  <span className="text-forest-pine dark:text-forest-mint">
                    {data.stats.paymentStatus.replace(/_/g, " ")}
                  </span>
                </p>
                <Link
                  href="/farmer/payments"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-forest-pine hover:underline dark:text-forest-mint"
                >
                  {t("viewPayouts")} <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-navy-700 dark:text-blue-300">
                <IndianRupee className="h-6 w-6" />
              </div>
            </div>
          </div>

          {/* Upcoming Booking + Recent Notifications */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Upcoming Booking */}
            <div className="card flex flex-col justify-between">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-gray-100">
                    <Clock className="h-5 w-5 text-forest-pine dark:text-forest-mint" />
                    {t("upcomingBooking")}
                  </h3>
                  <Link
                    href="/farmer/bookings"
                    className="text-xs font-bold text-forest-pine hover:underline dark:text-forest-mint"
                  >
                    {t("manageBookings")}
                  </Link>
                </div>

                {data.upcomingBooking ? (
                  <div className="rounded-xl border border-forest-sage/40 bg-forest-mint/20 p-4 dark:border-navy-600 dark:bg-navy-900/70">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-forest-pine px-3 py-1 font-mono text-sm font-black text-white">
                        {data.upcomingBooking.tokenNumber}
                      </span>
                      <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {data.upcomingBooking.bookingStatus}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{t("centreLabel")}</p>
                        <p className="font-bold text-gray-900 dark:text-gray-100">
                          {(data.upcomingBooking.centreId as any)?.centreName || "Procurement Mandi"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{t("cropAndQty")}</p>
                        <p className="font-bold text-gray-900 dark:text-gray-100">
                          {data.upcomingBooking.cropType} · {data.upcomingBooking.quantity} qtl
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{t("dateLabel")}</p>
                        <p className="font-semibold text-gray-800 dark:text-gray-200">
                          {data.upcomingBooking.bookingDate}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{t("timeSlotLabel")}</p>
                        <p className="font-semibold text-gray-800 dark:text-gray-200">
                          {data.upcomingBooking.timeSlot}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        href={`/farmer/queue?bookingId=${encodeURIComponent(data.upcomingBooking.bookingId)}`}
                        className="btn-primary py-2 text-xs"
                      >
                        {t("trackLiveQueue")}
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="py-4">
                    <EmptyState message={t("noUpcomingBookings")} />
                    <div className="text-center">
                      <Link href="/farmer/book-slot" className="btn-primary py-2 text-sm">
                        {t("navBook")}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Notifications */}
            <div className="card">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-gray-100">
                  <Bell className="h-5 w-5 text-forest-pine dark:text-forest-mint" />
                  {t("recentNotifications")}
                  {data.stats.unreadNotificationCount > 0 && (
                    <span className="rounded-full bg-forest-crimson px-2 py-0.5 text-xs font-bold text-white">
                      {data.stats.unreadNotificationCount} {t("unreadSuffix")}
                    </span>
                  )}
                </h3>
                <Link
                  href="/farmer/notifications"
                  className="text-xs font-bold text-forest-pine hover:underline dark:text-forest-mint"
                >
                  {t("viewAll")}
                </Link>
              </div>

              {data.recentNotifications.length > 0 ? (
                <div className="flex flex-col gap-2.5">
                  {data.recentNotifications.map((notif) => (
                    <div
                      key={notif._id}
                      className={`rounded-lg border p-3 text-sm transition ${
                        notif.isRead
                          ? "border-gray-100 bg-gray-50/70 dark:border-navy-700 dark:bg-navy-900/40"
                          : "border-forest-sage/50 bg-forest-mint/20 dark:border-forest-sage/30 dark:bg-navy-900"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-gray-900 dark:text-gray-100">
                          {notif.title}
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          {new Date(notif.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-gray-600 dark:text-gray-300">
                        {notif.message}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message={t("noNotificationsYet")} />
              )}
            </div>
          </div>
        </div>
      ) : null}
    </FarmerShell>
  );
}