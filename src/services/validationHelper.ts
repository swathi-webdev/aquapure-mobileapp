/**
 * Shared Form Input Sanitizers & Validators (mobile-app)
 *
 * Ensures consistent strict validation across Checkout, Address, and Service forms.
 */

const DISALLOWED_NAME_CHARS_REGEX = /[0-9!@#$%^&*()_+=[\]{};:"\\|<>/?~`]/g;

export function sanitizeNameInput(value: string): string {
  return value.replace(DISALLOWED_NAME_CHARS_REGEX, "");
}

export function validatePersonName(
  value: string,
  fieldLabel = "Full name",
  required = true
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? `${fieldLabel} is required.` : null;
  }
  if (/\d/.test(trimmed)) {
    return `${fieldLabel} cannot contain numbers.`;
  }
  if (DISALLOWED_NAME_CHARS_REGEX.test(trimmed)) {
    return `${fieldLabel} contains invalid characters.`;
  }
  if (trimmed.length < 2) {
    return `${fieldLabel} must be at least 2 characters.`;
  }
  return null;
}

export function sanitizePhoneInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 10);
}

export function validatePhoneNumber(value: string): string | null {
  const digits = sanitizePhoneInput(value);
  if (digits.length !== 10) {
    return "Enter a valid 10-digit mobile number.";
  }
  return null;
}

export function sanitizePincodeInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 6);
}

export function validatePincode(
  value: string,
  required = true
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? "Enter a valid 6-digit pincode." : null;
  }
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 6) {
    return "Pincode must be 6 digits.";
  }
  return null;
}
