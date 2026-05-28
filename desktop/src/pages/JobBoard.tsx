import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { searchJobs, getFeaturedJobs, getJobIntel } from '../lib/api'

interface Job {
  id: string
  title: string
  company: string
  location: string
  salary?: string
  remote: boolean
  description: string
  apply_url?: string
}

interface JobIntel {
  reddit_sentiment: { positive: number; negative: number }
  hn_posts: Array<{ title: string; url: string; points: number }>
  summary: string
  red_flags: string[]
  green_flags: string[]
  interview_insights: string[]
}

const FEATURED_COMPANIES = [
  { name: 'Stripe', icon: '💳', color: 'from-violet-900' },
  { name: 'Notion', icon: '📝', color: 'from-slate-700' },
  { name: 'Vercel', icon: '▲', color: 'from-slate-800' },
  { name: 'Linear', icon: '◆', color: 'from-blue-900' },
  { name: 'Figma', icon: '🎨', color: 'from-pink-900' },
]

function JobCard({
  job,
  selected,
  onSelect,
}: {
  job: Job
  selected: boolean
  onSelect: () => void
}) {
  return (
    <div
      onClick={onSelect}
      className={`p-4 border rounded-xl cursor-pointer transition-colors ${
        selected
          ? 'bg-indigo-900/30 border-indigo-500'
          : 'bg-slate-800 border-slate-700 hover:border-slate-600'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-white text-sm">{job.title}</h3>
          <p className="text-slate-400 text-xs mt-0.5">{job.company}</p>
        </div>
        <div className="flex gap-1.5 flex-wrap justify-end">
          {job.remote && (
            <span className="text-xs bg-cyan-900/50 text-cyan-300 border border-cyan-700/50 px-2 py-0.5 rounded-full">
              Remote
            </span>
          )}
          {job.salary && (
            <span className="text-xs bg-green-900/50 text-green-300 border border-green-700/50 px-2 py-0.5 rounded-full">
              {job.salary}
            </span>
          )}
        </div>
      </div>
      <p className="text-slate-500 text-xs mt-2">📍 {job.location}</p>
      <div className="flex gap-2 mt-3">
        <a
          href={job.apply_url ?? '#'}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded-lg transition-colors"
        >
          Apply
        </a>
        <button
          onClick={(e) => {
            e.stopPropagation()
          }}
          className="text-xs border border-slate-600 hover:border-slate-500 text-slate-300 px-3 py-1 rounded-lg transition-colors"
        >
          Save
        </button>
      </div>
    </div>
  )
}

function IntelSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[80, 60, 90, 50].map((w, i) => (
        <div key={i} className="h-4 bg-slate-700 rounded" style={{ width: `${w}%` }} />
      ))}
    </div>
  )
}

export default function JobBoard() {
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [remote, setRemote] = useState(false)
  const [searchParams, setSearchParams] = useState({ q: '', location: '', remote: false })
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [intelCompany, setIntelCompany] = useState<string | null>(null)

  const { data: searchResults, isFetching: searching } = useQuery<Job[]>({
    queryKey: ['jobs', searchParams],
    queryFn: () => searchJobs(searchParams.q, searchParams.location, searchParams.remote),
    enabled: !!(searchParams.q || searchParams.location),
  })

  const { data: featuredJobs } = useQuery<Job[]>({
    queryKey: ['featured-jobs'],
    queryFn: getFeaturedJobs,
  })

  const { data: intel, isLoading: intelLoading } = useQuery<JobIntel>({
    queryKey: ['intel', intelCompany],
    queryFn: () => getJobIntel(intelCompany!),
    enabled: !!intelCompany,
  })

  const handleSearch = () => {
    setSearchParams({ q: query, location, remote })
  }

  const handleSelectJob = (job: Job) => {
    setSelectedJob(job)
    setIntelCompany(job.company)
  }

  const jobs = searchResults ?? featuredJobs ?? []

  return (
    <div className="p-6 flex flex-col gap-6 h-full">
      <div>
        <h1 className="text-2xl font-bold text-white">Job Board</h1>
        <p className="text-slate-400 mt-1">Find your next opportunity</p>
      </div>

      {/* Search bar */}
      <div className="flex gap-2 flex-wrap">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Job title, skill, or keyword"
          className="flex-1 min-w-48 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
        />
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location"
          className="w-40 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
        />
        <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={remote}
            onChange={(e) => setRemote(e.target.checked)}
            className="accent-indigo-500"
          />
          <span className="text-sm text-slate-300">Remote</span>
        </label>
        <button
          onClick={handleSearch}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors"
        >
          {searching ? 'Searching…' : 'Search'}
        </button>
      </div>

      {/* Main area */}
      <div className="flex gap-4 flex-1 min-h-0">
        {/* Job list */}
        <div className="w-72 flex-shrink-0 overflow-y-auto space-y-3">
          {jobs.length === 0 && !searching && (
            <p className="text-slate-500 text-sm text-center py-8">
              Search for jobs above or browse featured companies below
            </p>
          )}
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              selected={selectedJob?.id === job.id}
              onSelect={() => handleSelectJob(job)}
            />
          ))}
        </div>

        {/* Detail + Intel */}
        <div className="flex-1 overflow-y-auto">
          {selectedJob ? (
            <div className="space-y-4">
              {/* Job detail */}
              <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                <h2 className="text-xl font-bold text-white">{selectedJob.title}</h2>
                <p className="text-indigo-400 font-medium mt-1">{selectedJob.company}</p>
                <div className="flex gap-2 mt-2 flex-wrap">
                  <span className="text-sm text-slate-400">📍 {selectedJob.location}</span>
                  {selectedJob.remote && (
                    <span className="text-xs bg-cyan-900/50 text-cyan-300 border border-cyan-700/50 px-2 py-0.5 rounded-full">
                      Remote
                    </span>
                  )}
                  {selectedJob.salary && (
                    <span className="text-xs bg-green-900/50 text-green-300 border border-green-700/50 px-2 py-0.5 rounded-full">
                      {selectedJob.salary}
                    </span>
                  )}
                </div>
                <p className="text-slate-300 text-sm mt-4 leading-relaxed">
                  {selectedJob.description}
                </p>
                <a
                  href={selectedJob.apply_url ?? '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-4 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition-colors"
                >
                  Apply Now →
                </a>
              </div>

              {/* Company Intel */}
              <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                <h2 className="font-semibold text-white mb-4">
                  Company Intel — {selectedJob.company}
                </h2>
                {intelLoading ? (
                  <IntelSkeleton />
                ) : intel ? (
                  <div className="space-y-4">
                    {/* Reddit sentiment */}
                    <div>
                      <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">
                        Reddit Sentiment
                      </p>
                      <div className="flex gap-3">
                        <div className="flex-1 bg-green-900/30 border border-green-700/30 rounded-lg p-3 text-center">
                          <div className="text-2xl font-bold text-green-400">
                            {intel.reddit_sentiment.positive}%
                          </div>
                          <div className="text-xs text-slate-400">Positive</div>
                        </div>
                        <div className="flex-1 bg-red-900/30 border border-red-700/30 rounded-lg p-3 text-center">
                          <div className="text-2xl font-bold text-red-400">
                            {intel.reddit_sentiment.negative}%
                          </div>
                          <div className="text-xs text-slate-400">Negative</div>
                        </div>
                      </div>
                    </div>

                    {/* Summary */}
                    <div>
                      <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">
                        AI Summary
                      </p>
                      <p className="text-sm text-slate-300 leading-relaxed">{intel.summary}</p>
                    </div>

                    {/* Flags */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-green-400 uppercase tracking-wider mb-2">
                          Green Flags
                        </p>
                        {intel.green_flags.map((f, i) => (
                          <p key={i} className="text-xs text-slate-300 flex gap-1 mb-1">
                            <span>✅</span> {f}
                          </p>
                        ))}
                      </div>
                      <div>
                        <p className="text-xs text-red-400 uppercase tracking-wider mb-2">
                          Red Flags
                        </p>
                        {intel.red_flags.map((f, i) => (
                          <p key={i} className="text-xs text-slate-300 flex gap-1 mb-1">
                            <span>🚩</span> {f}
                          </p>
                        ))}
                      </div>
                    </div>

                    {/* Interview insights */}
                    {intel.interview_insights.length > 0 && (
                      <div>
                        <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">
                          Interview Insights
                        </p>
                        <ul className="space-y-1">
                          {intel.interview_insights.map((insight, i) => (
                            <li key={i} className="text-xs text-slate-300 flex gap-2">
                              <span className="text-yellow-400">💡</span> {insight}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* HN posts */}
                    {intel.hn_posts.length > 0 && (
                      <div>
                        <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">
                          Hacker News
                        </p>
                        <div className="space-y-1">
                          {intel.hn_posts.map((post, i) => (
                            <a
                              key={i}
                              href={post.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-between text-xs text-blue-400 hover:text-blue-300 p-2 rounded hover:bg-slate-700/50"
                            >
                              <span className="truncate">{post.title}</span>
                              <span className="text-slate-500 ml-2 flex-shrink-0">
                                {post.points}pts
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500">
              <div className="text-center">
                <div className="text-4xl mb-2">🔍</div>
                <p>Select a job to see details and company intelligence</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Featured companies */}
      <div>
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Featured Companies
        </h2>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {FEATURED_COMPANIES.map((co) => (
            <button
              key={co.name}
              onClick={() => setIntelCompany(co.name)}
              className={`flex-shrink-0 flex flex-col items-center gap-2 bg-gradient-to-br ${co.color} to-slate-800 border border-slate-700 rounded-xl p-4 w-24 hover:border-slate-600 transition-colors`}
            >
              <span className="text-2xl">{co.icon}</span>
              <span className="text-xs text-slate-300 font-medium">{co.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
