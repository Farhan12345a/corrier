import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { streamSimulatorMessage, streamScreenshotMessage } from '../lib/api'

type Role = 'user' | 'assistant'
type Message = { role: Role; content: string; streaming?: boolean }

function AlexAvatar() {
  return (
    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0">
      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
      </svg>
    </div>
  )
}

function UserAvatar() {
  return (
    <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center flex-shrink-0">
      <svg className="w-3 h-3 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
      </svg>
    </div>
  )
}

function MicIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
    </svg>
  )
}

function MessageText({ text, isAssistant }: { text: string; isAssistant: boolean }) {
  if (!isAssistant) return <span className="whitespace-pre-wrap leading-relaxed text-sm">{text}</span>
  return (
    <div className="prose prose-invert prose-sm max-w-none
      prose-p:my-1 prose-p:leading-relaxed
      prose-headings:text-white prose-headings:font-semibold prose-headings:mt-3 prose-headings:mb-1
      prose-strong:text-white
      prose-ul:my-1 prose-ul:pl-4 prose-li:my-0.5
      prose-ol:my-1 prose-ol:pl-4
      prose-hr:border-slate-700 prose-hr:my-3
      prose-code:text-amber-300 prose-code:bg-black/40 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-xs prose-code:before:content-none prose-code:after:content-none
      prose-pre:bg-black/60 prose-pre:border prose-pre:border-white/10 prose-pre:rounded-xl prose-pre:my-2 prose-pre:p-4
    ">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => (
            <pre className="bg-black/60 border border-white/10 rounded-xl my-2 p-4 overflow-x-auto text-xs leading-relaxed">
              {children}
            </pre>
          ),
          code: ({ className, children, ...props }: any) => {
            const isBlock = !!className
            if (isBlock) {
              const lang = (className || '').replace('language-', '')
              return (
                <div>
                  {lang && <div className="text-[10px] text-slate-500 font-mono mb-1 uppercase tracking-wide">{lang}</div>}
                  <code className="text-emerald-300 text-xs font-mono whitespace-pre" {...props}>{children}</code>
                </div>
              )
            }
            return <code className="text-amber-300 bg-black/40 px-1 py-0.5 rounded text-xs font-mono" {...props}>{children}</code>
          },
          hr: () => <hr className="border-slate-700 my-3" />,
          ul: ({ children }) => <ul className="list-disc pl-4 my-1 space-y-0.5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-4 my-1 space-y-0.5">{children}</ol>,
          li: ({ children }) => <li className="text-slate-100 leading-relaxed">{children}</li>,
          p: ({ children }) => <p className="my-1 leading-relaxed text-slate-100">{children}</p>,
          strong: ({ children }) => <strong className="text-white font-semibold">{children}</strong>,
          h1: ({ children }) => <h1 className="text-sm font-bold text-white mt-3 mb-1">{children}</h1>,
          h2: ({ children }) => <h2 className="text-sm font-semibold text-white mt-3 mb-1">{children}</h2>,
          h3: ({ children }) => <h3 className="text-xs font-semibold text-slate-200 mt-2 mb-1">{children}</h3>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
}

