"use client";
import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authApi, ApiError } from "@/lib/api";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function RegisterPage() {
  const router = useRouter();

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    address: "",
    state: "Punjab",
    district: "Ludhiana",
    village: "",
    landRecordNumber: "",
    cropType: "Wheat",
    acreage: "5",
    bankName: "State Bank of India",
    accountNumber: "",
    ifscCode: "",
    accountHolderName: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!formData.name || !formData.email || !formData.phone || !formData.password) {
      setError("Please fill in all basic account details.");
      return;
    }
    if (!formData.address || !formData.village || !formData.landRecordNumber) {
      setError("Please fill in your land and address details.");
      return;
    }
    if (!formData.accountNumber || !formData.ifscCode || !formData.accountHolderName) {
      setError("Please fill in your banking information.");
      return;
    }

    setLoading(true);
    try {
      await authApi.registerFarmer({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        address: formData.address,
        state: formData.state,
        district: formData.district,
        village: formData.village,
        landRecordNumber: formData.landRecordNumber,
        cropDetails: [
          {
            cropType: formData.cropType,
            acreage: parseFloat(formData.acreage) || 1,
            season: "Rabi 2026",
          },
        ],
        bankAccountDetails: {
          accountNumber: formData.accountNumber,
          ifscCode: formData.ifscCode.toUpperCase(),
          bankName: formData.bankName,
          accountHolderName: formData.accountHolderName,
        },
      });

      setSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch (err: any) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err.message || "Registration failed. Please check the information provided.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#D5F2E3]/60 via-stone-50 to-[#73BA9B]/20 p-4 transition-colors duration-200 dark:from-navy-950 dark:via-navy-900 dark:to-navy-850">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-pine shadow-lg border-2 border-forest-mint">
          <span className="text-3xl" role="img" aria-label="Sprout">
            🌱
          </span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-forest-pine dark:text-gray-50">
          Farmer Registration Portal
        </h1>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
          Smart Procurement Scheduling & Queue Management (PS-26032)
        </p>
      </div>

      <div className="card w-full max-w-2xl border-2 border-gray-200/90 shadow-md dark:border-navy-700 dark:bg-navy-800 p-6">
        <h2 className="mb-4 text-xl font-bold text-gray-900 dark:text-gray-100">
          Register New Farmer
        </h2>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-forest-crimson/30 bg-forest-crimson/10 p-3 text-sm font-semibold text-forest-cardinal dark:text-forest-crimson"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            ✅ Registration successful! Welcome SMS sent. Redirecting to login...
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Section 1: Basic Profile */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-forest-pine dark:text-forest-mint mb-2">
              1. Personal & Account Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="label mb-1">Full Name *</label>
                <input
                  name="name"
                  className="input font-medium"
                  type="text"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Jaswinder Singh"
                />
              </div>
              <div>
                <label className="label mb-1">Mobile Number (10 Digits) *</label>
                <input
                  name="phone"
                  className="input font-medium"
                  type="tel"
                  required
                  pattern="[0-9]{10}"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="9876543210"
                />
              </div>
              <div>
                <label className="label mb-1">Email Address *</label>
                <input
                  name="email"
                  className="input font-medium"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="farmer@example.com"
                />
              </div>
              <div>
                <label className="label mb-1">Password *</label>
                <input
                  name="password"
                  className="input font-medium"
                  type="password"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="At least 6 characters"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Land & Location Details */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-forest-pine dark:text-forest-mint mb-2">
              2. Land & Location Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="md:col-span-2">
                <label className="label mb-1">Address *</label>
                <input
                  name="address"
                  className="input font-medium"
                  type="text"
                  required
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Village / Post Office / Road"
                />
              </div>
              <div>
                <label className="label mb-1">Village *</label>
                <input
                  name="village"
                  className="input font-medium"
                  type="text"
                  required
                  value={formData.village}
                  onChange={handleChange}
                  placeholder="e.g. Sahnewal"
                />
              </div>
              <div>
                <label className="label mb-1">District *</label>
                <input
                  name="district"
                  className="input font-medium"
                  type="text"
                  required
                  value={formData.district}
                  onChange={handleChange}
                  placeholder="e.g. Ludhiana"
                />
              </div>
              <div>
                <label className="label mb-1">State *</label>
                <input
                  name="state"
                  className="input font-medium"
                  type="text"
                  required
                  value={formData.state}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label className="label mb-1">Land Record / Khasra No. *</label>
                <input
                  name="landRecordNumber"
                  className="input font-medium"
                  type="text"
                  required
                  value={formData.landRecordNumber}
                  onChange={handleChange}
                  placeholder="e.g. PB-LDH-2026-1042"
                />
              </div>
              <div>
                <label className="label mb-1">Primary Crop</label>
                <select
                  name="cropType"
                  className="input font-medium"
                  value={formData.cropType}
                  onChange={handleChange}
                >
                  <option value="Wheat">Wheat</option>
                  <option value="Paddy">Paddy</option>
                  <option value="Mustard">Mustard</option>
                </select>
              </div>
              <div>
                <label className="label mb-1">Cultivable Acreage</label>
                <input
                  name="acreage"
                  className="input font-medium"
                  type="number"
                  step="0.1"
                  value={formData.acreage}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Bank Details */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-forest-pine dark:text-forest-mint mb-2">
              3. Banking & Direct Benefit Transfer (DBT) Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="label mb-1">Bank Name *</label>
                <input
                  name="bankName"
                  className="input font-medium"
                  type="text"
                  required
                  value={formData.bankName}
                  onChange={handleChange}
                  placeholder="e.g. State Bank of India"
                />
              </div>
              <div>
                <label className="label mb-1">Account Holder Name *</label>
                <input
                  name="accountHolderName"
                  className="input font-medium"
                  type="text"
                  required
                  value={formData.accountHolderName}
                  onChange={handleChange}
                  placeholder="As printed on bank passbook"
                />
              </div>
              <div>
                <label className="label mb-1">Account Number *</label>
                <input
                  name="accountNumber"
                  className="input font-medium"
                  type="text"
                  required
                  value={formData.accountNumber}
                  onChange={handleChange}
                  placeholder="e.g. 50100456789012"
                />
              </div>
              <div>
                <label className="label mb-1">IFSC Code (11 characters) *</label>
                <input
                  name="ifscCode"
                  className="input font-medium uppercase"
                  type="text"
                  required
                  maxLength={11}
                  value={formData.ifscCode}
                  onChange={handleChange}
                  placeholder="SBIN0001234"
                />
              </div>
            </div>
          </div>

          <button className="btn-primary mt-3 py-3" type="submit" disabled={loading}>
            {loading ? "Submitting Registration..." : "Complete Farmer Registration"}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-gray-600 dark:text-gray-400">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-forest-pine dark:text-forest-mint hover:underline">
            Go to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
