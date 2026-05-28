import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useStore } from './lib/store'
import Sidebar from './components/Sidebar'
import IntentionSplash from './components/IntentionSplash'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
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

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useStore((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  const location = useLocation()
  const token = useStore((s) => s.token)
  const intentionSetDate = useStore((s) => s.intentionSetDate)
  const isLoginPage = location.pathname === '/login'

  const today = new Date().toISOString().split('T')[0]
  const showSplash = !!token && !isLoginPage && intentionSetDate !== today

  return (
    <div className="flex h-screen bg-slate-900 text-white overflow-hidden">
      {!isLoginPage && token && <Sidebar />}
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
                <ResumeScanner />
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
