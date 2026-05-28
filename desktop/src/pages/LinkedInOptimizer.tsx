import { useState } from 'react'
import { analyzeLinkedIn } from '../lib/api'

interface Fix {
  priority: 'high' | 'medium' | 'low'
  text: string
}

interface AnalysisResult {
  overall_score: number
  section_scores: {
    headline: number
    about: number
    experience: number
    skills: number
  }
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
        <div
          className={`${color} h-2 rounded-full transition-all duration-500`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  )
}

export default function LinkedInOptimizer() {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState('')

  const handleAnalyze = async () => {
    if (!text.trim()) return
    setLoading(true)
    setError('')
    try {
      const data = await analyzeLinkedIn(text)
      setResult(data)
    } catch {
      setError('Failed to analyze. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">LinkedIn Optimizer</h1>
        <p className="text-slate-400 mt-1">Analyze and improve your LinkedIn profile</p>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <label className="block text-sm text-slate-400 mb-2">
          Paste your LinkedIn profile text here
        </label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full bg-slate-900 border border-slate-600 rounded-lg p-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          style={{ minHeight: '400px' }}
          placeholder="Copy and paste your LinkedIn profile content here — headline, about section, experience, skills, etc."
        />
        <div className="flex items-center gap-3 mt-3">
          <button
            onClick={handleAnalyze}
            disabled={loading || !text.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors"
          >
            {loading ? 'Analyzing…' : 'Analyze Profile'}
          </button>
          {loading && (
            <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-900/40 border border-red-700 text-red-300 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-5">
          {/* Overall score */}
          <div className="bg-gradient-to-br from-indigo-900/50 to-slate-800 border border-slate-700 rounded-xl p-6 flex items-center gap-6">
            <div className="text-center">
              <div
                className={`text-5xl font-bold ${
                  result.overall_score > 75
                    ? 'text-green-400'
                    : result.overall_score > 50
                      ? 'text-yellow-400'
                      : 'text-red-400'
                }`}
              >
                {result.overall_score}
              </div>
              <div className="text-slate-400 text-sm mt-1">Overall Score</div>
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
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <h2 className="font-semibold text-white mb-3">Priority Fixes</h2>
              <div className="space-y-2">
                {result.priority_fixes.map((fix, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded flex-shrink-0 mt-0.5 ${
                        fix.priority === 'high'
                          ? 'bg-red-900/50 text-red-300 border border-red-700'
                          : fix.priority === 'medium'
                            ? 'bg-yellow-900/50 text-yellow-300 border border-yellow-700'
                            : 'bg-slate-700 text-slate-300 border border-slate-600'
                      }`}
                    >
                      {fix.priority.toUpperCase()}
                    </span>
                    <span className="text-sm text-slate-300">{fix.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Headline suggestion */}
          {result.headline_suggestion && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <h2 className="font-semibold text-white mb-2">Suggested Headline</h2>
              <div className="bg-indigo-900/30 border border-indigo-700/50 rounded-lg p-3">
                <p className="text-indigo-200 font-medium">{result.headline_suggestion}</p>
              </div>
            </div>
          )}

          {/* About suggestion */}
          {result.about_suggestion && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <h2 className="font-semibold text-white mb-2">Suggested About Section</h2>
              <div className="bg-violet-900/30 border border-violet-700/50 rounded-lg p-3">
                <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-line">
                  {result.about_suggestion}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
