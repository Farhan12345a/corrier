import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getStats, getGoals, updateGoals, logActivity } from '../lib/api'
import { useStore } from '../lib/store'

interface GoalData {
  applications: { target: number; current: number }
  mock_interviews: { target: number; current: number }
  networking: { target: number; current: number }
  study_sessions: { target: number; current: number }
}

interface StatsData {
  streak: number
  heatmap: Record<string, number>
  badges: Array<{ id: string; label: string; earned: boolean; icon: string }>
}

const BADGES = [
  { id: 'first_app', label: 'First Application', icon: '📋' },
  { id: 'streak_5', label: '5-Day Streak', icon: '🔥' },
  { id: 'streak_10', label: '10-Day Streak', icon: '⚡' },
  { id: 'apps_10', label: '10 Applications', icon: '🎯' },
  { id: 'apps_25', label: '25 Applications', icon: '📈' },
  { id: 'first_interview', label: 'First Interview', icon: '🎙️' },
  { id: 'networker', label: 'Networker', icon: '🤝' },
  { id: 'offer', label: 'Offer Received', icon: '🎉' },
]

function HeatmapCell({ count, date }: { count: number; date: string }) {
  const intensity =
    count === 0
      ? 'bg-slate-800'
      : count < 2
        ? 'bg-green-900'
        : count < 4
          ? 'bg-green-700'
          : count < 6
            ? 'bg-green-500'
            : 'bg-green-400'

  return (
    <div
      className={`w-3 h-3 rounded-sm ${intensity} cursor-pointer group relative`}
      title={`${date}: ${count} activities`}
    />
  )
}

function Heatmap({ data }: { data: Record<string, number> }) {
  const weeks: Array<Array<{ date: string; count: number }>> = []
  const today = new Date()

  for (let w = 25; w >= 0; w--) {
    const week: Array<{ date: string; count: number }> = []
    for (let d = 6; d >= 0; d--) {
      const date = new Date(today)
      date.setDate(today.getDate() - (w * 7 + d))
      const key = date.toISOString().split('T')[0]
      week.push({ date: key, count: data[key] ?? 0 })
    }
    weeks.push(week)
  }

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day) => (
              <HeatmapCell key={day.date} count={day.count} date={day.date} />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-2">
        <span className="text-xs text-slate-500">Less</span>
        {['bg-slate-800', 'bg-green-900', 'bg-green-700', 'bg-green-500', 'bg-green-400'].map(
          (c, i) => (
            <div key={i} className={`w-3 h-3 rounded-sm ${c}`} />
          )
        )}
        <span className="text-xs text-slate-500">More</span>
      </div>
    </div>
  )
}

export default function PersistenceHub() {
  const streak = useStore((s) => s.streak)
  const qc = useQueryClient()

  const { data: stats } = useQuery<StatsData>({
    queryKey: ['stats'],
    queryFn: getStats as () => Promise<StatsData>,
  })

  const { data: goals } = useQuery<GoalData>({
    queryKey: ['goals'],
    queryFn: getGoals,
  })

  const logMut = useMutation({
    mutationFn: logActivity,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stats'] })
      qc.invalidateQueries({ queryKey: ['goals'] })
    },
  })

  const updateGoalsMut = useMutation({
    mutationFn: (data: Record<string, unknown>) => updateGoals(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
  })

  const heatmapData = stats?.heatmap ?? {}
  const earnedBadgeIds = (stats?.badges ?? [])
    .filter((b) => b.earned)
    .map((b) => b.id)

  const GOALS = [
    {
      key: 'applications',
      label: 'Applications',
      icon: '📋',
      type: 'application',
    },
    {
      key: 'mock_interviews',
      label: 'Mock Interviews',
      icon: '🎙️',
      type: 'mock_interview',
    },
    {
      key: 'networking',
      label: 'Networking',
      icon: '🤝',
      type: 'networking',
    },
    {
      key: 'study_sessions',
      label: 'Study Sessions',
      icon: '📚',
      type: 'study',
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Persistence Hub</h1>
        <p className="text-slate-400 mt-1">Track your consistency and momentum</p>
      </div>

      {/* Streak counter */}
      <div className="bg-gradient-to-br from-orange-900/50 to-slate-800 border border-slate-700 rounded-xl p-6 flex items-center gap-5">
        <div className="text-6xl">🔥</div>
        <div>
          <div className="text-5xl font-bold text-white">{stats?.streak ?? streak}</div>
          <div className="text-orange-300 font-medium mt-1">day streak</div>
          <p className="text-slate-400 text-sm mt-1">Keep going! Consistency is everything.</p>
        </div>
      </div>

      {/* Heatmap */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h2 className="font-semibold text-white mb-4">Activity Heatmap</h2>
        <Heatmap data={heatmapData} />
      </div>

      {/* Weekly goals */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h2 className="font-semibold text-white mb-4">Weekly Goals</h2>
        <div className="space-y-4">
          {GOALS.map((goal) => {
            const current =
              goals?.[goal.key as keyof GoalData]?.current ?? 0
            const target =
              goals?.[goal.key as keyof GoalData]?.target ?? 5
            const pct = Math.min(100, (current / target) * 100)

            return (
              <div key={goal.key}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span>{goal.icon}</span>
                    <span className="text-sm text-slate-300 font-medium">{goal.label}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-slate-400">
                      {current} / {target}
                    </span>
                    <button
                      onClick={() => logMut.mutate(goal.type)}
                      disabled={logMut.isPending}
                      className="text-xs bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-3 py-1 rounded-lg transition-colors"
                    >
                      Log Activity
                    </button>
                  </div>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
                      pct >= 100 ? 'bg-green-500' : pct >= 50 ? 'bg-indigo-500' : 'bg-slate-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
        <button
          onClick={() =>
            updateGoalsMut.mutate({
              applications: { target: 10 },
              mock_interviews: { target: 5 },
              networking: { target: 8 },
              study_sessions: { target: 7 },
            })
          }
          className="mt-4 text-xs text-slate-400 hover:text-slate-200"
        >
          Update Goals
        </button>
      </div>

      {/* Badges */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h2 className="font-semibold text-white mb-4">Milestone Badges</h2>
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
          {BADGES.map((badge) => {
            const earned = earnedBadgeIds.includes(badge.id)
            return (
              <div
                key={badge.id}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-colors ${
                  earned
                    ? 'bg-indigo-900/30 border-indigo-500/50'
                    : 'bg-slate-700/30 border-slate-700 opacity-40'
                }`}
                title={badge.label}
              >
                <span className="text-2xl">{badge.icon}</span>
                <span className="text-xs text-center text-slate-300 leading-tight">
                  {badge.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
