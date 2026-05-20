import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProfileSwitcher } from "./ProfileSwitcher";
import Link from "next/link";

interface MemberInfo {
  id: string;
  name: string;
  avatarUrl: string | null;
  role: string;
}

interface TopNavProps {
  currentUser?: MemberInfo;
  familyMembers?: MemberInfo[];
}

export async function TopNav(props?: TopNavProps) {
  let currentUser: MemberInfo | null = props?.currentUser ?? null;
  let familyMembers: MemberInfo[] = props?.familyMembers ?? [];

  if (!currentUser) {
    const session = await auth();
    if (!session?.user) return null;

    const user = await prisma.user.findUnique({
      where: { email: session.user.email! },
      include: {
        family: {
          include: { members: { select: { id: true, name: true, avatarUrl: true, role: true } } },
        },
      },
    });

    if (!user?.family) return null;

    currentUser = {
      id: user.id,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: user.role,
    };
    familyMembers = user.family.members.map((m) => ({
      id: m.id,
      name: m.name,
      avatarUrl: m.avatarUrl,
      role: m.role,
    }));
  }

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur-sm safe-top">
      <div className="max-w-2xl mx-auto flex items-center justify-between px-4 h-14">
        <Link href="/" className="text-title-md text-brand-600 font-bold">
          Fitness-Pega
        </Link>

        <ProfileSwitcher
          currentUser={currentUser}
          familyMembers={familyMembers}
        />
      </div>
    </header>
  );
}
