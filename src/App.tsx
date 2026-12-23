import { Link, Navigate, Route, Routes, useMatch, useParams } from 'react-router'
import { lazy, Suspense, useCallback, type ComponentProps } from 'react'
import { getSignedInPath, getWorkspaceMembership, needsOnboarding } from './features/auth/authRouting'
import { LoginPage } from './features/auth/LoginPage'
import { SignedInView } from './features/auth/SignedInView'
import { useSession } from './features/auth/useSession'
import { OnboardingPage } from './features/onboarding/OnboardingPage'
import { useWedding } from './features/weddingSettings/useWedding'
import { WeddingReadStatus } from './features/weddingSettings/WeddingReadStatus'
import type { Membership } from './features/auth/authContract'
import { displayWeddingDate } from './utils/weddingFields'

type SessionViewProps = Pick<ComponentProps<typeof SignedInView>, 'session' | 'revalidating' | 'onSignOut'>

type WeddingRouteProps = SessionViewProps & { onSessionExpired: () => void; settings?: boolean }
const WeddingSettingsPage = lazy(() => import('./features/weddingSettings/WeddingSettingsPage'))
const ManagerInvitePage = lazy(() => import('./features/managerInvite/ManagerInvitePage'))
const ManagerTeamPage = lazy(() => import('./features/managerTeam/ManagerTeamPage'))
const CeremonyPage = lazy(() => import('./features/ceremonies/CeremonyPage'))
const BudgetPage = lazy(() => import('./features/budget/BudgetPage'))
const GuestListPage = lazy(() => import('./features/guests/GuestListPage'))
const GuestInvitePage = lazy(() => import('./features/guests/GuestInvitePage'))
const GuestPortalPage = lazy(() => import('./features/guests/GuestPortalPage'))

function WeddingOverview({ membership, ...props }: WeddingRouteProps & { membership: Membership }) {
  const { state, retry } = useWedding(membership.weddingId, membership.role, props.onSessionExpired)
  return (
    <SignedInView {...props} title={state.status === 'ready' ? state.wedding.title : 'Wedding workspace'}>
      {state.status === 'ready' ? (
        <>
          <p className="text-sm text-ink-secondary">{state.wedding.brideName} and {state.wedding.groomName}</p>
          <p className="text-sm text-ink-secondary">{displayWeddingDate(state.wedding.primaryDate)} · IST</p>
          {state.wedding.myRole === 'ADMIN' && (
            <Link to="settings" className="auth-button w-fit px-4 font-medium">Wedding settings</Link>
          )}
        </>
      ) : state.status === 'error' ? <WeddingReadStatus error={state.message} onRetry={state.retryable ? retry : undefined} />
        : <WeddingReadStatus />}
      <Link to="ceremonies" className="auth-button w-fit px-4 font-medium">Ceremonies</Link>
      <Link to="guests" className="auth-button w-fit px-4 font-medium">Guest List</Link>
      {membership.role === 'ADMIN' && <Link to="budget" className="auth-button w-fit px-4 font-medium">Budget &amp; Vendors</Link>}
      {membership.role === 'ADMIN' && <Link to="managers" className="auth-button w-fit px-4 font-medium">Managers</Link>}
    </SignedInView>
  )
}

