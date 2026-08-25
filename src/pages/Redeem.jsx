import React, { useState } from 'react'
import { redeemProductKey } from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { KeyRound, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react'

export default function Redeem() {
  const [code, setCode] = useState('')
  const [message, setMessage] = useState(null)
  const [loading, setLoading] = useState(false)
  const { user, refreshProfile } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user) return
    setMessage(null)
    setLoading(true)

    try {
      const res = await redeemProductKey(user.uid, code)
      if (res.success) {
        setMessage({
          ok: true,
          text: `${res.message} Active until ${new Date(res.new_expiry).toLocaleDateString()}.`,
        })
        setCode('')
        await refreshProfile()
      } else {
        setMessage({ ok: false, text: res.message || 'Could not redeem that key.' })
      }
    } catch (err) {
      setMessage({ ok: false, text: err.message || 'Failed to redeem key.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-xl bg-signal-50 border border-signal-200 text-signal-600 flex items-center justify-center mx-auto mb-3">
          <KeyRound size={22} />
        </div>
        <h1 className="font-display font-bold text-2xl text-ink">Redeem Product Key</h1>
        <p className="text-sentinel-600 text-xs sm:text-sm mt-1">
          Enter your 16-character license key issued by district administration.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="field-card p-6 space-y-4 shadow-sm">
        <div>
          <label className="field-label" htmlFor="code">
            Product License Key
          </label>
          <input
            id="code"
            required
            className="field-input font-mono uppercase text-center tracking-widest text-base"
            placeholder="SENT-XXXX-XXXX-XXXX"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </div>

        {message && (
          <div
            className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
              message.ok
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
            role="alert"
          >
            {message.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
            <span>{message.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !code.trim()}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {loading && <RefreshCw size={14} className="animate-spin" />}
          <span>{loading ? 'Validating Key…' : 'Redeem Key'}</span>
        </button>
      </form>
    </div>
  )
}
