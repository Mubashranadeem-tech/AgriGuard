const LETTERS_ONLY_RE = /^[A-Za-z\s]+$/;
const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function sanitizeLettersOnly(value: string): {
  sanitized: string;
  hadInvalidChars: boolean;
} {
  const sanitized = value.replace(/[^A-Za-z\s]/g, "");
  return {
    sanitized,
    hadInvalidChars: sanitized !== value,
  };
}

export function normalizeSpaces(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function validateFullName(value: string): string | undefined {
  const cleaned = normalizeSpaces(value);
  if (!cleaned) {
    return "Full name is required.";
  }
  if (!LETTERS_ONLY_RE.test(cleaned)) {
    return "Full name must contain only letters and spaces (no numbers).";
  }
  const letterCount = cleaned.replace(/\s+/g, "").length;
  if (letterCount <= 3) {
    return "Full name must be more than 3 letters (at least 4 letters).";
  }
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const cleaned = value.trim();
  if (!cleaned) {
    return "Email address is required.";
  }
  if (/\s/.test(cleaned)) {
    return "Email address cannot contain spaces.";
  }
  if (!cleaned.includes("@")) {
    return "Email address must include '@' (e.g. farmer@example.com).";
  }
  if ((cleaned.match(/@/g) || []).length > 1) {
    return "Email address can contain only one '@'.";
  }
  if (cleaned.includes("..") || !EMAIL_RE.test(cleaned)) {
    return "Please enter a valid email address (e.g. farmer@example.com).";
  }
  return undefined;
}

export function validateCity(value: string): string | undefined {
  const cleaned = normalizeSpaces(value);
  if (!cleaned) {
    return "City or district is required for local weather alerts.";
  }
  if (!LETTERS_ONLY_RE.test(cleaned)) {
    return "City or district must contain only letters (no numbers).";
  }
  if (cleaned.replace(/\s+/g, "").length < 2) {
    return "City or district must be at least 2 letters.";
  }
  return undefined;
}

export function validateFarmName(value: string): string | undefined {
  const cleaned = normalizeSpaces(value);
  if (!cleaned) {
    return undefined;
  }
  if (!LETTERS_ONLY_RE.test(cleaned)) {
    return "Farm name must contain only letters (no numbers).";
  }
  if (cleaned.replace(/\s+/g, "").length < 2) {
    return "Farm name must be at least 2 letters.";
  }
  return undefined;
}

export function validateLoginPassword(value: string): string | undefined {
  if (!value) {
    return "Password is required.";
  }
  if (value.trim().length === 0) {
    return "Password cannot be blank spaces.";
  }
  return undefined;
}
