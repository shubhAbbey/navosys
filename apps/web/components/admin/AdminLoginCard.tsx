"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Container, Heading, Section, Text } from "@/components/ui";
import { FormField, Input } from "@/components/ui/FormField";

export function AdminLoginCard() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your Strapi Admin email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const payload = (await response.json()) as { ok?: boolean; message?: string };
      if (!response.ok || !payload.ok) {
        setError(payload.message || "Authentication failed.");
        return;
      }

      router.refresh();
    } catch {
      setError("Network error while verifying Strapi admin credentials.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Section surface="sand" spacing="spacious" aria-labelledby="admin-login-heading">
      <Container size="narrow">
        <Card surface="white" className="mx-auto max-w-md">
          <Text variant="eyebrow" className="text-navy">
            Restricted Internal Area
          </Text>
          <Heading as="h1" id="admin-login-heading" className="mt-2 text-ink">
            NAVOSYS Admin Sign In
          </Heading>
          <Text variant="muted" className="mt-2 text-sm">
            Sign in with your Strapi CMS Super Admin or Editor credentials to
            access lead attribution analytics and the UTM URL builder.
          </Text>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {error ? (
              <Alert variant="error" title="Sign in failed">
                {error}
              </Alert>
            ) : null}

            <FormField id="admin-login-email" label="Strapi Admin Email" required>
              <Input
                id="admin-login-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@navosys.in"
              />
            </FormField>

            <FormField id="admin-login-password" label="Password" required>
              <Input
                id="admin-login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Strapi Admin password"
              />
            </FormField>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? "Verifying..." : "Sign In to Analytics"}
            </Button>
          </form>
        </Card>
      </Container>
    </Section>
  );
}
