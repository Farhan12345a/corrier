import { useState, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getNewsFeed } from '../lib/api'

type Category = 'All' | 'Hiring' | 'Tech' | 'Career' | 'Salaries' | 'Community'

const CATEGORIES: Category[] = ['All', 'Hiring', 'Tech', 'Career', 'Salaries', 'Community']

const CATEGORY_COLORS: Record<Category, string> = {
  All: 'bg-slate-700 text-slate-300',
  Hiring: 'bg-blue-900/50 text-blue-300',
  Tech: 'bg-violet-900/50 text-violet-300',
  Career: 'bg-indigo-900/50 text-indigo-300',
  Salaries: 'bg-green-900/50 text-green-300',
  Community: 'bg-orange-900/50 text-orange-300',
}

interface NewsItem {
  id: string
  title: string
  summary: string
  source: string
  source_icon?: string
  url: string
  category: Category
  published_at: string
}

interface TrendingTopic {
  keyword: string
  count: number
}

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr)
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

function NewsCard({ item }: { item: NewsItem }) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-lg">{item.source_icon ?? '📰'}</span>
        <span className="text-xs text-slate-400">{item.source}</span>
        <span className="text-slate-600">•</span>
        <span className="text-xs text-slate-500">{timeAgo(item.published_at)}</span>
        <span
          className={`ml-auto text-xs px-2 py-0.5 rounded-full ${CATEGORY_COLORS[item.category] ?? CATEGORY_COLORS.All}`}
        >
          {item.category}
        </span>
      </div>
      <h3 className="font-semibold text-white text-sm leading-snug">{item.title}</h3>
      <p className="text-slate-400 text-sm mt-2 leading-relaxed">{item.summary}</p>
      <a
        href={item.url}
        target="_blank"
        rel="noreferrer"
        className="inline-block mt-3 text-xs text-indigo-400 hover:text-indigo-300 font-medium"
      >
        Read more →
      </a>
    </div>
  )
}

const QUICK_LINKS = [
  { label: 'Levels.fyi Salaries', url: 'https://levels.fyi' },
  { label: 'HN Who Is Hiring', url: 'https://news.ycombinator.com' },
  { label: 'LinkedIn Jobs', url: 'https://linkedin.com/jobs' },
  { label: 'Glassdoor Reviews', url: 'https://glassdoor.com' },
  { label: 'AngelList Startups', url: 'https://angel.co' },
]

export default function NewsHub() {
  const [category, setCategory] = useState<Category>('All')
  const qc = useQueryClient()

  const { data, isLoading } = useQuery<{ items: NewsItem[]; trending: TrendingTopic[] }>({
    queryKey: ['news', category],
    queryFn: () => getNewsFeed(category === 'All' ? undefined : category),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      qc.invalidateQueries({ queryKey: ['news'] })
    }, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [qc])

  const items = data?.items ?? []
  const trending = data?.trending ?? []

  return (
    <div className="p-6">
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-white">Career News</h1>
        <p className="text-slate-400 mt-1">Stay ahead of the market</p>
      </div>

      <div className="flex gap-6">
        {/* Main feed */}
        <div className="flex-1 space-y-4">
          {/* Category filters */}
          <div className="flex gap-2 flex-wrap">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                  category === cat
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'border-slate-700 text-slate-400 hover:text-white hover:border-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-slate-800 border border-slate-700 rounded-xl p-5 animate-pulse"
                >
                  <div className="h-3 bg-slate-700 rounded w-1/4 mb-3" />
                  <div className="h-4 bg-slate-700 rounded w-3/4 mb-2" />
                  <div className="h-3 bg-slate-700 rounded w-full mb-1" />
                  <div className="h-3 bg-slate-700 rounded w-2/3" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-10 text-slate-500">
              No news found for this category.
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <NewsCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-64 flex-shrink-0 space-y-4">
          {/* Trending topics */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <h2 className="font-semibold text-white text-sm mb-3">🔥 Trending Topics</h2>
            {trending.length === 0 ? (
              <p className="text-slate-500 text-xs">Loading trends…</p>
            ) : (
              <div className="space-y-2">
                {trending.slice(0, 5).map((t, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 w-4">{i + 1}</span>
                      <span className="text-sm text-slate-300">{t.keyword}</span>
                    </div>
                    <span className="text-xs text-slate-500">{t.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick links */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <h2 className="font-semibold text-white text-sm mb-3">🔗 Quick Links</h2>
            <div className="space-y-2">
              {QUICK_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-sm text-indigo-400 hover:text-indigo-300 transition-colors py-0.5"
                >
                  {link.label} →
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
