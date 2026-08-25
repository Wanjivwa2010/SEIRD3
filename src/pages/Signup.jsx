import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'
import AuthCard from '../components/AuthCard.jsx'

export default function Signup() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signUpWithEmail, signInWithGoogle } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    setLoading(true)
    const { error: signErr } = await signUpWithEmail(email, password, username)
    setLoading(false)
    if (signErr) {
      setError(signErr.message)
      return
    }
    navigate('/simulate')
  }

  const handleGoogleSignIn = async () => {
    setError('')
    setLoading(true)
    const { error: gErr } = await signInWithGoogle()
    setLoading(false)
    if (gErr) {
      setError(gErr.message)
      return
    }
    navigate('/simulate')
  }

  return (
    <AuthCard title="Create Account" subtitle="Join Sentinel to model outbreaks and consult Gemini AI.">
      <div className="space-y-4">
        {/* Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white border border-sentinel-300 rounded-md font-body font-medium text-sm text-sentinel-800 hover:bg-sentinel-50 shadow-sm transition-colors disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#EA4335"
              d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.4l3.7 2.9C6.5 7.4 9 5 12 5z"
            />
            <path
              fill="#4285F4"
              d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
            />
            <path
              fill="#FBBC05"
              d="M5.6 14.7c-.2-.7-.4-1.5-.4-2.7 0-1.1.2-1.9.4-2.7L1.9 6.4C.7 8.8 0 10.8 0 12s.7 3.2 1.9 5.6l3.7-2.9z"
            />
            <path
              fill="#34A853"
              d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.8-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.3L1.9 16c1.8 3.8 5.6 7 10.1 7z"
            />
          </svg>
          <span>Sign up with Google</span>
        </button>

        <div className="relative flex items-center justify-center my-4">
          <div className="border-t border-sentinel-200 w-full"></div>
          <span className="bg-white px-3 text-xs font-mono uppercase text-sentinel-400 absolute">
            or with email
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="username">
              Username / Name
            </label>
            <input
              id="username"
              type="text"
              required
              className="field-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Dr. Mwamba"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className="field-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="new-password"
              className="field-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6+ characters"
            />
          </div>
          {error && (
            <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded border border-red-200" role="alert">
              {error}
            </p>
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Creating account…' : 'Sign up'}
          </button>
        </form>
      </div>

      <p className="text-sm text-sentinel-700 mt-5 text-center">
        Already registered?{' '}
        <Link to="/login" className="text-signal-600 font-medium hover:underline">
          Log in
        </Link>
      </p>
    </AuthCard>
  )
}
