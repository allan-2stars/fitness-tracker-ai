import { auth, signIn, hasOAuthProvider } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";

export default async function LoginPage() {
  const session = await auth();
  if (session) redirect("/");

  const showOAuth = hasOAuthProvider();
  const hasGoogle = !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
  const hasApple = !!(process.env.AUTH_APPLE_ID && process.env.AUTH_APPLE_SECRET);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-display-lg text-brand-600 mb-2">Fitness-Pega</h1>
          <p className="text-muted">Sign in to your family fitness tracker</p>
        </div>

        <div className="bg-canvas rounded-xl p-6 shadow-card border border-hairline">
          <LoginForm />

          {showOAuth && (
            <>
              <div className="mt-6 flex items-center gap-3">
                <div className="flex-1 h-px bg-hairline" />
                <span className="text-caption text-muted">or continue with</span>
                <div className="flex-1 h-px bg-hairline" />
              </div>

              <div className={`mt-4 grid gap-3 ${hasGoogle && hasApple ? "grid-cols-2" : "grid-cols-1"}`}>
                {hasGoogle && (
                  <form
                    action={async () => {
                      "use server";
                      await signIn("google", { redirectTo: "/" });
                    }}
                  >
                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 border border-hairline rounded-lg py-2.5 text-body-sm hover:bg-surface transition-colors"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                      </svg>
                      Google
                    </button>
                  </form>
                )}
                {hasApple && (
                  <form
                    action={async () => {
                      "use server";
                      await signIn("apple", { redirectTo: "/" });
                    }}
                  >
                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 border border-hairline rounded-lg py-2.5 text-body-sm hover:bg-surface transition-colors"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                      </svg>
                      Apple
                    </button>
                  </form>
                )}
              </div>
            </>
          )}

          <p className="mt-6 text-center text-body-sm text-muted">
            Don&apos;t have an account?{" "}
            <a href="/register" className="text-brand-600 font-medium hover:underline">
              Create one
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
