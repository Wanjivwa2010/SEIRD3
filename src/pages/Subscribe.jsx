import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'
import { Check, KeyRound, CheckCircle, CreditCard } from 'lucide-react'
import { SubscriptionBillingManager } from '../components/SubscriptionBillingManager'

const PLANS = [
  {
    id: 'pro',
    name: 'Pro Researcher',
    badge: 'Most Popular',
    monthlyZMW: 350,
    annualZMW: 3500,
    blurb: 'Full SEIRD numerical curves, unmetered CSV exports, and Gemini multi-turn AI.',
    features: [
      'Full CSV Data Export of time-series SEIRD simulation data',
      'Interactive High-Resolution Trajectory & R_eff Graphs',
      'Multi-turn Gemini AI epidemiology consultant & policy advisor',
      'Runge-Kutta 4 high-order numerical integration & custom density',
    ],
  },
  {
    id: 'district',
    name: 'District Health Officer',
    badge: 'Multi-Campus',
    monthlyZMW: 2200,
    annualZMW: 22000,
    blurb: 'Everything in Pro, scaled for a district office managing multiple schools/clinics.',
    features: [
      'Everything in Pro Researcher',
      'Comprehensive automated analytical briefs & intervention plans',
      'Unlimited cloud simulation storage in Firebase Firestore',
      'Multi-campus institution presets & district-wide reporting',
    ],
  },
]

export default function Subscribe() {
  const { isSubscribed, profile } = useAuth()
  const [billingOpen, setBillingOpen] = useState(false)
  const [checkoutPlan, setCheckoutPlan] = useState('pro')
  const [cycle, setCycle] = useState('annual')

  function openCheckout(planId) {
    setCheckoutPlan(planId)
    setBillingOpen(true)
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
      <SubscriptionBillingManager
        isOpen={billingOpen}
        onClose={() => setBillingOpen(false)}
        defaultPlan={checkoutPlan}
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
        <>
          <div className="flex justify-center mb-6">
            <div className="inline-flex rounded-lg border border-sentinel-200 bg-white p-1 text-xs font-mono">
              <button
                type="button"
                onClick={() => setCycle('monthly')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  cycle === 'monthly' ? 'bg-sentinel-800 text-white' : 'text-sentinel-600'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setCycle('annual')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  cycle === 'annual' ? 'bg-sentinel-800 text-white' : 'text-sentinel-600'
                }`}
              >
                Annual <span className="opacity-70">(2 months free)</span>
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            {PLANS.map((plan) => (
              <div key={plan.id} className="field-card p-6 shadow-sm flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono uppercase tracking-wider text-signal-600 font-bold">
                    {plan.name}
                  </span>
                  <span className="text-[10px] bg-sentinel-100 text-sentinel-700 px-2 py-0.5 rounded-full font-mono">
                    {plan.badge}
                  </span>
                </div>

                <div className="flex items-baseline gap-1 mb-2">
                  <span className="font-display font-bold text-3xl text-ink">
                    K{(cycle === 'annual' ? plan.annualZMW : plan.monthlyZMW).toLocaleString()}
                  </span>
                  <span className="text-sentinel-500 font-mono text-xs">
                    / {cycle === 'annual' ? 'year' : 'mo'}
                  </span>
                </div>
                <p className="text-xs text-sentinel-600 mb-5">{plan.blurb}</p>

                <div className="space-y-2.5 mb-6 flex-1">
                  {plan.features.map((feature) => (
                    <div key={feature} className="flex items-start gap-2.5 text-xs sm:text-sm text-sentinel-800">
                      <div className="w-4 h-4 rounded-full bg-signal-100 text-signal-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={11} strokeWidth={3} />
                      </div>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => openCheckout(plan.id)}
                  className="btn-primary text-xs w-full flex items-center justify-center gap-1.5 !py-2.5"
                >
                  <CreditCard size={14} />
                  <span>
                    Checkout {plan.name} (K{(cycle === 'annual' ? plan.annualZMW : plan.monthlyZMW).toLocaleString()}/{cycle === 'annual' ? 'yr' : 'mo'})
                  </span>
                </button>
              </div>
            ))}
          </div>

          <div className="text-center mt-6">
            <Link to="/redeem" className="btn-secondary text-xs inline-flex items-center justify-center gap-1.5">
              <KeyRound size={14} />
              <span>Redeem License Key Instead</span>
            </Link>
            <p className="text-xs text-sentinel-500 mt-4 leading-relaxed max-w-lg mx-auto">
              Mobile-money payments are recorded instantly in the system. District admins can also issue license keys directly for offline verification.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
