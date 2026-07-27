import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, ProfileData } from '../lib/store'

const STEPS = [
  {
    id: 'targetRoles',
    title: 'What job titles are you targeting?',
    subtitle: 'Select up to 3 roles you are actively pursuing',
    type: 'multiselect-custom' as const,
    max: 3,
    suggestions: [
      'Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
      'Product Manager', 'Data Scientist', 'Machine Learning Engineer', 'DevOps Engineer',
      'UX Designer', 'Marketing Manager', 'Business Analyst', 'Sales Representative',
    ],
  },
  {
    id: 'currentStatus',
    title: "What's your current employment status?",
    type: 'single' as const,
    options: [
      'Employed, actively looking',
      'Employed, open to opportunities',
      'Unemployed',
      'Student',
      'Freelance / Contract',
    ],
  },
  {
    id: 'reasonForChange',
    title: 'Why are you making this career move?',
    type: 'single' as const,
    options: [
      'Career growth & advancement',
      'Higher compensation',
      'Better work-life balance',
      'Better company culture',
      'Switching industries',
      'Relocation',
      'Laid off / Company closure',
      'Looking for new challenges',
    ],
  },
  {
    id: 'industries',
    title: 'Which industries interest you?',
    subtitle: 'Select all that apply',
    type: 'multiselect' as const,
    suggestions: [
      'Technology', 'Finance & Fintech', 'Healthcare', 'Education', 'E-commerce',
      'Media & Entertainment', 'Consulting', 'Government', 'Non-profit', 'Real Estate',
      'Manufacturing', 'Startups & Venture',
    ],
  },
  {
    id: 'experienceLevel',
    title: "What's your experience level?",
    type: 'single' as const,
    options: [
      'Entry Level (0–2 years)',
      'Mid Level (3–5 years)',
      'Senior Level (6–9 years)',
      'Lead / Staff (10+ years)',
      'Executive / Director',
    ],
  },
  {
    id: 'workPreference',
    title: 'What work setup do you prefer?',
    type: 'single' as const,
    options: ['Remote only', 'Hybrid (2–3 days in office)', 'On-site / In-office', 'No preference'],
  },
  {
    id: 'salaryRange',
    title: "What's your target salary range?",
    subtitle: 'Annual base salary (USD)',
    type: 'single' as const,
    options: [
      'Under $60k', '$60k–$80k', '$80k–$100k', '$100k–$130k',
      '$130k–$160k', '$160k–$200k', '$200k+', 'Prefer not to say',
    ],
  },
  {
    id: 'timeline',
    title: 'When are you looking to start a new role?',
    type: 'single' as const,
    options: ['Immediately', 'Within 1 month', '1–3 months', '3–6 months', 'Just exploring'],
  },
  {
    id: 'skills',
    title: "What are your top skills?",
    subtitle: 'Select or add the skills that define your expertise',
    type: 'multiselect-custom' as const,
    max: 12,
    suggestions: [
      'JavaScript', 'TypeScript', 'Python', 'React', 'Node.js', 'SQL', 'AWS', 'Docker',
      'Product Strategy', 'Data Analysis', 'Project Management', 'Leadership',
      'Machine Learning', 'Communication', 'Agile / Scrum',
    ],
  },
  {
    id: 'location',
    title: "Where are you located?",
    subtitle: 'And where are you open to working?',
    type: 'text' as const,
    placeholder: 'e.g., San Francisco, CA — open to US remote',
  },
]

type Answers = Record<string, string | string[]>

