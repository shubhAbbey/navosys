"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Container } from "@/components/ui";

export interface AdminShellNavProps {
  userName: string;
  userEmail: string;
  roles: string[];
}

export function AdminShellNav({
  userName,
  userEmail,
  roles,
}: AdminShellNavProps) {
  const pathname = usePathname() || "/admin/analytics";
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="border-b border-border bg-surface py-4">
      <Container size="wide">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="teal">Admin Analytics</Badge>
            <nav aria-label="Admin analytics navigation" className="flex items-center gap-2">
              <Link
                href="/admin/analytics"
                aria-current={pathname === "/admin/analytics" ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  pathname === "/admin/analytics"
                    ? "bg-navy text-white"
                    : "text-navy hover:bg-canvas"
                }`}
              >
                Attribution Dashboard
              </Link>
              <Link
                href="/admin/analytics/utm-builder"
                aria-current={
                  pathname === "/admin/analytics/utm-builder" ? "page" : undefined
                }
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  pathname === "/admin/analytics/utm-builder"
                    ? "bg-navy text-white"
                    : "text-navy hover:bg-canvas"
                }`}
              >
                UTM URL Builder
              </Link>
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-navy-muted">
            <span>
              Signed in as <strong className="text-ink">{userName}</strong> (
              {userEmail})
              {roles[0] ? ` · ${roles[0]}` : ""}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loggingOut}
              onClick={handleLogout}
            >
              {loggingOut ? "Signing out..." : "Sign Out"}
            </Button>
          </div>
        </div>
      </Container>
    </div>
  );
}
