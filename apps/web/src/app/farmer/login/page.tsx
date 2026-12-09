
"use client";
import { useState, FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { saveAuth } from "@/lib/auth";
import { authApi, ApiError } from "@/lib/api";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Spinner } from "@/components/ui/Spinner";
import { useLang } from "@/lib/LanguageContext";

function FarmerLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLang();
  const justRegistered = searchParams.get("registered") === "true";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState(
    justRegistered ? "Registration successful! Please log in with your email or mobile number." : ""
  );
  const [loading, setLoading] = useState(false);

  // Forgot Password modal/view state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetStep, setResetStep] = useState<"REQUEST" | "VERIFY">("REQUEST");
  const [resetIdentifier, setResetIdentifier] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!identifier.trim() || !password) {
      setError("Please enter your email or mobile number and password.");
      return;
    }

    setLoading(true);
    try {
      const data = await authApi.farmerLogin({
        identifier: identifier.trim(),
        password,
        rememberMe,
      });

      saveAuth(data, rememberMe);

      if (data.role === "operator") {
        router.push("/operator");
      } else if (data.role === "officer" || data.role === "admin") {
        router.push("/officer");
      } else {
        router.push("/farmer/dashboard");
      }
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Unable to log in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotRequest(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!resetIdentifier.trim()) {
      setError("Enter your registered email or mobile number.");
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.forgotPassword({ identifier: resetIdentifier.trim() });
      setResetStep("VERIFY");
      setInfo(
        `Reset OTP sent to ${res.maskedPhone}.${res.demoResetOtp ? ` (Demo OTP: ${res.demoResetOtp})` : ""}`
      );
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Could not process reset request.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await authApi.resetPassword({
        identifier: resetIdentifier.trim(),
        otp: resetOtp.trim(),
        newPassword,
      });
      setForgotMode(false);
      setResetStep("REQUEST");
      setInfo("Password reset successfully! Please log in with your new password.");
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#D5F2E3]/60 via-stone-50 to-[#73BA9B]/20 p-4 transition-colors duration-200 dark:from-navy-950 dark:via-navy-900 dark:to-navy-850">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>

      <div className="mb-8 flex flex-col items-center gap-2 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-forest-mint bg-forest-pine shadow-lg">
          <span className="text-3xl" role="img" aria-label="Wheat">
            🌾
          </span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-forest-pine dark:text-gray-50">
          {t("portalName")}
        </h1>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {t("portalSubtitle")}
        </p>
      </div>

      <div className="card w-full max-w-md border-2 border-gray-200/90 shadow-md dark:border-navy-700 dark:bg-navy-800">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            {forgotMode ? t("resetPasswordTitle") : t("farmerSignIn")}
          </h2>
          {forgotMode && (
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setError("");
                setInfo("");
              }}
              className="text-xs font-bold text-forest-pine hover:underline dark:text-forest-mint"
            >
              {t("backToLogin")}
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-forest-crimson/30 bg-forest-crimson/10 p-3 text-sm font-semibold text-forest-cardinal dark:text-forest-crimson"
          >
            {error}
          </div>
        )}

        {info && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            {info}
          </div>
        )}

        {!forgotMode ? (
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div>
              <label className="label mb-1" htmlFor="identifier">
                {t("emailOrMobile")}
              </label>
              <input
                id="identifier"
                className="input font-medium"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                placeholder="farmer@example.com or 9876543210"
              />
            </div>

            <div>
              <label className="label mb-1" htmlFor="password">
                {t("passwordLabel")}
              </label>
              <input
                id="password"
                className="input font-medium"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex cursor-pointer items-center gap-2 font-medium text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-forest-pine focus:ring-forest-sage"
                />
                {t("rememberMe")}
              </label>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setError("");
                  setInfo("");
                }}
                className="font-semibold text-forest-pine hover:underline dark:text-forest-mint"
              >
                {t("forgotPassword")}
              </button>
            </div>

            <button className="btn-primary mt-1" type="submit" disabled={loading}>
              {loading ? t("signingInBtn") : t("signInBtn")}
            </button>
          </form>
        ) : resetStep === "REQUEST" ? (
          <form onSubmit={handleForgotRequest} className="flex flex-col gap-4">
            <div>
              <label className="label mb-1">{t("registeredEmailOrMobile")}</label>
              <input
                className="input font-medium"
                type="text"
                required
                value={resetIdentifier}
                onChange={(e) => setResetIdentifier(e.target.value)}
                placeholder="farmer@example.com or 9876543210"
              />
            </div>
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? t("sendingOtp") : t("sendResetOtp")}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit} className="flex flex-col gap-4">
            <div>
              <label className="label mb-1">{t("digitOtp")}</label>
              <input
                className="input font-medium"
                type="text"
                required
                value={resetOtp}
                onChange={(e) => setResetOtp(e.target.value)}
                placeholder="123456"
              />
            </div>
            <div>
              <label className="label mb-1">{t("newPasswordLabel")}</label>
              <input
                className="input font-medium"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••"
              />
            </div>
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? t("resetting") : t("updatePassword")}
            </button>
          </form>
        )}

        <div className="mt-5 border-t border-gray-100 pt-4 text-center text-sm text-gray-600 dark:border-navy-700 dark:text-gray-400">
          {t("newFarmerPrompt")}{" "}
          <Link
            href="/register"
            className="font-bold text-forest-pine hover:underline dark:text-forest-mint"
          >
            {t("registerNewFarmer")}
          </Link>
        </div>

        <div className="mt-3 text-center text-xs text-gray-500 dark:text-gray-400">
          {t("staffPrompt")}{" "}
          <Link href="/login" className="font-semibold text-navy-500 hover:underline dark:text-navy-300">
            {t("staffLoginLink")}
          </Link>
        </div>

        <div className="mt-4 text-center">
          <Link
            href="/"
            className="text-xs font-semibold text-forest-pine hover:underline dark:text-forest-mint"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function FarmerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Spinner size="lg" />
        </div>
      }
    >
      <FarmerLoginForm />
    </Suspense>
  );
}