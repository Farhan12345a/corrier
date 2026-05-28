import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getInterviews, createInterview, updateInterview, deleteInterview, generateEmail, exportCSV } from '../lib/api'

type InterviewStatus = 'Scheduled' | 'Completed' | 'Cancelled' | 'Pending'
type InterviewType = 'Phone' | 'Video' | 'On-site' | 'Technical' | 'HR'
type EmailTemplate = 'thank-you' | 'follow-up' | 'check-in' | 'withdraw'

interface Interview {
  id: string
  company: string
  role: string
  date: string
  type: InterviewType
  status: InterviewStatus
  notes?: string
  interviewer?: string
  auto_send?: boolean
}

interface InterviewFormData {
  company: string
  role: string
  date: string
  type: InterviewType
  status: InterviewStatus
  notes: string
  interviewer: string
}

const EMPTY_FORM: InterviewFormData = {
  company: '',
  role: '',
  date: '',
  type: 'Video',
  status: 'Scheduled',
  notes: '',
  interviewer: '',
}

const STATUS_COLORS: Record<InterviewStatus, string> = {
  Scheduled: 'bg-blue-900/50 text-blue-300',
  Completed: 'bg-green-900/50 text-green-300',
  Cancelled: 'bg-red-900/50 text-red-300',
  Pending: 'bg-yellow-900/50 text-yellow-300',
}

