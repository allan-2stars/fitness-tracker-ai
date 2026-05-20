import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { TopNav } from "@/components/layout/TopNav";
import { BottomNav } from "@/components/layout/BottomNav";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { email: session.user.email! },
    include: { family: true, notificationPrefs: true },
  });

  return (
    <>
      <TopNav />
      <main className="pb-20 md:pb-8">
        <div className="max-w-lg mx-auto p-4 space-y-6">
          <h2 className="text-display-lg">Settings</h2>

          {/* Profile */}
          <div className="bg-canvas rounded-xl border border-hairline shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-hairline">
              <h3 className="text-title-sm">Profile</h3>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="text-body-sm text-muted">Name</label>
                <p className="text-body-md font-medium">{user?.name}</p>
              </div>
              <div>
                <label className="text-body-sm text-muted">Email</label>
                <p className="text-body-md font-medium">{user?.email}</p>
              </div>
              <div>
                <label className="text-body-sm text-muted">Family</label>
                <p className="text-body-md font-medium">{user?.family?.name ?? "None"}</p>
              </div>
              {user?.family && (
                <div>
                  <label className="text-body-sm text-muted">Invite Code</label>
                  <p className="text-body-md font-mono font-medium tracking-wider">
                    {user.family.inviteCode}
                  </p>
                  <p className="text-caption text-muted mt-1">
                    Share this code with family members so they can join.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Data management */}
          <div className="bg-canvas rounded-xl border border-hairline shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-hairline">
              <h3 className="text-title-sm">Data</h3>
            </div>
            <div className="divide-y divide-hairline">
              <a
                href="/api/export"
                className="block px-4 py-4 text-body-md hover:bg-surface-strong transition-colors"
                download
              >
                <span className="text-ink">Export All Family Data</span>
                <p className="text-caption text-muted mt-0.5">
                  Download complete family data as JSON (no passwords or secrets)
                </p>
              </a>
              <a
                href="/api/reports/weekly/export?format=html"
                className="block px-4 py-4 text-body-md hover:bg-surface-strong transition-colors"
                target="_blank"
              >
                <span className="text-ink">Export Weekly Report (HTML)</span>
                <p className="text-caption text-muted mt-0.5">
                  Printable report for the current week
                </p>
              </a>
              <a
                href="/api/reports/weekly/export?format=json"
                className="block px-4 py-4 text-body-md hover:bg-surface-strong transition-colors"
                download
              >
                <span className="text-ink">Export Weekly Report (JSON)</span>
                <p className="text-caption text-muted mt-0.5">
                  Raw report data for backup or analysis
                </p>
              </a>
              <div className="px-4 py-4">
                <p className="text-body-md text-ink">Restore Data</p>
                <p className="text-caption text-muted mt-0.5">
                  To restore, replace the <code className="text-brand-600 bg-brand-50 px-1 rounded">data/fitness-pega.db</code> file
                  with your backup and restart the container. The app will auto-migrate on startup.
                </p>
              </div>
            </div>
          </div>

          {/* Account actions */}
          <div className="bg-canvas rounded-xl border border-hairline shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-hairline">
              <h3 className="text-title-sm">Account</h3>
            </div>
            <div className="divide-y divide-hairline">
              <a
                href="/recovery"
                className="block px-4 py-4 text-body-md text-brand-600 hover:bg-brand-50 transition-colors"
              >
                Recovery Key
              </a>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/login" });
                }}
              >
                <button
                  type="submit"
                  className="w-full text-left px-4 py-4 text-body-md text-red-600 hover:bg-red-50 transition-colors"
                >
                  Sign Out
                </button>
              </form>
            </div>
          </div>

          <p className="text-caption text-muted text-center">
            Fitness-Pega v0.1.0 — Made with love for family fitness
          </p>
        </div>
      </main>
      <BottomNav />
    </>
  );
}
