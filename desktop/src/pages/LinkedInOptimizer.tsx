import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { analyzeLinkedIn, getLinkedInAuthUrl, getLinkedInProfile, disconnectLinkedIn } from '../lib/api'

interface Fix {
  priority: 'high' | 'medium' | 'low'
  text: string
}

interface AnalysisResult {
  overall_score: number
  section_scores: { headline: number; about: number; experience: number; skills: number }
  priority_fixes: Fix[]
  headline_suggestion: string
  about_suggestion: string
}

function ScoreBar({ score, label }: { score: number; label: string }) {
  const color = score > 75 ? 'bg-green-500' : score > 50 ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-slate-300">{label}</span>
        <span className="text-slate-400">{score}/100</span>
      </div>
      <div className="w-full bg-slate-700 rounded-full h-2">
        <div className={`${color} h-2 rounded-full transition-all duration-500`} style={{ width: `${score}%` }} />
      </div>
    </div>
  )
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  )
}

function ConnectBanner({
  onConnect,
  connecting,
}: {
  onConnect: () => void
  connecting: boolean
}) {
  return (
    <div className="bg-gradient-to-r from-[#0077b5]/20 to-slate-800 border border-[#0077b5]/40 rounded-2xl p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-[#0077b5] rounded-xl flex items-center justify-center text-white flex-shrink-0">
            <LinkedInIcon />
          </div>
          <div>
            <h3 className="text-white font-semibold text-base">Connect your LinkedIn</h3>
            <p className="text-slate-400 text-sm mt-1 max-w-md">
              Sign in with LinkedIn to pull your profile data directly into CareerForge. Your name, photo, and email will be retrieved automatically.
            </p>
            <div className="flex flex-wrap gap-3 mt-3 text-xs text-slate-500">
              <span className="flex items-center gap-1"><span className="text-green-400">✓</span> Profile name &amp; photo</span>
              <span className="flex items-center gap-1"><span className="text-green-400">✓</span> Email address</span>
              <span className="flex items-center gap-1"><span className="text-green-400">✓</span> Read-only access</span>
              <span className="flex items-center gap-1"><span className="text-green-400">✓</span> Disconnect anytime</span>
            </div>
          </div>
        </div>
        <button
          onClick={onConnect}
          disabled={connecting}
          className="flex items-center gap-2 bg-[#0077b5] hover:bg-[#006097] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors flex-shrink-0"
        >
          {connecting ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Redirecting…
            </>
          ) : (
            <>
              <LinkedInIcon />
              Sign in with LinkedIn
            </>
          )}
        </button>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-700/50">
        <p className="text-xs text-slate-600">
          <span className="text-slate-500 font-medium">Don't have credentials set up?</span>{' '}
          Create a LinkedIn app at{' '}
          <a href="https://developer.linkedin.com" target="_blank" rel="noreferrer" className="text-[#0077b5] hover:underline">
            developer.linkedin.com
          </a>
          , add your Client ID &amp; Secret to <code className="bg-slate-700 px-1 rounded text-slate-400">backend/.env</code>, and set the redirect URI to{' '}
          <code className="bg-slate-700 px-1 rounded text-slate-400">http://localhost:8000/linkedin/callback</code>.
        </p>
      </div>
    </div>
  )
}

