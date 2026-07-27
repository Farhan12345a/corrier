import { useNavigate } from 'react-router-dom'
import { TEMPLATES, CATEGORIES } from '../lib/resumeTemplates'

export default function ResumeSamples() {
  const navigate = useNavigate()

  const grouped = CATEGORIES.map((cat) => ({
    category: cat,
    templates: TEMPLATES.filter((t) => t.category === cat),
  })).filter((g) => g.templates.length > 0)

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <button
          onClick={() => navigate('/resume')}
          className="text-slate-400 hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
        </button>
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Resume</span>
        <span className="text-slate-600">/</span>
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Samples</span>
      </div>

      <h1 className="text-3xl font-bold text-white mb-2">
        Resume samples : your blueprint for success
      </h1>
      <p className="text-slate-400 text-sm leading-relaxed mb-2 max-w-3xl">
        Your resume, along with your social media profile, is often one of the first things a potential
        employer sees. It gives them a snapshot of your experience and shows what you can bring to their
        team in the future. Essentially, your resume is a tool to market your skills and qualifications —
        it's all about showcasing what makes you the right fit.
      </p>
      <p className="text-slate-400 text-sm leading-relaxed mb-8 max-w-3xl">
        Here are some examples of strong resumes organized by function. Use them as a guide to structure
        your own, highlight key achievements, and tailor your resume to the role you're aiming for.
      </p>

      {/* Category list */}
      <div className="space-y-8">
        {grouped.map(({ category, templates }) => (
          <div key={category}>
            <h2 className="text-lg font-semibold text-white mb-3">{category}</h2>
            <ul className="space-y-2 pl-1">
              {templates.map((t) => (
                <li key={t.id} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-600 flex-shrink-0" />
                  <button
                    onClick={() => navigate(`/resume/template/${t.id}`)}
                    className="text-sm font-semibold text-violet-400 hover:text-violet-300 uppercase tracking-wider transition-colors text-left"
                  >
                    {t.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
