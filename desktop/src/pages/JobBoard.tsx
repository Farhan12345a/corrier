import { useState, useMemo, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getFeaturedJobs, getJobIntel } from '../lib/api'

interface Job {
  id: string
  title: string
  company: string
  location: string
  department?: string
  salary?: string | null
  remote: boolean
  description: string
  url: string
  posted_at: string
  source: string
}

interface JobIntel {
  reddit_sentiment: { positive: number; negative: number }
  hn_posts: Array<{ title: string; url: string; points: number }>
  summary: string
  red_flags: string[]
  green_flags: string[]
  interview_insights: string[]
}

type Source = 'all' | 'greenhouse' | 'ashby'
type SortKey = 'default' | 'company' | 'title'

const PER_PAGE = 20

const SOURCE_CONFIG: Record<string, { label: string; dot: string; badge: string }> = {
  greenhouse: { label: 'Greenhouse', dot: 'bg-emerald-400', badge: 'text-emerald-300 bg-emerald-900/40 border-emerald-700/50' },
  ashby:      { label: 'Ashby',      dot: 'bg-violet-400',  badge: 'text-violet-300 bg-violet-900/40 border-violet-700/50' },
  jsearch:    { label: 'Live',       dot: 'bg-yellow-400',  badge: 'text-yellow-300 bg-yellow-900/40 border-yellow-700/50' },
}

const AVATAR_PALETTE = [
  'bg-indigo-600', 'bg-violet-600', 'bg-blue-600', 'bg-cyan-600',
  'bg-teal-600', 'bg-green-600', 'bg-rose-600', 'bg-orange-600',
  'bg-pink-600', 'bg-sky-600',
]

function avatarClass(name: string) {
  return AVATAR_PALETTE[name.charCodeAt(0) % AVATAR_PALETTE.length]
}