function WeddingSession(props: WeddingRouteProps) {
  const { weddingId } = useParams()
  const { user } = props.session
  const membership = weddingId ? getWorkspaceMembership(user, weddingId) : undefined
  if (membership?.role === 'GUEST' && !props.settings) {
    return (
      <Suspense fallback={<p role="status" className="p-6 text-sm">Loading your wedding invitation…</p>}>
        <GuestPortalPage key={`${user._id}:${membership.weddingId}`} {...props} membership={membership} />
      </Suspense>
    )
  }
  if (membership && !props.settings) {
    return <WeddingOverview key={`${user._id}:${membership.weddingId}:${membership.role}`} {...props} membership={membership} />
  }
  if (membership?.role === 'ADMIN') {
    return (
      <Suspense fallback={<p role="status" className="p-6 text-sm text-ink-secondary">Loading wedding settings…</p>}>
        <WeddingSettingsPage key={`${user._id}:${membership.weddingId}`} {...props} weddingId={membership.weddingId} />
      </Suspense>
    )
  }
  if (membership && props.settings) {
    return (
      <SignedInView {...props} title="Wedding settings are restricted">
        <p className="text-sm text-ink-secondary">Only the wedding Admin can edit these settings.</p>
        <Link to={`/workspace/${encodeURIComponent(membership.weddingId)}`} replace className="auth-button font-medium">Back to wedding workspace</Link>
      </SignedInView>
    )
  }
  if (weddingId && weddingId === user.ownedWeddingId && needsOnboarding(user)) {
    return <Navigate to="/onboarding" replace />
  }

  return (
    <SignedInView {...props} title="Workspace access unavailable">
      <p className="text-sm text-ink-secondary">Your account doesn’t have access to this wedding workspace.</p>
      <Link to="/" replace className="auth-button font-medium">Return to your account</Link>
    </SignedInView>
  )
}

function ManagerTeamRoute(props: SessionViewProps & { onSessionExpired: () => void }) {
  const { weddingId } = useParams()
  const { user } = props.session
  const membership = weddingId ? getWorkspaceMembership(user, weddingId) : undefined
  if (membership?.role !== 'ADMIN') {
    return (
      <SignedInView {...props} title="Manager settings are restricted">
        <p className="text-sm text-ink-secondary">Only the wedding Admin can manage the team.</p>
        <Link to="/" replace className="auth-button w-fit font-medium">Return to your account</Link>
      </SignedInView>
    )
  }
  return (
    <Suspense fallback={<p role="status" className="p-6 text-sm text-ink-secondary">Loading Manager team…</p>}>
      <ManagerTeamPage key={`${user._id}:${membership.weddingId}`} {...props} weddingId={membership.weddingId} />
    </Suspense>
  )
}

function CeremonyRoute(props: SessionViewProps & { mode: 'list' | 'add' | 'edit'; onSessionExpired: () => void }) {
  const { weddingId, ceremonyId } = useParams()
  const { user } = props.session
  const membership = weddingId ? getWorkspaceMembership(user, weddingId) : undefined
  if (!membership) {
    return (
      <SignedInView {...props} title="Workspace access unavailable">
        <p className="text-sm text-ink-secondary">Your account does not have access to this wedding.</p>
        <Link to="/" replace className="auth-button w-fit font-medium">Return to your account</Link>
      </SignedInView>
    )
  }
  if (membership.role === 'GUEST') return <Navigate to={`/workspace/${encodeURIComponent(membership.weddingId)}`} replace />
  return (
    <Suspense fallback={<p role="status" className="p-6 text-sm text-ink-secondary">Loading ceremonies…</p>}>
      <CeremonyPage key={`${user._id}:${membership.weddingId}:${membership.role}:${props.mode}:${ceremonyId ?? ''}`}
        {...props} membership={membership} />
    </Suspense>
  )
}

function PlanningRoute(props: SessionViewProps & { page: 'budget' | 'guests'; onSessionExpired: () => void }) {
  const { weddingId } = useParams()
  const { user } = props.session
  const membership = weddingId ? getWorkspaceMembership(user, weddingId) : undefined
  const budget = props.page === 'budget'
  if (!membership || membership.role === 'GUEST' || (budget && membership.role !== 'ADMIN')) {
    return (
      <SignedInView {...props} title={budget ? 'Budget access restricted' : 'Guest list access restricted'}>
        <p className="text-sm text-ink-secondary">{budget ? 'The wedding budget is available to the host Admin.' : 'The guest list is available to the host Admin and Managers.'}</p>
        <Link to={membership ? `/workspace/${encodeURIComponent(membership.weddingId)}` : '/'} replace className="auth-button w-fit px-4">Return to workspace</Link>
      </SignedInView>
    )
  }
  const Page = budget ? BudgetPage : GuestListPage
  return (
    <Suspense fallback={<p role="status" className="p-6 text-sm">Loading workspace…</p>}>
      <Page key={`${user._id}:${membership.weddingId}:${membership.role}`} {...props} membership={membership} />
    </Suspense>
  )
}

