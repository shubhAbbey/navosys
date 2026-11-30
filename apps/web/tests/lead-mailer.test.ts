import nodemailer from "nodemailer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sendLeadNotification } from "@/lib/notifications/lead-mailer";
import type { ValidatedLeadData } from "@/lib/validation/leads";

const SAMPLE_LEAD: ValidatedLeadData = {
  formKind: "quote",
  fullName: "Shubham Abbey",
  workEmail: "shubham.abbey@gmail.com",
  company: "AG Groups",
  countryCode: "+91",
  phone: "",
  roleTitle: "",
  serviceInterest: "ai-and-automation",
  industryInterest: "retail-and-ecommerce",
  assessmentFocus: "",
  budgetRange: "Under $15k",
  timeline: "1-3 Months",
  preferredDate: "",
  message: "Need <script>alert(1)</script> sanitized cleanly in email HTML.",
  consentAccepted: true,
  consentTextSnapshot: "Accepted privacy notice.",
  sourcePath: "/contact/get-quote",
  referrer: "",
  utmSource: "",
  utmMedium: "",
  utmCampaign: "",
  utmTerm: "",
  utmContent: "",
};

const ENV_KEYS = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_FROM",
  "SMTP_SECURE",
  "LEAD_NOTIFICATION_TO",
  "LEAD_NOTIFICATION_WEBHOOK",
] as const;

describe("sendLeadNotification", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    for (const key of ENV_KEYS) {
      delete process.env[key];
    }
  });

  it("returns skipped-unconfigured when neither SMTP nor webhook is configured", async () => {
    const status = await sendLeadNotification({
      leadCode: "NV-20261129-ABC123",
      lead: SAMPLE_LEAD,
    });

    expect(status).toBe("skipped-unconfigured");
  });

  it("dispatches real SMTP mail via nodemailer with escaped HTML and sanitized headers", async () => {
    process.env.SMTP_HOST = "smtp.gmail.com";
    process.env.SMTP_PORT = "587";
    process.env.SMTP_USER = "alerts@navosys.in";
    process.env.SMTP_PASS = "app-secret";
    process.env.LEAD_NOTIFICATION_TO = "hello@navosys.in";

    const sendMailSpy = vi.fn().mockResolvedValue({ messageId: "msg-1" });
    const createTransportSpy = vi
      .spyOn(nodemailer, "createTransport")
      .mockReturnValue({
        sendMail: sendMailSpy,
      } as unknown as ReturnType<typeof nodemailer.createTransport>);

    const status = await sendLeadNotification({
      leadCode: "NV-20261129-SMTP01",
      lead: SAMPLE_LEAD,
    });

    expect(status).toBe("sent");
    expect(createTransportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.gmail.com",
        port: 587,
        secure: false,
        auth: {
          user: "alerts@navosys.in",
          pass: "app-secret",
        },
      })
    );

    expect(sendMailSpy).toHaveBeenCalledTimes(1);
    const mailPayload = sendMailSpy.mock.calls[0]?.[0] as {
      from: string;
      to: string;
      replyTo: string;
      subject: string;
      text: string;
      html: string;
    };

    expect(mailPayload.from).toBe("NAVOSYS Website <alerts@navosys.in>");
    expect(mailPayload.to).toBe("hello@navosys.in");
    expect(mailPayload.replyTo).toBe("shubham.abbey@gmail.com");
    expect(mailPayload.subject).toContain("NV-20261129-SMTP01");
    expect(mailPayload.text).toContain("AG Groups");
    expect(mailPayload.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(mailPayload.html).not.toContain("<script>alert(1)</script>");
  });

  it("uses implicit TLS when port 465 is configured and returns failed on SMTP transport error", async () => {
    process.env.SMTP_HOST = "smtp.example.com";
    process.env.SMTP_PORT = "465";
    process.env.SMTP_USER = "mailer@navosys.in";
    process.env.SMTP_PASS = "secret";
    process.env.LEAD_NOTIFICATION_TO = "team@navosys.in";

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const createTransportSpy = vi
      .spyOn(nodemailer, "createTransport")
      .mockReturnValue({
        sendMail: vi.fn().mockRejectedValue(new Error("Authentication failed")),
      } as unknown as ReturnType<typeof nodemailer.createTransport>);

    const status = await sendLeadNotification({
      leadCode: "NV-20261129-FAIL01",
      lead: SAMPLE_LEAD,
    });

    expect(createTransportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        port: 465,
        secure: true,
      })
    );
    expect(status).toBe("failed");
    expect(consoleSpy).toHaveBeenCalled();
  });
});
