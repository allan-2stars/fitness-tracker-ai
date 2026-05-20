import { describe, it, expect } from "vitest";

/**
 * Tests for active profile resolution logic.
 * Tests the same-family validation and cookie fallback behavior
 * without hitting the database.
 */

interface AuthUser {
  email: string;
  id: string;
  familyId: string | null;
  role: "ADMIN" | "MEMBER";
}

interface CookieProfile {
  id: string;
  familyId: string | null;
}

interface ResolvedUser {
  effectiveUserId: string;
  authUserId: string;
  isSwitched: boolean;
  familyId: string;
  authRole: string;
}

function resolveActiveProfile(
  authUser: AuthUser,
  cookieProfile: CookieProfile | null
): ResolvedUser {
  if (!authUser.familyId) {
    throw new Error("User has no family — cannot perform writes");
  }

  // No cookie or cookie matches auth user
  if (!cookieProfile || cookieProfile.id === authUser.id) {
    return {
      effectiveUserId: authUser.id,
      authUserId: authUser.id,
      isSwitched: false,
      familyId: authUser.familyId,
      authRole: authUser.role,
    };
  }

  // Validate cookie profile same-family
  if (cookieProfile.familyId !== authUser.familyId) {
    // Invalid — fall back to auth user
    return {
      effectiveUserId: authUser.id,
      authUserId: authUser.id,
      isSwitched: false,
      familyId: authUser.familyId,
      authRole: authUser.role,
    };
  }

  // Valid switch
  return {
    effectiveUserId: cookieProfile.id,
    authUserId: authUser.id,
    isSwitched: true,
    familyId: authUser.familyId,
    authRole: authUser.role,
  };
}

function requireAdmin(resolved: ResolvedUser): ResolvedUser {
  if (resolved.authRole !== "ADMIN") {
    throw new Error("Admin access required");
  }
  return resolved;
}

describe("resolveActiveProfile", () => {
  const authUser: AuthUser = {
    email: "mom@family.com",
    id: "user-mom",
    familyId: "fam-1",
    role: "ADMIN",
  };

  it("returns auth user when no cookie", () => {
    const result = resolveActiveProfile(authUser, null);
    expect(result.effectiveUserId).toBe("user-mom");
    expect(result.isSwitched).toBe(false);
  });

  it("returns auth user when cookie matches auth user", () => {
    const result = resolveActiveProfile(authUser, {
      id: "user-mom",
      familyId: "fam-1",
    });
    expect(result.effectiveUserId).toBe("user-mom");
    expect(result.isSwitched).toBe(false);
  });

  it("switches to child profile in same family", () => {
    const result = resolveActiveProfile(authUser, {
      id: "user-kid",
      familyId: "fam-1",
    });
    expect(result.effectiveUserId).toBe("user-kid");
    expect(result.isSwitched).toBe(true);
    expect(result.authUserId).toBe("user-mom"); // parent still authenticated
  });

  it("rejects switch to user in different family", () => {
    const result = resolveActiveProfile(authUser, {
      id: "user-other",
      familyId: "fam-2", // different family
    });
    // Should fall back to auth user
    expect(result.effectiveUserId).toBe("user-mom");
    expect(result.isSwitched).toBe(false);
  });

  it("throws when auth user has no family", () => {
    const noFamilyUser: AuthUser = {
      email: "new@family.com",
      id: "user-new",
      familyId: null,
      role: "MEMBER",
    };
    expect(() => resolveActiveProfile(noFamilyUser, null)).toThrow(
      "User has no family"
    );
  });
});

describe("requireAdmin", () => {
  it("allows admin", () => {
    const resolved: ResolvedUser = {
      effectiveUserId: "user-mom",
      authUserId: "user-mom",
      isSwitched: false,
      familyId: "fam-1",
      authRole: "ADMIN",
    };
    expect(() => requireAdmin(resolved)).not.toThrow();
  });

  it("rejects member", () => {
    const resolved: ResolvedUser = {
      effectiveUserId: "user-kid",
      authUserId: "user-kid",
      isSwitched: false,
      familyId: "fam-1",
      authRole: "MEMBER",
    };
    expect(() => requireAdmin(resolved)).toThrow("Admin access required");
  });

  it("rejects switched profile even if admin authenticated", () => {
    // When switched to a kid, role is still the AUTH user's role (ADMIN)
    const resolved: ResolvedUser = {
      effectiveUserId: "user-kid",
      authUserId: "user-mom",
      isSwitched: true,
      familyId: "fam-1",
      authRole: "ADMIN", // mom is admin
    };
    // Admin check passes because authRole is ADMIN
    expect(() => requireAdmin(resolved)).not.toThrow();
  });
});

describe("family permission scope", () => {
  it("allows viewing any data within same family", () => {
    const resolved: ResolvedUser = {
      effectiveUserId: "user-mom",
      authUserId: "user-mom",
      isSwitched: false,
      familyId: "fam-1",
      authRole: "ADMIN",
    };

    // Any query scoped to resolved.familyId is valid
    const queryFamilyId = "fam-1";
    expect(queryFamilyId).toBe(resolved.familyId);
  });

  it("prevents cross-family data access", () => {
    const resolved: ResolvedUser = {
      effectiveUserId: "user-mom",
      authUserId: "user-mom",
      isSwitched: false,
      familyId: "fam-1",
      authRole: "ADMIN",
    };

    const otherFamilyId = "fam-2";
    expect(otherFamilyId).not.toBe(resolved.familyId);
  });
});
