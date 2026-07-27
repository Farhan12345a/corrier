import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useStore } from './lib/store'
import Sidebar from './components/Sidebar'
import IntentionSplash from './components/IntentionSplash'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Resume from './pages/Resume'
import ResumeScanner from './pages/ResumeScanner'
import LinkedInOptimizer from './pages/LinkedInOptimizer'
import InterviewPrep from './pages/InterviewPrep'
import JobBoard from './pages/JobBoard'
import ApplicationTracker from './pages/ApplicationTracker'
import InterviewTracker from './pages/InterviewTracker'
import PersistenceHub from './pages/PersistenceHub'
import RecruiterChat from './pages/RecruiterChat'
import NetworkingHub from './pages/NetworkingHub'
import NewsHub from './pages/NewsHub'
import Account from './pages/Account'
import Documents from './pages/Documents'
import InterviewSimulator from './pages/InterviewSimulator'
import InterviewBar from './pages/InterviewBar'
import OAuthCallback from './pages/OAuthCallback'
import ResumeSamples from './pages/ResumeSamples'
import ResumeTemplateEditor from './pages/ResumeTemplateEditor'
import InterviewAnalysis from './pages/InterviewAnalysis'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useStore((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  const location = useLocation()

  // Bar runs in a separate frameless Electron window — no auth, no sidebar
  if (location.pathname === '/bar') return <InterviewBar />
  // OAuth callback — no auth check, no sidebar
  if (location.pathname === '/auth/callback') return <OAuthCallback />
  const token = useStore((s) => s.token)
  const intentionSetDate = useStore((s) => s.intentionSetDate)
  const onboardingComplete = useStore((s) => s.onboardingComplete)
  const isLoginPage = location.pathname === '/login'
  const isOnboardingPage = location.pathname === '/onboarding'

  const today = new Date().toISOString().split('T')[0]
  const needsOnboarding = !!token && !onboardingComplete && !isLoginPage && !isOnboardingPage
  const showSplash = !!token && !isLoginPage && !isOnboardingPage && !needsOnboarding && intentionSetDate !== today

  if (needsOnboarding) {
    return <Onboarding />
  }

  return (
    <div className="flex h-screen bg-slate-900 text-white overflow-hidden">
      {!isLoginPage && !isOnboardingPage && token && <Sidebar />}
      <main className="flex-1 overflow-y-auto">
        {showSplash && <IntentionSplash />}
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resume"
            element={
              <ProtectedRoute>
                <Resume />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resume/optimize"
            element={
              <ProtectedRoute>
                <ResumeScanner />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resume/samples"
            element={
              <ProtectedRoute>
                <ResumeSamples />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resume/template/:id"
            element={
              <ProtectedRoute>
                <ResumeTemplateEditor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/linkedin"
            element={
              <ProtectedRoute>
                <LinkedInOptimizer />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview"
            element={
              <ProtectedRoute>
                <InterviewPrep />
              </ProtectedRoute>
            }
          />
          <Route
            path="/simulator"
            element={
              <ProtectedRoute>
                <InterviewSimulator />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview/analysis"
            element={
              <ProtectedRoute>
                <InterviewAnalysis />
              </ProtectedRoute>
            }
          />
          <Route
            path="/jobs"
            element={
              <ProtectedRoute>
                <JobBoard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tracker"
            element={
              <ProtectedRoute>
                <ApplicationTracker />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interviews"
            element={
              <ProtectedRoute>
                <InterviewTracker />
              </ProtectedRoute>
            }
          />
          <Route
            path="/persistence"
            element={
              <ProtectedRoute>
                <PersistenceHub />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiters"
            element={
              <ProtectedRoute>
                <RecruiterChat />
              </ProtectedRoute>
            }
          />
          <Route
            path="/networking"
            element={
              <ProtectedRoute>
                <NetworkingHub />
              </ProtectedRoute>
            }
          />
          <Route
            path="/news"
            element={
              <ProtectedRoute>
                <NewsHub />
              </ProtectedRoute>
            }
          />
          <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
          <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="/documents" element={<ProtectedRoute><Documents /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
