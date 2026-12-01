"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ShieldCheck, Landmark, MapPin, Sprout, Edit3 } from "lucide-react";
import { FarmerProfile } from "@smartfarmer/contracts";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Spinner } from "@/components/ui/Spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { farmersApi, integrationsApi, ApiError } from "@/lib/api";

export default function FarmerDetailsPage() {
  const [details, setDetails] = useState<FarmerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState<"land" | "bank" | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await farmersApi.getDetails();
      setDetails(res);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Failed to load farmer details.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  async function handleVerifyLand() {
    if (!details) return;
    setVerifying("land");
    setFeedback(null);
    try {
      const res = await integrationsApi.verifyLand({
        landRecordNumber: details.landRecordNumber,
        farmerName: details.farmerName,
        state: details.state,
        district: details.district,
        village: details.village,
        farmerId: details._id,
      });
      setFeedback({
        type: res.verified ? "success" : "error",
        text: `Land Verification (${res.status}): ${res.referenceId}`,
      });
      await loadDetails();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Land verification failed.",
      });
    } finally {
      setVerifying(null);
    }
  }

  async function handleVerifyBank() {
    if (!details) return;
    setVerifying("bank");
    setFeedback(null);
    try {
      const res = await integrationsApi.verifyBank({
        accountNumber: details.bankAccountDetails.accountNumber,
        ifscCode: details.bankAccountDetails.ifscCode,
        bankName: details.bankAccountDetails.bankName,
        accountHolderName: details.bankAccountDetails.accountHolderName,
        farmerId: details._id,
      });
      setFeedback({
        type: res.verified ? "success" : "error",
        text: `Bank Verification (${res.status}): ${res.transactionReference}`,
      });
      await loadDetails();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Bank verification failed.",
      });
    } finally {
      setVerifying(null);
    }
  }

  return (
    <FarmerShell
      title="Farmer Details"
      subtitle="Official farmer record, land holding verification, and PFMS DBT bank status."
    >
      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadDetails} />
      ) : details ? (
        <div className="flex flex-col gap-6">
          {feedback && (
            <div
              role="alert"
              className={`rounded-lg border p-3.5 text-sm font-semibold ${
                feedback.type === "success"
                  ? "border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-forest-crimson/30 bg-forest-crimson/10 text-forest-cardinal dark:text-forest-crimson"
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Header Record Card */}
          <div className="card flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Registration ID
              </p>
              <p className="mt-1 font-mono text-xl font-black text-forest-pine dark:text-forest-mint">
                {details.registrationId || details._id}
              </p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {details.farmerName} · {details.email} · {details.mobileNumber}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`badge px-3 py-1 text-xs ${
                  details.verificationStatus === "VERIFIED"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                }`}
              >
                Overall Status: {details.verificationStatus}
              </span>
              <Link href="/farmer/profile" className="btn-secondary py-2 text-sm">
                <Edit3 className="h-4 w-4" /> Edit Profile
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Personal & Address */}
            <div className="card">
              <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-900 dark:text-gray-100">
                <MapPin className="h-5 w-5 text-forest-pine dark:text-forest-mint" />
                Personal & Address Details
              </h3>
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-gray-500 dark:text-gray-400">Farmer Name</dt>
                  <dd className="font-semibold">{details.farmerName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500 dark:text-gray-400">Mobile Number</dt>
                  <dd className="font-semibold">{details.mobileNumber}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500 dark:text-gray-400">Email</dt>
                  <dd className="font-semibold">{details.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500 dark:text-gray-400">Gender / DOB</dt>
                  <dd className="font-semibold">
                    {details.gender || "—"} {details.dateOfBirth ? `(${details.dateOfBirth})` : ""}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-gray-500 dark:text-gray-400">Address</dt>
                  <dd className="font-semibold">{details.address}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500 dark:text-gray-400">Village</dt>
                  <dd className="font-semibold">{details.village}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500 dark:text-gray-400">District / State</dt>
                  <dd className="font-semibold">
                    {details.district}, {details.state} {details.pinCode ? `- ${details.pinCode}` : ""}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Land & Agricultural Details */}
            <div className="card flex flex-col justify-between">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-gray-100">
                    <Sprout className="h-5 w-5 text-forest-pine dark:text-forest-mint" />
                    Land & Crop Details
                  </h3>
                  <span
                    className={`badge ${
                      details.landVerificationStatus === "VERIFIED"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                    }`}
                  >
                    {details.landVerificationStatus || "PENDING"}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs text-gray-500 dark:text-gray-400">Land Record Number</dt>
                    <dd className="font-mono font-bold">{details.landRecordNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-500 dark:text-gray-400">Total Land Area</dt>
                    <dd className="font-semibold">{details.totalLandArea || 0} Acres</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-gray-500 dark:text-gray-400">Registered Crops</dt>
                    <dd className="mt-1 flex flex-wrap gap-2">
                      {details.cropDetails?.length ? (
                        details.cropDetails.map((c, idx) => (
                          <span
                            key={idx}
                            className="rounded-lg bg-forest-mint/50 px-3 py-1 text-xs font-bold text-forest-pine dark:bg-navy-700 dark:text-forest-mint"
                          >
                            {c.cropType} ({c.acreage || 0} acres · Est. {c.estimatedYield || 0} qtl)
                          </span>
                        ))
                      ) : (
                        <span>—</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              {details.landVerificationStatus !== "VERIFIED" && (
                <button
                  onClick={handleVerifyLand}
                  disabled={verifying !== null}
                  className="btn-sage mt-5 py-2 text-sm"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {verifying === "land"
                    ? "Verifying with State Registry..."
                    : "Verify Land Record (Agency Mock)"}
                </button>
              )}
            </div>

            {/* Bank Verification Card */}
            <div className="card lg:col-span-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-gray-100">
                  <Landmark className="h-5 w-5 text-forest-pine dark:text-forest-mint" />
                  Bank & DBT Verification Status
                </h3>
                <span
                  className={`badge ${
                    details.bankAccountDetails?.isVerified
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  }`}
                >
                  {details.bankAccountDetails?.isVerified ? "VERIFIED" : "PENDING"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-4">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Bank Name</p>
                  <p className="font-semibold">{details.bankAccountDetails?.bankName}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Account Holder</p>
                  <p className="font-semibold">{details.bankAccountDetails?.accountHolderName}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Account Number (Masked)</p>
                  <p className="font-mono font-bold">{details.bankAccountDetails?.accountNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">IFSC Code</p>
                  <p className="font-mono font-bold">{details.bankAccountDetails?.ifscCode}</p>
                </div>
              </div>

              {!details.bankAccountDetails?.isVerified && (
                <button
                  onClick={handleVerifyBank}
                  disabled={verifying !== null}
                  className="btn-primary mt-5 py-2 text-sm"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {verifying === "bank"
                    ? "Running PFMS Penny-Drop..."
                    : "Verify Bank Account (PFMS Mock)"}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </FarmerShell>
  );
}
