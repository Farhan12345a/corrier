import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getNetworkingEvents, getOnlineNetworkingEvents, type NetworkingEvent } from '../lib/api'

type Tab = 'local' | 'online' | 'howto'

const SOURCE_CONFIG: Record<string, { label: string; color: string; dot: string; icon: string }> = {
  eventbrite: { label: 'Eventbrite', color: 'text-orange-300 bg-orange-900/30 border-orange-700/50', dot: 'bg-orange-400', icon: '🎫' },
  meetup:     { label: 'Meetup',     color: 'text-rose-300 bg-rose-900/30 border-rose-700/50',     dot: 'bg-rose-400',   icon: '🤝' },
  luma:       { label: 'Luma',       color: 'text-violet-300 bg-violet-900/30 border-violet-700/50', dot: 'bg-violet-400', icon: '✦' },
}

const SOURCE_SETUP: Record<string, { hint: string; url: string }> = {
  eventbrite: { hint: 'Personal OAuth token — Eventbrite developer portal', url: 'https://www.eventbrite.com/platform/api-keys' },
  meetup:     { hint: 'API key — requires Meetup Pro plan',                 url: 'https://www.meetup.com/meetup_api/' },
  luma:       { hint: 'API key — contact Lu.ma or check account settings',  url: 'https://lu.ma' },
}

const STRATEGIES = [
  { title: 'The 5-Minute Rule', body: 'Spend just 5 minutes each morning commenting on 3 posts from people in your target industry. Consistency beats perfection.' },
  { title: 'Informational Interviews', body: 'Request 15-minute "coffee chats" with people in roles you want. Ask about their journey, not for a job. 70% of jobs are filled through networking.' },
  { title: 'Give Before You Ask', body: 'Share valuable resources, congratulate connections on wins, and offer help before making any asks. Build goodwill first.' },
  { title: 'Alumni Network', body: 'Your university alumni network is one of the strongest assets you have. People are 3x more likely to respond to fellow alumni.' },
  { title: 'Follow-Up Mastery', body: 'Always follow up within 24-48 hours of meeting someone. Reference something specific from your conversation to make it memorable.' },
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

function formatDate(iso: string) {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  } catch {
    return ''
  }
}

