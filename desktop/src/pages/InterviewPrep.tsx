import { useState, useRef, useEffect } from 'react'
import { createSession, getSessions, streamInterviewMessage } from '../lib/api'

const SESSION_TYPES = [
  {
    id: 'behavioral',
    label: 'Behavioral',
    icon: '🧠',
    description: 'STAR method questions about past experiences',
  },
  {
    id: 'technical',
    label: 'Technical',
    icon: '💻',
    description: 'Coding and system design challenges',
  },
  {
    id: 'leadership',
    label: 'Leadership',
    icon: '👥',
    description: 'Management and team situations',
  },
  {
    id: 'case',
    label: 'Case Study',
    icon: '📊',
    description: 'Business problem-solving scenarios',
  },
]

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface Session {
  id: string
  type: string
  created_at: string
}

export default function InterviewPrep() {
  const [selectedType, setSelectedType] = useState('behavioral')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [recording, setRecording] = useState(false)
  const [sessions, setSessions] = useState<Session[]>([])
  const [streamingContent, setStreamingContent] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)

  useEffect(() => {
    getSessions()
      .then(setSessions)
      .catch(() => {})
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  const handleStart = async () => {
    setLoading(true)
    try {
      const session = await createSession(selectedType)
      setSessionId(session.id)
      setSessions((prev) => [session, ...prev])
      setMessages([
        {
          role: 'assistant',
          content: `Welcome to your ${selectedType} interview practice! I'll be your interviewer today. Let's begin. Tell me about yourself and why you're interested in this opportunity.`,
        },
      ])
    } catch {
      alert('Failed to start session. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSend = async () => {
    if (!input.trim() || !sessionId || loading) return
    const userMessage: Message = { role: 'user', content: input }
    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)
    setStreamingContent('')

    let accumulated = ''
    try {
      await streamInterviewMessage(sessionId, userMessage.content, (chunk) => {
        accumulated += chunk
        setStreamingContent(accumulated)
      })
      setMessages((prev) => [...prev, { role: 'assistant', content: accumulated }])
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' },
      ])
    } finally {
      setStreamingContent('')
      setLoading(false)
    }
  }

  const handleMic = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop()
      setRecording(false)
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      const chunks: BlobPart[] = []

      mediaRecorder.ondataavailable = (e) => chunks.push(e.data)
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunks, { type: 'audio/webm' })
        const formData = new FormData()
        formData.append('audio', blob, 'recording.webm')

        try {
          const res = await fetch('http://localhost:8000/voice/transcribe', {
            method: 'POST',
            body: formData,
          })
          const data = await res.json()
          if (data.text) setInput(data.text)
        } catch {
          // silently ignore
        }
      }

      mediaRecorder.start()
      setRecording(true)
    } catch {
      alert('Microphone access denied.')
    }
  }

  const handleTTS = async (text: string) => {
    try {
      const res = await fetch('http://localhost:8000/voice/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      audio.play()
    } catch {
      // silently ignore
    }
  }

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-white">Interview Practice</h1>
        <p className="text-slate-400 mt-1">Practice with an AI interviewer</p>
      </div>

      <div className="flex gap-6 flex-1 min-h-0">
        {/* Left panel */}
        <div className="w-64 flex-shrink-0 flex flex-col gap-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Session Type
            </h2>
            <div className="space-y-2">
              {SESSION_TYPES.map((type) => (
                <button
                  key={type.id}
                  onClick={() => setSelectedType(type.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    selectedType === type.id
                      ? 'bg-indigo-600/20 border-indigo-500 text-white'
                      : 'border-slate-600 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium">
                    <span>{type.icon}</span>
                    {type.label}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{type.description}</p>
                </button>
              ))}
            </div>
            <button
              onClick={handleStart}
              disabled={loading}
              className="w-full mt-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors"
            >
              {loading ? 'Starting…' : 'Start Session'}
            </button>
          </div>

          {/* Session history */}
          {sessions.length > 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex-1 overflow-y-auto">
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
                History
              </h2>
              <div className="space-y-2">
                {sessions.map((s) => (
                  <div key={s.id} className="text-sm p-2 bg-slate-700/50 rounded-lg">
                    <p className="text-white capitalize">{s.type}</p>
                    <p className="text-slate-400 text-xs">
                      {new Date(s.created_at).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Chat panel */}
        <div className="flex-1 flex flex-col bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
          {!sessionId ? (
            <div className="flex-1 flex items-center justify-center text-slate-500">
              <div className="text-center">
                <div className="text-4xl mb-2">🎙️</div>
                <p>Select a session type and click "Start Session"</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-xl px-4 py-3 text-sm ${
                        msg.role === 'user'
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {msg.content}
                      {msg.role === 'assistant' && (
                        <button
                          onClick={() => handleTTS(msg.content)}
                          className="ml-2 text-slate-400 hover:text-slate-200 text-xs"
                          title="Text to speech"
                        >
                          🔊
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {streamingContent && (
                  <div className="flex justify-start">
                    <div className="max-w-[80%] bg-slate-700 text-slate-200 rounded-xl px-4 py-3 text-sm">
                      {streamingContent}
                      <span className="inline-block w-1 h-4 bg-slate-400 animate-pulse ml-0.5" />
                    </div>
                  </div>
                )}
                {loading && !streamingContent && (
                  <div className="flex justify-start">
                    <div className="bg-slate-700 rounded-xl px-4 py-3">
                      <div className="flex gap-1">
                        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" />
                        <span
                          className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"
                          style={{ animationDelay: '0.1s' }}
                        />
                        <span
                          className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"
                          style={{ animationDelay: '0.2s' }}
                        />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="border-t border-slate-700 p-4 flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  placeholder="Type your answer…"
                  className="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
                <button
                  onClick={handleMic}
                  className={`p-2.5 rounded-lg border transition-colors ${
                    recording
                      ? 'bg-red-600 border-red-500 text-white animate-pulse'
                      : 'border-slate-600 text-slate-400 hover:text-white hover:border-slate-500'
                  }`}
                  title={recording ? 'Stop recording' : 'Record audio'}
                >
                  🎙️
                </button>
                <button
                  onClick={handleSend}
                  disabled={loading || !input.trim()}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors"
                >
                  Send
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
