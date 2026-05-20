"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

interface FamilyMember {
  id: string;
  name: string;
  avatarUrl: string | null;
  role: string;
}

interface ProfileSwitcherProps {
  currentUser: FamilyMember;
  familyMembers: FamilyMember[];
}

export function ProfileSwitcher({ currentUser, familyMembers }: ProfileSwitcherProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function switchTo(memberId: string) {
    await fetch("/api/auth/switch-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: memberId }),
    });
    setOpen(false);
    router.refresh();
  }

  const initials = currentUser.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "flex items-center gap-2 rounded-full px-2 py-1.5 pr-3",
          "border border-hairline bg-surface hover:bg-surface-strong transition-colors",
          "text-body-sm font-medium"
        )}
      >
        <div className="w-7 h-7 rounded-full bg-brand-500 text-white flex items-center justify-center text-xs font-bold">
          {initials}
        </div>
        <span className="max-w-[100px] truncate hidden sm:inline">
          {currentUser.name}
        </span>
        <svg
          className={cn("w-4 h-4 text-muted transition-transform", open && "rotate-180")}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 bg-canvas border border-hairline rounded-md shadow-raised animate-scale-in z-50">
          <div className="p-2">
            <p className="text-caption text-muted px-3 py-2 uppercase tracking-wide">
              Switch Profile
            </p>
            {familyMembers.map((member) => (
              <button
                key={member.id}
                onClick={() => switchTo(member.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-sm text-body-sm",
                  "hover:bg-surface-strong transition-colors",
                  member.id === currentUser.id && "bg-brand-50"
                )}
              >
                <div className="w-8 h-8 rounded-full bg-brand-200 text-brand-700 flex items-center justify-center text-xs font-bold">
                  {member.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2)}
                </div>
                <div className="text-left">
                  <p className="font-medium">{member.name}</p>
                  <p className="text-caption text-muted">{member.role === "ADMIN" ? "Admin" : "Member"}</p>
                </div>
                {member.id === currentUser.id && (
                  <svg className="w-5 h-5 text-brand-500 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            ))}
          </div>
          <div className="border-t border-hairline p-2">
            <a
              href="/settings"
              className="block px-3 py-2 text-body-sm text-muted hover:bg-surface-strong rounded-sm transition-colors"
            >
              Settings
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
