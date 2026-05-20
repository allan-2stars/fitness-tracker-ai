import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";

export default async function CreateFamilyPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { email: session.user.email! },
    select: { id: true, familyId: true },
  });

  if (user?.familyId) redirect("/");

  async function createFamily(formData: FormData) {
    "use server";

    const session = await auth();
    if (!session?.user) redirect("/login");

    const name = formData.get("name") as string;
    if (!name || name.length < 2) return;

    const inviteCode = randomBytes(6).toString("hex");

    const family = await prisma.family.create({
      data: {
        name,
        inviteCode,
        members: {
          connect: { email: session.user.email! },
        },
      },
    });

    // Set the first user as admin
    await prisma.user.update({
      where: { email: session.user.email! },
      data: { role: "ADMIN", familyId: family.id },
    });

    revalidatePath("/");
    redirect("/");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-display-lg text-brand-600 mb-2">Create Family Group</h1>
          <p className="text-muted">Set up your family fitness group. You&apos;ll be the admin.</p>
        </div>

        <div className="bg-canvas rounded-xl p-6 shadow-card border border-hairline">
          <form action={createFamily} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-body-sm font-medium mb-1.5">
                Family Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                minLength={2}
                className="w-full border border-hairline rounded-lg px-4 py-3 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                placeholder="e.g., The Johnsons"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-brand-500 text-white rounded-full py-3 text-title-md font-medium hover:bg-brand-600 transition-colors"
            >
              Create Family
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
