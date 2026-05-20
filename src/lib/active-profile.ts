import { cookies } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ACTIVE_PROFILE_COOKIE = "activeProfileId";

// ---------------------------------------------------------------------------
// Cookie helpers
// ---------------------------------------------------------------------------

export function getActiveProfileCookieName(): string {
  return ACTIVE_PROFILE_COOKIE;
}

function getActiveProfileIdFromCookie(): string | null {
  const store = cookies();
  return store.get(ACTIVE_PROFILE_COOKIE)?.value ?? null;
}

// ---------------------------------------------------------------------------
// Resolved user result
// ---------------------------------------------------------------------------

export interface ResolvedUser {
  /** The effective user ID — use this for all writes */
  effectiveUserId: string;
  /** The authenticated (logged-in) user's ID */
  authUserId: string;
  /** Whether this is a profile switch (shared device) or the auth user themself */
  isSwitched: boolean;
  /** Family ID (guaranteed non-null for resolved users) */
  familyId: string;
  /** Role of the AUTH user (ADMIN | MEMBER) */
  authRole: string;
}

// ---------------------------------------------------------------------------
// resolveActiveUser — every write API MUST call this
// ---------------------------------------------------------------------------

/**
 * Resolve which user profile is active for writes.
 *
 * Rules:
 * 1. If activeProfileId cookie is set, verify it belongs to the same family
 *    as the authenticated user. If valid, use it as effectiveUserId.
 * 2. If no cookie or invalid, use the authenticated user's own ID.
 * 3. If the authenticated user has no family, throw — no writes allowed.
 *
 * All Phase 2+ write API routes must call this before writing.
 */
export async function resolveActiveUser(): Promise<ResolvedUser> {
  const session = await auth();
  if (!session?.user?.email) {
    throw new Error("Not authenticated");
  }

  const authUser = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true, familyId: true, role: true },
  });

  if (!authUser || !authUser.familyId) {
    throw new Error("User has no family — cannot perform writes");
  }

  const switchedProfileId = getActiveProfileIdFromCookie();

  // No switch cookie → use auth user
  if (!switchedProfileId || switchedProfileId === authUser.id) {
    return {
      effectiveUserId: authUser.id,
      authUserId: authUser.id,
      isSwitched: false,
      familyId: authUser.familyId,
      authRole: authUser.role,
    };
  }

  // Validate the switched profile belongs to the same family
  const targetUser = await prisma.user.findUnique({
    where: { id: switchedProfileId },
    select: { id: true, familyId: true },
  });

  if (!targetUser || targetUser.familyId !== authUser.familyId) {
    // Invalid switch — fall back to auth user, clear bad cookie
    return {
      effectiveUserId: authUser.id,
      authUserId: authUser.id,
      isSwitched: false,
      familyId: authUser.familyId,
      authRole: authUser.role,
    };
  }

  return {
    effectiveUserId: targetUser.id,
    authUserId: authUser.id,
    isSwitched: true,
    familyId: authUser.familyId,
    authRole: authUser.role,
  };
}

/**
 * Permission check: admin only.
 * Throws if the authenticated user is not a family admin.
 */
export async function requireAdmin(): Promise<ResolvedUser> {
  const resolved = await resolveActiveUser();
  if (resolved.authRole !== "ADMIN") {
    throw new Error("Admin access required");
  }
  return resolved;
}

/**
 * Permission check: target user must be in the same family.
 * Use this when editing another user's data (admin feature).
 */
export async function validateSameFamily(targetUserId: string): Promise<ResolvedUser> {
  const resolved = await resolveActiveUser();

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { familyId: true },
  });

  if (!target || target.familyId !== resolved.familyId) {
    throw new Error("Target user is not in the same family");
  }

  return resolved;
}
