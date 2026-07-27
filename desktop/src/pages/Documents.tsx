import { useEffect, useState } from 'react'
import { getResumeScans } from '../lib/api'

interface Scan {
  id: string
  filename: string
  created_at: string
  score?: number
}

export default function Documents() {
  const [scans, setScans] = useState<Scan[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getResumeScans()
      .then(setScans)
      .catch(() => setScans([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-2">My Documents</h1>
      <p className="text-slate-400 text-sm mb-8">Your uploaded resumes and scanned documents.</p>

      {loading ? (
        <div className="text-slate-500 text-sm">Loading...</div>
      ) : scans.length === 0 ? (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-10 text-center">
          <div className="text-4xl mb-3">📄</div>
          <p className="text-slate-400 mb-2">No documents yet</p>
          <p className="text-slate-500 text-sm">
            Upload a resume from the{' '}
            <a href="/resume" className="text-indigo-400 hover:text-indigo-300">
              Resume Scanner
            </a>{' '}
            to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {scans.map((scan) => (
            <div
              key={scan.id}
              className="bg-slate-800 border border-slate-700 rounded-xl px-5 py-4 flex items-center gap-4"
            >
              <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{scan.filename}</p>
                <p className="text-slate-500 text-xs">
                  {new Date(scan.created_at).toLocaleDateString()}
                </p>
              </div>
              {scan.score != null && (
                <span className="text-sm font-semibold text-indigo-300">
                  {scan.score}%
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
