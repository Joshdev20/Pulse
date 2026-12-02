import { useCallback, useState } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AppShell } from './components/Layout'
import { CallOverlay } from './components/CallOverlay'
import { Composer } from './components/Composer'
import { InstallPrompt } from './components/InstallPrompt'
import { NotificationCenter } from './components/NotificationCenter'
import { Modal } from './components/UI'
import { PulseLogo } from './components/PulseLogo'
import { useAuth } from './context/AuthContext'
import { RealtimeProvider } from './context/RealtimeContext'
import { CallProvider } from './lib/calls'
import { HomePage } from './pages/HomePage'
import { ExplorePage } from './pages/ExplorePage'
import { AdminPage } from './pages/AdminPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { PostDetailPage } from './pages/PostDetailPage'
import { ProfilePage } from './pages/ProfilePage'
import { SearchPage } from './pages/SearchPage'
import { SettingsPage } from './pages/SettingsPage'
import { MessagesPage } from './pages/MessagesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { DYNAMIC_TITLE_ROUTES, titleRouteKey, usePageTitle } from './lib/usePageTitle'
import { useScrollRestoration } from './lib/useScrollRestoration'

/** Routes with room for the right-hand rail on wide screens. */
const RAIL_ROUTES = ['/', '/explore', '/search', '/notifications']

/** The first-load screen: the mark animating while the session is checked. */
function BrandLoader() {
  return (
    <div className="loader-screen" role="status" aria-label="Loading Pulse">
      <PulseLogo size={84} animated />
      <p className="loader-word">Loading Pulse…</p>
    </div>
  )
}

/**
 * Gate the whole application behind a session.
 *
 * The feed is no longer public: an unauthenticated visitor is redirected to
 * sign in and returned to the page they asked for afterwards.
 *
 * A profile is readable without a session, so the shell it renders is shared
 * with the signed-in tree rather than declared a second time. Two separate
 * `<Layout>` elements meant moving between a profile and the feed unmounted the
 * whole shell — its realtime socket, its notification centre and every cached
 * page — and rebuilt them, which is what made navigation feel slow.
 */
function Shell() {
  const { loading } = useAuth()
  // The shell is not mounted until the session is settled. Mounting it first
  // painted the sidebar and the feed behind the boot loader (the reader could
  // see their timeline while the screen still said "Loading Pulse…"), and it
  // started the unread counts, the trending rail and the realtime socket before
  // `/auth/me` had even answered, so every one of those competed with the one
  // request that actually gates the first paint.
  if (loading) return <BrandLoader />
  return (
    <RealtimeProvider>
      <CallProvider>
        <Layout />
        {/* Inside the call provider and outside the routed pages, so a call
            keeps its state while the reader moves around the app. */}
        <CallOverlay />
      </CallProvider>
    </RealtimeProvider>
  )
}

function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <BrandLoader />
  if (!user) {
    return (
      <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />
    )
  }
  return <Outlet />
}

/** Signed-in users have no reason to see the login or register screens. */
function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  // `?add=1` is the account switcher asking to sign in as somebody else. The
  // current session must stay put while that happens, so the redirect that
  // would normally bounce a signed-in visitor away is skipped here.
  const adding = new URLSearchParams(location.search).get('add') === '1'
  if (loading) return <BrandLoader />
  if (user && !adding) return <Navigate to="/" replace />
  return <>{children}</>
}

function Layout() {
  const [composeOpen, setComposeOpen] = useState(false)
  const { pathname } = useLocation()

  // A page that sets its own title (the profile) opts the shell out, so the
  // shell's generic label cannot land after the child's and overwrite it.
  usePageTitle(pathname, undefined, !DYNAMIC_TITLE_ROUTES.has(titleRouteKey(pathname)))
  // Restores the scroll position when the reader comes back to a page, so a
  // post opened from halfway down the feed returns to that spot.
  useScrollRestoration()

  const openComposer = useCallback(() => setComposeOpen(true), [])

  return (
    <>
      <AppShell withRail={RAIL_ROUTES.includes(pathname)} onCompose={openComposer}>
        <Outlet />
      </AppShell>
      {/* Rendered inside the authenticated shell so popups and the chime only
          run while a session is active, even when the tab is in the background. */}
      <NotificationCenter />
      {composeOpen && (
        <Modal title="New post" onClose={() => setComposeOpen(false)}>
          <Composer autoFocus onPosted={() => setComposeOpen(false)} />
        </Modal>
      )}
    </>
  )
}

function ComposerPage() {
  const navigate = useNavigate()
  return (
    <Modal title="New post" onClose={() => navigate(-1)}>
      <Composer autoFocus onPosted={() => navigate('/')} />
    </Modal>
  )
}

export function App() {
  // AuthProvider lives in main.tsx, above the router. Mounting it here too
  // would run a second, unused session check and double every auth request.
  const { pathname } = useLocation()
  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            <RedirectIfAuthed>
              <LoginPage />
            </RedirectIfAuthed>
          }
        />
        <Route
          path="/register"
          element={
            <RedirectIfAuthed>
              <RegisterPage />
            </RedirectIfAuthed>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <RedirectIfAuthed>
              <ForgotPasswordPage />
            </RedirectIfAuthed>
          }
        />
        {/* Not wrapped in RedirectIfAuthed: the reset itself signs the user in,
            and a signed-in visitor may still be following an emailed link. */}
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Public: a profile and its posts answer without a session, so a shared
            link works for a visitor and a crawler reads the same page a person
            sees. Deliberately outside RequireAuth for that reason, and not
            server-rendered differently for bots — serving a crawler more than a
            human is cloaking. */}
        <Route element={<Shell />}>
          <Route path="/u/:username" element={<ProfilePage />} />

          {/* Everything below requires a session, nested inside the same shell so
              moving between a profile and these pages keeps it mounted. */}
          <Route element={<RequireAuth />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/p/:postId" element={<PostDetailPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/messages/:conversationId" element={<MessagesPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/compose" element={<ComposerPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
      {/* Outside the routes on purpose: the reader most worth offering an app to
          is the one who has not signed in yet, and the sign-in screen is the
          first page a browser visitor sees. The feed carries its own row instead
          of the floating card, so the two never stack. */}
      {pathname !== '/' && <InstallPrompt />}
    </>
  )
}
