import Image from "next/image";
import {
  Badge,
  ButtonLink,
  Card,
  Container,
  Heading,
  Section,
  Text,
} from "@/components/ui";

export default function NotFound() {
  return (
    <main id="main-content" className="bg-canvas text-navy">
      <Section
        surface="ivory"
        spacing="spacious"
        aria-labelledby="not-found-heading"
        className="flex min-h-[65vh] items-center"
      >
        <Container size="narrow">
          <Card surface="white" className="mx-auto max-w-xl">
            <div className="flex items-center justify-between gap-3">
              <Badge variant="neutral">404</Badge>
              <Image
                src="/brand/navosys-mark.svg"
                alt="NAVOSYS mark"
                width={742}
                height={344}
                unoptimized
                className="h-5 w-auto shrink-0"
              />
            </div>
            <Heading as="h1" id="not-found-heading" className="mt-4 text-ink">
              Page not found
            </Heading>
            <Text variant="muted" className="mt-3">
              The page you requested could not be found or may have been moved.
              Explore NAVOSYS engineering services or return to the homepage.
            </Text>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/" variant="primary">
                Return home
              </ButtonLink>
              <ButtonLink href="/services" variant="outline">
                Explore services
              </ButtonLink>
              <ButtonLink href="/contact" variant="ghost">
                Contact NAVOSYS
              </ButtonLink>
            </div>
          </Card>
        </Container>
      </Section>
    </main>
  );
}
