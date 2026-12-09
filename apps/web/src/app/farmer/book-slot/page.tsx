
"use client";
import { useEffect, useState, FormEvent, useCallback } from "react";
import Link from "next/link";
import { CalendarPlus, MapPin, CheckCircle2, Clock } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { ProcurementCentreItem, SlotItem, BookingItem } from "@smartfarmer/contracts";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Spinner } from "@/components/ui/Spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { bookingCentresApi, bookingsApi, farmersApi, ApiError } from "@/lib/api";
import { useLang } from "@/lib/LanguageContext";

function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

export default function BookSlotPage() {
  const { t } = useLang();

  const [centres, setCentres] = useState<ProcurementCentreItem[]>([]);
  const [selectedCentreId, setSelectedCentreId] = useState("");
  const [cropType, setCropType] = useState("Wheat");
  const [quantity, setQuantity] = useState("20");
  const [bookingDate, setBookingDate] = useState(getTodayStr());
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<SlotItem | null>(null);

  const [farmerId, setFarmerId] = useState("");
  const [loadingCentres, setLoadingCentres] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  const loadInitial = useCallback(async () => {
    setLoadingCentres(true);
    setError("");
    try {
      const [centreList, profile] = await Promise.all([
        bookingCentresApi.getAll(),
        farmersApi.getProfile(),
      ]);
      setCentres(centreList);
      setFarmerId(profile.registrationId || profile._id);
      if (profile.cropDetails?.[0]?.cropType) {
        setCropType(profile.cropDetails[0].cropType);
      }
      if (centreList.length > 0) {
        setSelectedCentreId(centreList[0]._id);
      }
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Failed to load procurement centres.");
    } finally {
      setLoadingCentres(false);
    }
  }, []);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const loadSlots = useCallback(async () => {
    if (!selectedCentreId || !bookingDate) return;
    setLoadingSlots(true);
    setSelectedSlot(null);
    try {
      const res = await bookingCentresApi.getAvailableSlots(selectedCentreId, bookingDate);
      setSlots(res.slots);
      const firstOpen = res.slots.find((s) => s.remainingCapacity > 0);
      if (firstOpen) setSelectedSlot(firstOpen);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Could not load available slots.");
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [selectedCentreId, bookingDate]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  async function handleBook(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!selectedCentreId || !selectedSlot) {
      setError("Please select a procurement centre and an available time slot.");
      return;
    }

    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) {
      setError("Please enter a valid crop quantity in quintals.");
      return;
    }

    setSubmitting(true);
    try {
      const booking = await bookingsApi.create({
        centreId: selectedCentreId,
        cropType,
        quantity: qty,
        bookingDate,
        timeSlot: selectedSlot.timeSlot,
        slotId: selectedSlot._id,
      });
      setConfirmedBooking(booking);
      await loadSlots();
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Slot booking failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const activeCentre = centres.find((c) => c._id === selectedCentreId);

  return (
    <FarmerShell title={t("bookTitle")} subtitle={t("bookSubtitle")}>
      {loadingCentres ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : centres.length === 0 && error ? (
        <ErrorState message={error} onRetry={loadInitial} />
      ) : confirmedBooking ? (
        <div className="card max-w-2xl border-2 border-emerald-500/40 bg-emerald-50/50 dark:border-emerald-700 dark:bg-navy-800">
          <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-8 w-8" />
            <div>
              <h3 className="text-xl font-black">{t("slotConfirmed")}</h3>
              <p className="text-xs font-medium">
                Booking confirmation notification and SMS have been generated.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-5 sm:grid-cols-2 dark:border-navy-700 dark:bg-navy-900">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t("bookingId")}</p>
              <p className="font-mono text-base font-bold">{confirmedBooking.bookingId}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t("tokenNumber")}</p>
              <p className="inline-block rounded-md bg-forest-pine px-3 py-0.5 font-mono text-lg font-black text-white">
                {confirmedBooking.tokenNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t("centre")}</p>
              <p className="font-bold">
                {(confirmedBooking.centreId as any)?.centreName || activeCentre?.centreName}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {t("cropType")} / {t("quantity")}
              </p>
              <p className="font-bold">
                {confirmedBooking.cropType} · {confirmedBooking.quantity} Quintals
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t("bookingDate")}</p>
              <p className="font-semibold">
                {confirmedBooking.bookingDate} · {confirmedBooking.timeSlot}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Status</p>
              <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {confirmedBooking.bookingStatus}
              </span>
            </div>
          </div>

          {/* QR token */}
          <div className="mt-6 flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white p-4">
            <QRCodeSVG value={confirmedBooking.bookingId} size={160} />
            <p className="text-xs font-semibold text-gray-600">{t("scanQr")}</p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/farmer/queue?bookingId=${encodeURIComponent(confirmedBooking.bookingId)}`}
              className="btn-primary py-2.5 text-sm"
            >
              {t("trackQueue")}
            </Link>
            <Link href="/farmer/bookings" className="btn-secondary py-2.5 text-sm">
              {t("myBookings")}
            </Link>
            <button
              type="button"
              onClick={() => setConfirmedBooking(null)}
              className="btn-sage py-2.5 text-sm"
            >
              {t("bookAnother")}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <form onSubmit={handleBook} className="card flex flex-col gap-5 lg:col-span-2">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-forest-crimson/30 bg-forest-crimson/10 p-3.5 text-sm font-semibold text-forest-cardinal dark:text-forest-crimson"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label mb-1">{t("farmerId")}</label>
                <input
                  className="input bg-gray-100 font-mono text-sm dark:bg-navy-900/60"
                  value={farmerId}
                  readOnly
                />
              </div>
              <div>
                <label className="label mb-1">{t("centre")}</label>
                <select
                  className="input"
                  value={selectedCentreId}
                  onChange={(e) => setSelectedCentreId(e.target.value)}
                  required
                >
                  {centres.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.centreName} ({c.district}, {c.state})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label mb-1">{t("cropType")}</label>
                <select
                  className="input"
                  value={cropType}
                  onChange={(e) => setCropType(e.target.value)}
                  required
                >
                  {(activeCentre?.supportedCrops || ["Wheat", "Paddy", "Mustard"]).map((crop) => (
                    <option key={crop} value={crop}>
                      {crop}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label mb-1">{t("quantity")}</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  className="input"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label mb-1">{t("bookingDate")}</label>
                <input
                  type="date"
                  min={getTodayStr()}
                  className="input"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Available Time Slots */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="label">{t("selectSlot")}</label>
                {loadingSlots && <Spinner size="sm" />}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {slots.map((slot) => {
                  const full = slot.remainingCapacity <= 0;
                  const isSelected = selectedSlot?._id === slot._id;
                  return (
                    <button
                      key={slot._id}
                      type="button"
                      disabled={full}
                      onClick={() => setSelectedSlot(slot)}
                      className={`flex flex-col items-start rounded-xl border-2 p-3.5 text-left transition ${
                        full
                          ? "cursor-not-allowed border-gray-200 bg-gray-100 opacity-50 dark:border-navy-700 dark:bg-navy-900"
                          : isSelected
                            ? "border-forest-pine bg-forest-mint/40 dark:border-forest-mint dark:bg-navy-700"
                            : "border-gray-200 hover:border-forest-sage dark:border-navy-700 dark:hover:border-forest-sage"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-gray-100">
                          <Clock className="h-4 w-4 text-forest-pine dark:text-forest-mint" />
                          {slot.timeSlot}
                        </span>
                        <span
                          className={`badge ${
                            full
                              ? "bg-red-100 text-red-700"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          }`}
                        >
                          {full ? t("full") : `${slot.remainingCapacity} ${t("left")}`}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                        {slot.bookedCount} / {slot.maxCapacity}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedSlot}
              className="btn-primary py-3.5"
            >
              <CalendarPlus className="h-5 w-5" />
              {submitting ? t("confirming") : t("confirmSlot")}
            </button>
          </form>

          {/* Centre Info Card */}
          <div className="card h-fit">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-gray-900 dark:text-gray-100">
              <MapPin className="h-5 w-5 text-forest-pine dark:text-forest-mint" />
              {t("centre")}
            </h3>
            {activeCentre ? (
              <div className="flex flex-col gap-3 text-sm">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Centre Name</p>
                  <p className="font-bold text-gray-900 dark:text-gray-100">
                    {activeCentre.centreName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Location</p>
                  <p className="font-medium">
                    {activeCentre.location}, {activeCentre.district}, {activeCentre.state}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Operating Hours</p>
                  <p className="font-medium">{activeCentre.operatingHours}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Daily Capacity</p>
                  <p className="font-semibold">{activeCentre.capacity} Farmers / Day</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Helpline</p>
                  <p className="font-mono font-semibold">{activeCentre.contactPhone}</p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </FarmerShell>
  );
}