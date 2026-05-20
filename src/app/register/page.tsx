import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default async function RegisterPage() {
  const session = await auth();
  if (session) redirect("/");

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-display-lg text-brand-600 mb-2">Join Fitness-Pega</h1>
          <p className="text-muted">Create your family fitness account</p>
        </div>

        <div className="bg-canvas rounded-xl p-6 shadow-card border border-hairline">
          <RegisterForm />

          <p className="mt-6 text-center text-body-sm text-muted">
            Already have an account?{" "}
            <a href="/login" className="text-brand-600 font-medium hover:underline">
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
