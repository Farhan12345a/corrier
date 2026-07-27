import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, register } from '../lib/api'
import { useStore } from '../lib/store'

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" fill="none">
    <path d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.332 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" fill="#FFC107"/>
    <path d="M6.306 14.691l6.571 4.819C14.655 16.108 19.000 13 24 13c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" fill="#FF3D00"/>
    <path d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.314 0-9.822-3.415-11.425-8.138l-6.522 5.025C9.505 39.556 16.227 44 24 44z" fill="#4CAF50"/>
    <path d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" fill="#1976D2"/>
  </svg>
)

const LinkedInIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="#0A66C2">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
  </svg>
)

export default function Login() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { setUser } = useStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      let data: { user: { id: string; email: string; full_name: string }; access_token: string }
      if (mode === 'login') {
        data = await login(email, password)
      } else {
        data = await register(email, password, name)
      }
      setUser(data.user, data.access_token)
      navigate('/')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid credentials. Please try again.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const switchMode = () => {
    setMode(mode === 'login' ? 'register' : 'login')
    setError('')
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex flex-1">
        {/* Left branding panel */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-900 via-slate-900 to-violet-900 flex-col justify-center items-center p-12">
          <div className="max-w-md text-center">
            <div className="text-6xl mb-6">🚀</div>
            <h1 className="text-4xl font-bold text-white mb-3">CareerForge</h1>
            <p className="text-xl text-indigo-200 mb-10">Have Any Job You Want</p>
            <div className="space-y-3 text-left">
              {[
                'AI-powered resume scanning',
                'Real-time interview co-pilot',
                'Company intelligence & insights',
                'Full application tracking',
                'Recruiter outreach tools',
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center flex-shrink-0">
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                  <span className="text-slate-300 text-sm">{item}</span>
                </div>
              ))}
            </div>
            <p className="mt-12 text-slate-400 text-xs italic">
              "Whatever the mind can conceive and believe, it can achieve."
              <br />— Napoleon Hill
            </p>
          </div>
        </div>

        {/* Right form panel */}
        <div className="flex-1 flex flex-col bg-white">
          <div className="flex-1 flex items-center justify-center px-8 py-12">
            <div className="w-full max-w-sm">

              {/* Mobile logo */}
              <div className="lg:hidden text-center mb-8">
                <div className="text-4xl mb-2">🚀</div>
                <h1 className="text-2xl font-bold text-slate-900">CareerForge</h1>
              </div>

              <h2 className="text-2xl font-bold text-slate-900 mb-1">
                {mode === 'login' ? 'Welcome back' : 'Create account'}
              </h2>
              <p className="text-slate-500 text-sm mb-7">
                {mode === 'login' ? 'Log in to your account.' : 'Sign up to get started.'}
              </p>

              {error && (
                <div className="mb-5 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                      <span className="text-red-500 mr-0.5">*</span>Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Jane Smith"
                      className="w-full bg-blue-50 border border-blue-100 rounded-md px-3.5 py-2.5 text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                    <span className="text-red-500 mr-0.5">*</span>Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="w-full bg-blue-50 border border-blue-100 rounded-md px-3.5 py-2.5 text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                    <span className="text-red-500 mr-0.5">*</span>Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••••••"
                      className="w-full bg-blue-50 border border-blue-100 rounded-md px-3.5 py-2.5 pr-10 text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                          <line x1="1" y1="1" x2="23" y2="23"/>
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                          <circle cx="12" cy="12" r="3"/>
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-900 hover:bg-indigo-800 disabled:opacity-50 text-white font-bold py-2.5 rounded-md text-sm tracking-wider uppercase transition-colors mt-2"
                >
                  {loading ? 'Please wait…' : mode === 'login' ? 'Log In' : 'Create Account'}
                </button>
              </form>

              {mode === 'login' && (
                <div className="flex justify-center gap-4 mt-3 text-xs text-indigo-700 font-semibold">
                  <button className="hover:underline">Forgot username</button>
                  <span className="text-slate-300">|</span>
                  <button className="hover:underline">Forgot password</button>
                </div>
              )}

              {/* OR divider */}
              <div className="flex items-center gap-3 my-5">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-slate-400 text-xs font-medium">OR</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              {/* OAuth buttons */}
              <div className="space-y-3">
                <button
                  onClick={() => { window.location.href = 'http://localhost:8000/auth/google' }}
                  className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold py-2.5 rounded-md text-sm uppercase tracking-wider transition-colors"
                >
                  <GoogleIcon />
                  Continue with Google
                </button>
                <button
                  onClick={() => { window.location.href = 'http://localhost:8000/auth/linkedin' }}
                  className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold py-2.5 rounded-md text-sm uppercase tracking-wider transition-colors"
                >
                  <LinkedInIcon />
                  Continue with LinkedIn
                </button>
              </div>

              <p className="mt-6 text-center text-sm text-slate-500">
                {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
                <button onClick={switchMode} className="text-indigo-700 hover:text-indigo-600 font-semibold">
                  {mode === 'login' ? 'Sign up' : 'Sign in'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-white border-t border-slate-100 py-3 px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span className="text-slate-400 text-xs">
          Copyright © {new Date().getFullYear()} CareerForge. All rights reserved.
        </span>
        <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
          <button className="hover:text-slate-700 transition-colors">Privacy Notice</button>
          <span className="text-slate-300">|</span>
          <button className="hover:text-slate-700 transition-colors">Terms of Use</button>
          <span className="text-slate-300">|</span>
          <button className="hover:text-slate-700 transition-colors">Cookie Policy</button>
        </div>
      </div>
    </div>
  )
}
