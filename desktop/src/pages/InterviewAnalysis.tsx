import { useEffect, useRef, useState } from 'react'
import { analyzeTranscript } from '../lib/api'

type Phase = 'idle' | 'recording' | 'analyzing' | 'report'

interface Report {
  overall_score: number
  word_count: number
  filler_words: {
    total: number
    breakdown: Record<string, number>
    rate_per_100_words: number
  }
  professionalism: { score: number; summary: string; flags: string[] }
  structure: { score: number; summary: string; star_usage: string; suggestions: string[] }
  vocabulary: { score: number; vague_phrases: string[]; strong_words: string[]; suggestions: string[] }
  strengths: string[]
  improvements: string[]
  transcript_highlights: { best_moment: string; worst_moment: string }
  coaching_tip: string
}

const FILLERS = ['um', 'uh', 'like', 'you know', 'basically', 'literally', 'kind of', 'sort of', 'gonna', 'i mean']

function countFillers(text: string): number {
  const lower = text.toLowerCase()
  return FILLERS.reduce((acc, f) => {
    const regex = new RegExp(`\\b${f}\\b`, 'gi')
    return acc + (lower.match(regex)?.length ?? 0)
  }, 0)
}

function ScoreRing({ score, size = 100 }: { score: number; size?: number }) {
  const r = size * 0.38
  const circ = 2 * Math.PI * r
  const fill = circ * (1 - score / 100)
  const color = score >= 80 ? '#22c55e' : score >= 65 ? '#f59e0b' : '#ef4444'
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#334155" strokeWidth={size * 0.08} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={size * 0.08}
        strokeDasharray={circ} strokeDashoffset={fill}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 1s ease' }}
      />
      <text
        x={size / 2} y={size / 2 + 6}
        textAnchor="middle" fill="white"
        fontSize={size * 0.22} fontWeight={700}
        style={{ transform: `rotate(90deg) translateX(0px) translateY(-${size}px)`, transformOrigin: `${size / 2}px ${size / 2}px` }}
      >
        {score}
      </text>
    </svg>
  )
}

