"use client";
import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Clock, CheckCircle2, PhoneCall, RefreshCw, MapPin } from "lucide-react";
import { BookingItem } from "@smartfarmer/contracts";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Spinner } from "@/components/ui/Spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { bookingsApi, farmerQueueApi, notificationsApi, farmersApi, ApiError } from "@/lib/api";

function QueueTrackingContent() {
  const searchParams = useSearchParams();
  const initialBookingId = searchParams.get("bookingId") || "";

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState(initialBookingId);
  const [queueData, setQueueData] = useState<any>(null);
  const [procurementData, setProcurementData] = useState<any>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ivrLang, setIvrLang] = useState<"en" | "hi" | "pa">("hi");
  const [ivrStatus, setIvrStatus] = useState("");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await bookingsApi.getMyBookings();
      const nonCancelled = list.filter((b) => b.bookingStatus !== "CANCELLED");
      setBookings(nonCancelled);
      if (!selectedBookingId && nonCancelled.length > 0) {
        setSelectedBookingId(nonCancelled[0].bookingId);
      }
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }, [selectedBookingId]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const loadQueueAndProcurement = useCallback(async () => {
    if (!selectedBookingId) return;
    setError("");
    try {
      const [qRes, pRes] = await Promise.all([
        farmerQueueApi.getQueueStatus(selectedBookingId),
        farmerQueueApi.getProcurementStatus(selectedBookingId),
      ]);
      setQueueData(qRes);
      setProcurementData(pRes);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Failed to load queue status.");
    }
  }, [selectedBookingId]);

  useEffect(() => {
    void loadQueueAndProcurement();
  }, [loadQueueAndProcurement]);

  async function handleRequestIvr() {
    if (!queueData) return;
    setIvrStatus("Triggering IVR voice call...");
    try {
      const profile = await farmersApi.getProfile();
      const res = await notificationsApi.triggerIvr({
        farmerId: profile._id,
        mobileNumber: profile.mobileNumber,
        language: ivrLang,
        type: "PROCUREMENT_STATUS",
        data: {
          farmerName: profile.farmerName,
          tokenNumber: queueData.tokenNumber,
          centreName: queueData.centre?.centreName || "Procurement Mandi",
          stage: queueData.currentStageLabel,
          etaMinutes: queueData.estimatedWaitingMinutes,
        },
      });
      setIvrStatus(`Voice call delivered (${ivrLang.toUpperCase()}): "${res.providerResult.voiceScript}"`);
    } catch (err: any) {
      setIvrStatus(err instanceof ApiError ? err.message : "Failed to trigger IVR call.");
    }
  }

  return (
    <FarmerShell
      title="Queue & Procurement Status"
      subtitle="Live token queue position, waiting time estimate, and 8-stage procurement progress."
    >
      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : bookings.length === 0 ? (
        <div className="card">
          <EmptyState message="No active or completed bookings to track yet." />
          <div className="text-center">
            <Link href="/farmer/book-slot" className="btn-primary py-2 text-sm">
              Book Procurement Slot
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Booking Selector */}
          <div className="card flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-[260px] flex-1">
              <label className="label mb-1">Select Booking / Token to Track</label>
              <select
                className="input"
                value={selectedBookingId}
                onChange={(e) => setSelectedBookingId(e.target.value)}
              >
                {bookings.map((b) => (
                  <option key={b._id} value={b.bookingId}>
                    {b.tokenNumber} — {b.cropType} ({b.bookingDate}, {b.timeSlot}) [{b.bookingStatus}]
                  </option>
                ))}
              </select>
            </div>
            <button onClick={loadQueueAndProcurement} className="btn-secondary py-2.5 text-sm">
              <RefreshCw className="h-4 w-4" /> Refresh Live Status
            </button>
          </div>

          {error && <ErrorState message={error} onRetry={loadQueueAndProcurement} />}

          {queueData && procurementData && (
            <>
              {/* Queue Summary Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                    Booking Token
                  </p>
                  <p className="mt-2 font-mono text-2xl font-black text-forest-pine dark:text-forest-mint">
                    {queueData.tokenNumber}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">{queueData.bookingId}</p>
                </div>

                <div className="card p-5">
                  <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                    Queue Position
                  </p>
                  <p className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
                    {queueData.currentQueuePosition > 0
                      ? `#${queueData.currentQueuePosition} of ${queueData.totalActiveInQueue}`
                      : "Completed / Processed"}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Est. Wait:{" "}
                    <strong>{queueData.estimatedWaitingMinutes} mins</strong>
                  </p>
                </div>

                <div className="card p-5">
                  <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                    Scheduled Arrival
                  </p>
                  <p className="mt-2 text-base font-bold text-gray-900 dark:text-white">
                    {queueData.bookingDate}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                    <Clock className="h-3.5 w-3.5" /> {queueData.scheduledArrivalTime}
                  </p>
                </div>

                <div className="card p-5">
                  <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                    Current Stage
                  </p>
                  <p className="mt-2 text-base font-black text-emerald-700 dark:text-emerald-300">
                    {queueData.currentStageLabel}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                    <MapPin className="h-3.5 w-3.5" /> {queueData.centre?.centreName}
                  </p>
                </div>
              </div>

              {/* 8-Stage Stepper */}
              <div className="card">
                <h3 className="mb-5 text-lg font-bold text-gray-900 dark:text-gray-100">
                  Procurement Stage Tracker (8 Stages)
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                  {procurementData.stages.map((st: any) => (
                    <div
                      key={st.key}
                      className={`rounded-xl border-2 p-4 transition ${
                        st.current
                          ? "border-forest-pine bg-forest-mint/30 dark:border-forest-mint dark:bg-navy-700"
                          : st.completed
                            ? "border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30"
                            : "border-gray-200 bg-gray-50/50 opacity-70 dark:border-navy-700 dark:bg-navy-900/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-gray-500 dark:text-gray-400">
                          STEP {st.step}
                        </span>
                        {st.completed && (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-gray-900 dark:text-gray-100">
                        {st.label}
                      </p>
                      <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                        {st.timestamp
                          ? new Date(st.timestamp).toLocaleString()
                          : st.current
                            ? "Active now"
                            : "Pending"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* IVR Voice Status Call + Event Log */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="card">
                  <h3 className="mb-3 flex items-center gap-2 text-base font-bold">
                    <PhoneCall className="h-5 w-5 text-forest-pine dark:text-forest-mint" />
                    IVR Voice Status Update
                  </h3>
                  <p className="mb-4 text-xs text-gray-600 dark:text-gray-400">
                    Receive an automated voice call with your current queue and procurement status in your preferred language.
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      className="input w-40 py-2 text-sm"
                      value={ivrLang}
                      onChange={(e) => setIvrLang(e.target.value as "en" | "hi" | "pa")}
                    >
                      <option value="hi">Hindi (हिन्दी)</option>
                      <option value="pa">Punjabi (ਪੰਜਾਬੀ)</option>
                      <option value="en">English</option>
                    </select>
                    <button onClick={handleRequestIvr} className="btn-sage py-2 text-sm">
                      <PhoneCall className="h-4 w-4" /> Call Me Now (Mock IVR)
                    </button>
                  </div>
                  {ivrStatus && (
                    <div className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-50 p-3 text-xs font-medium text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                      {ivrStatus}
                    </div>
                  )}
                </div>

                <div className="card">
                  <h3 className="mb-3 text-base font-bold">Stage Timestamp History</h3>
                  <div className="flex max-h-60 flex-col gap-2.5 overflow-y-auto">
                    {procurementData.events.map((ev: any) => (
                      <div
                        key={ev._id}
                        className="rounded-lg border border-gray-100 bg-gray-50 p-3 text-xs dark:border-navy-700 dark:bg-navy-900"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-forest-pine dark:text-forest-mint">
                            {ev.stageLabel}
                          </span>
                          <span className="text-gray-500">
                            {new Date(ev.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1 text-gray-600 dark:text-gray-300">{ev.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </FarmerShell>
  );
}

export default function FarmerQueuePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Spinner size="lg" />
        </div>
      }
    >
      <QueueTrackingContent />
    </Suspense>
  );
}
