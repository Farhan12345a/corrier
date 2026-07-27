import { useState, useRef, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle,
} from 'docx'
import { TEMPLATES, WorkExp, Edu } from '../lib/resumeTemplates'

interface ResData {
  name: string
  email: string
  phone: string
  location: string
  linkedin: string
  summary: string
  experiences: WorkExp[]
  education: Edu[]
  skills: string
  certifications: string
}

const FORMATS = [
  { id: 'pdf',  label: 'PDF',              icon: '📄', desc: 'Open print dialog → Save as PDF' },
  { id: 'docx', label: 'Word (.docx)',      icon: '📝', desc: 'Editable Microsoft Word document' },
  { id: 'txt',  label: 'Plain Text (.txt)', icon: '📃', desc: 'Simple text, compatible everywhere' },
  { id: 'html', label: 'HTML (.html)',      icon: '🌐', desc: 'Web page, open in any browser' },
]

function blankExp(): WorkExp {
  return { title: '', company: '', location: '', dates: '', bullets: [''] }
}
function blankEdu(): Edu {
  return { degree: '', school: '', location: '', year: '' }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function ResumeTemplateEditor() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const menuRef = useRef<HTMLDivElement>(null)
  const [showMenu, setShowMenu] = useState(false)

  const tpl = TEMPLATES.find((t) => t.id === id)
  if (!tpl) {
    return (
      <div className="p-8 text-slate-400">
        Template not found.{' '}
        <button onClick={() => navigate('/resume/samples')} className="text-violet-400 hover:underline">Back to samples</button>
      </div>
    )
  }

  const [d, setD] = useState<ResData>({
    name: tpl.name,
    email: tpl.email,
    phone: tpl.phone,
    location: tpl.location,
    linkedin: tpl.linkedin,
    summary: tpl.summary,
    experiences: tpl.experiences.map((e) => ({ ...e, bullets: [...e.bullets] })),
    education: tpl.education.map((e) => ({ ...e })),
    skills: tpl.skills,
    certifications: tpl.certifications,
  })

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const set = <K extends keyof ResData>(k: K, v: ResData[K]) =>
    setD((p) => ({ ...p, [k]: v }))

  const setExp = (i: number, k: keyof WorkExp, v: string | string[]) =>
    setD((p) => ({
      ...p,
      experiences: p.experiences.map((e, idx) => (idx === i ? { ...e, [k]: v } : e)),
    }))

  const setBullet = (ei: number, bi: number, v: string) =>
    setD((p) => ({
      ...p,
      experiences: p.experiences.map((e, idx) => {
        if (idx !== ei) return e
        const bullets = [...e.bullets]
        bullets[bi] = v
        return { ...e, bullets }
      }),
    }))

  const addBullet = (ei: number) =>
    setD((p) => ({
      ...p,
      experiences: p.experiences.map((e, idx) =>
        idx === ei ? { ...e, bullets: [...e.bullets, ''] } : e
      ),
    }))

  const removeBullet = (ei: number, bi: number) =>
    setD((p) => ({
      ...p,
      experiences: p.experiences.map((e, idx) =>
        idx === ei ? { ...e, bullets: e.bullets.filter((_, i) => i !== bi) } : e
      ),
    }))

  const setEdu = (i: number, k: keyof Edu, v: string) =>
    setD((p) => ({
      ...p,
      education: p.education.map((e, idx) => (idx === i ? { ...e, [k]: v } : e)),
    }))

  // ── Format handlers ────────────────────────────────────────────────

  const skillList = d.skills.split(',').map((s) => s.trim()).filter(Boolean)
  const certList = d.certifications.split(',').map((s) => s.trim()).filter(Boolean)
  const slug = d.name.replace(/\s+/g, '_') || 'Resume'

  const buildHTML = () => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${d.name} – Resume</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Georgia', serif; color: #1a1a1a; background: #fff; }
  .page { max-width: 760px; margin: 0 auto; padding: 48px 48px 64px; }
  .name { font-size: 28px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
  .contact { margin-top: 6px; font-size: 12px; color: #555; display: flex; flex-wrap: wrap; gap: 0 16px; }
  .divider { border: none; border-top: 2px solid #1a1a1a; margin: 14px 0 10px; }
  .section-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 8px; }
  .summary { font-size: 13px; line-height: 1.7; }
  .exp { margin-bottom: 14px; }
  .exp-header { display: flex; justify-content: space-between; align-items: baseline; }
  .exp-title { font-size: 14px; font-weight: 700; }
  .exp-dates { font-size: 12px; color: #555; }
  .exp-company { font-size: 12px; color: #555; margin-bottom: 4px; }
  ul { padding-left: 18px; }
  li { font-size: 13px; line-height: 1.65; margin-bottom: 2px; }
  .edu { display: flex; justify-content: space-between; margin-bottom: 6px; }
  .edu-left .degree { font-size: 14px; font-weight: 700; }
  .edu-left .school { font-size: 12px; color: #555; }
  .edu-year { font-size: 12px; color: #555; }
  .skills-wrap { font-size: 13px; line-height: 1.7; }
  @media print {
    body { -webkit-print-color-adjust: exact; }
    .page { padding: 24px 32px 48px; }
  }
</style>
</head>
<body>
<div class="page">
  <div class="name">${d.name}</div>
  <div class="contact">
    ${[d.email, d.phone, d.location, d.linkedin].filter(Boolean).map((x) => `<span>${x}</span>`).join('')}
  </div>
  ${d.summary ? `<hr class="divider"/><div class="section-title">Professional Summary</div><div class="summary">${d.summary}</div>` : ''}
  ${d.experiences.some((e) => e.title || e.company) ? `
  <hr class="divider"/>
  <div class="section-title">Professional Experience</div>
  ${d.experiences.filter((e) => e.title || e.company).map((e) => `
    <div class="exp">
      <div class="exp-header"><span class="exp-title">${e.title}</span><span class="exp-dates">${e.dates}</span></div>
      <div class="exp-company">${[e.company, e.location].filter(Boolean).join(' | ')}</div>
      ${e.bullets.filter(Boolean).length ? `<ul>${e.bullets.filter(Boolean).map((b) => `<li>${b}</li>`).join('')}</ul>` : ''}
    </div>`).join('')}` : ''}
  ${d.education.some((e) => e.degree || e.school) ? `
  <hr class="divider"/>
  <div class="section-title">Education</div>
  ${d.education.filter((e) => e.degree || e.school).map((e) => `
    <div class="edu">
      <div class="edu-left"><div class="degree">${e.degree}</div><div class="school">${[e.school, e.location].filter(Boolean).join(', ')}</div></div>
      <div class="edu-year">${e.year}</div>
    </div>`).join('')}` : ''}
  ${skillList.length ? `<hr class="divider"/><div class="section-title">Skills</div><div class="skills-wrap">${skillList.join(' &nbsp;·&nbsp; ')}</div>` : ''}
  ${certList.length ? `<hr class="divider"/><div class="section-title">Certifications</div><div class="skills-wrap">${certList.join(' &nbsp;·&nbsp; ')}</div>` : ''}
</div>
</body>
</html>`

  const handleHTML = () => {
    downloadBlob(new Blob([buildHTML()], { type: 'text/html' }), `${slug}_Resume.html`)
    setShowMenu(false)
  }

  const handlePDF = () => {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(buildHTML())
    w.document.close()
    w.focus()
    setTimeout(() => w.print(), 600)
    setShowMenu(false)
  }

  const handleTXT = () => {
    const lines: string[] = []
    lines.push(d.name.toUpperCase())
    const contact = [d.email, d.phone, d.location, d.linkedin].filter(Boolean).join('  |  ')
    if (contact) lines.push(contact)
    if (d.summary) {
      lines.push('', 'PROFESSIONAL SUMMARY', '─'.repeat(50), d.summary)
    }
    if (d.experiences.some((e) => e.title || e.company)) {
      lines.push('', 'PROFESSIONAL EXPERIENCE', '─'.repeat(50))
      d.experiences.filter((e) => e.title || e.company).forEach((e) => {
        lines.push(`${e.title}  |  ${e.dates}`)
        lines.push([e.company, e.location].filter(Boolean).join(', '))
        e.bullets.filter(Boolean).forEach((b) => lines.push(`  • ${b}`))
        lines.push('')
      })
    }
    if (d.education.some((e) => e.degree || e.school)) {
      lines.push('EDUCATION', '─'.repeat(50))
      d.education.filter((e) => e.degree || e.school).forEach((e) => {
        lines.push(`${e.degree}  —  ${[e.school, e.location].filter(Boolean).join(', ')}  (${e.year})`)
      })
    }
    if (skillList.length) lines.push('', 'SKILLS', '─'.repeat(50), skillList.join(', '))
    if (certList.length) lines.push('', 'CERTIFICATIONS', '─'.repeat(50), certList.join(', '))
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/plain' }), `${slug}_Resume.txt`)
    setShowMenu(false)
  }

  const handleDOCX = async () => {
    const hr = () =>
      new Paragraph({
        border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: '1a1a1a', space: 4 } },
        spacing: { after: 100 },
      })

    const sectionHead = (text: string) =>
      new Paragraph({
        children: [new TextRun({ text: text.toUpperCase(), bold: true, size: 18, characterSpacing: 60 })],
        spacing: { before: 60, after: 80 },
      })

    const children: Paragraph[] = []

    // Name
    children.push(
      new Paragraph({
        children: [new TextRun({ text: d.name, bold: true, size: 36, allCaps: true })],
        spacing: { after: 60 },
      })
    )

    // Contact
    const contact = [d.email, d.phone, d.location, d.linkedin].filter(Boolean).join('  |  ')
    if (contact) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: contact, size: 18, color: '555555' })],
          spacing: { after: 160 },
        })
      )
    }

    // Summary
    if (d.summary) {
      children.push(hr(), sectionHead('Professional Summary'))
      children.push(
        new Paragraph({
          children: [new TextRun({ text: d.summary, size: 22 })],
          spacing: { after: 160 },
        })
      )
    }

    // Experience
    const exps = d.experiences.filter((e) => e.title || e.company)
    if (exps.length) {
      children.push(hr(), sectionHead('Professional Experience'))
      exps.forEach((e) => {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: e.title, bold: true, size: 22 }),
              new TextRun({ text: `  ${e.dates}`, size: 20, color: '555555' }),
            ],
            spacing: { before: 80 },
          })
        )
        if (e.company || e.location) {
          children.push(
            new Paragraph({
              children: [new TextRun({ text: [e.company, e.location].filter(Boolean).join(' | '), size: 18, color: '555555' })],
              spacing: { after: 60 },
            })
          )
        }
        e.bullets.filter(Boolean).forEach((b) => {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              children: [new TextRun({ text: b, size: 20 })],
              spacing: { after: 20 },
            })
          )
        })
      })
    }

    // Education
    const edus = d.education.filter((e) => e.degree || e.school)
    if (edus.length) {
      children.push(hr(), sectionHead('Education'))
      edus.forEach((e) => {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: e.degree, bold: true, size: 22 }),
              new TextRun({ text: `  ${e.year}`, size: 18, color: '555555' }),
            ],
          })
        )
        if (e.school) {
          children.push(
            new Paragraph({
              children: [new TextRun({ text: [e.school, e.location].filter(Boolean).join(', '), size: 18, color: '555555' })],
              spacing: { after: 80 },
            })
          )
        }
      })
    }

    // Skills
    if (skillList.length) {
      children.push(hr(), sectionHead('Skills'))
      children.push(
        new Paragraph({
          children: [new TextRun({ text: skillList.join('  ·  '), size: 22 })],
          spacing: { after: 80 },
        })
      )
    }

    // Certifications
    if (certList.length) {
      children.push(hr(), sectionHead('Certifications'))
      children.push(
        new Paragraph({
          children: [new TextRun({ text: certList.join('  ·  '), size: 22 })],
        })
      )
    }

    const doc = new Document({
      sections: [{ children }],
    })

    const blob = await Packer.toBlob(doc)
    downloadBlob(blob, `${slug}_Resume.docx`)
    setShowMenu(false)
  }

  const handleFormat = (fmt: string) => {
    if (fmt === 'html') handleHTML()
    else if (fmt === 'pdf') handlePDF()
    else if (fmt === 'txt') handleTXT()
    else if (fmt === 'docx') handleDOCX()
  }

  // ── Render ─────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-screen bg-slate-900">
      {/* Top bar */}
      <div className="flex items-center gap-4 px-6 py-3 border-b border-slate-700 bg-slate-900 flex-shrink-0">
        <button
          onClick={() => navigate('/resume/samples')}
          className="text-slate-400 hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
        </button>
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-widest">Resume Samples</p>
          <h1 className="text-sm font-semibold text-white truncate">{tpl.title}</h1>
        </div>
        <div className="ml-auto" ref={menuRef}>
          <div className="relative">
            <button
              onClick={() => setShowMenu((v) => !v)}
              className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors select-none"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              Download
              <svg className={`w-3.5 h-3.5 transition-transform ${showMenu ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </button>

            {showMenu && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden">
                <p className="text-xs text-slate-500 uppercase tracking-widest px-4 py-2.5 border-b border-slate-700">
                  Choose format
                </p>
                {FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    onClick={() => handleFormat(fmt.id)}
                    className="w-full flex items-start gap-3 px-4 py-3 hover:bg-slate-700 transition-colors text-left"
                  >
                    <span className="text-lg leading-none mt-0.5">{fmt.icon}</span>
                    <div>
                      <p className="text-sm font-semibold text-white">{fmt.label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{fmt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* ── Left: Edit form ── */}
        <div className="w-80 flex-shrink-0 overflow-y-auto border-r border-slate-700 bg-slate-800 p-5 space-y-6">

          {/* Personal Info */}
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Personal Info</h3>
            <div className="space-y-2">
              {([
                ['name', 'Full Name', 'text'],
                ['email', 'Email', 'email'],
                ['phone', 'Phone', 'tel'],
                ['location', 'Location', 'text'],
                ['linkedin', 'LinkedIn URL', 'text'],
              ] as [keyof ResData, string, string][]).map(([k, label, type]) => (
                <div key={k}>
                  <label className="block text-xs text-slate-500 mb-0.5">{label}</label>
                  <input
                    type={type}
                    value={d[k] as string}
                    onChange={(e) => set(k, e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded px-2.5 py-1.5 text-white text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Summary */}
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Summary</h3>
            <textarea
              value={d.summary}
              onChange={(e) => set('summary', e.target.value)}
              rows={4}
              className="w-full bg-slate-900 border border-slate-600 rounded px-2.5 py-1.5 text-white text-xs focus:outline-none focus:ring-1 focus:ring-violet-500 resize-y"
            />
          </section>

          {/* Experience */}
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Experience</h3>
            <div className="space-y-5">
              {d.experiences.map((exp, ei) => (
                <div key={ei} className="border border-slate-700 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-300">Position {ei + 1}</span>
                    {d.experiences.length > 1 && (
                      <button
                        onClick={() => setD((p) => ({ ...p, experiences: p.experiences.filter((_, i) => i !== ei) }))}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {(['title', 'company', 'location', 'dates'] as (keyof WorkExp)[]).map((k) => (
                    <div key={k}>
                      <label className="block text-xs text-slate-500 mb-0.5 capitalize">{k}</label>
                      <input
                        type="text"
                        value={exp[k] as string}
                        onChange={(e) => setExp(ei, k, e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded px-2.5 py-1.5 text-white text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Bullet Points</label>
                    <div className="space-y-1">
                      {exp.bullets.map((b, bi) => (
                        <div key={bi} className="flex gap-1">
                          <input
                            type="text"
                            value={b}
                            onChange={(e) => setBullet(ei, bi, e.target.value)}
                            className="flex-1 bg-slate-900 border border-slate-600 rounded px-2.5 py-1.5 text-white text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                          />
                          {exp.bullets.length > 1 && (
                            <button onClick={() => removeBullet(ei, bi)} className="text-slate-500 hover:text-red-400 px-1">
                              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <button onClick={() => addBullet(ei)} className="mt-1.5 text-xs text-violet-400 hover:text-violet-300">
                      + Add bullet
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={() => setD((p) => ({ ...p, experiences: [...p.experiences, blankExp()] }))}
              className="mt-3 text-xs text-violet-400 hover:text-violet-300 font-medium"
            >
              + Add position
            </button>
          </section>

          {/* Education */}
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Education</h3>
            <div className="space-y-4">
              {d.education.map((edu, ei) => (
                <div key={ei} className="border border-slate-700 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-300">Entry {ei + 1}</span>
                    {d.education.length > 1 && (
                      <button
                        onClick={() => setD((p) => ({ ...p, education: p.education.filter((_, i) => i !== ei) }))}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {(['degree', 'school', 'location', 'year'] as (keyof Edu)[]).map((k) => (
                    <div key={k}>
                      <label className="block text-xs text-slate-500 mb-0.5 capitalize">{k}</label>
                      <input
                        type="text"
                        value={edu[k]}
                        onChange={(e) => setEdu(ei, k, e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded px-2.5 py-1.5 text-white text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <button
              onClick={() => setD((p) => ({ ...p, education: [...p.education, blankEdu()] }))}
              className="mt-3 text-xs text-violet-400 hover:text-violet-300 font-medium"
            >
              + Add education
            </button>
          </section>

          {/* Skills */}
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Skills</h3>
            <label className="block text-xs text-slate-500 mb-1">Comma-separated</label>
            <textarea
              value={d.skills}
              onChange={(e) => set('skills', e.target.value)}
              rows={3}
              className="w-full bg-slate-900 border border-slate-600 rounded px-2.5 py-1.5 text-white text-xs focus:outline-none focus:ring-1 focus:ring-violet-500 resize-y"
            />
          </section>

          {/* Certifications */}
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Certifications</h3>
            <label className="block text-xs text-slate-500 mb-1">Comma-separated (optional)</label>
            <textarea
              value={d.certifications}
              onChange={(e) => set('certifications', e.target.value)}
              rows={2}
              className="w-full bg-slate-900 border border-slate-600 rounded px-2.5 py-1.5 text-white text-xs focus:outline-none focus:ring-1 focus:ring-violet-500 resize-y"
            />
          </section>
        </div>

        {/* ── Right: Live preview ── */}
        <div className="flex-1 overflow-y-auto bg-slate-700 p-8">
          <div
            className="max-w-2xl mx-auto bg-white shadow-2xl rounded p-10 text-slate-900"
            style={{ fontFamily: 'Georgia, serif', minHeight: '1056px' }}
          >
            {/* Header */}
            <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>
              {d.name || 'Your Name'}
            </h1>
            <div className="flex flex-wrap gap-x-4 text-xs text-slate-500 mt-1.5">
              {d.email && <span>{d.email}</span>}
              {d.phone && <span>{d.phone}</span>}
              {d.location && <span>{d.location}</span>}
              {d.linkedin && <span>{d.linkedin}</span>}
            </div>

            {d.summary && (
              <>
                <hr className="border-t-2 border-slate-900 my-4" />
                <SectionTitle>Professional Summary</SectionTitle>
                <p className="text-sm leading-relaxed">{d.summary}</p>
              </>
            )}

            {d.experiences.some((e) => e.title || e.company) && (
              <>
                <hr className="border-t-2 border-slate-900 my-4" />
                <SectionTitle>Professional Experience</SectionTitle>
                <div className="space-y-4">
                  {d.experiences.filter((e) => e.title || e.company).map((exp, i) => (
                    <div key={i}>
                      <div className="flex justify-between items-baseline">
                        <span className="text-sm font-bold">{exp.title}</span>
                        <span className="text-xs text-slate-500">{exp.dates}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {[exp.company, exp.location].filter(Boolean).join(' | ')}
                      </p>
                      {exp.bullets.filter(Boolean).length > 0 && (
                        <ul className="list-disc pl-5 mt-1.5 space-y-0.5">
                          {exp.bullets.filter(Boolean).map((b, bi) => (
                            <li key={bi} className="text-sm leading-relaxed">{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}

            {d.education.some((e) => e.degree || e.school) && (
              <>
                <hr className="border-t-2 border-slate-900 my-4" />
                <SectionTitle>Education</SectionTitle>
                <div className="space-y-2">
                  {d.education.filter((e) => e.degree || e.school).map((edu, i) => (
                    <div key={i} className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-bold">{edu.degree}</p>
                        <p className="text-xs text-slate-500">{[edu.school, edu.location].filter(Boolean).join(', ')}</p>
                      </div>
                      <span className="text-xs text-slate-500 flex-shrink-0 ml-4">{edu.year}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {skillList.length > 0 && (
              <>
                <hr className="border-t-2 border-slate-900 my-4" />
                <SectionTitle>Skills</SectionTitle>
                <p className="text-sm leading-relaxed">{skillList.join(' · ')}</p>
              </>
            )}

            {certList.length > 0 && (
              <>
                <hr className="border-t-2 border-slate-900 my-4" />
                <SectionTitle>Certifications</SectionTitle>
                <p className="text-sm leading-relaxed">{certList.join(' · ')}</p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 8 }}>
      {children}
    </h2>
  )
}
