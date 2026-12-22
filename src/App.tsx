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
      {membership.role === 'ADMIN' && <Link to="managers" className="auth-button w-fit px-4 font-medium">Managers</Link>}
    </SignedInView>
  )
}

function WeddingSession(props: WeddingRouteProps) {
  const { weddingId } = useParams()
  const { user } = props.session
  const membership = weddingId ? getWorkspaceMembership(user, weddingId) : undefined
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
  return (
    <Suspense fallback={<p role="status" className="p-6 text-sm text-ink-secondary">Loading ceremonies…</p>}>
      <CeremonyPage key={`${user._id}:${membership.weddingId}:${membership.role}:${props.mode}:${ceremonyId ?? ''}`}
        {...props} membership={membership} />
    </Suspense>
  )
}

export default function App() {
  const { session, revalidating, hydrate, signIn, signOut, refreshAfterOnboarding, refreshAfterManagerClaim } = useSession()
  const onSessionExpired = useCallback(() => { void hydrate(true) }, [hydrate])
  const managerInvite = useMatch('/join/manager/:token?')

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
        <Route path="/invite/:code" element={<LoginPage {...loginProps} invitation="guest" />} />
        <Route path="*" element={<LoginPage {...loginProps} />} />
      </Routes>
    )
  }

  const view = { session, revalidating, onSignOut: signOut }
  const landing = getSignedInPath(session.user)

  return (
    <Routes>
      <Route path="/invite/:code" element={
        <SignedInView {...view} title="Guest invitation">
          <p className="text-sm text-ink-secondary">Keep this link to return to your invitation when guest access opens.</p>
        </SignedInView>
      } />
      <Route path="/onboarding" element={needsOnboarding(session.user) ? (
        <OnboardingPage {...view} onRefreshSession={refreshAfterOnboarding} />
      ) : <Navigate to={landing} replace />} />
      <Route path="/workspace/:weddingId" element={<WeddingSession {...view} onSessionExpired={onSessionExpired} />} />
      <Route path="/workspace/:weddingId/settings" element={<WeddingSession {...view} onSessionExpired={onSessionExpired} settings />} />
      <Route path="/workspace/:weddingId/ceremonies" element={<CeremonyRoute {...view} mode="list" onSessionExpired={onSessionExpired} />} />
      <Route path="/workspace/:weddingId/ceremonies/new" element={<CeremonyRoute {...view} mode="add" onSessionExpired={onSessionExpired} />} />
      <Route path="/workspace/:weddingId/ceremonies/:ceremonyId/edit" element={<CeremonyRoute {...view} mode="edit" onSessionExpired={onSessionExpired} />} />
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
