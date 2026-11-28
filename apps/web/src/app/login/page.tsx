"use client";
import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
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
      router.push(data.role === "operator" ? "/operator" : "/officer");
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
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-amber-50 via-stone-50 to-green-100 p-4 transition-colors duration-200 dark:from-navy-950 dark:via-navy-900 dark:to-navy-850">
      {/* Theme toggle in top corner */}
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="mb-8 flex flex-col items-center gap-2 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-agri-crop shadow-lg border-2 border-agri-gold dark:bg-agri-earth dark:border-agri-gold">
          <span className="text-3xl" role="img" aria-label="Wheat">
            🌾
          </span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-gray-50">
          {strings.appName}
        </h1>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {strings.appSubtitle}
        </p>
      </div>

      <div className="card w-full max-w-sm border-2 border-gray-200/80 shadow-md dark:border-navy-700 dark:bg-navy-800">
        <h2 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">
          {strings.login}
        </h2>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/70 dark:text-red-300"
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

        <div className="mt-6 rounded-lg bg-stone-100/80 p-3.5 text-xs text-gray-700 dark:border dark:border-navy-700 dark:bg-navy-900/80 dark:text-gray-300">
          <p className="mb-1.5 font-bold text-gray-900 dark:text-agri-gold">Demo credentials</p>
          <p className="font-medium">Operator: <span className="font-mono text-agri-earth dark:text-agri-crop">op1</span> / password (Ludhiana)</p>
          <p className="font-medium">Operator: <span className="font-mono text-agri-earth dark:text-agri-crop">op2</span> / password (Amritsar)</p>
          <p className="font-medium">Officer: <span className="font-mono text-navy-500 dark:text-navy-300">officer1</span> / password</p>
        </div>
      </div>
    </div>
  );
}
