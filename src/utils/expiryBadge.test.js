import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getExpiryBadge } from './expiryBadge'

describe('getExpiryBadge', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('resolved 항목은 null 반환', () => {
    vi.setSystemTime(new Date('2024-01-15'))
    expect(getExpiryBadge(null, '2024-01-01', true)).toBeNull()
  })

  it('만료일이 지난 항목은 badge-expired 반환', () => {
    vi.setSystemTime(new Date('2024-02-01'))
    const expiresAt = new Date('2024-01-31').toISOString()
    expect(getExpiryBadge(expiresAt, null, false)).toEqual({ label: '만료됨', cls: 'badge-expired' })
  })

  it('만료 7일 이내 항목은 D-N badge 반환', () => {
    vi.setSystemTime(new Date('2024-01-28'))
    const expiresAt = new Date('2024-01-31').toISOString()
    expect(getExpiryBadge(expiresAt, null, false)).toEqual({ label: 'D-3', cls: 'badge-expiring' })
  })

  it('만료 8일 이상 남은 항목은 null 반환', () => {
    vi.setSystemTime(new Date('2024-01-01'))
    const expiresAt = new Date('2024-01-20').toISOString()
    expect(getExpiryBadge(expiresAt, null, false)).toBeNull()
  })

  it('expiresAt 없으면 createdAt + 30일 기준으로 계산', () => {
    vi.setSystemTime(new Date('2024-01-28'))
    const createdAt = new Date('2024-01-01').toISOString()
    expect(getExpiryBadge(null, createdAt, false)).toEqual({ label: 'D-3', cls: 'badge-expiring' })
  })

  it('만료 당일은 badge-expired 반환', () => {
    vi.setSystemTime(new Date('2024-01-15T12:00:00'))
    const expiresAt = new Date('2024-01-15T00:00:00').toISOString()
    expect(getExpiryBadge(expiresAt, null, false)).toEqual({ label: '만료됨', cls: 'badge-expired' })
  })
})