export default function InterviewSimulator() {
  // ── Phase ───────────────────────────────────────────────────────
  const [phase, setPhase] = useState<'landing' | 'setup' | 'active'>('landing')

  // ── Setup ───────────────────────────────────────────────────────
  const [company, setCompany] = useState('')
  const [jobDesc, setJobDesc] = useState('')

  // ── Bar UI ──────────────────────────────────────────────────────
  const [chatOpen, setChatOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [barPos, setBarPos] = useState({ x: 0, y: 30 })
  const dragRef = useRef({ active: false, sx: 0, sy: 0, px: 0, py: 0 })

  // ── Timer ───────────────────────────────────────────────────────
  const [elapsed, setElapsed] = useState(0)
  const timerRef = useRef<number | null>(null)

  // ── Chat ────────────────────────────────────────────────────────
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [listening, setListening] = useState(false)
  const [capturing, setCapturing] = useState(false)
  const [screenShared, setScreenShared] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<any>(null)
  const listeningRef = useRef(false)
  const screenStreamRef = useRef<MediaStream | null>(null)
  const screenVideoRef = useRef<HTMLVideoElement | null>(null)
  const screenKeepaliveRef = useRef<number | null>(null)
  const sendRef = useRef<() => void>(() => {})
  const answerRef = useRef<() => void>(() => {})
  const captureRef = useRef<() => void>(() => {})

  // Center bar on mount
  useEffect(() => {
    const x = Math.max(0, (window.innerWidth - 580) / 2)
    setBarPos({ x, y: 30 })
  }, [])

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Focus input when chat opens
  useEffect(() => {
    if (chatOpen) setTimeout(() => inputRef.current?.focus(), 100)
  }, [chatOpen])

  // Timer
  useEffect(() => {
    if (phase === 'active') {
      timerRef.current = window.setInterval(() => setElapsed(e => e + 1), 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
      setElapsed(0)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [phase])

  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`

  // ── Drag ────────────────────────────────────────────────────────
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current.active) return
      const { sx, sy, px, py } = dragRef.current
      setBarPos({ x: px + e.clientX - sx, y: py + e.clientY - sy })
    }
    const onUp = () => { dragRef.current.active = false }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  const startDrag = (e: React.MouseEvent) => {
    dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, px: barPos.x, py: barPos.y }
    e.preventDefault()
  }

  // ── Speech recognition ──────────────────────────────────────────
  const startListening = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { alert('Speech recognition requires Chrome.'); return }
    if (listeningRef.current && recognitionRef.current) return
    const r = new SR()
    r.lang = 'en-US'; r.interimResults = true; r.continuous = true
    r.onresult = (e: any) => {
      const t = Array.from(e.results as any[]).map((x: any) => x[0].transcript).join('')
      setInput(t)
    }
    r.onend = () => { if (listeningRef.current) { try { r.start() } catch {} } else setListening(false) }
    r.onerror = (e: any) => { if (e.error === 'no-speech' || e.error === 'aborted') return; listeningRef.current = false; setListening(false); recognitionRef.current = null }
    recognitionRef.current = r; listeningRef.current = true; setListening(true); r.start()
  }, [])

  const stopListening = useCallback(() => {
    listeningRef.current = false; setListening(false)
    recognitionRef.current?.abort(); recognitionRef.current = null
  }, [])

  const toggleMic = useCallback(() => {
    listeningRef.current ? stopListening() : startListening()
  }, [startListening, stopListening])

  // ── Send logic ──────────────────────────────────────────────────
  const doSend = useCallback(async (text: string, keepMicOn: boolean) => {
    if (!text || streaming) return
    setInput('')
    if (keepMicOn && listeningRef.current) {
      listeningRef.current = false; recognitionRef.current?.abort(); recognitionRef.current = null
      setTimeout(() => startListening(), 80)
    } else if (!keepMicOn) { stopListening() }

    const history = messages.map(m => ({ role: m.role, content: m.content }))
    setMessages(prev => [...prev, { role: 'user', content: text }, { role: 'assistant', content: '', streaming: true }])
    setStreaming(true)
    if (!chatOpen) setChatOpen(true)

    try {
      await streamSimulatorMessage(text, history, 'behavioral', chunk => {
        setMessages(prev => {
          const next = [...prev]
          const last = next[next.length - 1]
          if (last.role === 'assistant') next[next.length - 1] = { ...last, content: last.content + chunk }
          return next
        })
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setMessages(prev => { const next = [...prev]; next[next.length - 1] = { role: 'assistant', content: `Error: ${msg}`, streaming: false }; return next })
    } finally {
      setMessages(prev => { const next = [...prev]; if (next[next.length - 1]?.role === 'assistant') next[next.length - 1] = { ...next[next.length - 1], streaming: false }; return next })
      setStreaming(false)
      if (!keepMicOn) inputRef.current?.focus()
    }
  }, [streaming, messages, startListening, stopListening, chatOpen])

  const send = useCallback(() => doSend(input.trim(), false), [input, doSend])
  const answer = useCallback(() => doSend(input.trim(), true), [input, doSend])

  // ── Screen sharing ──────────────────────────────────────────────
  const startScreenShare = useCallback(async () => {
    if (screenStreamRef.current?.active) return
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'monitor' } as MediaTrackConstraints,
        audio: false,
      })
      const video = document.createElement('video')
      video.muted = true; video.autoplay = true; video.playsInline = true
      Object.assign(video.style, { position: 'fixed', width: '320px', height: '180px', top: '-200px', left: '-400px', pointerEvents: 'none', zIndex: '-1' })
      document.body.appendChild(video)
      video.srcObject = stream
      await video.play()
      const ka = document.createElement('canvas'); ka.width = 2; ka.height = 2
      const kaCtx = ka.getContext('2d')!
      const interval = window.setInterval(() => { if (video.readyState >= 2) kaCtx.drawImage(video, 0, 0, 2, 2) }, 3000)
      screenKeepaliveRef.current = interval
      screenVideoRef.current = video; screenStreamRef.current = stream
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        clearInterval(interval); screenKeepaliveRef.current = null
        video.remove(); screenVideoRef.current = null; screenStreamRef.current = null; setScreenShared(false)
      })
      setScreenShared(true)
    } catch { setScreenShared(false) }
  }, [])

  const stopScreenShare = useCallback(() => {
    if (screenKeepaliveRef.current) { clearInterval(screenKeepaliveRef.current); screenKeepaliveRef.current = null }
    screenStreamRef.current?.getTracks().forEach(t => t.stop())
    screenStreamRef.current = null; screenVideoRef.current?.remove(); screenVideoRef.current = null; setScreenShared(false)
  }, [])

  const grabFrame = useCallback((): { base64: string; mediaType: string } | null => {
    const video = screenVideoRef.current
    if (!video || !screenStreamRef.current?.active || video.readyState < 2) return null
    const maxW = 1568, w = video.videoWidth || 1280, h = video.videoHeight || 720
    const scale = w > maxW ? maxW / w : 1
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale)
    canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height)
    return { base64: canvas.toDataURL('image/jpeg', 0.9).split(',')[1], mediaType: 'image/jpeg' }
  }, [])

  // ── Screenshot capture ──────────────────────────────────────────
  const captureAndSend = useCallback(async () => {
    if (streaming || capturing) return
    if (!screenStreamRef.current?.active) {
      await startScreenShare()
      if (!screenStreamRef.current?.active) return
    }
    setCapturing(true)
    const frame = grabFrame()
    if (!frame) { setCapturing(false); return }
    const { base64, mediaType } = frame
    setCapturing(false)
    if (!chatOpen) setChatOpen(true)

    const history = messages.map(m => ({ role: m.role, content: m.content }))
    setMessages(prev => [...prev, { role: 'user', content: '📸 Screenshot — analyzing...' }, { role: 'assistant', content: '', streaming: true }])
    setStreaming(true)

    try {
      await streamScreenshotMessage(base64, mediaType, history, chunk => {
        setMessages(prev => { const next = [...prev]; const last = next[next.length - 1]; if (last.role === 'assistant') next[next.length - 1] = { ...last, content: last.content + chunk }; return next })
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setMessages(prev => { const next = [...prev]; next[next.length - 1] = { role: 'assistant', content: `Error: ${msg}`, streaming: false }; return next })
    } finally {
      setMessages(prev => { const next = [...prev]; if (next[next.length - 1]?.role === 'assistant') next[next.length - 1] = { ...next[next.length - 1], streaming: false }; return next })
      setStreaming(false); inputRef.current?.focus()
    }
  }, [streaming, capturing, messages, startScreenShare, grabFrame, chatOpen])

  // ── Stable refs ─────────────────────────────────────────────────
  useEffect(() => { sendRef.current = send }, [send])
  useEffect(() => { answerRef.current = answer }, [answer])
  useEffect(() => { captureRef.current = captureAndSend }, [captureAndSend])

  // ── Hotkeys ─────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'active') return
      if (e.key === 'Enter' && e.metaKey && e.shiftKey) { e.preventDefault(); captureRef.current() }
      else if (e.key === 'Enter' && e.metaKey && !e.shiftKey) { e.preventDefault(); answerRef.current() }
      else if (e.key === '0' && e.metaKey) { e.preventDefault(); setChatOpen(o => !o) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  // ── Session ─────────────────────────────────────────────────────
  const createSession = async () => {
    if (!company.trim()) return
    // Try to open via the Electron background agent (works when running via npm run start)
    try {
      const params = new URLSearchParams({ company, job: jobDesc })
      const res = await fetch(`http://127.0.0.1:1421/open-bar?${params}`)
      if (res.ok) {
        // Bar opened in its own OS window — stay on landing
        setPhase('landing')
        return
      }
    } catch {
      // Electron agent not running — fall through to in-browser mode
    }
    // Browser-only fallback (no Electron)
    setMessages([]); setInput(''); setElapsed(0)
    setPhase('active'); setChatOpen(false)
    setTimeout(() => startScreenShare(), 400)
  }

  const endSession = () => {
    stopListening(); stopScreenShare()
    if (timerRef.current) clearInterval(timerRef.current)
    setPhase('landing'); setMessages([]); setInput('')
    setStreaming(false); setChatOpen(false); setMenuOpen(false)
    setCompany(''); setJobDesc('')
  }

  const clearChat = () => { setMessages([]); setInput(''); inputRef.current?.focus() }

  // ── Render ───────────────────────────────────────────────────────

  return (
    <>
      {/* ── Landing ─────────────────────────────────────────────── */}
      {phase === 'landing' && (
        <div className="h-full overflow-y-auto bg-slate-950 flex items-center justify-center">
          <div className="text-center px-6 max-w-md">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 mb-6 shadow-2xl shadow-indigo-500/30">
              <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-white mb-3">Interview Assistant</h1>
            <p className="text-slate-400 mb-8 leading-relaxed">
              Real-time AI co-pilot for live interviews. Type, speak, or screenshot — get answers instantly.
            </p>
            <button
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-7 py-3.5 rounded-2xl transition-all shadow-lg shadow-indigo-500/25 hover:scale-105 active:scale-100"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
              </svg>
              Start Session
            </button>
            <p className="text-xs text-slate-500 mt-4">Powered by Claude AI</p>
          </div>
        </div>
      )}

      {/* ── Setup Modal ─────────────────────────────────────────── */}
      {phase === 'setup' && (
        <div className="h-full bg-slate-950 flex items-center justify-center">
          <div className="bg-[#111111] rounded-2xl w-[400px] border border-white/10 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 pt-6 pb-5 border-b border-white/8">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                  </svg>
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">New Session</p>
                  <p className="text-slate-500 text-[11px]">Interview Assistant</p>
                </div>
              </div>
              <button onClick={() => setPhase('landing')} className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/10 transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Form */}
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-400 mb-1.5 block">Company</label>
                <input
                  value={company}
                  onChange={e => setCompany(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && company.trim() && createSession()}
                  placeholder="e.g. Google, Stripe, Meta…"
                  autoFocus
                  className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500/60 placeholder-slate-600 transition-colors"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-400 mb-1.5 block">
                  Job Description <span className="text-slate-600 font-normal">(optional)</span>
                </label>
                <textarea
                  value={jobDesc}
                  onChange={e => setJobDesc(e.target.value)}
                  placeholder="Paste the job description for tailored answers…"
                  rows={5}
                  className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500/60 placeholder-slate-600 resize-none transition-colors"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 pb-6 flex flex-col gap-2">
              <button
                onClick={createSession}
                disabled={!company.trim()}
                className="w-full bg-white text-black font-semibold py-2.5 rounded-xl text-sm hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Create Session
              </button>
              <button onClick={() => setPhase('landing')} className="w-full py-2 text-slate-500 hover:text-slate-300 text-sm transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Active: background + floating bar ───────────────────── */}
      {phase === 'active' && (
        <>
          {/* Dimmed background page */}
          <div className="h-full bg-slate-950 flex items-center justify-center">
            <div className="text-center">
              <p className="text-slate-600 text-sm">
                Session active{company && <> — <span className="text-slate-400 font-medium">{company}</span></>}
              </p>
              <p className="text-slate-700 text-xs mt-1">Use the bar above to chat, screenshot, or answer</p>
            </div>
          </div>

          {/* ── Floating Bar ──────────────────────────────────── */}
          <div className="fixed z-50" style={{ left: barPos.x, top: barPos.y }}>

            {/* Bar pill */}
            <div className="flex items-center bg-[#0f0f0f]/96 backdrop-blur-2xl border border-white/12 rounded-2xl shadow-2xl shadow-black/60 select-none">

              {/* Drag handle */}
              <div
                onMouseDown={startDrag}
                className="flex items-center px-2.5 py-2 cursor-grab active:cursor-grabbing"
                title="Drag to move"
              >
                <div className="grid grid-cols-2 gap-[3px]">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span key={i} className="w-[3px] h-[3px] rounded-full bg-slate-600" />
                  ))}
                </div>
              </div>

              {/* 3-dot menu */}
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(m => !m)}
                  className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/8 rounded-lg transition-colors text-sm leading-none"
                >
                  ···
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0" onClick={() => setMenuOpen(false)} />
                    <div className="absolute top-full left-0 mt-2 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl py-1.5 min-w-[170px] z-20">
                      <div className="px-3 py-1 text-[10px] text-slate-600 font-medium uppercase tracking-wider">Session</div>
                      <div className="h-px bg-white/6 mx-2 mb-1" />
                      <button
                        onClick={() => { setMenuOpen(false); endSession() }}
                        className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-white/5 flex items-center gap-2.5 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5.636 5.636a9 9 0 1012.728 0M12 3v9" />
                        </svg>
                        End Session
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Timer */}
              <span className="text-xs font-mono text-slate-400 px-2 tabular-nums">{formatTime(elapsed)}</span>

              <div className="w-px h-5 bg-white/8 mx-0.5" />

              {/* Chat */}
              <button
                onClick={() => setChatOpen(o => !o)}
                className={`flex items-center gap-1.5 px-3 h-8 rounded-xl text-xs font-medium transition-all ${
                  chatOpen ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                </svg>
                Chat
                <kbd className="text-[10px] opacity-40 font-sans">⌘0</kbd>
              </button>

              {/* Screenshot */}
              <button
                onClick={() => captureRef.current()}
                disabled={streaming || capturing}
                className="flex items-center gap-1.5 px-3 h-8 rounded-xl text-xs font-medium text-slate-300 hover:bg-white/8 hover:text-white disabled:opacity-40 transition-colors"
              >
                {capturing ? (
                  <span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse" />
                ) : (
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                  </svg>
                )}
                Screenshot
                <kbd className="text-[10px] opacity-40 font-sans">⌘⇧↵</kbd>
              </button>

              {/* Answer */}
              <button
                onClick={() => answerRef.current()}
                disabled={streaming || !input.trim()}
                className="flex items-center gap-1.5 px-3 h-8 rounded-xl text-xs font-medium text-emerald-400 hover:bg-emerald-500/12 hover:text-emerald-300 disabled:opacity-40 transition-colors"
              >
                Answer
                <kbd className="text-[10px] opacity-40 font-sans">⌘↵</kbd>
              </button>

              {/* Mic */}
              <button
                onClick={toggleMic}
                disabled={streaming}
                className={`w-8 h-8 mr-1.5 rounded-xl flex items-center justify-center transition-all ${
                  listening ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' : 'text-slate-500 hover:text-white hover:bg-white/8 disabled:opacity-40'
                }`}
              >
                {listening ? <span className="w-2 h-2 bg-white rounded-full animate-pulse" /> : <MicIcon />}
              </button>

              {/* Screen share dot */}
              {screenShared && (
                <div className="mr-2 flex items-center gap-1 text-[10px] text-emerald-400">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                </div>
              )}
            </div>

            {/* ── Chat panel ────────────────────────────────── */}
            {chatOpen && (
              <div
                className="mt-2 flex flex-col bg-[#0f0f0f]/96 backdrop-blur-2xl border border-white/12 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden"
                style={{ width: 520, height: 540 }}
              >
                {/* Chat header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/8 flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <AlexAvatar />
                    <div>
                      <p className="text-xs font-semibold text-white leading-tight">Interview Assistant</p>
                      {company && <p className="text-[10px] text-slate-600 leading-tight">{company}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {streaming && (
                      <div className="flex items-center gap-1 text-[10px] text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full">
                        <span className="w-1 h-1 bg-indigo-400 rounded-full animate-pulse" />
                        Thinking…
                      </div>
                    )}
                    <button
                      onClick={clearChat}
                      disabled={messages.length === 0}
                      title="Clear chat"
                      className="flex items-center gap-1 text-[10px] text-slate-600 hover:text-white disabled:opacity-30 px-2 h-6 rounded-lg hover:bg-white/6 transition-colors"
                    >
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                      </svg>
                      Clear
                    </button>
                    <button
                      onClick={() => setChatOpen(false)}
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-600 hover:text-white hover:bg-white/6 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0">
                  {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center gap-2 opacity-30">
                      <svg className="w-8 h-8 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                      </svg>
                      <p className="text-xs text-slate-500">Type a question, speak it, or use Screenshot</p>
                    </div>
                  )}
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                      {msg.role === 'assistant' ? <AlexAvatar /> : <UserAvatar />}
                      <div className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-sm ${
                        msg.role === 'user'
                          ? 'bg-indigo-600 text-white rounded-tr-sm'
                          : 'bg-[#1a1a1a] text-slate-100 rounded-tl-sm border border-white/6'
                      }`}>
                        {msg.content.length > 0 ? (
                          <>
                            <MessageText text={msg.content} isAssistant={msg.role === 'assistant'} />
                            {msg.streaming && <span className="inline-block w-1.5 h-3 bg-indigo-400 ml-0.5 animate-pulse rounded-sm align-middle" />}
                          </>
                        ) : msg.streaming ? (
                          <span className="flex gap-1 items-center py-0.5">
                            {[0, 150, 300].map(d => <span key={d} className="w-1.5 h-1.5 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="px-4 py-3 border-t border-white/8 flex-shrink-0">
                  <div className={`flex items-center gap-2 bg-[#1a1a1a] border rounded-xl px-3 py-2 transition-colors ${
                    streaming ? 'border-white/5' : 'border-white/10 focus-within:border-indigo-500/50'
                  }`}>
                    <input
                      ref={inputRef}
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.metaKey && !e.shiftKey) { e.preventDefault(); sendRef.current() } }}
                      placeholder={listening ? 'Listening…' : streaming ? 'Waiting…' : 'Type or speak a question…'}
                      disabled={streaming}
                      className="flex-1 bg-transparent text-sm text-white outline-none placeholder-slate-600 disabled:opacity-50"
                    />
                    <button
                      onClick={toggleMic}
                      disabled={streaming}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors flex-shrink-0 ${
                        listening ? 'bg-red-500 text-white' : 'text-slate-500 hover:text-white hover:bg-white/8 disabled:opacity-40'
                      }`}
                    >
                      {listening ? <span className="w-2 h-2 bg-white rounded-full animate-pulse" /> : <MicIcon />}
                    </button>
                    <button
                      onClick={() => sendRef.current()}
                      disabled={streaming || !input.trim()}
                      className="w-7 h-7 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 flex items-center justify-center transition-colors flex-shrink-0"
                    >
                      <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-700 mt-1.5 px-0.5">↵ send · ⌘↵ answer · ⌘⇧↵ screenshot · ⌘0 toggle chat</p>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
