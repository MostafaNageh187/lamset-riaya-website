const ARABIC_DIGIT_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
}

const EGYPTIAN_MOBILE_REGEX = /^(?:\+?20|0)(1[0125]\d{8})$/

export function normalizeArabicDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (char) => ARABIC_DIGIT_MAP[char] ?? char)
}

/**
 * Normalizes an Egyptian mobile number (01[0125]XXXXXXXX or +201[0125]XXXXXXXX,
 * with optional Arabic-Indic/Persian digits and formatting characters) to +201XXXXXXXXX.
 * Returns null if invalid.
 */
export function normalizeEgyptianPhone(raw: string): string | null {
  const ascii = normalizeArabicDigits(raw)
  const stripped = ascii.replace(/[\s().\-\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
  const match = EGYPTIAN_MOBILE_REGEX.exec(stripped)
  if (!match || !match[1]) {
    return null
  }
  return `+20${match[1]}`
}