function relativeDate(iso: string) {
  if (!iso) return ''
  const ms = Date.now() - new Date(iso).getTime()
  const days = Math.floor(ms / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return '1d ago'
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  return months === 1 ? '1mo ago' : `${months}mo ago`
}

function Pagination({
  page, total, perPage, onChange,
}: { page: number; total: number; perPage: number; onChange: (p: number) => void }) {
  const pages = Math.ceil(total / perPage)
  if (pages <= 1) return null

  const items: (number | '...')[] = []
  if (pages <= 7) {
    for (let i = 1; i <= pages; i++) items.push(i)
  } else {
    items.push(1)
    if (page > 4) items.push('...')
    for (let i = Math.max(2, page - 2); i <= Math.min(pages - 1, page + 2); i++) items.push(i)
    if (page < pages - 3) items.push('...')
    items.push(pages)
  }

  const btn = (label: React.ReactNode, p: number, active = false, disabled = false) => (
    <button
      key={String(label) + p}
      onClick={() => !disabled && onChange(p)}
      disabled={disabled}
      className={`min-w-[32px] h-8 px-2 rounded text-sm font-medium transition-colors ${
        active
          ? 'bg-indigo-600 text-white'
          : disabled
          ? 'text-slate-600 cursor-not-allowed'
          : 'text-slate-400 hover:text-white hover:bg-slate-700'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="flex items-center justify-center gap-1 pt-3 border-t border-slate-800/60">
      {btn('←', page - 1, false, page === 1)}
      {items.map((item, i) =>
        item === '...'
          ? <span key={`ellipsis-${i}`} className="text-slate-600 px-1">…</span>
          : btn(item, item, item === page)
      )}
      {btn('→', page + 1, false, page === pages)}
    </div>
  )
}

function IntelSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[70, 55, 80, 45, 65].map((w, i) => (
        <div key={i} className="h-3 bg-slate-700 rounded" style={{ width: `${w}%` }} />
      ))}
    </div>
  )
}

export default function JobBoard() {
  const [sourceFilter, setSourceFilter] = useState<Source>('all')
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [sortKey, setSortKey] = useState<SortKey>('default')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)

  const { data: allJobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ['featured-jobs'],
    queryFn: getFeaturedJobs,
    staleTime: 5 * 60 * 1000,
  })

  const { data: intel, isLoading: intelLoading } = useQuery<JobIntel>({
    queryKey: ['intel', selectedJob?.company],
    queryFn: () => getJobIntel(selectedJob!.company),
    enabled: !!selectedJob,
  })

  const filtered = useMemo(() => {
    let list = allJobs
    if (sourceFilter !== 'all') list = list.filter(j => j.source === sourceFilter)
    if (remoteOnly) list = list.filter(j => j.remote)
    if (keyword.trim()) {
      const q = keyword.toLowerCase().trim()
      list = list.filter(j =>
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        (j.department || '').toLowerCase().includes(q)
      )
    }
    if (sortKey === 'company') return [...list].sort((a, b) => a.company.localeCompare(b.company))
    if (sortKey === 'title') return [...list].sort((a, b) => a.title.localeCompare(b.title))
    return list
  }, [allJobs, sourceFilter, remoteOnly, keyword, sortKey])

  // Reset page when filters change
  useEffect(() => { setPage(1) }, [sourceFilter, remoteOnly, keyword, sortKey])

  const pageJobs = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const countBySource = useMemo(() => ({
    greenhouse: allJobs.filter(j => j.source === 'greenhouse').length,
    ashby: allJobs.filter(j => j.source === 'ashby').length,
  }), [allJobs])

  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div className="px-6 pt-6 pb-4 border-b border-slate-800 flex-shrink-0">
        <div className="flex items-end justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Job Board</h1>
            <p className="text-slate-500 text-sm mt-0.5">
              {isLoading ? 'Loading live listings…' : `${allJobs.length.toLocaleString()} open positions across 33 companies`}
            </p>
          </div>
          {/* Source legend */}
          {!isLoading && (
            <div className="flex items-center gap-4 text-xs text-slate-500">
              {(['greenhouse', 'ashby'] as const).map(s => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${SOURCE_CONFIG[s].dot}`} />
                  {SOURCE_CONFIG[s].label} · {countBySource[s]}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Keyword */}
          <div className="relative flex-1 min-w-48">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder="Filter by title, company, or department…"
              className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {keyword && (
              <button onClick={() => setKeyword('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                ✕
              </button>
            )}
          </div>

          {/* Source filter chips */}
          <div className="flex gap-1">
            {(['all', 'greenhouse', 'ashby'] as const).map(s => (
              <button
                key={s}
                onClick={() => setSourceFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  sourceFilter === s
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-600'
                }`}
              >
                {s !== 'all' && (
                  <span className={`w-1.5 h-1.5 rounded-full ${SOURCE_CONFIG[s].dot}`} />
                )}
                {s === 'all' ? 'All sources' : SOURCE_CONFIG[s].label}
              </button>
            ))}
          </div>

          {/* Remote toggle */}
          <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 cursor-pointer select-none text-sm">
            <div
              onClick={() => setRemoteOnly(v => !v)}
              className={`w-8 h-4 rounded-full transition-colors relative cursor-pointer ${remoteOnly ? 'bg-indigo-600' : 'bg-slate-600'}`}
            >
              <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${remoteOnly ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-slate-300">Remote only</span>
          </label>

          {/* Sort */}
          <select
            value={sortKey}
            onChange={e => setSortKey(e.target.value as SortKey)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="default">Default order</option>
            <option value="company">Sort: Company A–Z</option>
            <option value="title">Sort: Title A–Z</option>
          </select>

          {/* Result count */}
          <span className="text-sm text-slate-500 whitespace-nowrap">
            {filtered.length.toLocaleString()} result{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* ── Main panels ───────────────────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0">

        {/* Job list */}
        <div className="w-[380px] flex-shrink-0 flex flex-col border-r border-slate-800">
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {isLoading && (
              Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-24 bg-slate-800 rounded-xl animate-pulse" />
              ))
            )}
            {!isLoading && pageJobs.length === 0 && (
              <div className="flex flex-col items-center justify-center h-48 text-slate-500">
                <div className="text-3xl mb-2">🔎</div>
                <p className="text-sm">No jobs match your filters.</p>
                <button onClick={() => { setKeyword(''); setSourceFilter('all'); setRemoteOnly(false) }} className="mt-2 text-xs text-indigo-400 hover:text-indigo-300">
                  Clear filters
                </button>
              </div>
            )}
            {pageJobs.map(job => {
              const src = SOURCE_CONFIG[job.source]
              const isSelected = selectedJob?.id === job.id && selectedJob?.company === job.company
              return (
                <div
                  key={`${job.id}-${job.company}`}
                  onClick={() => setSelectedJob(job)}
                  className={`p-3.5 rounded-xl cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-indigo-950/60 border-indigo-500/70'
                      : 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Avatar */}
                    <div className={`w-9 h-9 rounded-lg ${avatarClass(job.company)} flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                      {job.company[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-semibold leading-snug truncate">{job.title}</p>
                      <p className="text-slate-400 text-xs mt-0.5">{job.company}{job.department ? ` · ${job.department}` : ''}</p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        {job.location && (
                          <span className="text-slate-500 text-xs truncate max-w-[140px]">📍 {job.location}</span>
                        )}
                        {job.remote && (
                          <span className="text-xs text-cyan-400 bg-cyan-900/30 border border-cyan-800/50 px-1.5 py-0.5 rounded-full">Remote</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2 pl-12">
                    {src ? (
                      <span className={`text-xs border px-2 py-0.5 rounded-full ${src.badge}`}>
                        {src.label}
                      </span>
                    ) : <span />}
                    {job.posted_at && (
                      <span className="text-xs text-slate-600">{relativeDate(job.posted_at)}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Pagination */}
          <div className="px-3 pb-3 flex-shrink-0">
            <Pagination page={page} total={filtered.length} perPage={PER_PAGE} onChange={setPage} />
          </div>
        </div>

        {/* Detail panel */}
        <div className="flex-1 overflow-y-auto">
          {selectedJob ? (
            <div className="p-6 space-y-5 max-w-3xl">
              {/* Job header */}
              <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-6">
                <div className="flex items-start gap-4">
                  <div className={`w-14 h-14 rounded-xl ${avatarClass(selectedJob.company)} flex items-center justify-center text-white font-bold text-xl flex-shrink-0`}>
                    {selectedJob.company[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-xl font-bold text-white leading-tight">{selectedJob.title}</h2>
                        <p className="text-indigo-400 font-medium mt-0.5">{selectedJob.company}</p>
                      </div>
                      {SOURCE_CONFIG[selectedJob.source] && (
                        <span className={`text-xs border px-2.5 py-1 rounded-full flex-shrink-0 ${SOURCE_CONFIG[selectedJob.source].badge}`}>
                          via {SOURCE_CONFIG[selectedJob.source].label}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 mt-3">
                      {selectedJob.location && (
                        <span className="flex items-center gap-1 text-sm text-slate-400">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          </svg>
                          {selectedJob.location}
                        </span>
                      )}
                      {selectedJob.department && (
                        <span className="text-xs text-slate-400 bg-slate-700/60 border border-slate-600/50 px-2.5 py-1 rounded-full">
                          {selectedJob.department}
                        </span>
                      )}
                      {selectedJob.remote && (
                        <span className="text-xs text-cyan-300 bg-cyan-900/30 border border-cyan-700/50 px-2.5 py-1 rounded-full">Remote</span>
                      )}
                      {selectedJob.salary && (
                        <span className="text-xs text-green-300 bg-green-900/30 border border-green-700/50 px-2.5 py-1 rounded-full">
                          {selectedJob.salary}
                        </span>
                      )}
                      {selectedJob.posted_at && (
                        <span className="text-xs text-slate-500 ml-auto">
                          Posted {relativeDate(selectedJob.posted_at)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-5 border-t border-slate-700/50">
                  <a
                    href={selectedJob.url || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors"
                  >
                    Apply Now
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              </div>

              {/* Description */}
              {selectedJob.description ? (
                <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-6">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">About this role</h3>
                  <div className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">
                    {selectedJob.description}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-6 text-center">
                  <p className="text-slate-500 text-sm">No description available for this posting.</p>
                  <a
                    href={selectedJob.url || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-2 text-indigo-400 hover:text-indigo-300 text-sm"
                  >
                    View full posting →
                  </a>
                </div>
              )}

              {/* Company Intel */}
              <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
                  Company Intel · {selectedJob.company}
                </h3>
                {intelLoading ? (
                  <IntelSkeleton />
                ) : intel ? (
                  <div className="space-y-5">
                    {/* Sentiment */}
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Reddit Sentiment</p>
                      <div className="flex gap-3">
                        <div className="flex-1 bg-green-900/20 border border-green-800/30 rounded-xl p-3 text-center">
                          <div className="text-2xl font-bold text-green-400">{intel.reddit_sentiment.positive}%</div>
                          <div className="text-xs text-slate-500 mt-0.5">Positive</div>
                        </div>
                        <div className="flex-1 bg-red-900/20 border border-red-800/30 rounded-xl p-3 text-center">
                          <div className="text-2xl font-bold text-red-400">{intel.reddit_sentiment.negative}%</div>
                          <div className="text-xs text-slate-500 mt-0.5">Negative</div>
                        </div>
                      </div>
                    </div>

                    {/* AI Summary */}
                    {intel.summary && (
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">AI Summary</p>
                        <p className="text-sm text-slate-300 leading-relaxed">{intel.summary}</p>
                      </div>
                    )}

                    {/* Flags */}
                    <div className="grid grid-cols-2 gap-4">
                      {intel.green_flags.length > 0 && (
                        <div>
                          <p className="text-xs text-green-400 uppercase tracking-wider mb-2">Green Flags</p>
                          <div className="space-y-1.5">
                            {intel.green_flags.map((f, i) => (
                              <p key={i} className="text-xs text-slate-300 flex gap-2">
                                <span className="flex-shrink-0">✅</span>{f}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                      {intel.red_flags.length > 0 && (
                        <div>
                          <p className="text-xs text-red-400 uppercase tracking-wider mb-2">Red Flags</p>
                          <div className="space-y-1.5">
                            {intel.red_flags.map((f, i) => (
                              <p key={i} className="text-xs text-slate-300 flex gap-2">
                                <span className="flex-shrink-0">🚩</span>{f}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Interview insights */}
                    {intel.interview_insights.length > 0 && (
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Interview Insights</p>
                        <div className="space-y-1.5">
                          {intel.interview_insights.map((insight, i) => (
                            <p key={i} className="text-xs text-slate-300 flex gap-2">
                              <span className="flex-shrink-0 text-yellow-400">💡</span>{insight}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* HN posts */}
                    {intel.hn_posts.length > 0 && (
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">On Hacker News</p>
                        <div className="space-y-1">
                          {intel.hn_posts.map((post, i) => (
                            <a
                              key={i}
                              href={post.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-between text-xs text-blue-400 hover:text-blue-300 px-2 py-1.5 rounded-lg hover:bg-slate-700/40 transition-colors"
                            >
                              <span className="truncate">{post.title}</span>
                              <span className="text-slate-600 ml-3 flex-shrink-0">{post.points}pts</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-slate-600 text-sm">Select a company to load intel.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center max-w-xs">
                <div className="w-16 h-16 bg-slate-800 border border-slate-700 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
                  🔍
                </div>
                <p className="text-white font-medium">Select a job</p>
                <p className="text-slate-500 text-sm mt-1">Click any listing on the left to see the full description and company intel.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
