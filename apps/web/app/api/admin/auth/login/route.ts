import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  loginWithStrapiAdmin,
} from "@/lib/auth/strapi-admin";
import { checkLeadRateLimit } from "@/lib/validation/leads";

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local-client";
}

export async function POST(request: Request): Promise<Response> {
  const ip = getClientIp(request);
  const rate = checkLeadRateLimit(`admin-login:${ip}`, {
    maxRequests: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, message: "Too many login attempts. Please wait and retry." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { ok: false, message: "Admin email and password are required." },
      { status: 400 }
    );
  }

  const result = await loginWithStrapiAdmin(email, password);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, message: result.message },
      { status: result.status }
    );
  }

  const response = NextResponse.json(
    {
      ok: true,
      user: {
        email: result.session.email,
        name: result.session.name,
        roles: result.session.roles,
      },
    },
    { status: 200 }
  );

  response.cookies.set(ADMIN_SESSION_COOKIE, result.cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 8 * 60 * 60,
  });

  return response;
}
