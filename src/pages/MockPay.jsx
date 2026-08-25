import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { createMockPayment } from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { Smartphone, CheckCircle, ArrowRight, RefreshCw } from 'lucide-react'

export default function MockPay() {
  const { user, profile } = useAuth()
  const [network, setNetwork] = useState('mtn')
  const [phone, setPhone] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user) return
    setError('')
    setLoading(true)

    try {
      await createMockPayment({
        user_id: user.uid,
        user_email: profile?.email || user.email,
        network,
        phone_number: phone,
        amount_zmw: 550,
        status: 'pending',
        reference: `MOM-${Date.now().toString(36).toUpperCase()}`,
      })
      setSubmitted(true)
    } catch (err) {
      setError(err.message || 'Payment request failed')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="w-14 h-14 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={28} />
        </div>
        <h1 className="font-display font-bold text-2xl text-ink mb-2">
          Payment Request Recorded
        </h1>
        <p className="text-sentinel-700 text-xs sm:text-sm mb-6 leading-relaxed">
          We&rsquo;ve logged your {network === 'mtn' ? 'MTN' : 'Airtel'} Money reference for phone{' '}
          <span className="font-mono font-bold text-ink">{phone}</span> in Firestore. District
          admins can now verify the transaction and generate your activation key.
        </p>
        <div className="flex flex-col gap-2.5">
          <Link to="/redeem" className="btn-primary text-xs flex items-center justify-center gap-1.5">
            <span>Go to Redeem Key</span>
            <ArrowRight size={13} />
          </Link>
          <Link to="/support" className="btn-secondary text-xs">
            Check with Support Desk
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-xl bg-signal-50 border border-signal-200 text-signal-600 flex items-center justify-center mx-auto mb-3">
          <Smartphone size={22} />
        </div>
        <h1 className="font-display font-bold text-2xl text-ink">Mobile Money Checkout</h1>
        <p className="text-sentinel-600 text-xs sm:text-sm mt-1">
          Record your mobile money transaction for verification.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="field-card p-6 space-y-4 shadow-sm">
        <div>
          <label className="field-label">Mobile Network</label>
          <select
            className="field-input text-xs"
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
          >
            <option value="mtn">MTN Mobile Money (MoMo)</option>
            <option value="airtel">Airtel Money</option>
          </select>
        </div>

        <div>
          <label className="field-label">Sender Phone Number</label>
          <input
            className="field-input font-mono text-sm"
            placeholder="09XXXXXXXX or 07XXXXXXXX"
            required
            pattern="^0[0-9]{9}$"
            title="10 digits, starting with 0"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="p-3 bg-sentinel-50 rounded-md border border-sentinel-200 text-xs text-sentinel-700 space-y-1">
          <div className="flex justify-between font-mono">
            <span>Annual License:</span>
            <span className="font-bold text-ink">K550.00 ZMW</span>
          </div>
          <div className="flex justify-between font-mono text-[11px] text-sentinel-500">
            <span>Validity:</span>
            <span>365 Days</span>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-red-50 p-2.5 rounded border border-red-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-signal w-full text-xs !py-2.5 flex items-center justify-center gap-2"
        >
          {loading && <RefreshCw size={14} className="animate-spin" />}
          <span>{loading ? 'Submitting…' : 'Submit Payment Request'}</span>
        </button>
      </form>
    </div>
  )
}
