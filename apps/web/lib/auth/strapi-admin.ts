import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getStrapiBaseUrl } from "@/lib/strapi/client";

export const ADMIN_SESSION_COOKIE = "navosys_admin_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

export interface AdminUserSession {
  id: number | string;
  email: string;
  name: string;
  roles: string[];
  strapiToken: string;
  exp: number;
}

function getAdminSessionSecret(): string | null {
  const configured =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.STRAPI_PREVIEW_SECRET?.trim() ||
    process.env.STRAPI_API_TOKEN?.trim();

  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === "test") {
    return "navosys-test-admin-session-secret";
  }
  return null;
}

function signSessionData(encoded: string, secret: string): string {
  return createHmac("sha256", secret).update(encoded).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

export function createSignedAdminSessionCookie(
  payload: AdminUserSession
): string | null {
  const secret = getAdminSessionSecret();
  if (!secret) {
    return null;
  }
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = signSessionData(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifySignedAdminSessionCookie(
  rawCookie: string | undefined | null,
  nowMs = Date.now()
): AdminUserSession | null {
  if (!rawCookie) {
    return null;
  }
  const secret = getAdminSessionSecret();
  if (!secret) {
    return null;
  }
  const dotIdx = rawCookie.indexOf(".");
  if (dotIdx <= 0) {
    return null;
  }
  const encoded = rawCookie.slice(0, dotIdx);
  const providedSig = rawCookie.slice(dotIdx + 1);
  const expectedSig = signSessionData(encoded, secret);
  if (!safeEqual(providedSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<AdminUserSession>;
    if (
      !parsed ||
      typeof parsed.email !== "string" ||
      typeof parsed.strapiToken !== "string" ||
      typeof parsed.exp !== "number" ||
      nowMs > parsed.exp
    ) {
      return null;
    }
    return parsed as AdminUserSession;
  } catch {
    return null;
  }
}

export function isAuthorizedStrapiAdminRole(roles: string[]): boolean {
  if (roles.length === 0) {
    return false;
  }
  const normalized = roles.map((r) => r.toLowerCase());
  return normalized.some(
    (role) =>
      role.includes("super") ||
      role.includes("admin") ||
      role.includes("editor")
  );
}

/**
 * Authenticates credentials directly against Strapi's existing Admin `/admin/login`
 * endpoint so NAVOSYS uses one canonical admin directory and RBAC role store.
 */
export async function loginWithStrapiAdmin(
  email: string,
  password: string
): Promise<
  | { ok: true; session: AdminUserSession; cookieValue: string }
  | { ok: false; status: number; message: string }
> {
  const secret = getAdminSessionSecret();
  if (!secret) {
    return {
      ok: false,
      status: 503,
      message:
        "Server admin session secret is not configured. Set ADMIN_SESSION_SECRET or STRAPI_PREVIEW_SECRET.",
    };
  }

  const strapiBase = getStrapiBaseUrl();

  try {
    const res = await fetch(`${strapiBase}/admin/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (res.status === 400 || res.status === 401 || res.status === 403) {
      return {
        ok: false,
        status: 401,
        message: "Invalid Strapi admin email or password.",
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        status: 502,
        message: "Strapi authentication service is temporarily unavailable.",
      };
    }

    const payload = (await res.json()) as {
      data?: {
        token?: string;
        user?: {
          id?: number | string;
          email?: string;
          firstname?: string;
          lastname?: string;
          isActive?: boolean;
          roles?: Array<{ code?: string; name?: string }>;
        };
      };
    };

    const strapiToken = payload.data?.token;
    const user = payload.data?.user;
    if (!strapiToken || !user?.email || user.isActive === false) {
      return {
        ok: false,
        status: 401,
        message: "Admin account is inactive or unauthorized.",
      };
    }

    const roles = (user.roles ?? [])
      .map((r) => r.code || r.name || "")
      .filter(Boolean);

    if (!isAuthorizedStrapiAdminRole(roles)) {
      return {
        ok: false,
        status: 403,
        message: "Your Strapi role does not have analytics access.",
      };
    }

    const fullName =
      [user.firstname, user.lastname].filter(Boolean).join(" ").trim() ||
      user.email;

    const session: AdminUserSession = {
      id: user.id ?? user.email,
      email: user.email,
      name: fullName,
      roles,
      strapiToken,
      exp: Date.now() + SESSION_TTL_MS,
    };

    const cookieValue = createSignedAdminSessionCookie(session);
    if (!cookieValue) {
      return { ok: false, status: 503, message: "Session signing unavailable." };
    }

    return { ok: true, session, cookieValue };
  } catch {
    return {
      ok: false,
      status: 503,
      message: "Unable to reach Strapi CMS for authentication.",
    };
  }
}

/**
 * Verifies the active Next.js admin cookie and re-validates user status/roles against
 * Strapi `/admin/users/me` so revoked Strapi admins immediately lose access.
 */
export async function getAuthenticatedAdminUser(): Promise<AdminUserSession | null> {
  let rawCookie: string | undefined;
  try {
    const cookieStore = await cookies();
    rawCookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  } catch {
    return null;
  }

  const session = verifySignedAdminSessionCookie(rawCookie);
  if (!session) {
    return null;
  }

  try {
    const verifyRes = await fetch(`${getStrapiBaseUrl()}/admin/users/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.strapiToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!verifyRes.ok) {
      return null;
    }

    const body = (await verifyRes.json()) as {
      data?: {
        isActive?: boolean;
        roles?: Array<{ code?: string; name?: string }>;
      };
    };

    if (body.data?.isActive === false) {
      return null;
    }

    const liveRoles = (body.data?.roles ?? [])
      .map((r) => r.code || r.name || "")
      .filter(Boolean);
    const effectiveRoles = liveRoles.length > 0 ? liveRoles : session.roles;

    if (!isAuthorizedStrapiAdminRole(effectiveRoles)) {
      return null;
    }

    return {
      ...session,
      roles: effectiveRoles,
    };
  } catch {
    return null;
  }
}
