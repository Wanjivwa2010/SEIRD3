import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'
import { Check, Sparkles, KeyRound, Shield, CheckCircle, CreditCard } from 'lucide-react'
import { SubscriptionBillingManager } from '../components/SubscriptionBillingManager'

export default function Subscribe() {
  const { isSubscribed, profile } = useAuth()
  const [billingOpen, setBillingOpen] = useState(false)

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
      <SubscriptionBillingManager
        isOpen={billingOpen}
        onClose={() => setBillingOpen(false)}
        featureContext="All Pro Features"
      />

      <div className="text-center mb-10">
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink">
          Sentinel Professional Membership
        </h1>
        <p className="text-sentinel-600 text-sm max-w-lg mx-auto mt-2">
          Unlocks comprehensive epidemiological briefs, Gemini AI multi-turn consultations, and long-term cloud persistence.
        </p>
      </div>

      {isSubscribed ? (
        <div className="field-card p-8 text-center bg-green-50/50 border-green-200 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-green-100 text-green-700 flex items-center justify-center mx-auto mb-3">
            <CheckCircle size={24} />
          </div>
          <h2 className="font-display font-bold text-xl text-green-950">
            Active Professional License
          </h2>
          <p className="text-green-800 text-sm mt-1">
            Your license is in good standing and active through{' '}
            <span className="font-mono font-bold">
              {profile?.subscription_expiry
                ? new Date(profile.subscription_expiry).toLocaleDateString()
                : 'Active'}
            </span>
            .
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/simulate" className="btn-primary text-xs">
              Go to Simulator & AI
            </Link>
            <Link to="/history" className="btn-secondary text-xs">
              View Stored Runs
            </Link>
          </div>
        </div>
      ) : (
        <div className="field-card p-8 shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-sentinel-100 mb-6">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-signal-600 font-bold block mb-1">
                Annual Institutional Pass
              </span>
              <h2 className="font-display font-bold text-2xl text-ink">District & School License</h2>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="font-display font-bold text-4xl text-ink">K550</span>
              <span className="text-sentinel-500 font-mono text-xs">/ year</span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 mb-8">
            {[
              'Full CSV Data Export of time-series SEIRD simulation data',
              'Interactive High-Resolution Trajectory & R_eff Graphs',
              'Multi-turn Gemini AI epidemiology consultant & policy advisor',
              'Comprehensive automated analytical briefs & intervention plans',
              'Unlimited cloud simulation storage in Firebase Firestore',
              'Runge-Kutta 4 high-order numerical integration & custom density',
            ].map((feature, i) => (
              <div key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-sentinel-800">
                <div className="w-4 h-4 rounded-full bg-signal-100 text-signal-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={11} strokeWidth={3} />
                </div>
                <span>{feature}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setBillingOpen(true)}
              className="btn-primary text-xs flex-1 text-center justify-center flex items-center gap-1.5 !py-2.5"
            >
              <CreditCard size={14} />
              <span>Checkout Subscription Gateway (K550/yr)</span>
            </button>
            <Link to="/redeem" className="btn-secondary text-xs flex items-center justify-center gap-1.5">
              <KeyRound size={14} />
              <span>Redeem License Key</span>
            </Link>
          </div>

          <p className="text-xs text-sentinel-500 mt-4 leading-relaxed">
            Mobile-money payments are recorded instantly in the system. District admins can also issue license keys directly for offline verification.
          </p>
        </div>
      )}
    </div>
  )
}
