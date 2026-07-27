import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { oauthExchange } from '../lib/api'
import { useStore } from '../lib/store'

export default function OAuthCallback() {
  const [error, setError] = useState('')
  const { setUser } = useStore()
  const navigate = useNavigate()

  useEffect(() => {
    const hash = window.location.hash.substring(1)
    const params = new URLSearchParams(hash)
    const accessToken = params.get('access_token')

    if (!accessToken) {
      setError('No access token found. Please try again.')
      return
    }

    oauthExchange(accessToken)
      .then((data) => {
        setUser(data.user, data.access_token)
        navigate('/')
      })
      .catch(() => {
        setError('Sign-in failed. Please try again.')
      })
  }, [])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <a href="/login" className="text-indigo-600 hover:underline">Back to login</a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-slate-500 text-sm">Signing you in…</p>
      </div>
    </div>
  )
}
