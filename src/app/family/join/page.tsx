"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function JoinFamilyPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const form = new FormData(e.currentTarget);
    const code = form.get("code") as string;

    const res = await fetch("/api/family/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.message || "Failed to join family");
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-display-lg text-brand-600 mb-2">Join Family Group</h1>
          <p className="text-muted">Enter the invite code from your family admin.</p>
        </div>

        <div className="bg-canvas rounded-xl p-6 shadow-card border border-hairline">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-body-sm">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="code" className="block text-body-sm font-medium mb-1.5">
                Invite Code
              </label>
              <input
                id="code"
                name="code"
                type="text"
                required
                autoComplete="off"
                className="w-full border border-hairline rounded-lg px-4 py-3 text-body-md font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                placeholder="e.g., a1b2c3d4e5f6"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-500 text-white rounded-full py-3 text-title-md font-medium hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "Joining..." : "Join Family"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
