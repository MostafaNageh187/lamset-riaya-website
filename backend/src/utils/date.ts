const CAIRO_TIMEZONE = 'Africa/Cairo'

const cairoYmdFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: CAIRO_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const YMD_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/

export function formatCairoDateYmd(date: Date): string {
  return cairoYmdFormatter.format(date)
}

export function getCairoTodayYmd(now: Date = new Date()): string {
  return formatCairoDateYmd(now)
}

function isValidCalendarYmd(year: number, month: number, day: number): boolean {
  const candidate = new Date(Date.UTC(year, month - 1, day))
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  )
}

/**
 * Parses a preferredDate (YYYY-MM-DD or ISO-8601 datetime) and verifies
 * that its calendar date in Africa/Cairo is not in the past.
 * Returns a UTC Date for persistence, or null if invalid/in the past.
 */
export function parsePreferredDate(
  raw: string,
  now: Date = new Date(),
): { ok: true; date: Date } | { ok: false; reason: 'invalid' | 'past' } {
  const trimmed = raw.trim()
  const cairoToday = getCairoTodayYmd(now)

  const ymdMatch = YMD_REGEX.exec(trimmed)
  if (ymdMatch) {
    const year = Number(ymdMatch[1])
    const month = Number(ymdMatch[2])
    const day = Number(ymdMatch[3])

    if (!isValidCalendarYmd(year, month, day)) {
      return { ok: false, reason: 'invalid' }
    }
    if (trimmed < cairoToday) {
      return { ok: false, reason: 'past' }
    }
    return { ok: true, date: new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0)) }
  }

  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false, reason: 'invalid' }
  }

  const parsedCairoYmd = formatCairoDateYmd(parsed)
  if (parsedCairoYmd < cairoToday) {
    return { ok: false, reason: 'past' }
  }

  return { ok: true, date: parsed }
}

export function parseDateFilterBound(raw: string, bound: 'from' | 'to'): Date | null {
  const trimmed = raw.trim()
  const ymdMatch = YMD_REGEX.exec(trimmed)
  if (ymdMatch) {
    const year = Number(ymdMatch[1])
    const month = Number(ymdMatch[2])
    const day = Number(ymdMatch[3])
    if (!isValidCalendarYmd(year, month, day)) {
      return null
    }
    if (bound === 'from') {
      return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0))
    }
    return new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999))
  }

  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) {
    return null
  }
  return parsed
}
