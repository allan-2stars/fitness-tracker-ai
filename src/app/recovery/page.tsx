"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RecoveryPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"recover" | "reset">("recover");
  const [email, setEmail] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, recoveryKey }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.message || "Recovery failed");
      setLoading(false);
      return;
    }

    setStep("reset");
    setLoading(false);
  }

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const form = new FormData(e.currentTarget);
    const newPassword = form.get("password") as string;

    const res = await fetch("/api/auth/recover", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, recoveryKey, newPassword }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.message || "Password reset failed");
      setLoading(false);
      return;
    }

    router.push("/login?recovered=1");
  }

  if (step === "reset") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-surface">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-display-lg text-brand-600 mb-2">Reset Password</h1>
            <p className="text-muted">Choose a new password for {email}</p>
          </div>
          <div className="bg-canvas rounded-xl p-6 shadow-card border border-hairline">
            <form onSubmit={handleReset} className="space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-body-sm">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="password" className="block text-body-sm font-medium mb-1.5">
                  New Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  className="w-full border border-hairline rounded-lg px-4 py-3 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                  placeholder="Min. 8 characters"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand-500 text-white rounded-full py-3 text-title-md font-medium hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-display-lg text-brand-600 mb-2">Recover Account</h1>
          <p className="text-muted">Enter your email and 12-word recovery key.</p>
        </div>
        <div className="bg-canvas rounded-xl p-6 shadow-card border border-hairline">
          <form onSubmit={handleVerify} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-body-sm">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="email" className="block text-body-sm font-medium mb-1.5">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-hairline rounded-lg px-4 py-3 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="recoveryKey" className="block text-body-sm font-medium mb-1.5">
                Recovery Key (12 words)
              </label>
              <textarea
                id="recoveryKey"
                name="recoveryKey"
                required
                value={recoveryKey}
                onChange={(e) => setRecoveryKey(e.target.value)}
                rows={3}
                className="w-full border border-hairline rounded-lg px-4 py-3 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none"
                placeholder="Enter all 12 words separated by spaces"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-500 text-white rounded-full py-3 text-title-md font-medium hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "Verifying..." : "Verify Recovery Key"}
            </button>
          </form>
          <p className="mt-4 text-center">
            <a href="/login" className="text-body-sm text-muted hover:text-ink">
              Back to sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
