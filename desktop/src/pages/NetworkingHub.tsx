import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getEvents, getOnlineEvents } from '../lib/api'

type Tab = 'week' | 'online' | 'howto'

interface Event {
  id: string
  name: string
  date: string
  location: string
  description: string
  url?: string
}

const PLATFORMS = [
  {
    name: 'LinkedIn',
    icon: '💼',
    description: 'Connect with professionals, join industry groups, and follow companies.',
    url: 'https://linkedin.com',
  },
  {
    name: 'Meetup',
    icon: '🤝',
    description: 'Find local tech meetups and professional networking events.',
    url: 'https://meetup.com',
  },
  {
    name: 'Eventbrite',
    icon: '🎫',
    description: 'Discover conferences, workshops, and career fairs near you.',
    url: 'https://eventbrite.com',
  },
  {
    name: 'Twitter / X',
    icon: '🐦',
    description: 'Engage with industry leaders, join Twitter Spaces, build your brand.',
    url: 'https://twitter.com',
  },
  {
    name: 'Discord',
    icon: '🎮',
    description: 'Join developer communities, tech servers, and job boards.',
    url: 'https://discord.com',
  },
]

const STRATEGIES = [
  {
    title: 'The 5-Minute Rule',
    description:
      'Spend just 5 minutes each morning commenting on 3 posts from people in your target industry. Consistency beats perfection.',
  },
  {
    title: 'Informational Interviews',
    description:
      'Request 15-minute "coffee chats" with people in roles you want. Ask about their journey, not for a job. 70% of jobs are filled through networking.',
  },
  {
    title: 'Give Before You Ask',
    description:
      'Share valuable resources, congratulate connections on wins, and offer help before making any asks. Build goodwill first.',
  },
  {
    title: 'Alumni Network',
    description:
      'Your university alumni network is one of the strongest assets you have. People are 3x more likely to respond to fellow alumni.',
  },
  {
    title: 'Follow-Up Mastery',
    description:
      'Always follow up within 24-48 hours of meeting someone. Reference something specific from your conversation to make it memorable.',
  },
]

const TEMPLATES = [
  {
    title: 'Cold Outreach — LinkedIn',
    content: `Hi [Name],

I came across your profile and was really impressed by your work at [Company]. I'm currently [your situation] and would love to learn more about your experience in [industry/role].

Would you be open to a 15-minute virtual coffee chat? I promise to be respectful of your time.

Thanks so much,
[Your Name]`,
  },
  {
    title: 'Post-Event Follow-Up',
    content: `Hi [Name],

Great meeting you at [Event] last week! I really enjoyed our conversation about [topic you discussed].

I'd love to stay in touch and continue the conversation. Would you be open to connecting here on LinkedIn?

Best,
[Your Name]`,
  },
  {
    title: 'Alumni Network Outreach',
    content: `Hi [Name],

I noticed we're both alumni of [University] — go [mascot]! I'm currently exploring opportunities in [field] and found your career path from [school] to [company] incredibly inspiring.

Would you be willing to share a few minutes of your time for a quick chat?

Warmly,
[Your Name]`,
  },
]

function EventCard({ event, virtual }: { event: Event; virtual?: boolean }) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-white text-sm">{event.name}</h3>
        {virtual && (
          <span className="text-xs bg-cyan-900/50 text-cyan-300 border border-cyan-700/50 px-2 py-0.5 rounded-full flex-shrink-0">
            Virtual
          </span>
        )}
      </div>
      <p className="text-slate-400 text-xs mt-1">
        📅 {new Date(event.date).toLocaleDateString()} &nbsp;|&nbsp; 📍 {event.location}
      </p>
      <p className="text-slate-300 text-sm mt-2">{event.description}</p>
      {event.url && (
        <a
          href={event.url}
          target="_blank"
          rel="noreferrer"
          className="inline-block mt-3 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg transition-colors"
        >
          Register →
        </a>
      )}
    </div>
  )
}

function TemplateCard({ template }: { template: (typeof TEMPLATES)[0] }) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)

  const copy = () => {
    navigator.clipboard.writeText(template.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-4 text-left"
      >
        <span className="font-medium text-white text-sm">{template.title}</span>
        <span className="text-slate-400 text-xs">{expanded ? '▲' : '▼'}</span>
      </button>
      {expanded && (
        <div className="px-5 pb-4 border-t border-slate-700">
          <pre className="text-sm text-slate-300 whitespace-pre-wrap mt-3 font-sans leading-relaxed">
            {template.content}
          </pre>
          <button
            onClick={copy}
            className="mt-3 text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
          >
            {copied ? '✓ Copied!' : 'Copy Template'}
          </button>
        </div>
      )}
    </div>
  )
}

export default function NetworkingHub() {
  const [tab, setTab] = useState<Tab>('week')
  const [city, setCity] = useState('')
  const [searchCity, setSearchCity] = useState('')

  const { data: localEvents = [], isLoading: loadingLocal } = useQuery<Event[]>({
    queryKey: ['events', searchCity],
    queryFn: () => getEvents(searchCity),
    enabled: !!searchCity,
  })

  const { data: onlineEvents = [], isLoading: loadingOnline } = useQuery<Event[]>({
    queryKey: ['online-events'],
    queryFn: getOnlineEvents,
    enabled: tab === 'online',
  })

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Networking Hub</h1>
        <p className="text-slate-400 mt-1">Build meaningful connections</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-700">
        {(
          [
            { id: 'week', label: 'This Week' },
            { id: 'online', label: 'Online Events' },
            { id: 'howto', label: 'How to Network' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id
                ? 'border-indigo-500 text-indigo-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* This Week */}
      {tab === 'week' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter your city (e.g. San Francisco)"
              className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            />
            <button
              onClick={() => setSearchCity(city)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              Search
            </button>
          </div>
          {loadingLocal ? (
            <div className="flex items-center gap-2 text-slate-400">
              <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              Finding events…
            </div>
          ) : localEvents.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8">
              {searchCity ? 'No events found in this area.' : 'Enter a city to search for events.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {localEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Online Events */}
      {tab === 'online' && (
        <div className="space-y-4">
          {loadingOnline ? (
            <div className="flex items-center gap-2 text-slate-400">
              <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              Loading online events…
            </div>
          ) : onlineEvents.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8">No online events found.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {onlineEvents.map((event) => (
                <EventCard key={event.id} event={event} virtual />
              ))}
            </div>
          )}
        </div>
      )}

      {/* How to Network */}
      {tab === 'howto' && (
        <div className="space-y-6">
          {/* Platforms */}
          <div>
            <h2 className="font-semibold text-white mb-3">Platforms</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {PLATFORMS.map((p) => (
                <a
                  key={p.name}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-slate-600 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">{p.icon}</span>
                    <span className="font-semibold text-white text-sm">{p.name}</span>
                  </div>
                  <p className="text-xs text-slate-400">{p.description}</p>
                </a>
              ))}
            </div>
          </div>

          {/* Strategies */}
          <div>
            <h2 className="font-semibold text-white mb-3">Strategies</h2>
            <div className="space-y-3">
              {STRATEGIES.map((s, i) => (
                <div
                  key={i}
                  className="bg-slate-800 border border-slate-700 rounded-xl p-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 rounded-lg px-2 py-0.5 text-xs font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="font-semibold text-white text-sm">{s.title}</h3>
                      <p className="text-slate-400 text-sm mt-1">{s.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Templates */}
          <div>
            <h2 className="font-semibold text-white mb-3">Message Templates</h2>
            <div className="space-y-2">
              {TEMPLATES.map((t, i) => (
                <TemplateCard key={i} template={t} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
