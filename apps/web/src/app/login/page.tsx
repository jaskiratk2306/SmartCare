"use client";
import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { saveAuth } from "@/lib/auth";
import { authApi, ApiError } from "@/lib/api";
import { strings } from "@/lib/i18n";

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-green-100 p-4">
      <div className="mb-8 flex flex-col items-center gap-2 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-600 shadow-lg">
          <span className="text-3xl" role="img" aria-label="Wheat">
            🌾
          </span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900">{strings.appName}</h1>
        <p className="text-sm text-gray-600">{strings.appSubtitle}</p>
      </div>

      <div className="card w-full max-w-sm">
        <h2 className="mb-6 text-xl font-semibold text-gray-800">{strings.login}</h2>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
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
              className="input"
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
              className="input"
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

        <div className="mt-6 rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
          <p className="mb-1 font-semibold">Demo credentials</p>
          <p>Operator: op1 / password (Ludhiana)</p>
          <p>Operator: op2 / password (Amritsar)</p>
          <p>Officer: officer1 / password</p>
        </div>
      </div>
    </div>
  );
}