function EventCard({ event }: { event: NetworkingEvent }) {
  const src = SOURCE_CONFIG[event.source]
  return (
    <div className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-4 flex flex-col gap-3 hover:border-slate-600 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-white text-sm leading-snug flex-1">{event.name}</h3>
        {src && (
          <span className={`text-xs border px-2 py-0.5 rounded-full flex-shrink-0 flex items-center gap-1 ${src.color}`}>
            {src.icon} {src.label}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {event.date && (
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {formatDate(event.date)}
          </span>
        )}
        {event.location && (
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            </svg>
            {event.location}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {event.online && (
          <span className="text-xs text-cyan-300 bg-cyan-900/30 border border-cyan-700/50 px-2 py-0.5 rounded-full">Virtual</span>
        )}
        {event.free && (
          <span className="text-xs text-green-300 bg-green-900/30 border border-green-700/50 px-2 py-0.5 rounded-full">Free</span>
        )}
        {event.attendees != null && event.attendees > 0 && (
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            {event.attendees.toLocaleString()} attending
          </span>
        )}
      </div>

      {event.description && (
        <p className="text-slate-400 text-xs leading-relaxed line-clamp-2">{event.description}</p>
      )}

      {event.url && (
        <a
          href={event.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 self-start text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg transition-colors font-medium"
        >
          Register →
        </a>
      )}
    </div>
  )
}

function ApiSetupBanner({ activeSources, onDismiss }: { activeSources: string[]; onDismiss: () => void }) {
  const allSources = ['eventbrite', 'meetup', 'luma']
  const missing = allSources.filter(s => !activeSources.includes(s))
  if (missing.length === 0) return null

  return (
    <div className="bg-amber-900/20 border border-amber-700/40 rounded-xl p-4">
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-amber-300 text-sm font-medium">Connect more event sources</p>
        <button
          onClick={onDismiss}
          className="text-slate-500 hover:text-slate-300 transition-colors flex-shrink-0 text-lg leading-none"
          aria-label="Dismiss"
        >
          ×
        </button>
      </div>
      <p className="text-amber-200/60 text-xs mb-3">Add API keys to <code className="bg-slate-700 px-1 rounded">backend/.env</code> to pull live events from these platforms:</p>
      <div className="space-y-2">
        {missing.map(s => {
          const setup = SOURCE_SETUP[s]
          const src = SOURCE_CONFIG[s]
          return (
            <div key={s} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`text-xs border px-2 py-0.5 rounded-full ${src.color}`}>
                  {src.icon} {src.label}
                </span>
                <span className="text-xs text-slate-500">{setup.hint}</span>
              </div>
              <a href={setup.url} target="_blank" rel="noreferrer" className="text-xs text-indigo-400 hover:text-indigo-300">
                Get key →
              </a>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TemplateCard({ template }: { template: typeof TEMPLATES[0] }) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(template.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center justify-between px-5 py-4 text-left">
        <span className="font-medium text-white text-sm">{template.title}</span>
        <span className="text-slate-500 text-xs">{expanded ? '▲' : '▼'}</span>
      </button>
      {expanded && (
        <div className="px-5 pb-4 border-t border-slate-700">
          <pre className="text-sm text-slate-300 whitespace-pre-wrap mt-3 font-sans leading-relaxed">{template.content}</pre>
          <button onClick={copy} className="mt-3 text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1.5 rounded-lg transition-colors">
            {copied ? '✓ Copied!' : 'Copy Template'}
          </button>
        </div>
      )}
    </div>
  )
}

export default function NetworkingHub() {
  const [tab, setTab] = useState<Tab>('local')
  const [cityInput, setCityInput] = useState('')
  const [searchCity, setSearchCity] = useState('')
  const [sourceFilter, setSourceFilter] = useState<string>('all')
  const [bannerDismissed, setBannerDismissed] = useState(false)

  const { data: localData, isLoading: loadingLocal } = useQuery({
    queryKey: ['networking-events', searchCity],
    queryFn: () => getNetworkingEvents(searchCity),
    enabled: !!searchCity,
  })

  const { data: onlineData, isLoading: loadingOnline } = useQuery({
    queryKey: ['networking-online'],
    queryFn: getOnlineNetworkingEvents,
    enabled: tab === 'online',
  })

  const localEvents = localData?.events ?? []
  const onlineEvents = onlineData?.events ?? []
  const activeSources = localData?.active_sources ?? onlineData?.active_sources ?? []

  const filteredLocal = useMemo(() =>
    sourceFilter === 'all' ? localEvents : localEvents.filter(e => e.source === sourceFilter),
    [localEvents, sourceFilter]
  )

  const filteredOnline = useMemo(() =>
    sourceFilter === 'all' ? onlineEvents : onlineEvents.filter(e => e.source === sourceFilter),
    [onlineEvents, sourceFilter]
  )

  const handleSearch = () => {
    if (cityInput.trim()) {
      setSearchCity(cityInput.trim())
      setTab('local')
    }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div className="px-6 pt-6 pb-4 border-b border-slate-800 flex-shrink-0">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Networking Hub</h1>
            <p className="text-slate-500 text-sm mt-0.5">Discover career events near you</p>
          </div>
          {activeSources.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {activeSources.map(s => SOURCE_CONFIG[s] && (
                <span key={s} className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className={`w-1.5 h-1.5 rounded-full ${SOURCE_CONFIG[s].dot}`} />
                  {SOURCE_CONFIG[s].label}
                </span>
              ))}
              <span className="text-xs text-slate-600">connected</span>
            </div>
          )}
        </div>

        {/* Location search */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            </svg>
            <input
              value={cityInput}
              onChange={e => setCityInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="Enter your city (e.g. San Francisco, New York, Austin)"
              className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={!cityInput.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            Find Events
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-4 border-b border-slate-800">
          {([
            { id: 'local', label: 'Local Events' },
            { id: 'online', label: 'Online Events' },
            { id: 'howto', label: 'How to Network' },
          ] as const).map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
                tab === t.id ? 'border-indigo-500 text-indigo-300' : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-6">

        {/* ── Local Events ── */}
        {tab === 'local' && (
          <div className="space-y-4 max-w-5xl">
            {!searchCity ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 bg-slate-800 border border-slate-700 rounded-2xl flex items-center justify-center text-2xl mb-4">📍</div>
                <p className="text-white font-medium">Enter your city above</p>
                <p className="text-slate-500 text-sm mt-1">We'll search Eventbrite, Meetup, and Luma for career and networking events near you.</p>
              </div>
            ) : loadingLocal ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-48 bg-slate-800 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <>
                {/* Source filter + count */}
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => setSourceFilter('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${sourceFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-white'}`}
                    >
                      All sources
                    </button>
                    {['eventbrite', 'meetup', 'luma'].filter(s => localEvents.some(e => e.source === s)).map(s => {
                      const src = SOURCE_CONFIG[s]
                      return (
                        <button
                          key={s}
                          onClick={() => setSourceFilter(s)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${sourceFilter === s ? 'bg-indigo-600 text-white' : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-white'}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${src.dot}`} />
                          {src.label}
                        </button>
                      )
                    })}
                  </div>
                  <span className="text-sm text-slate-500">
                    {filteredLocal.length} event{filteredLocal.length !== 1 ? 's' : ''} near {searchCity}
                  </span>
                </div>

                {!bannerDismissed && <ApiSetupBanner activeSources={activeSources} onDismiss={() => setBannerDismissed(true)} />}

                {filteredLocal.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-slate-400 text-sm">No events found near {searchCity}.</p>
                    <p className="text-slate-600 text-xs mt-1">Try a nearby major city, or check that your API keys are configured.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredLocal.map(event => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── Online Events ── */}
        {tab === 'online' && (
          <div className="space-y-4 max-w-5xl">
            {loadingOnline ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-48 bg-slate-800 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => setSourceFilter('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${sourceFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-white'}`}
                    >
                      All sources
                    </button>
                    {['eventbrite', 'meetup', 'luma'].filter(s => onlineEvents.some(e => e.source === s)).map(s => {
                      const src = SOURCE_CONFIG[s]
                      return (
                        <button
                          key={s}
                          onClick={() => setSourceFilter(s)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${sourceFilter === s ? 'bg-indigo-600 text-white' : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-white'}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${src.dot}`} />
                          {src.label}
                        </button>
                      )
                    })}
                  </div>
                  <span className="text-sm text-slate-500">{filteredOnline.length} online event{filteredOnline.length !== 1 ? 's' : ''}</span>
                </div>

                {!bannerDismissed && <ApiSetupBanner activeSources={activeSources} onDismiss={() => setBannerDismissed(true)} />}

                {filteredOnline.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-slate-400 text-sm">No online events found.</p>
                    <p className="text-slate-600 text-xs mt-1">Add Eventbrite or Luma API keys to see live events.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredOnline.map(event => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── How to Network ── */}
        {tab === 'howto' && (
          <div className="space-y-8 max-w-3xl">
            <div>
              <h2 className="text-base font-semibold text-white mb-3">Strategies</h2>
              <div className="space-y-3">
                {STRATEGIES.map((s, i) => (
                  <div key={i} className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex gap-3">
                    <span className="bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 rounded-lg px-2 py-0.5 text-xs font-bold flex-shrink-0 h-fit mt-0.5">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-white text-sm">{s.title}</p>
                      <p className="text-slate-400 text-sm mt-1 leading-relaxed">{s.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-base font-semibold text-white mb-3">Message Templates</h2>
              <div className="space-y-2">
                {TEMPLATES.map((t, i) => <TemplateCard key={i} template={t} />)}
              </div>
            </div>

            <div>
              <h2 className="text-base font-semibold text-white mb-3">Best Platforms</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { name: 'LinkedIn', icon: '💼', desc: 'Connect with professionals, join industry groups and follow companies.', url: 'https://linkedin.com' },
                  { name: 'Eventbrite', icon: '🎫', desc: 'Discover conferences, workshops, and career fairs near you.', url: 'https://eventbrite.com' },
                  { name: 'Meetup', icon: '🤝', desc: 'Find local tech meetups and professional networking events.', url: 'https://meetup.com' },
                  { name: 'Lu.ma', icon: '✦', desc: 'Curated community events — especially popular in tech and AI circles.', url: 'https://lu.ma' },
                  { name: 'Discord', icon: '🎮', desc: 'Join developer communities, tech servers, and job boards.', url: 'https://discord.com' },
                  { name: 'Twitter / X', icon: '🐦', desc: 'Engage with industry leaders, join Spaces, build your brand.', url: 'https://twitter.com' },
                ].map(p => (
                  <a key={p.name} href={p.url} target="_blank" rel="noreferrer"
                    className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-slate-600 transition-colors">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">{p.icon}</span>
                      <span className="font-semibold text-white text-sm">{p.name}</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{p.desc}</p>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
