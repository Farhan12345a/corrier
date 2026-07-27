import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, ProfileData } from '../lib/store'

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
    <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">{title}</h3>
    {children}
  </div>
)

const Field = ({ label, value }: { label: string; value: string | string[] }) => (
  <div className="mb-4 last:mb-0">
    <p className="text-xs text-slate-500 mb-1">{label}</p>
    {Array.isArray(value) ? (
      <div className="flex flex-wrap gap-2">
        {value.length > 0 ? (
          value.map((v) => (
            <span
              key={v}
              className="px-2.5 py-1 bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 rounded-full text-sm"
            >
              {v}
            </span>
          ))
        ) : (
          <span className="text-slate-500 text-sm">Not set</span>
        )}
      </div>
    ) : (
      <p className="text-white text-sm">{value || <span className="text-slate-500">Not set</span>}</p>
    )}
  </div>
)

export default function Account() {
  const { user, profileData, setProfileData, setOnboardingComplete } = useStore()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<ProfileData | null>(profileData)
  const navigate = useNavigate()

  const initials = user?.full_name
    ? user.full_name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  const handleSave = () => {
    if (draft) {
      setProfileData(draft)
      setOnboardingComplete(true)
    }
    setEditing(false)
  }

  const updateDraft = (key: keyof ProfileData, value: string | string[]) => {
    setDraft((d) => (d ? { ...d, [key]: value } : d))
  }

  const toggleDraftChip = (key: keyof ProfileData, option: string) => {
    const current = (draft?.[key] as string[]) ?? []
    updateDraft(key, current.includes(option) ? current.filter((v) => v !== option) : [...current, option])
  }

  if (!profileData && !editing) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-2">Account</h1>
        <p className="text-slate-400 mb-8">Manage your profile and preferences.</p>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
          <p className="text-slate-400 mb-4">You haven't completed your profile setup yet.</p>
          <button
            onClick={() => navigate('/onboarding')}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Complete setup
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Account</h1>
          <p className="text-slate-400 text-sm mt-1">Your profile and job search preferences</p>
        </div>
        {!editing ? (
          <button
            onClick={() => { setDraft(profileData); setEditing(true) }}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg transition-colors"
          >
            Edit profile
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm rounded-lg transition-colors"
            >
              Save changes
            </button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {/* Identity */}
        <Section title="Identity">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-full bg-indigo-600 flex items-center justify-center text-xl font-bold flex-shrink-0">
              {initials}
            </div>
            <div>
              <p className="text-white font-medium">{user?.full_name ?? 'User'}</p>
              <p className="text-slate-400 text-sm">{user?.email ?? ''}</p>
            </div>
          </div>
          {editing ? (
            <div>
              <p className="text-xs text-slate-500 mb-1">Location</p>
              <input
                type="text"
                value={draft?.location ?? ''}
                onChange={(e) => updateDraft('location', e.target.value)}
                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="e.g., San Francisco, CA"
              />
            </div>
          ) : (
            <Field label="Location" value={profileData?.location ?? ''} />
          )}
        </Section>

        {/* Job Search */}
        <Section title="Job Search">
          {editing ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-500 mb-2">Target Roles</p>
                <div className="flex flex-wrap gap-2">
                  {(draft?.targetRoles ?? []).map((r) => (
                    <button
                      key={r}
                      onClick={() => toggleDraftChip('targetRoles', r)}
                      className="px-3 py-1.5 rounded-full text-sm border border-indigo-500 bg-indigo-600/20 text-white"
                    >
                      {r} ×
                    </button>
                  ))}
                </div>
              </div>
              {(['currentStatus', 'reasonForChange', 'experienceLevel', 'workPreference', 'salaryRange', 'timeline'] as const).map((key) => (
                <div key={key}>
                  <p className="text-xs text-slate-500 mb-1 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</p>
                  <input
                    type="text"
                    value={draft?.[key] ?? ''}
                    onChange={(e) => updateDraft(key, e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ))}
            </div>
          ) : (
            <>
              <Field label="Target Roles" value={profileData?.targetRoles ?? []} />
              <Field label="Current Status" value={profileData?.currentStatus ?? ''} />
              <Field label="Reason for Change" value={profileData?.reasonForChange ?? ''} />
              <Field label="Experience Level" value={profileData?.experienceLevel ?? ''} />
              <Field label="Work Preference" value={profileData?.workPreference ?? ''} />
              <Field label="Target Salary" value={profileData?.salaryRange ?? ''} />
              <Field label="Timeline" value={profileData?.timeline ?? ''} />
            </>
          )}
        </Section>

        {/* Skills & Interests */}
        <Section title="Skills & Interests">
          {editing ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-500 mb-2">Skills</p>
                <div className="flex flex-wrap gap-2">
                  {(draft?.skills ?? []).map((s) => (
                    <button
                      key={s}
                      onClick={() => toggleDraftChip('skills', s)}
                      className="px-3 py-1.5 rounded-full text-sm border border-indigo-500 bg-indigo-600/20 text-white"
                    >
                      {s} ×
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-2">Industries</p>
                <div className="flex flex-wrap gap-2">
                  {(draft?.industries ?? []).map((i) => (
                    <button
                      key={i}
                      onClick={() => toggleDraftChip('industries', i)}
                      className="px-3 py-1.5 rounded-full text-sm border border-indigo-500 bg-indigo-600/20 text-white"
                    >
                      {i} ×
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              <Field label="Skills" value={profileData?.skills ?? []} />
              <Field label="Industries" value={profileData?.industries ?? []} />
            </>
          )}
        </Section>
      </div>
    </div>
  )
}
