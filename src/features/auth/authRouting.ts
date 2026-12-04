import type { AuthUser, Membership } from './authContract'

function canOpenWorkspace(user: AuthUser, membership: Membership) {
  if (membership.role === 'ADMIN') {
    return user.ownedWeddingId === membership.weddingId && user.isAdminOnboarded
  }
  return membership.role === 'MANAGER' || membership.isPhoneVerified
}

export function getWorkspaceMembership(user: AuthUser, weddingId: string) {
  return user.memberships.find((membership) => (
    membership.weddingId === weddingId && canOpenWorkspace(user, membership)
  ))
}

export function needsOnboarding(user: AuthUser) {
  return !user.isAdminOnboarded && (user.ownedWeddingId !== null || user.memberships.length === 0)
}

export function getSignedInPath(user: AuthUser) {
  const available = user.memberships.filter((membership) => canOpenWorkspace(user, membership))
  const preferred = available.find(({ weddingId }) => weddingId === user.defaultWeddingId)
    ?? available.find(({ weddingId }) => weddingId === user.ownedWeddingId)
    ?? available[0]

  if (preferred) return `/workspace/${encodeURIComponent(preferred.weddingId)}`
  return needsOnboarding(user) ? '/onboarding' : '/workspace'
}