function ProfileCard({
  profile,
  connectedAt,
  onDisconnect,
  disconnecting,
}: {
  profile: NonNullable<ReturnType<typeof getLinkedInProfile> extends Promise<infer T> ? T : never>['profile']
  connectedAt: string
  onDisconnect: () => void
  disconnecting: boolean
}) {
  const initials = profile?.name
    ? profile.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  const connectedDate = connectedAt
    ? new Date(connectedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : ''

  return (
    <div className="bg-gradient-to-r from-[#0077b5]/20 to-slate-800 border border-[#0077b5]/40 rounded-2xl p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Avatar */}
          {profile?.picture ? (
            <img
              src={profile.picture}
              alt={profile.name}
              className="w-14 h-14 rounded-full object-cover border-2 border-[#0077b5]/50"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#0077b5] flex items-center justify-center text-white font-bold text-lg">
              {initials}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-white font-semibold text-base">{profile?.name}</p>
              <span className="flex items-center gap-1 text-xs text-[#0077b5] bg-[#0077b5]/10 border border-[#0077b5]/30 px-2 py-0.5 rounded-full">
                <LinkedInIcon />
                Connected
              </span>
            </div>
            {profile?.email && (
              <p className="text-slate-400 text-sm mt-0.5">{profile.email}</p>
            )}
            {connectedDate && (
              <p className="text-slate-600 text-xs mt-1">Connected {connectedDate}</p>
            )}
          </div>
        </div>
        <button
          onClick={onDisconnect}
          disabled={disconnecting}
          className="text-sm text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-700/50 px-3 py-1.5 rounded-lg transition-colors flex-shrink-0"
        >
          {disconnecting ? 'Disconnecting…' : 'Disconnect'}
        </button>
      </div>
    </div>
  )
}

export default function LinkedInOptimizer() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()

  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const { data: linkedInData, refetch: refetchProfile } = useQuery({
    queryKey: ['linkedin-profile'],
    queryFn: getLinkedInProfile,
    retry: false,
  })

  // Handle redirect back from LinkedIn OAuth
  useEffect(() => {
    const connected = searchParams.get('li_connected')
    const liError = searchParams.get('li_error')

    if (connected === 'true') {
      setSearchParams({}, { replace: true })
      refetchProfile()
      showToast('success', 'LinkedIn connected successfully!')
    } else if (liError) {
      setSearchParams({}, { replace: true })
      const messages: Record<string, string> = {
        invalid_state: 'Authentication session expired. Please try again.',
        state_expired: 'Authentication timed out. Please try again.',
        token_exchange_failed: 'Failed to connect LinkedIn. Please try again.',
        access_denied: 'LinkedIn access was denied.',
      }
      showToast('error', messages[liError] ?? `LinkedIn error: ${liError}`)
    }
  }, [searchParams])

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4000)
  }

  const handleConnect = async () => {
    setConnecting(true)
    try {
      const { url } = await getLinkedInAuthUrl()
      window.location.href = url
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message :
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? 'Failed to initiate LinkedIn connection.'
      showToast('error', msg)
      setConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    setDisconnecting(true)
    try {
      await disconnectLinkedIn()
      queryClient.setQueryData(['linkedin-profile'], { connected: false })
      showToast('success', 'LinkedIn disconnected.')
    } catch {
      showToast('error', 'Failed to disconnect.')
    } finally {
      setDisconnecting(false)
    }
  }

  const handleAnalyze = async () => {
    if (!text.trim()) return
    setLoading(true)
    setError('')
    try {
      const data = await analyzeLinkedIn(text)
      setResult(data)
    } catch {
      setError('Analysis failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const isConnected = linkedInData?.connected
  const profile = linkedInData?.profile

  return (
    <div className="p-6 space-y-6 max-w-4xl">

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-xl text-sm font-medium flex items-center gap-2 transition-all ${
          toast.type === 'success'
            ? 'bg-green-900 border border-green-700 text-green-200'
            : 'bg-red-900 border border-red-700 text-red-200'
        }`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-white">LinkedIn Optimizer</h1>
        <p className="text-slate-400 mt-1 text-sm">Connect your account and analyze your profile</p>
      </div>

      {/* Connection panel */}
      {isConnected && profile ? (
        <ProfileCard
          profile={profile}
          connectedAt={linkedInData.connected_at ?? ''}
          onDisconnect={handleDisconnect}
          disconnecting={disconnecting}
        />
      ) : (
        <ConnectBanner onConnect={handleConnect} connecting={connecting} />
      )}

      {/* Analysis input */}
      <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <label className="text-sm font-medium text-slate-300">Paste your LinkedIn profile text</label>
          {isConnected && profile && (
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <img src={profile.picture} className="w-4 h-4 rounded-full" alt="" />
              Analyzing for {profile.given_name}
            </span>
          )}
        </div>
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          className="w-full bg-slate-900 border border-slate-600 rounded-xl p-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none text-sm leading-relaxed"
          rows={12}
          placeholder={`Copy and paste your LinkedIn profile content here:\n\n• Your headline\n• About / Summary section\n• Work experience entries\n• Skills list\n\nThe more you paste, the more detailed the analysis.`}
        />
        <div className="flex items-center gap-3 mt-3">
          <button
            onClick={handleAnalyze}
            disabled={loading || !text.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-xl transition-colors text-sm flex items-center gap-2"
          >
            {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {loading ? 'Analyzing…' : 'Analyze Profile'}
          </button>
          {result && (
            <button
              onClick={() => setResult(null)}
              className="text-sm text-slate-500 hover:text-slate-300 transition-colors"
            >
              Clear results
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700/50 text-red-300 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-5">
          {/* Score header */}
          <div className="bg-gradient-to-br from-indigo-900/40 to-slate-800 border border-slate-700 rounded-2xl p-6 flex items-center gap-6">
            <div className="text-center flex-shrink-0">
              <div className={`text-6xl font-bold tabular-nums ${result.overall_score > 75 ? 'text-green-400' : result.overall_score > 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                {result.overall_score}
              </div>
              <div className="text-slate-400 text-xs mt-1">Overall Score</div>
            </div>
            <div className="flex-1 space-y-3">
              <ScoreBar score={result.section_scores.headline} label="Headline" />
              <ScoreBar score={result.section_scores.about} label="About" />
              <ScoreBar score={result.section_scores.experience} label="Experience" />
              <ScoreBar score={result.section_scores.skills} label="Skills" />
            </div>
          </div>

          {/* Priority fixes */}
          {result.priority_fixes.length > 0 && (
            <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-5">
              <h2 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider text-slate-400">Priority Fixes</h2>
              <div className="space-y-2.5">
                {result.priority_fixes.map((fix, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-md flex-shrink-0 mt-0.5 border ${
                      fix.priority === 'high'
                        ? 'bg-red-900/50 text-red-300 border-red-700/60'
                        : fix.priority === 'medium'
                        ? 'bg-yellow-900/50 text-yellow-300 border-yellow-700/60'
                        : 'bg-slate-700 text-slate-300 border-slate-600'
                    }`}>
                      {fix.priority.toUpperCase()}
                    </span>
                    <span className="text-sm text-slate-300 leading-relaxed">{fix.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Headline suggestion */}
          {result.headline_suggestion && (
            <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-5">
              <h2 className="font-semibold text-slate-400 text-sm uppercase tracking-wider mb-3">Suggested Headline</h2>
              <div className="bg-indigo-900/30 border border-indigo-700/40 rounded-xl p-4">
                <p className="text-indigo-200 font-medium text-sm leading-relaxed">{result.headline_suggestion}</p>
              </div>
            </div>
          )}

          {/* About suggestion */}
          {result.about_suggestion && (
            <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-5">
              <h2 className="font-semibold text-slate-400 text-sm uppercase tracking-wider mb-3">Suggested About Section</h2>
              <div className="bg-violet-900/20 border border-violet-700/40 rounded-xl p-4">
                <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-line">{result.about_suggestion}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
