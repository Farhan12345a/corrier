import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { streamSimulatorMessage, streamScreenshotMessage } from '../lib/api'

declare global {
  interface Window {
    electronAPI?: {
      isElectron: boolean
      openBar: (company: string, jobDesc: string) => void
      closeBar: () => void
      resizeBar: (width: number, height: number) => void
    }
  }
}

type Role = 'user' | 'assistant'
type Message = { role: Role; content: string; streaming?: boolean }

const BAR_W = 640
const BAR_H = 58
const CHAT_H = 560

function MicIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
    </svg>
  )
}

function AiAvatar() {
  return (
    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0">
      <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
      </svg>
    </div>
  )
}

function MessageText({ text, isAssistant }: { text: string; isAssistant: boolean }) {
  if (!isAssistant) return <span className="whitespace-pre-wrap leading-relaxed text-sm">{text}</span>
  return (
    <div className="prose prose-invert prose-sm max-w-none
      prose-p:my-1 prose-p:leading-relaxed prose-headings:text-white prose-headings:font-semibold
      prose-headings:mt-3 prose-headings:mb-1 prose-strong:text-white prose-ul:my-1 prose-ul:pl-4
      prose-li:my-0.5 prose-ol:my-1 prose-ol:pl-4 prose-hr:border-slate-700 prose-hr:my-3
      prose-code:text-amber-300 prose-code:bg-black/40 prose-code:px-1 prose-code:py-0.5
      prose-code:rounded prose-code:text-xs prose-code:before:content-none prose-code:after:content-none
    ">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => (
            <pre className="bg-black/60 border border-white/10 rounded-xl my-2 p-3 overflow-x-auto text-xs leading-relaxed">{children}</pre>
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

export default function InterviewBar() {
  // Read session context from URL params
  const params = new URLSearchParams(window.location.search)
  const company = params.get('company') || ''

  const [chatOpen, setChatOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [listening, setListening] = useState(false)
  const [capturing, setCapturing] = useState(false)
  const [screenShared, setScreenShared] = useState(false)
  const [showMicTip, setShowMicTip] = useState(false)

  // Web Speech API doesn't work in Electron (no Google API key in Chromium builds).
  // We detect Electron via the preload-injected electronAPI.
  const isElectron = !!(window as any).electronAPI?.isElectron

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<any>(null)
  const listeningRef = useRef(false)
  const screenStreamRef = useRef<MediaStream | null>(null)
  const screenVideoRef = useRef<HTMLVideoElement | null>(null)
  const screenKeepaliveRef = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)
  const sendRef = useRef<() => void>(() => {})
  const answerRef = useRef<() => void>(() => {})
  const captureRef = useRef<() => void>(() => {})

  // Timer
  useEffect(() => {
    timerRef.current = window.setInterval(() => setElapsed(e => e + 1), 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`

  // Scroll
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  // Focus input when chat opens
  useEffect(() => { if (chatOpen) setTimeout(() => inputRef.current?.focus(), 80) }, [chatOpen])

  // Resize the Electron bar window when chat opens/closes
  useEffect(() => {
    window.electronAPI?.resizeBar(BAR_W, chatOpen ? BAR_H + CHAT_H + 8 : BAR_H)
  }, [chatOpen])

  // ── Speech recognition ────────────────────────────────────────
  const startListening = useCallback(() => {
    // Web Speech API is non-functional in Electron — show dictation hint instead
    if (isElectron) { setShowMicTip(true); setTimeout(() => setShowMicTip(false), 4000); return }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return
    if (listeningRef.current && recognitionRef.current) return
    const r = new SR()
    r.lang = 'en-US'; r.interimResults = true; r.continuous = true
    r.onresult = (e: any) => setInput(Array.from(e.results as any[]).map((x: any) => x[0].transcript).join(''))
    r.onend = () => { if (listeningRef.current) { try { r.start() } catch {} } else setListening(false) }
    r.onerror = (e: any) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      listeningRef.current = false; setListening(false); recognitionRef.current = null
    }
    recognitionRef.current = r; listeningRef.current = true; setListening(true); r.start()
  }, [])

  const stopListening = useCallback(() => {
    listeningRef.current = false; setListening(false)
    recognitionRef.current?.abort(); recognitionRef.current = null
  }, [])

  const toggleMic = useCallback(() => {
    listeningRef.current ? stopListening() : startListening()
  }, [startListening, stopListening])

  // ── Send ──────────────────────────────────────────────────────
  const doSend = useCallback(async (text: string, keepMicOn: boolean) => {
    if (!text || streaming) return
    setInput('')
    if (keepMicOn && listeningRef.current) {
      listeningRef.current = false; recognitionRef.current?.abort(); recognitionRef.current = null
      setTimeout(() => startListening(), 80)
    } else if (!keepMicOn) { stopListening() }

    if (!chatOpen) setChatOpen(true)
    const history = messages.map(m => ({ role: m.role, content: m.content }))
    setMessages(prev => [...prev, { role: 'user', content: text }, { role: 'assistant', content: '', streaming: true }])
    setStreaming(true)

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
      setStreaming(false); inputRef.current?.focus()
    }
  }, [streaming, messages, startListening, stopListening, chatOpen])

  const send = useCallback(() => doSend(input.trim(), false), [input, doSend])
  const answer = useCallback(() => doSend(input.trim(), true), [input, doSend])

  // ── Screen share ───────────────────────────────────────────────
  const startScreenShare = useCallback(async () => {
    if (screenStreamRef.current?.active) return
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'monitor' } as any, audio: false })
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

  // Stable refs
  useEffect(() => { sendRef.current = send }, [send])
  useEffect(() => { answerRef.current = answer }, [answer])
  useEffect(() => { captureRef.current = captureAndSend }, [captureAndSend])

  // Hotkeys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && e.metaKey && e.shiftKey) { e.preventDefault(); captureRef.current() }
      else if (e.key === 'Enter' && e.metaKey && !e.shiftKey) { e.preventDefault(); answerRef.current() }
      else if (e.key === '0' && e.metaKey) { e.preventDefault(); setChatOpen(o => !o) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const endSession = () => {
    stopListening()
    if (screenKeepaliveRef.current) clearInterval(screenKeepaliveRef.current)
    screenStreamRef.current?.getTracks().forEach(t => t.stop())
    screenVideoRef.current?.remove()
    window.electronAPI?.closeBar()
  }

  const clearChat = () => { setMessages([]); setInput('') }

  // ── Render ─────────────────────────────────────────────────────
  return (
    // Outer wrapper: transparent, no background — lets the Electron transparent window show through
    <div className="p-[3px]" style={{ background: 'transparent', userSelect: 'none' }}>

      {/* ── Floating bar ─────────────────────────────────────── */}
      <div
        className="flex items-center bg-[#0f0f0f]/96 backdrop-blur-2xl border border-white/12 rounded-2xl shadow-2xl shadow-black/80"
        style={{
          // The whole bar is a drag region — OS moves the window natively
          // @ts-ignore
          WebkitAppRegion: 'drag',
          height: BAR_H - 6,
        }}
      >
        {/* Drag handle visual */}
        <div className="flex items-center px-2.5" style={{ WebkitAppRegion: 'drag' } as any}>
          <div className="grid grid-cols-2 gap-[3px]">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="w-[3px] h-[3px] rounded-full bg-slate-600" />
            ))}
          </div>
        </div>

        {/* All interactive controls must have no-drag */}
        <div className="flex items-center gap-0.5 flex-1" style={{ WebkitAppRegion: 'no-drag' } as any}>

          {/* 3-dot menu */}
          <div className="relative" style={{ WebkitAppRegion: 'no-drag' } as any}>
            <button
              onClick={() => setMenuOpen(m => !m)}
              className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/8 rounded-lg transition-colors text-sm"
            >
              ···
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute top-full left-0 mt-1.5 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl py-1.5 min-w-[160px] z-20">
                  <div className="px-3 py-1 text-[10px] text-slate-600 font-medium uppercase tracking-wider">Session</div>
                  <div className="h-px bg-white/6 mx-2 mb-1" />
                  <button
                    onClick={endSession}
                    className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-white/5 flex items-center gap-2 transition-colors"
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
              chatOpen ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-white/8 hover:text-white'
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
          <div className="relative">
            <button
              onClick={toggleMic}
              disabled={streaming}
              title={isElectron ? 'Voice input: enable macOS Dictation (System Settings → Keyboard → Dictation), then press Fn Fn in the text field below' : 'Toggle microphone'}
              className={`w-8 h-8 mr-1.5 rounded-xl flex items-center justify-center transition-all ${
                listening
                  ? 'bg-red-500 text-white'
                  : isElectron
                  ? 'text-slate-600 hover:text-slate-400 hover:bg-white/5'
                  : 'text-slate-500 hover:text-white hover:bg-white/8 disabled:opacity-40'
              }`}
            >
              {listening
                ? <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                : isElectron
                ? (
                  // Show Fn badge instead of mic icon to hint at dictation
                  <span className="text-[9px] font-bold font-mono leading-none">Fn</span>
                )
                : <MicIcon />
              }
            </button>
            {/* Tooltip shown when user clicks mic in Electron mode */}
            {showMicTip && (
              <div className="absolute bottom-full right-0 mb-2 w-56 bg-[#111] border border-white/15 rounded-xl px-3 py-2.5 text-[11px] text-slate-300 shadow-2xl z-50 leading-relaxed">
                <p className="font-semibold text-white mb-1">Use macOS Dictation</p>
                <p className="text-slate-400">1. Enable in <span className="text-white">System Settings → Keyboard → Dictation</span></p>
                <p className="text-slate-400 mt-0.5">2. Click the text field below, then press <span className="text-white font-mono">Fn Fn</span> to dictate</p>
              </div>
            )}
          </div>

          {/* Screen share indicator */}
          {screenShared && <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse mr-2" />}
        </div>
      </div>

      {/* ── Chat panel ─────────────────────────────────────────── */}
      {chatOpen && (
        <div
          className="mt-2 flex flex-col bg-[#0f0f0f]/96 backdrop-blur-2xl border border-white/12 rounded-2xl shadow-2xl overflow-hidden"
          style={{ height: CHAT_H, WebkitAppRegion: 'no-drag' } as any}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/8 flex-shrink-0">
            <div className="flex items-center gap-2">
              <AiAvatar />
              <div>
                <p className="text-xs font-semibold text-white leading-tight">Interview Assistant</p>
                {company && <p className="text-[10px] text-slate-600">{company}</p>}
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
                className="flex items-center gap-1 text-[10px] text-slate-600 hover:text-white disabled:opacity-30 px-2 h-6 rounded-lg hover:bg-white/6 transition-colors"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                </svg>
                Clear
              </button>
              <button onClick={() => setChatOpen(false)} className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-600 hover:text-white hover:bg-white/6 transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0">
            {messages.length === 0 && (
              <div className="h-full flex items-center justify-center opacity-25">
                <p className="text-xs text-slate-400 text-center">Type a question, speak it, or press ⌘⇧↵ to screenshot</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`flex items-start gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                {msg.role === 'assistant' ? <AiAvatar /> : (
                  <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center flex-shrink-0">
                    <svg className="w-2.5 h-2.5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                  </div>
                )}
                <div className={`max-w-[88%] px-3 py-2 rounded-2xl ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-sm text-sm' : 'bg-[#1a1a1a] text-slate-100 rounded-tl-sm border border-white/6'}`}>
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
            <div className={`flex items-center gap-2 bg-[#1a1a1a] border rounded-xl px-3 py-2 transition-colors ${streaming ? 'border-white/5' : 'border-white/10 focus-within:border-indigo-500/50'}`}>
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.metaKey && !e.shiftKey) { e.preventDefault(); sendRef.current() } }}
                placeholder={listening ? 'Listening…' : streaming ? 'Waiting…' : 'Type or speak…'}
                disabled={streaming}
                className="flex-1 bg-transparent text-sm text-white outline-none placeholder-slate-600 disabled:opacity-50"
              />
              <button onClick={toggleMic} disabled={streaming} className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors flex-shrink-0 ${listening ? 'bg-red-500 text-white' : 'text-slate-500 hover:text-white hover:bg-white/8 disabled:opacity-40'}`}>
                {listening ? <span className="w-2 h-2 bg-white rounded-full animate-pulse" /> : <MicIcon />}
              </button>
              <button onClick={() => sendRef.current()} disabled={streaming || !input.trim()} className="w-7 h-7 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 flex items-center justify-center transition-colors flex-shrink-0">
                <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                </svg>
              </button>
            </div>
            <p className="text-[10px] text-slate-700 mt-1 px-0.5">↵ send · ⌘↵ answer · ⌘⇧↵ screenshot</p>
          </div>
        </div>
      )}
    </div>
  )
}
