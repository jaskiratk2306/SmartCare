
"use client";
import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authApi, ApiError } from "@/lib/api";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { useLang } from "@/lib/LanguageContext";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLang();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    dateOfBirth: "",
    gender: "Male" as "Male" | "Female" | "Other",
    state: "Punjab",
    district: "Ludhiana",
    village: "",
    address: "",
    pinCode: "",
    landRecordNumber: "",
    totalLandArea: "5",
    cropType: "Wheat",
    expectedQuantity: "25",
    bankName: "State Bank of India",
    accountHolderName: "",
    accountNumber: "",
    ifscCode: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [needsOtp, setNeedsOtp] = useState(false);
  const [otp, setOtp] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim() ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError("Please fill in all personal and account details.");
      return;
    }

    if (!/^[0-9]{10}$/.test(formData.phone.trim())) {
      setError("Mobile number must be exactly 10 digits.");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }

    if (
      !formData.state.trim() ||
      !formData.district.trim() ||
      !formData.village.trim() ||
      !formData.address.trim() ||
      !formData.pinCode.trim()
    ) {
      setError("Please complete all address fields including PIN code.");
      return;
    }

    if (!/^[0-9]{6}$/.test(formData.pinCode.trim())) {
      setError("PIN code must be a valid 6-digit code.");
      return;
    }

    if (!formData.landRecordNumber.trim() || Number(formData.totalLandArea) <= 0) {
      setError("Please enter a valid Land Record Number and Total Land Area.");
      return;
    }

    if (
      !formData.bankName.trim() ||
      !formData.accountHolderName.trim() ||
      !formData.accountNumber.trim() ||
      formData.ifscCode.trim().length !== 11
    ) {
      setError("Please fill in all bank details with a valid 11-character IFSC code.");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.registerFarmer({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        address: formData.address.trim(),
        state: formData.state.trim(),
        district: formData.district.trim(),
        village: formData.village.trim(),
        pinCode: formData.pinCode.trim(),
        landRecordNumber: formData.landRecordNumber.trim(),
        totalLandArea: parseFloat(formData.totalLandArea) || 1,
        cropType: formData.cropType,
        expectedQuantity: parseFloat(formData.expectedQuantity) || 10,
        cropDetails: [
          {
            cropType: formData.cropType,
            acreage: parseFloat(formData.totalLandArea) || 1,
            estimatedYield: parseFloat(formData.expectedQuantity) || 10,
            season: "Rabi 2026",
          },
        ],
        bankAccountDetails: {
          accountNumber: formData.accountNumber.trim(),
          ifscCode: formData.ifscCode.trim().toUpperCase(),
          bankName: formData.bankName.trim(),
          accountHolderName: formData.accountHolderName.trim(),
        },
      });

      if (res.requiresVerification) {
        setNeedsOtp(true);
        setSuccessMsg("Registration created! Please enter the OTP sent to your mobile number.");
      } else {
        setSuccessMsg(
          `Registration successful! Farmer ID: ${res.farmer.registrationId || "Created"}. Redirecting to Farmer Login...`
        );
        setTimeout(() => {
          router.push("/farmer/login?registered=true");
        }, 2000);
      }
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

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authApi.verifyOtp({ identifier: formData.email.trim(), otp: otp.trim() });
      setNeedsOtp(false);
      setSuccessMsg("Account verified successfully! Redirecting to login...");
      setTimeout(() => router.push("/farmer/login?registered=true"), 1500);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#D5F2E3]/60 via-stone-50 to-[#73BA9B]/20 px-4 py-8 transition-colors duration-200 dark:from-navy-950 dark:via-navy-900 dark:to-navy-850">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>

      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-forest-mint bg-forest-pine shadow-lg">
          <span className="text-3xl" role="img" aria-label="Sprout">
            🌱
          </span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-forest-pine dark:text-gray-50">
          {t("regTitle")}
        </h1>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {t("portalSubtitle")}
        </p>
      </div>

      <div className="card w-full max-w-3xl border-2 border-gray-200/90 p-6 shadow-md dark:border-navy-700 dark:bg-navy-800 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4 dark:border-navy-700">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              {t("regHeading")}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t("regSubheading")}
            </p>
          </div>
          <Link
            href="/farmer/login"
            className="text-sm font-bold text-forest-pine hover:underline dark:text-forest-mint"
          >
            {t("alreadyRegistered")}
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-forest-crimson/30 bg-forest-crimson/10 p-3.5 text-sm font-semibold text-forest-cardinal dark:text-forest-crimson"
          >
            {error}
          </div>
        )}

        {successMsg && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-emerald-500/40 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            ✅ {successMsg}
          </div>
        )}

        {needsOtp ? (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              Enter the 6-digit verification code sent to <strong>{formData.phone}</strong>.
            </p>
            <input
              type="text"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="input text-center text-lg font-bold tracking-widest"
              placeholder="123456"
            />
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Verifying..." : "Verify & Continue to Login"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            {/* 1. Personal Details */}
            <section>
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-forest-pine dark:text-forest-mint">
                {t("secPersonal")}
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="label mb-1">{t("fullName")}</label>
                  <input
                    name="name"
                    className="input font-medium"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Gurpreet Singh"
                  />
                </div>
                <div>
                  <label className="label mb-1">{t("emailAddress")}</label>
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
                  <label className="label mb-1">{t("mobile10")}</label>
                  <input
                    name="phone"
                    className="input font-medium"
                    type="tel"
                    required
                    pattern="[0-9]{10}"
                    maxLength={10}
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="9876543210"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label mb-1">{t("dob")}</label>
                    <input
                      name="dateOfBirth"
                      className="input font-medium"
                      type="date"
                      required
                      value={formData.dateOfBirth}
                      onChange={handleChange}
                    />
                  </div>
                  <div>
                    <label className="label mb-1">{t("gender")}</label>
                    <select
                      name="gender"
                      className="input font-medium"
                      value={formData.gender}
                      onChange={handleChange}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label mb-1">{t("passwordLabel")} *</label>
                  <input
                    name="password"
                    className="input font-medium"
                    type="password"
                    required
                    minLength={6}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••"
                  />
                </div>
                <div>
                  <label className="label mb-1">{t("confirmPassword")}</label>
                  <input
                    name="confirmPassword"
                    className="input font-medium"
                    type="password"
                    required
                    minLength={6}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••"
                  />
                </div>
              </div>
            </section>

            {/* 2. Address Details */}
            <section className="border-t border-gray-100 pt-5 dark:border-navy-700">
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-forest-pine dark:text-forest-mint">
                {t("secAddress")}
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="label mb-1">{t("stateLabel")}</label>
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
                  <label className="label mb-1">{t("districtLabel")}</label>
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
                  <label className="label mb-1">{t("villageLabel")}</label>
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
                  <label className="label mb-1">{t("pinCodeLabel")}</label>
                  <input
                    name="pinCode"
                    className="input font-medium"
                    type="text"
                    required
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={formData.pinCode}
                    onChange={handleChange}
                    placeholder="141120"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label mb-1">{t("fullAddress")}</label>
                  <input
                    name="address"
                    className="input font-medium"
                    type="text"
                    required
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="House No., Street, Post Office, Tehsil"
                  />
                </div>
              </div>
            </section>

            {/* 3. Agricultural Details */}
            <section className="border-t border-gray-100 pt-5 dark:border-navy-700">
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-forest-pine dark:text-forest-mint">
                {t("secAgri")}
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="label mb-1">{t("khasraNo")}</label>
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
                  <label className="label mb-1">{t("landArea")}</label>
                  <input
                    name="totalLandArea"
                    className="input font-medium"
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={formData.totalLandArea}
                    onChange={handleChange}
                  />
                </div>
                <div>
                  <label className="label mb-1">{t("cropType")}</label>
                  <select
                    name="cropType"
                    className="input font-medium"
                    value={formData.cropType}
                    onChange={handleChange}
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
                  <label className="label mb-1">{t("expectedQty")}</label>
                  <input
                    name="expectedQuantity"
                    className="input font-medium"
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    value={formData.expectedQuantity}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </section>

            {/* 4. Bank Details */}
            <section className="border-t border-gray-100 pt-5 dark:border-navy-700">
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-forest-pine dark:text-forest-mint">
                {t("secBank")}
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="label mb-1">{t("bankName")}</label>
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
                  <label className="label mb-1">{t("accountHolder")}</label>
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
                  <label className="label mb-1">{t("accountNumber")}</label>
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
                  <label className="label mb-1">{t("ifscCode")}</label>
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
            </section>

            <button className="btn-primary mt-2 py-3.5" type="submit" disabled={loading}>
              {loading ? t("registeringBtn") : t("completeReg")}
            </button>
          </form>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4 text-xs text-gray-500 dark:border-navy-700 dark:text-gray-400">
          <Link href="/farmer/login" className="font-semibold hover:underline">
            {t("backToFarmerLogin")}
          </Link>
          <Link href="/" className="font-semibold text-forest-pine hover:underline dark:text-forest-mint">
            ← Back to Home
          </Link>
          <Link href="/login" className="font-semibold hover:underline">
            {t("staffLoginArrow")}
          </Link>
        </div>
      </div>
    </div>
  );
}