export default function Onboarding() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answers>({})
  const [customInput, setCustomInput] = useState('')
  const { setProfileData, setOnboardingComplete } = useStore()
  const navigate = useNavigate()

  const current = STEPS[step]
  const isLast = step === STEPS.length - 1

  const getValue = (id: string): string[] => {
    const val = answers[id]
    if (!val) return []
    if (Array.isArray(val)) return val
    return val ? [val] : []
  }

  const getSingle = (id: string): string => {
    const val = answers[id]
    return typeof val === 'string' ? val : ''
  }

  const toggleChip = (id: string, option: string, max?: number) => {
    const current = getValue(id)
    if (current.includes(option)) {
      setAnswers((a) => ({ ...a, [id]: current.filter((v) => v !== option) }))
    } else if (!max || current.length < max) {
      setAnswers((a) => ({ ...a, [id]: [...current, option] }))
    }
  }

  const setSingle = (id: string, option: string) => {
    setAnswers((a) => ({ ...a, [id]: option }))
  }

  const addCustom = (id: string, max?: number) => {
    const trimmed = customInput.trim()
    if (!trimmed) return
    const current = getValue(id)
    if (!current.includes(trimmed) && (!max || current.length < max)) {
      setAnswers((a) => ({ ...a, [id]: [...current, trimmed] }))
    }
    setCustomInput('')
  }

  const canAdvance = () => {
    const val = answers[current.id]
    if (current.type === 'text') return typeof val === 'string' && val.trim().length > 0
    if (current.type === 'single') return typeof val === 'string' && val.length > 0
    return Array.isArray(val) && val.length > 0
  }

  const handleNext = () => {
    if (isLast) {
      const profile: ProfileData = {
        targetRoles: getValue('targetRoles'),
        currentStatus: getSingle('currentStatus'),
        reasonForChange: getSingle('reasonForChange'),
        industries: getValue('industries'),
        experienceLevel: getSingle('experienceLevel'),
        workPreference: getSingle('workPreference'),
        salaryRange: getSingle('salaryRange'),
        timeline: getSingle('timeline'),
        skills: getValue('skills'),
        location: getSingle('location'),
      }
      setProfileData(profile)
      setOnboardingComplete(true)
      navigate('/')
    } else {
      setStep((s) => s + 1)
      setCustomInput('')
    }
  }

  const handleSkip = () => {
    setOnboardingComplete(true)
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-3xl mb-2">🚀</div>
          <h1 className="text-2xl font-bold text-white">Let's personalize your experience</h1>
          <p className="text-slate-400 mt-1 text-sm">
            Step {step + 1} of {STEPS.length}
          </p>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-slate-700 rounded-full h-1.5 mb-8">
          <div
            className="bg-indigo-500 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        {/* Card */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8">
          <h2 className="text-xl font-semibold text-white mb-1">{current.title}</h2>
          {'subtitle' in current && current.subtitle && (
            <p className="text-slate-400 text-sm mb-6">{current.subtitle}</p>
          )}
          {!('subtitle' in current && current.subtitle) && <div className="mb-6" />}

          {/* Single select */}
          {current.type === 'single' && (
            <div className="grid grid-cols-1 gap-2">
              {current.options?.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setSingle(current.id, opt)}
                  className={`text-left px-4 py-3 rounded-lg border text-sm transition-colors ${
                    getSingle(current.id) === opt
                      ? 'border-indigo-500 bg-indigo-600/20 text-white'
                      : 'border-slate-600 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {/* Multi-select chips */}
          {current.type === 'multiselect' && (
            <div className="flex flex-wrap gap-2">
              {current.suggestions?.map((opt) => (
                <button
                  key={opt}
                  onClick={() => toggleChip(current.id, opt)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    getValue(current.id).includes(opt)
                      ? 'border-indigo-500 bg-indigo-600/20 text-white'
                      : 'border-slate-600 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {/* Multi-select chips + custom input */}
          {current.type === 'multiselect-custom' && (
            <div>
              {'max' in current && current.max && (
                <p className="text-xs text-slate-500 mb-3">
                  {getValue(current.id).length} / {current.max} selected
                </p>
              )}
              <div className="flex flex-wrap gap-2 mb-4">
                {current.suggestions?.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => toggleChip(current.id, opt, 'max' in current ? current.max : undefined)}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                      getValue(current.id).includes(opt)
                        ? 'border-indigo-500 bg-indigo-600/20 text-white'
                        : 'border-slate-600 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                {getValue(current.id)
                  .filter((v) => !current.suggestions?.includes(v))
                  .map((v) => (
                    <button
                      key={v}
                      onClick={() => toggleChip(current.id, v)}
                      className="px-3 py-1.5 rounded-full text-sm border border-indigo-500 bg-indigo-600/20 text-white"
                    >
                      {v} ×
                    </button>
                  ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCustom(current.id, 'max' in current ? current.max : undefined)}
                  placeholder="Add your own..."
                  className="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={() => addCustom(current.id, 'max' in current ? current.max : undefined)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg transition-colors"
                >
                  Add
                </button>
              </div>
            </div>
          )}

          {/* Text input */}
          {current.type === 'text' && (
            <input
              type="text"
              value={getSingle(current.id)}
              onChange={(e) => setSingle(current.id, e.target.value)}
              placeholder={'placeholder' in current ? current.placeholder : ''}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6">
          <button
            onClick={step === 0 ? handleSkip : () => setStep((s) => s - 1)}
            className="text-slate-400 hover:text-white text-sm transition-colors"
          >
            {step === 0 ? 'Skip for now' : '← Back'}
          </button>
          <button
            onClick={handleNext}
            disabled={!canAdvance()}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
          >
            {isLast ? 'Finish setup' : 'Next →'}
          </button>
        </div>
      </div>
    </div>
  )
}
