import { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getRecruiters, getMessages, sendRecruiterMessage, sendIntro } from '../lib/api'

interface Recruiter {
  id: string
  name: string
  company: string
  role: string
  active: boolean
  response_rate: number
  last_active: string
  initials?: string
}

interface Message {
  id: string
  sender: 'user' | 'recruiter'
  content: string
  timestamp: string
}

function Avatar({ initials, active }: { initials: string; active: boolean }) {
  return (
    <div className="relative flex-shrink-0">
      <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-sm font-bold text-white">
        {initials}
      </div>
      {active && (
        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-slate-800" />
      )}
    </div>
  )
}

export default function RecruiterChat() {
  const [selectedRecruiter, setSelectedRecruiter] = useState<Recruiter | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { data: recruiters = [] } = useQuery<Recruiter[]>({
    queryKey: ['recruiters'],
    queryFn: getRecruiters,
  })

  useEffect(() => {
    if (selectedRecruiter) {
      getMessages(selectedRecruiter.id)
        .then(setMessages)
        .catch(() => setMessages([]))
    }
  }, [selectedRecruiter])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || !selectedRecruiter || sending) return
    const content = input
    setInput('')
    const optimistic: Message = {
      id: Date.now().toString(),
      sender: 'user',
      content,
      timestamp: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimistic])
    setSending(true)
    try {
      await sendRecruiterMessage(selectedRecruiter.id, content)
    } catch {
      // keep optimistic
    } finally {
      setSending(false)
    }
  }

  const handleIntro = async () => {
    if (!selectedRecruiter) return
    setSending(true)
    try {
      const data = await sendIntro(selectedRecruiter.id)
      const msg: Message = {
        id: Date.now().toString(),
        sender: 'user',
        content: data.message ?? 'AI intro sent.',
        timestamp: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, msg])
    } catch {
      alert('Failed to generate intro.')
    } finally {
      setSending(false)
    }
  }

  const formatTime = (ts: string) => {
    try {
      return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } catch {
      return ts
    }
  }

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-white">Recruiter Chat</h1>
        <p className="text-slate-400 mt-1">Connect with recruiters</p>
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        {/* Recruiter list */}
        <div className="w-72 flex-shrink-0 flex flex-col bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-700">
            <p className="text-sm font-semibold text-slate-300">Recruiters</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {recruiters.length === 0 ? (
              <p className="text-slate-500 text-sm text-center p-6">No recruiters yet</p>
            ) : (
              recruiters.map((r) => {
                const initials =
                  r.initials ??
                  r.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)
                return (
                  <button
                    key={r.id}
                    onClick={() => setSelectedRecruiter(r)}
                    className={`w-full flex items-center gap-3 p-4 border-b border-slate-700/50 text-left transition-colors ${
                      selectedRecruiter?.id === r.id
                        ? 'bg-indigo-900/30'
                        : 'hover:bg-slate-700/30'
                    }`}
                  >
                    <Avatar initials={initials} active={r.active} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{r.name}</p>
                      <p className="text-xs text-slate-400 truncate">
                        {r.role} @ {r.company}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-slate-500">
                          {r.response_rate}% response
                        </span>
                        <span className="text-xs text-slate-600">•</span>
                        <span className="text-xs text-slate-500">{r.last_active}</span>
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Message thread */}
        <div className="flex-1 flex flex-col bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
          {!selectedRecruiter ? (
            <div className="flex-1 flex items-center justify-center text-slate-500">
              <div className="text-center">
                <div className="text-4xl mb-2">💬</div>
                <p>Select a recruiter to start chatting</p>
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-700 flex items-center gap-3">
                <Avatar
                  initials={selectedRecruiter.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)}
                  active={selectedRecruiter.active}
                />
                <div>
                  <p className="font-semibold text-white">{selectedRecruiter.name}</p>
                  <p className="text-xs text-slate-400">
                    {selectedRecruiter.role} @ {selectedRecruiter.company}
                  </p>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 && (
                  <p className="text-center text-slate-500 text-sm py-4">
                    No messages yet. Start the conversation!
                  </p>
                )}
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[75%] rounded-xl px-4 py-2.5 ${
                        msg.sender === 'user'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      <p className="text-sm">{msg.content}</p>
                      <p className="text-xs mt-1 opacity-60">{formatTime(msg.timestamp)}</p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="border-t border-slate-700 p-4 flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Type a message…"
                  className="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
                <button
                  onClick={handleIntro}
                  disabled={sending}
                  className="border border-indigo-600 text-indigo-300 hover:text-indigo-200 hover:border-indigo-500 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
                >
                  AI Intro
                </button>
                <button
                  onClick={handleSend}
                  disabled={sending || !input.trim()}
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
