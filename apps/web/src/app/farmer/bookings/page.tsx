"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { CalendarPlus, RefreshCw, XCircle, Clock } from "lucide-react";
import { BookingItem, SlotItem } from "@smartfarmer/contracts";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Spinner } from "@/components/ui/Spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { bookingsApi, bookingCentresApi, ApiError } from "@/lib/api";

function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionFeedback, setActionFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Reschedule state
  const [reschedulingBooking, setReschedulingBooking] = useState<BookingItem | null>(null);
  const [newDate, setNewDate] = useState(getTodayStr());
  const [availableSlots, setAvailableSlots] = useState<SlotItem[]>([]);
  const [newSlot, setNewSlot] = useState<SlotItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await bookingsApi.getMyBookings(filterStatus);
      setBookings(list);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    async function loadRescheduleSlots() {
      if (!reschedulingBooking) return;
      const centreId =
        typeof reschedulingBooking.centreId === "string"
          ? reschedulingBooking.centreId
          : reschedulingBooking.centreId._id;
      try {
        const res = await bookingCentresApi.getAvailableSlots(centreId, newDate);
        setAvailableSlots(res.slots);
        setNewSlot(res.slots.find((s) => s.remainingCapacity > 0) || null);
      } catch {
        setAvailableSlots([]);
      }
    }
    void loadRescheduleSlots();
  }, [reschedulingBooking, newDate]);

  async function handleCancel(booking: BookingItem) {
    if (!window.confirm(`Cancel booking ${booking.bookingId} (${booking.tokenNumber})?`)) return;
    setBusyId(booking._id);
    setActionFeedback(null);
    try {
      await bookingsApi.cancel(booking._id, "Cancelled by farmer from My Bookings");
      setActionFeedback({
        type: "success",
        text: `Booking ${booking.tokenNumber} cancelled and slot capacity restored.`,
      });
      await loadBookings();
    } catch (err: any) {
      setActionFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to cancel booking.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmReschedule() {
    if (!reschedulingBooking || !newSlot) return;
    setBusyId(reschedulingBooking._id);
    setActionFeedback(null);
    try {
      await bookingsApi.reschedule(reschedulingBooking._id, {
        bookingDate: newDate,
        timeSlot: newSlot.timeSlot,
        slotId: newSlot._id,
      });
      setActionFeedback({
        type: "success",
        text: `Booking ${reschedulingBooking.tokenNumber} rescheduled to ${newDate} (${newSlot.timeSlot}).`,
      });
      setReschedulingBooking(null);
      await loadBookings();
    } catch (err: any) {
      setActionFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to reschedule booking.",
      });
    } finally {
      setBusyId(null);
    }
  }

  const statusBadgeClass = (status: string) => {
    switch (status) {
      case "CONFIRMED":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
      case "RESCHEDULED":
        return "bg-blue-100 text-blue-800 dark:bg-navy-700 dark:text-blue-300";
      case "COMPLETED":
        return "bg-forest-mint text-forest-pine dark:bg-forest-pine dark:text-forest-mint";
      case "CANCELLED":
        return "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300";
      default:
        return "bg-amber-100 text-amber-800";
    }
  };

  return (
    <FarmerShell
      title="My Bookings"
      subtitle="View, track, reschedule, or cancel your procurement slot bookings."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["ALL", "CONFIRMED", "RESCHEDULED", "COMPLETED", "CANCELLED"].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                filterStatus === status
                  ? "bg-forest-pine text-white shadow-sm"
                  : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-navy-700 dark:bg-navy-800 dark:text-gray-300"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <Link href="/farmer/book-slot" className="btn-primary py-2 text-sm">
          <CalendarPlus className="h-4 w-4" /> New Booking
        </Link>
      </div>

      {actionFeedback && (
        <div
          role="alert"
          className={`mb-5 rounded-lg border p-3.5 text-sm font-semibold ${
            actionFeedback.type === "success"
              ? "border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-forest-crimson/30 bg-forest-crimson/10 text-forest-cardinal dark:text-forest-crimson"
          }`}
        >
          {actionFeedback.text}
        </div>
      )}

      {reschedulingBooking && (
        <div className="card mb-6 border-2 border-forest-sage bg-forest-mint/20 dark:border-forest-sage/40 dark:bg-navy-800">
          <h3 className="mb-3 text-base font-bold">
            Reschedule Token {reschedulingBooking.tokenNumber}
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label mb-1">New Date</label>
              <input
                type="date"
                min={getTodayStr()}
                className="input"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </div>
            <div>
              <label className="label mb-1">Available Time Slot</label>
              <select
                className="input"
                value={newSlot?._id || ""}
                onChange={(e) =>
                  setNewSlot(availableSlots.find((s) => s._id === e.target.value) || null)
                }
              >
                {availableSlots.map((s) => (
                  <option key={s._id} value={s._id} disabled={s.remainingCapacity <= 0}>
                    {s.timeSlot} ({s.remainingCapacity} remaining)
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4 flex gap-3">
            <button
              onClick={handleConfirmReschedule}
              disabled={!newSlot || busyId === reschedulingBooking._id}
              className="btn-primary py-2 text-sm"
            >
              Confirm Reschedule
            </button>
            <button
              onClick={() => setReschedulingBooking(null)}
              className="btn-secondary py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadBookings} />
      ) : bookings.length === 0 ? (
        <div className="card">
          <EmptyState message="No bookings found for the selected filter." />
          <div className="text-center">
            <Link href="/farmer/book-slot" className="btn-primary py-2 text-sm">
              Book Your First Procurement Slot
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {bookings.map((b) => {
            const centreObj = typeof b.centreId === "object" ? b.centreId : null;
            const canModify =
              ["PENDING", "CONFIRMED", "RESCHEDULED"].includes(b.bookingStatus) &&
              b.currentStage === "BOOKING_CONFIRMED";

            return (
              <div
                key={b._id}
                className="card flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-forest-pine px-3 py-1 font-mono text-sm font-black text-white">
                      {b.tokenNumber}
                    </span>
                    <span className="font-mono text-xs font-semibold text-gray-500 dark:text-gray-400">
                      {b.bookingId}
                    </span>
                    <span className={`badge ${statusBadgeClass(b.bookingStatus)}`}>
                      {b.bookingStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Centre: </span>
                      <span className="font-bold">
                        {centreObj?.centreName || "Procurement Centre"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Crop: </span>
                      <span className="font-semibold">
                        {b.cropType} ({b.quantity} qtl)
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Date: </span>
                      <span className="font-semibold">{b.bookingDate}</span>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Slot: </span>
                      <span className="font-semibold">{b.timeSlot}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {b.bookingStatus !== "CANCELLED" && (
                    <Link
                      href={`/farmer/queue?bookingId=${encodeURIComponent(b.bookingId)}`}
                      className="btn-secondary py-2 text-xs"
                    >
                      <Clock className="h-3.5 w-3.5" /> Track Queue
                    </Link>
                  )}
                  {canModify && (
                    <>
                      <button
                        onClick={() => {
                          setReschedulingBooking(b);
                          setNewDate(b.bookingDate >= getTodayStr() ? b.bookingDate : getTodayStr());
                        }}
                        disabled={busyId === b._id}
                        className="btn-sage py-2 text-xs"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                      </button>
                      <button
                        onClick={() => handleCancel(b)}
                        disabled={busyId === b._id}
                        className="btn-danger py-2 text-xs"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </FarmerShell>
  );
}
