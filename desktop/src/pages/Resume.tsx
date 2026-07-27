import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getResumeScans, scanResume, deleteResumeScan } from '../lib/api'

interface ResumeRecord {
  id: string
  filename: string
  created_at: string
  overall_score?: number
}

function FileIcon() {
  return (
    <svg className="w-5 h-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function UploadIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

function formatUploadDate(dateStr: string) {
  const d = new Date(dateStr)
  return `${d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} @ ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`
}

export default function Resume() {
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [resume, setResume] = useState<ResumeRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [fileBlob, setFileBlob] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    getResumeScans()
      .then((scans: ResumeRecord[]) => setResume(scans[0] ?? null))
      .catch(() => setResume(null))
      .finally(() => setLoading(false))
  }, [])

  const handleFile = async (file: File) => {
    setUploading(true)
    setError('')
    setFileBlob(file)
    try {
      await scanResume(file)
      const scans: ResumeRecord[] = await getResumeScans()
      setResume(scans[0] ?? null)
    } catch {
      setError('Upload failed. Please try again.')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const handleDownload = () => {
    if (!fileBlob) return
    const url = URL.createObjectURL(fileBlob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileBlob.name
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDelete = async () => {
    if (!resume) return
    try {
      await deleteResumeScan(resume.id)
    } catch {
      // non-fatal — clear locally anyway
    }
    setResume(null)
    setFileBlob(null)
    setConfirmDelete(false)
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-6">Resume</h1>

      <div className="flex gap-6 items-start">
        {/* ── Left: resume card ── */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="border-2 border-dashed border-slate-700 rounded-xl p-16 flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !resume ? (
            /* Upload zone */
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-20 text-center cursor-pointer transition-colors ${
                dragging
                  ? 'border-indigo-500 bg-indigo-900/20'
                  : 'border-slate-600 hover:border-slate-500 hover:bg-slate-800/30'
              }`}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
              {uploading ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-slate-400 text-sm">Uploading and analyzing…</p>
                </div>
              ) : (
                <>
                  <div className="w-12 h-12 bg-slate-700 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <UploadIcon />
                  </div>
                  <p className="text-white font-semibold mb-1">Upload your resume</p>
                  <p className="text-slate-400 text-sm">Drag & drop or click to browse — PDF, DOCX, TXT</p>
                </>
              )}
            </div>
          ) : (
            /* File card */
            <div className="border-2 border-dashed border-slate-600 rounded-xl overflow-hidden">
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />

              {uploading && (
                <div className="bg-indigo-900/30 border-b border-slate-700 px-6 py-3 flex items-center gap-3">
                  <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                  <span className="text-indigo-300 text-sm">Replacing resume…</span>
                </div>
              )}

              <div className="flex items-center gap-4 px-6 py-5">
                <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center flex-shrink-0">
                  <FileIcon />
                </div>
                <div className="min-w-0">
                  <p className="text-white font-semibold truncate">{resume.filename}</p>
                  <p className="text-slate-400 text-sm mt-0.5">
                    Uploaded on {formatUploadDate(resume.created_at)}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-700 px-6 py-4 flex items-center gap-6">
                <button
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center gap-1.5 text-sm font-medium text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wide"
                >
                  <UploadIcon />
                  Replace Resume
                </button>
                <button
                  onClick={handleDownload}
                  disabled={!fileBlob}
                  className="flex items-center gap-1.5 text-sm font-medium text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wide disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <DownloadIcon />
                  Download
                </button>
                {confirmDelete ? (
                  <span className="flex items-center gap-2 ml-auto">
                    <span className="text-slate-400 text-sm">Are you sure?</span>
                    <button onClick={handleDelete} className="text-sm font-medium text-red-400 hover:text-red-300 uppercase tracking-wide">Yes, delete</button>
                    <button onClick={() => setConfirmDelete(false)} className="text-sm font-medium text-slate-400 hover:text-white uppercase tracking-wide">Cancel</button>
                  </span>
                ) : (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="flex items-center gap-1.5 text-sm font-medium text-indigo-400 hover:text-red-400 transition-colors uppercase tracking-wide ml-auto"
                  >
                    <TrashIcon />
                    Delete
                  </button>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="mt-3 bg-red-900/40 border border-red-700 text-red-300 rounded-lg px-4 py-3 text-sm">
              {error}
            </div>
          )}
        </div>

        {/* ── Right: action panels ── */}
        <div className="w-72 flex-shrink-0 space-y-4">
          {/* Edit profile */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <svg className="w-5 h-5 text-slate-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
              <h3 className="font-semibold text-white">Edit your profile</h3>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed mb-4">
              A complete profile helps recruiters and hiring managers see your professional experience at a glance.
            </p>
            <button
              onClick={() => navigate('/account')}
              className="w-full border border-slate-600 text-white text-xs font-bold py-3 rounded-lg hover:bg-slate-700 transition-colors tracking-widest uppercase"
            >
              Go to Profile
            </button>
          </div>

          {/* Optimize resume */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="font-semibold text-white mb-3">Optimize your resume</h3>
            <p className="text-slate-400 text-sm leading-relaxed mb-4">
              Get instant AI feedback, tailor your resume for specific roles, or build a new one.
            </p>
            <button
              onClick={() => navigate('/resume/optimize')}
              className="w-full border border-slate-600 text-white text-xs font-bold py-3 rounded-lg hover:bg-slate-700 transition-colors tracking-widest uppercase"
            >
              Get Started
            </button>
          </div>

          {/* Resume Samples */}
          <div
            onClick={() => navigate('/resume/samples')}
            className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden cursor-pointer group hover:border-violet-600 transition-colors"
          >
            <div className="relative h-36 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center">
                <div className="text-center opacity-60">
                  <svg className="w-12 h-12 text-slate-300 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                </div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-slate-800 via-transparent to-transparent" />
            </div>
            <div className="p-4">
              <span className="inline-block text-xs font-bold text-slate-400 bg-slate-700 px-2 py-0.5 rounded mb-2 uppercase tracking-widest">Resume</span>
              <h3 className="font-semibold text-white text-sm leading-snug mb-1 group-hover:text-violet-300 transition-colors">
                Resume Samples:<br />Your Blueprint for Success.
              </h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Strong resume samples for various industries and roles.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
