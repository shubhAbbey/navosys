export interface CountryCodeOption {
  code: string;
  label: string;
  iso: string;
}

export const COUNTRY_CODE_OPTIONS: ReadonlyArray<CountryCodeOption> = [
  { code: "+91", label: "India (+91)", iso: "IN" },
  { code: "+1", label: "US / Canada (+1)", iso: "US" },
  { code: "+44", label: "United Kingdom (+44)", iso: "GB" },
  { code: "+971", label: "UAE (+971)", iso: "AE" },
  { code: "+65", label: "Singapore (+65)", iso: "SG" },
  { code: "+61", label: "Australia (+61)", iso: "AU" },
  { code: "+49", label: "Germany (+49)", iso: "DE" },
  { code: "+33", label: "France (+33)", iso: "FR" },
  { code: "+81", label: "Japan (+81)", iso: "JP" },
  { code: "+966", label: "Saudi Arabia (+966)", iso: "SA" },
  { code: "+31", label: "Netherlands (+31)", iso: "NL" },
  { code: "+41", label: "Switzerland (+41)", iso: "CH" },
  { code: "+46", label: "Sweden (+46)", iso: "SE" },
  { code: "+64", label: "New Zealand (+64)", iso: "NZ" },
];

const COUNTRY_CODE_REGEX = /^\+\d{1,4}$/;

export function normalizeCountryCode(raw: unknown): string {
  if (typeof raw !== "string") {
    return "+91";
  }
  const trimmed = raw.trim();
  return COUNTRY_CODE_REGEX.test(trimmed) ? trimmed : "+91";
}

export type PhoneNormalizationResult =
  | { ok: true; countryCode: string; digits: string; e164: string }
  | { ok: false; error: string };

/**
 * Normalizes national mobile number digits combined with selected country code into E.164 format.
 * Pure browser-safe utility without Node built-ins.
 */
export function normalizePhoneNumber(
  rawCountryCode: unknown,
  rawPhone: unknown
): PhoneNormalizationResult {
  const countryCode = normalizeCountryCode(rawCountryCode);
  const rawStr = typeof rawPhone === "string" ? rawPhone.trim() : "";

  if (!rawStr) {
    return { ok: false, error: "Please enter a valid mobile number." };
  }

  let digits = rawStr.replace(/[^\d]/g, "");
  const codeDigits = countryCode.slice(1);

  if (rawStr.startsWith("+") && digits.startsWith(codeDigits)) {
    digits = digits.slice(codeDigits.length);
  }

  const fullDigits = `${codeDigits}${digits}`;
  if (digits.length < 6 || fullDigits.length < 8 || fullDigits.length > 15) {
    return {
      ok: false,
      error: "Please enter a valid mobile number (7–15 digits).",
    };
  }

  return {
    ok: true,
    countryCode,
    digits,
    e164: `+${fullDigits}`,
  };
}

export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) {
    return "your work email";
  }
  const visible = local.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}
