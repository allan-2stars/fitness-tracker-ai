"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState<"register" | "recovery">("register");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryWords, setRecoveryWords] = useState<string[]>([]);

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.message || "Registration failed");
      setLoading(false);
      return;
    }

    const data = await res.json();
    setRecoveryWords(data.recoveryKey.split(" "));
    setStep("recovery");
    setLoading(false);
  }

  async function handleContinue() {
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Sign in failed. Please go to login page.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  if (step === "recovery") {
    return (
      <div className="space-y-6">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <h3 className="text-title-sm text-amber-800 mb-2">
            Save Your Recovery Key
          </h3>
          <p className="text-body-sm text-amber-700 mb-4">
            If you forget your password, this is the only way to recover your account.
            Write it down or download it now — it won't be shown again.
          </p>

          <div className="grid grid-cols-3 gap-2 mb-4">
            {recoveryWords.map((word, i) => (
              <div
                key={i}
                className="bg-white border border-amber-300 rounded-lg px-3 py-1.5 text-center"
              >
                <span className="text-caption text-muted">{i + 1}.</span>{" "}
                <span className="text-body-sm font-medium">{word}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const blob = new Blob(
                [recoveryWords.map((w, i) => `${i + 1}. ${w}`).join("\n")],
                { type: "text/plain" }
              );
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "fitness-pega-recovery-key.txt";
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="w-full border-2 border-amber-400 text-amber-700 rounded-lg py-2 text-body-sm font-medium hover:bg-amber-50 transition-colors"
          >
            Download Recovery Key
          </button>
        </div>

        <button
          onClick={handleContinue}
          className="w-full bg-brand-500 text-white rounded-full py-3 text-title-md font-medium hover:bg-brand-600 transition-colors"
        >
          Continue to App
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleRegister} className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-body-sm">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="name" className="block text-body-sm font-medium mb-1.5">
          Display Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-hairline rounded-lg px-4 py-3 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
          placeholder="Your name"
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-body-sm font-medium mb-1.5">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-hairline rounded-lg px-4 py-3 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-body-sm font-medium mb-1.5">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-hairline rounded-lg px-4 py-3 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
          placeholder="Min. 8 characters"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-brand-500 text-white rounded-full py-3 text-title-md font-medium hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? "Creating account..." : "Create Account"}
      </button>
    </form>
  );
}