export default function App() {
  const { session, revalidating, hydrate, signIn, signOut, refreshAfterOnboarding, refreshAfterManagerClaim, refreshAfterGuestClaim } = useSession()
  const onSessionExpired = useCallback(() => { void hydrate(true) }, [hydrate])
  const managerInvite = useMatch('/join/manager/:token?')
  const guestInvite = useMatch('/invite/:code?')

  if (guestInvite) {
    const code = guestInvite.params.code ?? ''
    return (
      <Suspense fallback={<p role="status" className="p-6 text-sm">Loading invitation…</p>}>
        <GuestInvitePage key={code} code={code} session={session} revalidating={revalidating} onSignIn={signIn} onSignOut={signOut}
          onRetry={() => { void hydrate() }} onRefresh={refreshAfterGuestClaim} />
      </Suspense>
    )
  }

  if (managerInvite) {
    const token = managerInvite.params.token ?? ''
    return (
      <Suspense fallback={<p role="status" className="p-6 text-sm text-ink-secondary">Loading invitation…</p>}>
        <ManagerInvitePage key={token} token={token} session={session} revalidating={revalidating}
          onSignIn={signIn} onSignOut={signOut} onRetrySession={() => { void hydrate() }} onRefreshSession={refreshAfterManagerClaim} />
      </Suspense>
    )
  }

  if (session.status !== 'authenticated') {
    const loginProps = { session, onSignIn: signIn, onRetry: () => { void hydrate() } }
    return (
      <Routes>
        <Route path="*" element={<LoginPage {...loginProps} />} />
      </Routes>
    )
  }

  const view = { session, revalidating, onSignOut: signOut }
  const landing = getSignedInPath(session.user)

  return (
    <Routes>
      <Route path="/onboarding" element={needsOnboarding(session.user) ? (
        <OnboardingPage {...view} onRefreshSession={refreshAfterOnboarding} />
      ) : <Navigate to={landing} replace />} />
      <Route path="/workspace/:weddingId" element={<WeddingSession {...view} onSessionExpired={onSessionExpired} />} />
      <Route path="/workspace/:weddingId/settings" element={<WeddingSession {...view} onSessionExpired={onSessionExpired} settings />} />
      <Route path="/workspace/:weddingId/ceremonies" element={<CeremonyRoute {...view} mode="list" onSessionExpired={onSessionExpired} />} />
      <Route path="/workspace/:weddingId/ceremonies/new" element={<CeremonyRoute {...view} mode="add" onSessionExpired={onSessionExpired} />} />
      <Route path="/workspace/:weddingId/ceremonies/:ceremonyId/edit" element={<CeremonyRoute {...view} mode="edit" onSessionExpired={onSessionExpired} />} />
      <Route path="/workspace/:weddingId/budget" element={<PlanningRoute {...view} page="budget" onSessionExpired={onSessionExpired} />} />
      <Route path="/workspace/:weddingId/guests" element={<PlanningRoute {...view} page="guests" onSessionExpired={onSessionExpired} />} />
      <Route path="/workspace/:weddingId/managers" element={<ManagerTeamRoute {...view} onSessionExpired={onSessionExpired} />} />
      <Route path="/workspace" element={
        <SignedInView {...view} title="Your account">
          <p className="text-sm text-ink-secondary">Open the invitation link from your host to access a wedding.</p>
        </SignedInView>
      } />
      <Route path="*" element={<Navigate to={landing} replace />} />
    </Routes>
  )
}
