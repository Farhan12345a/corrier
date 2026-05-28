import { useState } from 'react'
import { useStore } from '../lib/store'

export default function IntentionSplash() {
  const { intention, setIntention, setIntentionDate } = useStore()
  const [text, setText] = useState(intention)

  const handleBegin = () => {
    setIntention(text)
    setIntentionDate(new Date().toISOString().split('T')[0])
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900">
      <div className="w-full max-w-lg mx-4 bg-slate-800/80 backdrop-blur-sm border border-slate-700 rounded-2xl p-8 shadow-2xl">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🌟</div>
          <h1 className="text-2xl font-bold text-white mb-1">Your Intention for Today</h1>
          <p className="text-slate-400 text-sm">Set your mindset before you begin</p>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full bg-slate-900 border border-slate-600 rounded-xl p-4 text-white placeholder-slate-500 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 text-lg leading-relaxed"
          rows={4}
          placeholder="I am confidently landing my dream job at a company I love"
        />

        <button
          onClick={handleBegin}
          className="w-full mt-4 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl transition-colors text-lg"
        >
          Begin My Day ✨
        </button>

        <p className="mt-6 text-center text-slate-500 text-xs italic leading-relaxed">
          "Whatever the mind can conceive and believe, it can achieve."
          <br />
          — Napoleon Hill, Think and Grow Rich
        </p>
      </div>
    </div>
  )
}
