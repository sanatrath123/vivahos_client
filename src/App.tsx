import { Link, Navigate, Route, Routes, useParams } from 'react-router'
import type { ComponentProps } from 'react'
import { getSignedInPath, getWorkspaceMembership, needsOnboarding } from './features/auth/authRouting'
import { LoginPage } from './features/auth/LoginPage'
import { SignedInView } from './features/auth/SignedInView'
import { useSession } from './features/auth/useSession'

type SessionViewProps = Pick<ComponentProps<typeof SignedInView>, 'session' | 'revalidating' | 'onSignOut'>

function WeddingSession(props: SessionViewProps) {
  const { weddingId } = useParams()
  const { user } = props.session
  const membership = weddingId && getWorkspaceMembership(user, weddingId)
  if (membership) return <SignedInView {...props} title={membership.weddingTitle} />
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

export default function App() {
  const { session, revalidating, hydrate, signIn, signOut } = useSession()

  if (session.status !== 'authenticated') {
    const loginProps = { session, onSignIn: signIn, onRetry: () => { void hydrate() } }
    return (
      <Routes>
        <Route path="/invite/:code" element={<LoginPage {...loginProps} invitation="guest" />} />
        <Route path="/join/manager/:token" element={<LoginPage {...loginProps} invitation="manager" />} />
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
      <Route path="/join/manager/:token" element={
        <SignedInView {...view} title="Manager invitation">
          <p className="text-sm text-ink-secondary">Keep this link to return to your invitation when manager access opens.</p>
        </SignedInView>
      } />
      <Route path="/onboarding" element={needsOnboarding(session.user) ? (
        <SignedInView {...view} title="Set up your wedding workspace">
          <p className="text-sm text-ink-secondary">Wedding setup will be available here.</p>
        </SignedInView>
      ) : <Navigate to={landing} replace />} />
      <Route path="/workspace/:weddingId" element={<WeddingSession {...view} />} />
      <Route path="/workspace" element={
        <SignedInView {...view} title="Your account">
          <p className="text-sm text-ink-secondary">Open the invitation link from your host to access a wedding.</p>
        </SignedInView>
      } />
      <Route path="*" element={<Navigate to={landing} replace />} />
    </Routes>
  )
}