export default function InterviewTracker() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null)
  const [form, setForm] = useState<InterviewFormData>(EMPTY_FORM)
  const [emailTemplate, setEmailTemplate] = useState<EmailTemplate>('thank-you')
  const [emailNote, setEmailNote] = useState('')
  const [generatedEmail, setGeneratedEmail] = useState('')
  const [emailLoading, setEmailLoading] = useState(false)
  const [autoSend, setAutoSend] = useState<Record<string, boolean>>({})

  const { data: interviews = [], isLoading } = useQuery<Interview[]>({
    queryKey: ['interviews'],
    queryFn: getInterviews,
  })

  const createMut = useMutation({
    mutationFn: createInterview,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['interviews'] })
      setShowModal(false)
      setForm(EMPTY_FORM)
    },
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      updateInterview(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interviews'] }),
  })

  const deleteMut = useMutation({
    mutationFn: deleteInterview,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['interviews'] })
      setSelectedInterview(null)
    },
  })

  const handleCreate = () => createMut.mutate(form as unknown as Record<string, unknown>)

  const handleGenerateEmail = async () => {
    if (!selectedInterview) return
    setEmailLoading(true)
    try {
      const data = await generateEmail(selectedInterview.id, {
        template: emailTemplate,
        note: emailNote,
      })
      setGeneratedEmail(data.email ?? data.text ?? JSON.stringify(data))
    } catch {
      setGeneratedEmail('Failed to generate email. Please try again.')
    } finally {
      setEmailLoading(false)
    }
  }

  const handleExportCSV = async () => {
    const blob = await exportCSV()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'interviews.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const FormFields = () => (
    <div className="space-y-3">
      {(['company', 'role', 'interviewer'] as const).map((field) => (
        <div key={field}>
          <label className="block text-xs text-slate-400 mb-1 capitalize">{field}</label>
          <input
            value={form[field]}
            onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      ))}
      <div>
        <label className="block text-xs text-slate-400 mb-1">Date & Time</label>
        <input
          type="datetime-local"
          value={form.date}
          onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Type</label>
          <select
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as InterviewType }))}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {(['Phone', 'Video', 'On-site', 'Technical', 'HR'] as const).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Status</label>
          <select
            value={form.status}
            onChange={(e) =>
              setForm((f) => ({ ...f, status: e.target.value as InterviewStatus }))
            }
            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {(['Scheduled', 'Completed', 'Cancelled', 'Pending'] as const).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="block text-xs text-slate-400 mb-1">Notes</label>
        <textarea
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          rows={3}
          className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
        />
      </div>
    </div>
  )

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Interview Tracker</h1>
          <p className="text-slate-400 mt-1">Manage your interviews</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            className="border border-slate-600 hover:border-slate-500 text-slate-300 hover:text-white px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Export CSV
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
          >
            + Add Interview
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-slate-400">
          <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Loading…
        </div>
      ) : (
        <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-slate-400 uppercase border-b border-slate-700">
                <th className="text-left px-5 py-3">Company</th>
                <th className="text-left px-5 py-3">Role</th>
                <th className="text-left px-5 py-3">Date</th>
                <th className="text-left px-5 py-3">Type</th>
                <th className="text-left px-5 py-3">Status</th>
                <th className="text-left px-5 py-3">Auto-send</th>
                <th className="text-left px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {interviews.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-500">
                    No interviews yet. Add your first one!
                  </td>
                </tr>
              ) : (
                interviews.map((iv) => (
                  <tr key={iv.id} className="border-b border-slate-700/50 hover:bg-slate-700/20">
                    <td className="px-5 py-3 text-sm font-medium text-white">{iv.company}</td>
                    <td className="px-5 py-3 text-sm text-slate-300">{iv.role}</td>
                    <td className="px-5 py-3 text-sm text-slate-300">
                      {iv.date ? new Date(iv.date).toLocaleString() : '—'}
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-300">{iv.type}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[iv.status] ?? 'bg-slate-700 text-slate-300'}`}
                      >
                        {iv.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() =>
                          setAutoSend((prev) => ({ ...prev, [iv.id]: !prev[iv.id] }))
                        }
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                          autoSend[iv.id] ? 'bg-indigo-600' : 'bg-slate-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                            autoSend[iv.id] ? 'translate-x-4' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSelectedInterview(iv)
                            setForm({
                              company: iv.company,
                              role: iv.role,
                              date: iv.date,
                              type: iv.type,
                              status: iv.status,
                              notes: iv.notes ?? '',
                              interviewer: iv.interviewer ?? '',
                            })
                            setShowModal(true)
                          }}
                          className="text-xs text-slate-400 hover:text-white"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            setSelectedInterview(iv)
                            setGeneratedEmail('')
                            setEmailNote('')
                            setShowEmailModal(true)
                          }}
                          className="text-xs bg-indigo-900/50 text-indigo-300 hover:text-indigo-200 px-2 py-0.5 rounded border border-indigo-700/50"
                        >
                          📧 Email
                        </button>
                        <button
                          onClick={() => deleteMut.mutate(iv.id)}
                          className="text-xs text-red-400 hover:text-red-300"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="font-bold text-white text-lg mb-4">
              {selectedInterview ? 'Edit Interview' : 'Add Interview'}
            </h2>
            <FormFields />
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => {
                  if (selectedInterview) {
                    updateMut.mutate({
                      id: selectedInterview.id,
                      data: form as unknown as Record<string, unknown>,
                    })
                    setShowModal(false)
                    setSelectedInterview(null)
                  } else {
                    handleCreate()
                  }
                }}
                disabled={createMut.isPending || updateMut.isPending}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2 rounded-lg text-sm"
              >
                {createMut.isPending || updateMut.isPending ? 'Saving…' : 'Save'}
              </button>
              <button
                onClick={() => {
                  setShowModal(false)
                  setSelectedInterview(null)
                  setForm(EMPTY_FORM)
                }}
                className="flex-1 border border-slate-600 text-slate-300 hover:text-white py-2 rounded-lg text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email Modal */}
      {showEmailModal && selectedInterview && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-lg">
            <h2 className="font-bold text-white text-lg mb-4">
              Generate Email — {selectedInterview.company}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Template Type</label>
                <div className="flex flex-wrap gap-2">
                  {(['thank-you', 'follow-up', 'check-in', 'withdraw'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setEmailTemplate(t)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors ${
                        emailTemplate === t
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'border-slate-600 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Custom Note</label>
                <textarea
                  value={emailNote}
                  onChange={(e) => setEmailNote(e.target.value)}
                  rows={2}
                  placeholder="Any specific details to include…"
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>
              <button
                onClick={handleGenerateEmail}
                disabled={emailLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2 rounded-lg text-sm"
              >
                {emailLoading ? 'Generating…' : 'Generate Email'}
              </button>
              {generatedEmail && (
                <div className="bg-slate-900 border border-slate-600 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-xs text-slate-400 uppercase tracking-wider">
                      Generated Email
                    </p>
                    <button
                      onClick={() => navigator.clipboard.writeText(generatedEmail)}
                      className="text-xs text-indigo-400 hover:text-indigo-300"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="text-sm text-slate-200 whitespace-pre-line">{generatedEmail}</p>
                </div>
              )}
            </div>
            <button
              onClick={() => {
                setShowEmailModal(false)
                setSelectedInterview(null)
                setGeneratedEmail('')
              }}
              className="w-full mt-4 border border-slate-600 text-slate-300 hover:text-white py-2 rounded-lg text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
