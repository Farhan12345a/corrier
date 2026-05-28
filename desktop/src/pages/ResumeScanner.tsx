import { useState, useRef } from 'react'
import { scanResume } from '../lib/api'

interface SectionResult {
  score: number
  findings: string[]
  suggestions: string[]
}

interface ScanResult {
  overall_score: number
  sections: {
    summary: SectionResult
    experience: SectionResult
    education: SectionResult
    skills: SectionResult
  }
  keywords_present: string[]
  keywords_missing: string[]
  rewrite_suggestions: string[]
}

function ScoreCircle({ score }: { score: number }) {
  const color = score > 75 ? '#22c55e' : score > 50 ? '#eab308' : '#ef4444'
  const radius = 45
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="flex flex-col items-center">
      <svg width="120" height="120" className="-rotate-90">
        <circle cx="60" cy="60" r={radius} stroke="#334155" strokeWidth="10" fill="none" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          stroke={color}
          strokeWidth="10"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div className="mt-[-100px] mb-[70px] text-3xl font-bold" style={{ color }}>
        {score}
      </div>
      <span className="text-slate-400 text-sm">Overall Score</span>
    </div>
  )
}

function ScoreBar({ score }: { score: number }) {
  const color = score > 75 ? 'bg-green-500' : score > 50 ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <div className="w-full bg-slate-700 rounded-full h-2">
      <div
        className={`${color} h-2 rounded-full transition-all duration-500`}
        style={{ width: `${score}%` }}
      />
    </div>
  )
}

function SectionCard({
  title,
  section,
}: {
  title: string
  section: SectionResult
}) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-white">{title}</h3>
        <span className="text-sm font-bold text-slate-300">{section.score}/100</span>
      </div>
      <ScoreBar score={section.score} />
      {section.findings.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Findings</p>
          <ul className="space-y-1">
            {section.findings.map((f, i) => (
              <li key={i} className="text-sm text-slate-300 flex gap-2">
                <span className="text-yellow-400 mt-0.5">•</span> {f}
              </li>
            ))}
          </ul>
        </div>
      )}
      {section.suggestions.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Suggestions</p>
          <ul className="space-y-1">
            {section.suggestions.map((s, i) => (
              <li key={i} className="text-sm text-slate-300 flex gap-2">
                <span className="text-indigo-400 mt-0.5">→</span> {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default function ResumeScanner() {
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = (f: File) => {
    setFile(f)
    setResult(null)
    setError('')
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const handleUpload = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const data = await scanResume(file)
      setResult(data)
    } catch {
      setError('Failed to scan resume. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Resume Scanner</h1>
        <p className="text-slate-400 mt-1">Get AI-powered feedback on your resume</p>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
          dragging
            ? 'border-indigo-500 bg-indigo-900/20'
            : 'border-slate-600 hover:border-slate-500 hover:bg-slate-800/50'
        }`}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.docx,.txt"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        <div className="text-4xl mb-3">📄</div>
        {file ? (
          <div>
            <p className="text-white font-medium">{file.name}</p>
            <p className="text-slate-400 text-sm mt-1">
              {(file.size / 1024).toFixed(0)} KB — Click or drop to change
            </p>
          </div>
        ) : (
          <div>
            <p className="text-white font-medium">Drop your resume here</p>
            <p className="text-slate-400 text-sm mt-1">Supports PDF, DOCX, TXT</p>
          </div>
        )}
      </div>

      {file && !loading && (
        <button
          onClick={handleUpload}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors"
        >
          Scan Resume
        </button>
      )}

      {loading && (
        <div className="flex items-center gap-3 text-slate-300">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Analyzing your resume…
        </div>
      )}

      {error && (
        <div className="bg-red-900/40 border border-red-700 text-red-300 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          {/* Score */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 flex flex-col items-center">
            <ScoreCircle score={result.overall_score} />
          </div>

          {/* Section cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SectionCard title="Summary" section={result.sections.summary} />
            <SectionCard title="Experience" section={result.sections.experience} />
            <SectionCard title="Education" section={result.sections.education} />
            <SectionCard title="Skills" section={result.sections.skills} />
          </div>

          {/* Keywords */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h2 className="font-semibold text-white mb-3">Keywords</h2>
            <div className="mb-3">
              <p className="text-xs text-slate-400 mb-2">Present</p>
              <div className="flex flex-wrap gap-2">
                {result.keywords_present.map((kw) => (
                  <span
                    key={kw}
                    className="bg-green-900/40 text-green-300 border border-green-700/50 text-xs px-2 py-1 rounded-full"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-2">Missing</p>
              <div className="flex flex-wrap gap-2">
                {result.keywords_missing.map((kw) => (
                  <span
                    key={kw}
                    className="bg-red-900/40 text-red-300 border border-red-700/50 text-xs px-2 py-1 rounded-full"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Rewrite suggestions */}
          {result.rewrite_suggestions.length > 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <h2 className="font-semibold text-white mb-3">Rewrite Suggestions</h2>
              <ol className="space-y-2">
                {result.rewrite_suggestions.map((s, i) => (
                  <li key={i} className="flex gap-3 text-sm text-slate-300">
                    <span className="text-indigo-400 font-bold flex-shrink-0">{i + 1}.</span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
