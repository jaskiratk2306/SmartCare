"use client";
import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { saveAuth } from "@/lib/auth";
import { authApi, ApiError } from "@/lib/api";
import { strings } from "@/lib/i18n";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const parsed = loginSchema.safeParse({ username: username.trim(), password });
    if (!parsed.success) {
      setError(parsed.error.errors[0].message);
      return;
    }

    setLoading(true);
    try {
      const data = await authApi.login(parsed.data);
      saveAuth(data);
      if (data.role === "operator") {
        router.push("/operator");
      } else if (data.role === "farmer") {
        router.push("/farmer/dashboard");
      } else {
        router.push("/officer");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(strings.loginError);
      } else {
        setError(strings.error);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#D5F2E3]/60 via-stone-50 to-[#73BA9B]/20 p-4 transition-colors duration-200 dark:from-navy-950 dark:via-navy-900 dark:to-navy-850">
      <Link
        href="/"
        className="absolute left-4 top-4 rounded-lg border border-gray-200 bg-white/90 px-3 py-1.5 text-sm font-semibold text-forest-pine shadow-sm transition hover:bg-forest-mint/50 dark:border-navy-700 dark:bg-navy-800 dark:text-forest-mint"
      >
        ← Back to Home
      </Link>
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="mb-8 flex flex-col items-center gap-2 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-pine shadow-lg border-2 border-forest-mint">
          <span className="text-3xl" role="img" aria-label="Wheat">
            🌾
          </span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-forest-pine dark:text-gray-50">
          {strings.appName}
        </h1>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {strings.appSubtitle}
        </p>
      </div>

      <div className="card w-full max-w-sm border-2 border-gray-200/90 shadow-md dark:border-navy-700 dark:bg-navy-800">
        <h2 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">
          {strings.login}
        </h2>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-forest-crimson/30 bg-forest-crimson/10 p-3 text-sm font-semibold text-forest-cardinal dark:text-forest-crimson"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="label mb-1" htmlFor="username">
              {strings.username}
            </label>
            <input
              id="username"
              className="input font-medium"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              placeholder="op1 / officer1"
            />
          </div>

          <div>
            <label className="label mb-1" htmlFor="password">
              {strings.password}
            </label>
            <input
              id="password"
              className="input font-medium"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="password"
            />
          </div>

          <button className="btn-primary mt-2" type="submit" disabled={loading}>
            {loading ? strings.loggingIn : strings.login}
          </button>
        </form>

        <div className="mt-4 flex flex-col gap-1.5 text-center text-sm text-gray-600 dark:text-gray-400">
          <div>
            Are you a farmer?{" "}
            <Link href="/farmer/login" className="font-bold text-forest-pine dark:text-forest-mint hover:underline">
              Farmer Login
            </Link>{" "}
            ·{" "}
            <Link href="/register" className="font-bold text-forest-pine dark:text-forest-mint hover:underline">
              Register
            </Link>
          </div>
        </div>

        <div className="mt-6 rounded-lg bg-forest-mint/30 p-3.5 text-xs text-gray-700 border border-forest-mint dark:border-navy-700 dark:bg-navy-900/80 dark:text-gray-300">
          <p className="mb-1.5 font-bold text-forest-pine dark:text-forest-mint">Demo credentials</p>
          <p className="font-medium">Operator: <span className="font-mono text-forest-pine dark:text-forest-sage">op1</span> / password (Ludhiana)</p>
          <p className="font-medium">Operator: <span className="font-mono text-forest-pine dark:text-forest-sage">op2</span> / password (Amritsar)</p>
          <p className="font-medium">Officer: <span className="font-mono text-navy-500 dark:text-navy-300">officer1</span> / password</p>
        </div>
      </div>
    </div>
  );
}
