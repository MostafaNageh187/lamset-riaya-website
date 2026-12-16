import { Writable } from 'node:stream'
import pino from 'pino'
import { describe, expect, it } from 'vitest'
import { parseEnv } from '../src/config/env.js'
import { parsePreferredDate } from '../src/utils/date.js'
import { normalizeEgyptianPhone } from '../src/utils/phone.js'

describe('Utilities & environment validation', () => {
  it('normalizes Egyptian mobile numbers including Arabic digits', () => {
    expect(normalizeEgyptianPhone('01012345678')).toBe('+201012345678')
    expect(normalizeEgyptianPhone('+20 11 1222 7322')).toBe('+201112227322')
    expect(normalizeEgyptianPhone('201234567890')).toBe('+201234567890')
    expect(normalizeEgyptianPhone('٠١٥٩٨٧٦٥٤٣٢')).toBe('+201598765432')
    expect(normalizeEgyptianPhone('+٢٠١٠١٢٣٤٥٦٧٨')).toBe('+201012345678')
    expect(normalizeEgyptianPhone('01312345678')).toBeNull()
    expect(normalizeEgyptianPhone('0223456789')).toBeNull()
  })

  it('validates preferredDate against Africa/Cairo calendar day', () => {
    // 2026-12-14T22:30:00Z is already 2026-12-15T00:30:00+02:00 in Africa/Cairo
    const now = new Date('2026-12-14T22:30:00.000Z')

    expect(parsePreferredDate('2026-12-14', now)).toEqual({ ok: false, reason: 'past' })
    const todayInCairo = parsePreferredDate('2026-12-15', now)
    expect(todayInCairo.ok).toBe(true)
    if (todayInCairo.ok) {
      expect(todayInCairo.date.toISOString()).toBe('2026-12-15T00:00:00.000Z')
    }
    expect(parsePreferredDate('2026-02-30', now)).toEqual({ ok: false, reason: 'invalid' })
  })

  it('validates startup environment variables strictly', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb://localhost:27017/test',
        CLIENT_ORIGIN: 'https://lamsetriaya.example',
        JWT_SECRET: 'too-short',
      }),
    ).toThrow(/JWT_SECRET/)

    const validProd = parseEnv({
      NODE_ENV: 'production',
      MONGODB_URI: 'mongodb://localhost:27017/test',
      CLIENT_ORIGIN: 'https://lamsetriaya.example/',
      JWT_SECRET: 'a-very-secure-production-secret-key-32chars',
    })
    expect(validProd.COOKIE_SECURE).toBe(true)
    expect(validProd.CLIENT_ORIGIN).toEqual(['https://lamsetriaya.example'])
  })

  it('redacts sensitive PII and secrets in Pino logs', () => {
    const chunks: string[] = []
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(chunk.toString())
        callback()
      },
    })

    const logger = pino(
      {
        redact: {
          paths: ['password', 'token', 'name', 'phone', 'notes', '*.phone', '*.notes'],
          censor: '[REDACTED]',
        },
      },
      stream,
    )

    logger.info({
      name: 'Secret Patient',
      phone: '+201012345678',
      notes: 'Private note',
      password: 'Password123!',
      token: 'jwt-token',
    })

    const output = chunks.join('')
    expect(output).not.toContain('Secret Patient')
    expect(output).not.toContain('01012345678')
    expect(output).not.toContain('Private note')
    expect(output).not.toContain('Password123!')
    expect(output).not.toContain('jwt-token')
  })
})
