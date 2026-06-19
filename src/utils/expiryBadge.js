export function getExpiryBadge(expiresAt, createdAt, resolved) {
  if (resolved) return null
  const expiryMs = expiresAt
    ? new Date(expiresAt).getTime()
    : new Date(createdAt).getTime() + 30 * 24 * 60 * 60 * 1000
  const daysLeft = Math.ceil((expiryMs - Date.now()) / (1000 * 60 * 60 * 24))
  if (daysLeft <= 0) return { label: '만료됨', cls: 'badge-expired' }
  if (daysLeft <= 7) return { label: `D-${daysLeft}`, cls: 'badge-expiring' }
  return null
}
