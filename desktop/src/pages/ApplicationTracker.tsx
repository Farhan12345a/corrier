import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
} from '../lib/api'

type Status = 'Saved' | 'Applied' | 'Interviewing' | 'Offer' | 'Rejected' | 'Withdrawn'

const STATUSES: Status[] = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected', 'Withdrawn']

const STATUS_COLORS: Record<Status, string> = {
  Saved: 'bg-slate-700 text-slate-300',
  Applied: 'bg-blue-900/50 text-blue-300',
  Interviewing: 'bg-violet-900/50 text-violet-300',
  Offer: 'bg-green-900/50 text-green-300',
  Rejected: 'bg-red-900/50 text-red-300',
  Withdrawn: 'bg-slate-700 text-slate-400',
}

interface Application {
  id: string
  title: string
  company: string
  status: Status
  date_applied: string
  notes?: string
  salary?: string
  location?: string
  url?: string
}

function ApplicationCard({
  app,
  onClick,
  onMove,
}: {
  app: Application
  onClick: () => void
  onMove: (status: Status) => void
}) {
  const [showMove, setShowMove] = useState(false)
  return (
    <div
      className="bg-slate-700/60 border border-slate-600/50 rounded-lg p-3 cursor-pointer hover:bg-slate-700 transition-colors"
      onClick={onClick}
    >
      <p className="font-medium text-white text-sm truncate">{app.title}</p>
      <p className="text-slate-400 text-xs mt-0.5">{app.company}</p>
      <p className="text-slate-500 text-xs mt-1">
        {new Date(app.date_applied).toLocaleDateString()}
      </p>
      {app.notes && (
        <p className="text-slate-400 text-xs mt-1 truncate">{app.notes}</p>
      )}
      <div className="mt-2">
        <button
          onClick={(e) => {
            e.stopPropagation()
            setShowMove(!showMove)
          }}
          className="text-xs text-slate-400 hover:text-slate-200"
        >
          Move →
        </button>
        {showMove && (
          <div className="mt-1 flex flex-wrap gap-1" onClick={(e) => e.stopPropagation()}>
            {STATUSES.filter((s) => s !== app.status).map((s) => (
              <button
                key={s}
                onClick={() => {
                  onMove(s)
                  setShowMove(false)
                }}
                className="text-xs bg-slate-600 hover:bg-slate-500 text-slate-300 px-2 py-0.5 rounded"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

interface AppFormData {
  title: string
  company: string
  status: Status
  date_applied: string
  notes: string
  salary: string
  location: string
  url: string
}

const EMPTY_FORM: AppFormData = {
  title: '',
  company: '',
  status: 'Applied',
  date_applied: new Date().toISOString().split('T')[0],
  notes: '',
  salary: '',
  location: '',
  url: '',
}

export default function ApplicationTracker() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [selectedApp, setSelectedApp] = useState<Application | null>(null)
  const [form, setForm] = useState<AppFormData>(EMPTY_FORM)
  const [editing, setEditing] = useState(false)

  const { data: apps = [], isLoading } = useQuery<Application[]>({
    queryKey: ['applications'],
    queryFn: getApplications,
  })

  const createMut = useMutation({
    mutationFn: createApplication,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] })
      setShowModal(false)
      setForm(EMPTY_FORM)
    },
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      updateApplication(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] })
      setSelectedApp(null)
      setEditing(false)
    },
  })

  const deleteMut = useMutation({
    mutationFn: deleteApplication,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] })
      setSelectedApp(null)
    },
  })

  const handleCreate = () => {
    createMut.mutate(form as unknown as Record<string, unknown>)
  }

  const handleUpdate = () => {
    if (!selectedApp) return
    updateMut.mutate({ id: selectedApp.id, data: form as unknown as Record<string, unknown> })
  }

  const handleMove = (app: Application, status: Status) => {
    updateMut.mutate({ id: app.id, data: { status } })
  }

  const openEdit = (app: Application) => {
    setSelectedApp(app)
    setForm({
      title: app.title,
      company: app.company,
      status: app.status,
      date_applied: app.date_applied,
      notes: app.notes ?? '',
      salary: app.salary ?? '',
      location: app.location ?? '',
      url: app.url ?? '',
    })
    setEditing(true)
  }

  const FormFields = () => (
    <div className="space-y-3">
      {(['title', 'company', 'location', 'salary', 'url'] as const).map((field) => (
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
        <label className="block text-xs text-slate-400 mb-1">Status</label>
        <select
          value={form.status}
          onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Status }))}
          className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs text-slate-400 mb-1">Date Applied</label>
        <input
          type="date"
          value={form.date_applied}
          onChange={(e) => setForm((f) => ({ ...f, date_applied: e.target.value }))}
          className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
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
    <div className="p-6 flex flex-col gap-5 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Application Tracker</h1>
          <p className="text-slate-400 mt-1">Track your job applications</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          + Add Application
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-slate-400">
          <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Loading…
        </div>
      ) : (
        <div className="flex gap-3 flex-1 min-h-0 overflow-x-auto">
          {STATUSES.map((status) => {
            const column = apps.filter((a) => a.status === status)
            return (
              <div key={status} className="flex-shrink-0 w-52 flex flex-col gap-2">
                <div className="flex items-center gap-2 px-1">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[status]}`}>
                    {status}
                  </span>
                  <span className="text-slate-500 text-xs">{column.length}</span>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 pb-2">
                  {column.map((app) => (
                    <ApplicationCard
                      key={app.id}
                      app={app}
                      onClick={() => openEdit(app)}
                      onMove={(s) => handleMove(app, s)}
                    />
                  ))}
                  {column.length === 0 && (
                    <div className="border border-dashed border-slate-700 rounded-lg p-4 text-center text-slate-600 text-xs">
                      No applications
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="font-bold text-white text-lg mb-4">Add Application</h2>
            <FormFields />
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleCreate}
                disabled={createMut.isPending}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2 rounded-lg text-sm"
              >
                {createMut.isPending ? 'Saving…' : 'Add'}
              </button>
              <button
                onClick={() => {
                  setShowModal(false)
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

      {/* Edit Drawer */}
      {editing && selectedApp && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center sm:justify-end p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full sm:w-96 max-h-[90vh] overflow-y-auto">
            <h2 className="font-bold text-white text-lg mb-4">Edit Application</h2>
            <FormFields />
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleUpdate}
                disabled={updateMut.isPending}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2 rounded-lg text-sm"
              >
                {updateMut.isPending ? 'Saving…' : 'Save'}
              </button>
              <button
                onClick={() => {
                  deleteMut.mutate(selectedApp.id)
                }}
                className="flex-1 bg-red-900/50 border border-red-700 text-red-300 hover:text-red-200 py-2 rounded-lg text-sm"
              >
                Delete
              </button>
              <button
                onClick={() => {
                  setEditing(false)
                  setSelectedApp(null)
                }}
                className="flex-1 border border-slate-600 text-slate-300 hover:text-white py-2 rounded-lg text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
