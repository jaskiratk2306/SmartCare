"use client";
import { useEffect, useState, FormEvent, useCallback } from "react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Spinner } from "@/components/ui/Spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { farmersApi, ApiError } from "@/lib/api";

export default function FarmerProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [formData, setFormData] = useState({
    farmerName: "",
    dateOfBirth: "",
    gender: "Male",
    state: "",
    district: "",
    village: "",
    address: "",
    pinCode: "",
    landRecordNumber: "",
    totalLandArea: "0",
    cropType: "Wheat",
    expectedYield: "0",
    bankName: "",
    accountHolderName: "",
    accountNumber: "",
    ifscCode: "",
  });

  const [verificationStatus, setVerificationStatus] = useState("PENDING");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const p = await farmersApi.getProfile();
      setVerificationStatus(p.verificationStatus);
      setFormData({
        farmerName: p.farmerName || "",
        dateOfBirth: p.dateOfBirth || "",
        gender: p.gender || "Male",
        state: p.state || "",
        district: p.district || "",
        village: p.village || "",
        address: p.address || "",
        pinCode: p.pinCode || "",
        landRecordNumber: p.landRecordNumber || "",
        totalLandArea: String(p.totalLandArea ?? 0),
        cropType: p.cropDetails?.[0]?.cropType || "Wheat",
        expectedYield: String(p.cropDetails?.[0]?.estimatedYield ?? 0),
        bankName: p.bankAccountDetails?.bankName || "",
        accountHolderName: p.bankAccountDetails?.accountHolderName || "",
        accountNumber: p.bankAccountDetails?.accountNumber || "",
        ifscCode: p.bankAccountDetails?.ifscCode || "",
      });
    } catch (err: any) {
      setLoadError(err instanceof ApiError ? err.message : "Unable to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const updated = await farmersApi.updateProfile({
        farmerName: formData.farmerName,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        state: formData.state,
        district: formData.district,
        village: formData.village,
        address: formData.address,
        pinCode: formData.pinCode,
        landRecordNumber: formData.landRecordNumber,
        totalLandArea: parseFloat(formData.totalLandArea) || 0,
        cropDetails: [
          {
            cropType: formData.cropType,
            acreage: parseFloat(formData.totalLandArea) || 0,
            estimatedYield: parseFloat(formData.expectedYield) || 0,
            season: "Rabi 2026",
          },
        ],
        bankAccountDetails: {
          bankName: formData.bankName,
          accountHolderName: formData.accountHolderName,
          accountNumber: formData.accountNumber,
          ifscCode: formData.ifscCode.toUpperCase(),
        },
      });

      setFormData((prev) => ({
        ...prev,
        accountNumber: updated.bankAccountDetails?.accountNumber || prev.accountNumber,
      }));
      setVerificationStatus(updated.verificationStatus);
      setFeedback({ type: "success", text: "Profile updated and saved to MongoDB successfully." });
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to update profile.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <FarmerShell
      title="My Profile"
      subtitle="Edit your personal, residential, agricultural, and banking details."
    >
      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={loadProfile} />
      ) : (
        <div className="card max-w-4xl">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4 dark:border-navy-700">
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              Update Farmer Profile
            </h3>
            <span
              className={`badge ${
                verificationStatus === "VERIFIED"
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
              }`}
            >
              Verification: {verificationStatus}
            </span>
          </div>

          {feedback && (
            <div
              role="alert"
              className={`mb-5 rounded-lg border p-3.5 text-sm font-semibold ${
                feedback.type === "success"
                  ? "border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-forest-crimson/30 bg-forest-crimson/10 text-forest-cardinal dark:text-forest-crimson"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="label mb-1">Full Name</label>
                <input
                  className="input"
                  value={formData.farmerName}
                  onChange={(e) => setFormData({ ...formData, farmerName: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label mb-1">Date of Birth</label>
                <input
                  type="date"
                  className="input"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                />
              </div>
              <div>
                <label className="label mb-1">Gender</label>
                <select
                  className="input"
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-5 dark:border-navy-700">
              <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-forest-pine dark:text-forest-mint">
                Address Details
              </h4>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="label mb-1">State</label>
                  <input
                    className="input"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label mb-1">District</label>
                  <input
                    className="input"
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label mb-1">Village</label>
                  <input
                    className="input"
                    value={formData.village}
                    onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label mb-1">PIN Code</label>
                  <input
                    className="input"
                    maxLength={6}
                    value={formData.pinCode}
                    onChange={(e) => setFormData({ ...formData, pinCode: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label mb-1">Full Address</label>
                  <input
                    className="input"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-5 dark:border-navy-700">
              <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-forest-pine dark:text-forest-mint">
                Agricultural Details
              </h4>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="label mb-1">Land Record Number</label>
                  <input
                    className="input"
                    value={formData.landRecordNumber}
                    onChange={(e) => setFormData({ ...formData, landRecordNumber: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label mb-1">Total Land Area (Acres)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="input"
                    value={formData.totalLandArea}
                    onChange={(e) => setFormData({ ...formData, totalLandArea: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label mb-1">Primary Crop Type</label>
                  <select
                    className="input"
                    value={formData.cropType}
                    onChange={(e) => setFormData({ ...formData, cropType: e.target.value })}
                  >
                    <option value="Wheat">Wheat</option>
                    <option value="Paddy">Paddy</option>
                    <option value="Mustard">Mustard</option>
                    <option value="Maize">Maize</option>
                    <option value="Gram">Gram</option>
                    <option value="Barley">Barley</option>
                  </select>
                </div>
                <div>
                  <label className="label mb-1">Expected Crop Quantity (Quintals)</label>
                  <input
                    type="number"
                    step="0.5"
                    className="input"
                    value={formData.expectedYield}
                    onChange={(e) => setFormData({ ...formData, expectedYield: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-5 dark:border-navy-700">
              <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-forest-pine dark:text-forest-mint">
                Bank Details (Account number stays masked unless replaced)
              </h4>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="label mb-1">Bank Name</label>
                  <input
                    className="input"
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label mb-1">Account Holder Name</label>
                  <input
                    className="input"
                    value={formData.accountHolderName}
                    onChange={(e) => setFormData({ ...formData, accountHolderName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label mb-1">Account Number</label>
                  <input
                    className="input font-mono"
                    value={formData.accountNumber}
                    onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                    placeholder="Enter new account number to update"
                  />
                </div>
                <div>
                  <label className="label mb-1">IFSC Code</label>
                  <input
                    className="input font-mono uppercase"
                    maxLength={11}
                    value={formData.ifscCode}
                    onChange={(e) => setFormData({ ...formData, ifscCode: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Saving Changes..." : "Save Profile Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </FarmerShell>
  );
}
