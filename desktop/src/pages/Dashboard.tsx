import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../lib/store'
import { getStats, getInterviews } from '../lib/api'

const JOURNEY_STEPS = [
  'Resume',
  'LinkedIn',
  'Interview Prep',
  'Job Search',
  'Applications',
  'Offer',
]

interface StatCardProps {
  label: string
  value: number | string
  icon: string
  gradient: string
}

function StatCard({ label, value, icon, gradient }: StatCardProps) {
  return (
    <div className={`rounded-xl p-5 ${gradient} border border-slate-700`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
      </div>
      <div className="text-3xl font-bold text-white">{value}</div>
      <div className="text-sm text-slate-300 mt-1">{label}</div>
    </div>
  )
}

interface Interview {
  id: string
  company: string
  role: string
  date: string
  type: string
  status: string
}

export default function Dashboard() {
  const user = useStore((s) => s.user)
  const streak = useStore((s) => s.streak)
  const navigate = useNavigate()

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: getStats,
  })

  const { data: interviews } = useQuery<Interview[]>({
    queryKey: ['interviews'],
    queryFn: getInterviews,
  })

  const upcomingInterviews = (interviews ?? [])
    .filter((i) => new Date(i.date) >= new Date())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5)

  const totalApps = stats?.total_applications ?? 0
  const interviewsScheduled = stats?.interviews_scheduled ?? 0
  const offersReceived = stats?.offers_received ?? 0

  const progressStep = Math.min(
    5,
    totalApps > 0 ? 4 : interviewsScheduled > 0 ? 3 : streak > 0 ? 2 : 1
  )

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">
          {greeting}, {user?.full_name?.split(' ')[0] ?? 'there'} 👋
        </h1>
        <p className="text-slate-400 mt-1">Here's your career journey overview</p>
      </div>

      {/* Journey progress */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
          Your Journey
        </h2>
        <div className="flex items-center gap-1">
          {JOURNEY_STEPS.map((step, i) => (
            <div key={step} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                    i < progressStep
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : i === progressStep
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400'
                        : 'bg-slate-700 border-slate-600 text-slate-500'
                  }`}
                >
                  {i < progressStep ? '✓' : i + 1}
                </div>
                <span
                  className={`text-xs mt-1 text-center ${
                    i <= progressStep ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {step}
                </span>
              </div>
              {i < JOURNEY_STEPS.length - 1 && (
                <div
                  className={`h-0.5 flex-1 mx-1 transition-colors ${
                    i < progressStep ? 'bg-indigo-600' : 'bg-slate-700'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Applications"
          value={totalApps}
          icon="📋"
          gradient="bg-gradient-to-br from-indigo-900/60 to-slate-800"
        />
        <StatCard
          label="Interviews Scheduled"
          value={interviewsScheduled}
          icon="🗓️"
          gradient="bg-gradient-to-br from-violet-900/60 to-slate-800"
        />
        <StatCard
          label="Day Streak"
          value={`${streak} 🔥`}
          icon="⚡"
          gradient="bg-gradient-to-br from-orange-900/60 to-slate-800"
        />
        <StatCard
          label="Offers Received"
          value={offersReceived}
          icon="🎉"
          gradient="bg-gradient-to-br from-green-900/60 to-slate-800"
        />
      </div>

      {/* Upcoming interviews */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-700">
          <h2 className="font-semibold text-white">Upcoming Interviews</h2>
        </div>
        {upcomingInterviews.length === 0 ? (
          <div className="px-5 py-8 text-center text-slate-500">
            No upcoming interviews. Keep applying!
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="text-xs text-slate-400 uppercase border-b border-slate-700">
                <th className="text-left px-5 py-3">Company</th>
                <th className="text-left px-5 py-3">Role</th>
                <th className="text-left px-5 py-3">Date</th>
                <th className="text-left px-5 py-3">Type</th>
              </tr>
            </thead>
            <tbody>
              {upcomingInterviews.map((iv) => (
                <tr key={iv.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                  <td className="px-5 py-3 text-sm font-medium text-white">{iv.company}</td>
                  <td className="px-5 py-3 text-sm text-slate-300">{iv.role}</td>
                  <td className="px-5 py-3 text-sm text-slate-300">
                    {new Date(iv.date).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs bg-indigo-900/50 text-indigo-300 px-2 py-0.5 rounded-full">
                      {iv.type}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => navigate('/resume')}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            📄 Scan Resume
          </button>
          <button
            onClick={() => navigate('/interview')}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            🎙️ Practice Interview
          </button>
          <button
            onClick={() => navigate('/jobs')}
            className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            🔍 Search Jobs
          </button>
        </div>
      </div>
    </div>
  )
}
