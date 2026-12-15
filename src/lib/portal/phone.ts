/**
 * Normalizes an Indonesian WhatsApp number to local format with a single leading '0'.
 * - Strips all non-digits
 * - Drops all leading zeros, then drops '62' country code if present, then adds exactly one '0'
 * - Returns '' when fewer than 8 digits remain (minimum viable local number length)
 */
export function toLocalWhatsapp(input: string): string {
  // Strip non-digits and drop all leading zeros
  let digits = input.replace(/\D/g, '').replace(/^0+/, '');

  // Drop '62' country code if present
  if (digits.startsWith('62')) {
    digits = digits.slice(2);
  }

  // Add exactly one leading zero
  const normalized = digits ? `0${digits}` : '';

  // Minimum 8 digits after the leading 0 (e.g., 0812xxxxxx = 10 digits total)
  return normalized.length >= 9 ? normalized : '';
}