function MiniScore({ label, score }: { label: string; score: number }) {
  const color = score >= 80 ? 'text-green-400' : score >= 65 ? 'text-amber-400' : 'text-red-400'
  const bar = score >= 80 ? 'bg-green-500' : score >= 65 ? 'bg-amber-500' : 'bg-red-500'
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</span>
        <span className={`text-lg font-bold ${color}`}>{score}</span>
      </div>
      <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${score}%`, transition: 'width 1s ease' }} />
      </div>
    </div>
  )
}

export default function InterviewAnalysis() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [transcript, setTranscript] = useState('')
  const [liveFillers, setLiveFillers] = useState(0)
  const [timer, setTimer] = useState(0)
  const [report, setReport] = useState<Report | null>(null)
  const [error, setError] = useState('')

  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const transcriptRef = useRef('')
  const isRecordingRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const transcriptBoxRef = useRef<HTMLDivElement>(null)

  // Auto-scroll transcript
  useEffect(() => {
    if (transcriptBoxRef.current) {
      transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight
    }
  }, [transcript])

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const startRecording = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      setError('Speech recognition is not supported in this browser. Please use Chrome.')
      return
    }

    transcriptRef.current = ''
    setTranscript('')
    setLiveFillers(0)
    setTimer(0)
    setError('')
    isRecordingRef.current = true
    setPhase('recording')

    timerRef.current = setInterval(() => setTimer((t) => t + 1), 1000)

    const start = () => {
      const r: SpeechRecognition = new SR()
      r.continuous = true
      r.interimResults = false
      r.lang = 'en-US'

      r.onresult = (e: SpeechRecognitionEvent) => {
        let chunk = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) chunk += e.results[i][0].transcript + ' '
        }
        if (chunk) {
          transcriptRef.current += chunk
          setTranscript(transcriptRef.current)
          setLiveFillers(countFillers(transcriptRef.current))
        }
      }

      r.onend = () => {
        if (isRecordingRef.current) start()
      }

      r.onerror = (e: SpeechRecognitionErrorEvent) => {
        if (e.error !== 'no-speech' && isRecordingRef.current) start()
      }

      r.start()
      recognitionRef.current = r
    }

    start()
  }

  const stopAndAnalyze = async () => {
    isRecordingRef.current = false
    recognitionRef.current?.stop()
    recognitionRef.current = null
    if (timerRef.current) clearInterval(timerRef.current)

    const text = transcriptRef.current.trim()
    if (text.length < 50) {
      setError('Recording too short. Please speak for at least a few sentences.')
      setPhase('idle')
      return
    }

    setPhase('analyzing')
    try {
      const result = await analyzeTranscript(text)
      setReport(result)
      setPhase('report')
    } catch {
      setError('Analysis failed. Please try again.')
      setPhase('idle')
    }
  }

  const reset = () => {
    setPhase('idle')
    setReport(null)
    setTranscript('')
    transcriptRef.current = ''
    setLiveFillers(0)
    setTimer(0)
    setError('')
  }

  // ── Idle ──────────────────────────────────────────────────────────────────
  if (phase === 'idle') {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-1">Interview Analysis</h1>
        <p className="text-slate-400 text-sm mb-10">
          Join your interview as normal. Start the recording below — CareerForge listens to your speech
          and generates a detailed coaching report when you're done.
        </p>

        {error && (
          <div className="mb-6 bg-red-900/40 border border-red-700 text-red-300 rounded-lg px-4 py-3 text-sm">{error}</div>
        )}

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-10 text-center">
          <div className="w-20 h-20 rounded-full bg-indigo-600/20 border-2 border-indigo-500 flex items-center justify-center mx-auto mb-6">
            <svg className="w-9 h-9 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Ready to analyze your interview</h2>
          <p className="text-slate-400 text-sm mb-8 max-w-sm mx-auto">
            CareerForge will monitor your speech in real time and generate a full coaching report — filler words, professionalism, structure, vocabulary, and more.
          </p>
          <button
            onClick={startRecording}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-10 py-3.5 rounded-xl text-sm uppercase tracking-widest transition-colors"
          >
            Start Recording
          </button>
          <p className="mt-4 text-xs text-slate-500">Uses your browser's microphone — works best in Chrome</p>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4">
          {[
            { icon: '🎯', label: 'Filler Word Tracking', desc: 'Counts every "um", "uh", "like" and more' },
            { icon: '💼', label: 'Professionalism Score', desc: 'Flags informal language and tone issues' },
            { icon: '⭐', label: 'Structure Analysis', desc: 'Checks for STAR method and clear conclusions' },
          ].map((f) => (
            <div key={f.label} className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-center">
              <div className="text-2xl mb-2">{f.icon}</div>
              <p className="text-xs font-semibold text-white mb-1">{f.label}</p>
              <p className="text-xs text-slate-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Recording ─────────────────────────────────────────────────────────────
  if (phase === 'recording') {
    const words = transcript.trim() ? transcript.trim().split(/\s+/).length : 0
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">Recording</h1>
            <p className="text-slate-400 text-sm">Speak naturally — your interview is being monitored</p>
          </div>
          <div className="flex items-center gap-2 bg-red-900/30 border border-red-700/50 rounded-full px-4 py-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <span className="text-red-300 font-mono font-bold text-sm">{formatTime(timer)}</span>
          </div>
        </div>

        {/* Live stats */}
        <div className="grid grid-cols-3 gap-4 mb-5">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-white">{words}</p>
            <p className="text-xs text-slate-400 mt-1">Words spoken</p>
          </div>
          <div className="bg-slate-800 border border-red-900/50 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-red-400">{liveFillers}</p>
            <p className="text-xs text-slate-400 mt-1">Filler words</p>
          </div>
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-indigo-400">
              {words > 0 ? ((liveFillers / words) * 100).toFixed(1) : '0.0'}%
            </p>
            <p className="text-xs text-slate-400 mt-1">Filler rate</p>
          </div>
        </div>

        {/* Transcript */}
        <div
          ref={transcriptBoxRef}
          className="bg-slate-900 border border-slate-700 rounded-xl p-4 h-56 overflow-y-auto text-sm text-slate-300 leading-relaxed mb-5 font-mono"
        >
          {transcript || <span className="text-slate-600 italic">Waiting for speech…</span>}
          <span className="inline-block w-2 h-4 bg-indigo-400 ml-1 animate-pulse align-middle" />
        </div>

        <button
          onClick={stopAndAnalyze}
          className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-3.5 rounded-xl text-sm uppercase tracking-widest transition-colors"
        >
          Stop & Generate Report
        </button>
        <p className="text-center text-xs text-slate-500 mt-2">
          Speak until your interview is done, then click above
        </p>
      </div>
    )
  }

  // ── Analyzing ─────────────────────────────────────────────────────────────
  if (phase === 'analyzing') {
    return (
      <div className="p-8 max-w-3xl mx-auto flex flex-col items-center justify-center" style={{ minHeight: '60vh' }}>
        <div className="w-14 h-14 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mb-6" />
        <h2 className="text-xl font-bold text-white mb-2">Analyzing your interview…</h2>
        <p className="text-slate-400 text-sm text-center max-w-sm">
          Claude is reviewing your transcript for filler words, professionalism, structure, and vocabulary. This takes about 15 seconds.
        </p>
      </div>
    )
  }

  // ── Report ────────────────────────────────────────────────────────────────
  if (phase === 'report' && report) {
    const topFillers = Object.entries(report.filler_words.breakdown)
      .filter(([, v]) => v > 0)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)

    return (
      <div className="p-8 max-w-4xl mx-auto pb-16">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">Interview Analysis Report</h1>
            <p className="text-slate-400 text-sm">{report.word_count} words recorded</p>
          </div>
          <button
            onClick={reset}
            className="flex items-center gap-2 border border-slate-600 text-slate-300 hover:text-white hover:border-slate-500 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            New Session
          </button>
        </div>

        {/* Overall score + category scores */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 mb-6 flex flex-col sm:flex-row items-center gap-8">
          <div className="flex flex-col items-center flex-shrink-0">
            <ScoreRing score={report.overall_score} size={120} />
            <p className="text-slate-400 text-xs mt-2 uppercase tracking-widest">Overall Score</p>
          </div>
          <div className="flex-1 grid grid-cols-2 gap-3 w-full">
            <MiniScore label="Professionalism" score={report.professionalism.score} />
            <MiniScore label="Structure" score={report.structure.score} />
            <MiniScore label="Vocabulary" score={report.vocabulary.score} />
            <MiniScore
              label="Filler Words"
              score={Math.max(0, 100 - Math.round(report.filler_words.rate_per_100_words * 8))}
            />
          </div>
        </div>

        {/* Coaching tip */}
        <div className="bg-indigo-900/30 border border-indigo-700/50 rounded-xl px-5 py-4 mb-6 flex gap-3 items-start">
          <span className="text-xl flex-shrink-0">💡</span>
          <div>
            <p className="text-xs font-bold text-indigo-300 uppercase tracking-wider mb-1">Coach's Tip</p>
            <p className="text-sm text-indigo-100">{report.coaching_tip}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Filler words */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-sm font-bold text-white mb-1">Filler Words</h3>
            <p className="text-xs text-slate-400 mb-4">
              {report.filler_words.total} total · {report.filler_words.rate_per_100_words} per 100 words
            </p>
            {topFillers.length > 0 ? (
              <div className="space-y-2">
                {topFillers.map(([word, count]) => (
                  <div key={word} className="flex items-center gap-3">
                    <span className="w-20 text-xs text-slate-400 capitalize flex-shrink-0">"{word}"</span>
                    <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-500 rounded-full"
                        style={{ width: `${Math.min(100, (count / report.filler_words.total) * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-red-400 w-6 text-right">{count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-green-400">No significant filler words detected!</p>
            )}
          </div>

          {/* Professionalism */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-sm font-bold text-white mb-1">Professionalism</h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-3">{report.professionalism.summary}</p>
            {report.professionalism.flags.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Flagged phrases</p>
                {report.professionalism.flags.map((f, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-amber-400 mt-0.5 flex-shrink-0">⚠</span>
                    <span className="text-xs text-slate-300">"{f}"</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Structure */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-sm font-bold text-white mb-1">Answer Structure</h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-2">{report.structure.summary}</p>
            <p className="text-xs text-slate-400 italic mb-3">STAR: {report.structure.star_usage}</p>
            {report.structure.suggestions.length > 0 && (
              <div className="space-y-1.5">
                {report.structure.suggestions.map((s, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-indigo-400 flex-shrink-0 mt-0.5">→</span>
                    <span className="text-xs text-slate-300">{s}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Vocabulary */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-sm font-bold text-white mb-3">Vocabulary</h3>
            {report.vocabulary.strong_words.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-green-400 uppercase tracking-wider mb-1.5">Strong words used</p>
                <div className="flex flex-wrap gap-1.5">
                  {report.vocabulary.strong_words.map((w, i) => (
                    <span key={i} className="bg-green-900/40 border border-green-700/50 text-green-300 text-xs px-2 py-0.5 rounded-full">{w}</span>
                  ))}
                </div>
              </div>
            )}
            {report.vocabulary.vague_phrases.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1.5">Vague phrases</p>
                <div className="flex flex-wrap gap-1.5">
                  {report.vocabulary.vague_phrases.map((w, i) => (
                    <span key={i} className="bg-amber-900/40 border border-amber-700/50 text-amber-300 text-xs px-2 py-0.5 rounded-full">"{w}"</span>
                  ))}
                </div>
              </div>
            )}
            {report.vocabulary.suggestions.length > 0 && (
              <div className="space-y-1">
                {report.vocabulary.suggestions.map((s, i) => (
                  <p key={i} className="text-xs text-slate-400">→ {s}</p>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Strengths & Improvements */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-sm font-bold text-green-400 mb-3">✓ Strengths</h3>
            <ul className="space-y-2">
              {report.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                  <span className="text-green-400 flex-shrink-0 font-bold mt-0.5">+</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-sm font-bold text-amber-400 mb-3">↑ Areas to Improve</h3>
            <ul className="space-y-2">
              {report.improvements.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                  <span className="text-amber-400 flex-shrink-0 font-bold mt-0.5">!</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Transcript highlights */}
        <div className="mt-6 bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-4">Transcript Highlights</h3>
          <div className="space-y-4">
            <div className="border-l-2 border-green-500 pl-4">
              <p className="text-xs font-semibold text-green-400 mb-1">Best moment</p>
              <p className="text-xs text-slate-300 leading-relaxed">{report.transcript_highlights.best_moment}</p>
            </div>
            <div className="border-l-2 border-red-500 pl-4">
              <p className="text-xs font-semibold text-red-400 mb-1">Needs work</p>
              <p className="text-xs text-slate-300 leading-relaxed">{report.transcript_highlights.worst_moment}</p>
            </div>
          </div>
        </div>

        {/* Full transcript */}
        <details className="mt-6">
          <summary className="text-sm font-semibold text-slate-400 hover:text-white cursor-pointer select-none">
            View full transcript
          </summary>
          <div className="mt-3 bg-slate-900 border border-slate-700 rounded-xl p-4 text-xs text-slate-400 leading-relaxed font-mono whitespace-pre-wrap max-h-60 overflow-y-auto">
            {transcript}
          </div>
        </details>
      </div>
    )
  }

  return null
}
