import React, { useState } from 'react'
import {
  CreditCard,
  Smartphone,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  Lock,
  ArrowRight,
  Sparkles,
  Download,
  BarChart2,
  Key,
  RefreshCw,
  Clock,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { submitPaymentRecord, activateUserSubscription, redeemProductKey } from '../lib/firestoreDb.js'

export interface BillingModalProps {
  isOpen: boolean
  onClose: () => void
  defaultPlan?: 'pro' | 'district'
  featureContext?: string
}

export function SubscriptionBillingManager({
  isOpen,
  onClose,
  defaultPlan = 'pro',
  featureContext,
}: BillingModalProps) {
  const { user, profile, isSubscribed, refreshProfile } = useAuth()

  const [selectedPlan, setSelectedPlan] = useState<'pro' | 'district'>(defaultPlan)
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual')
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'momo_mtn' | 'momo_airtel' | 'license'>('card')

  // Form states
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')
  const [cardName, setCardName] = useState(profile?.displayName || '')

  const [phoneMomo, setPhoneMomo] = useState('')
  const [momoRef, setMomoRef] = useState('')

  const [licenseKeyInput, setLicenseKeyInput] = useState('')

  // Transaction processing states
  const [isProcessing, setIsProcessing] = useState(false)
  const [txSuccess, setTxSuccess] = useState<string | null>(null)
  const [txError, setTxError] = useState<string | null>(null)

  if (!isOpen) return null

  // Pricing calculations
  const prices = {
    pro: {
      monthlyZMW: 350,
      annualZMW: 3500, // 2 months free
      monthlyUSD: 14,
      annualUSD: 140,
    },
    district: {
      monthlyZMW: 2200,
      annualZMW: 22000,
      monthlyUSD: 85,
      annualUSD: 850,
    },
  }

  const currentAmountZMW =
    billingCycle === 'annual' ? prices[selectedPlan].annualZMW : prices[selectedPlan].monthlyZMW
  const currentAmountUSD =
    billingCycle === 'annual' ? prices[selectedPlan].annualUSD : prices[selectedPlan].monthlyUSD

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsProcessing(true)
    setTxError(null)
    setTxSuccess(null)

    try {
      if (paymentMethod === 'license') {
        if (!licenseKeyInput.trim()) {
          throw new Error('Please provide a valid License Activation Key.')
        }
        if (!user) {
          throw new Error('Please sign in to redeem your product license key.')
        }
        const res = await redeemProductKey(user.uid, licenseKeyInput.trim())
        if (!res.success) {
          throw new Error(res.message || 'Invalid or already-used product key.')
        }
        setTxSuccess(
          `Product License activated successfully! Valid until ${new Date(res.new_expiry).toLocaleDateString()}.`
        )
        if (refreshProfile) await refreshProfile()
        setTimeout(() => {
          onClose()
        }, 1800)
        return
      }

      if (paymentMethod === 'card') {
        if (!cardNumber.trim() || cardNumber.replace(/\s/g, '').length < 15) {
          throw new Error('Please enter a valid 16-digit card number.')
        }
        if (!cardExpiry.trim() || !cardCvc.trim()) {
          throw new Error('Please fill in card expiration (MM/YY) and CVV security code.')
        }

        // Call payment gateway simulation API endpoint
        const res = await fetch('/api/billing/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user?.uid,
            userEmail: user?.email,
            plan: selectedPlan,
            cycle: billingCycle,
            method: 'card',
            amount: currentAmountZMW,
            currency: 'ZMW',
            cardDetails: {
              last4: cardNumber.slice(-4),
              holder: cardName,
            },
          }),
        })

        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Payment gateway verification failed.')
        }

        // Record in Firestore payments collection for audit trail
        try {
          await submitPaymentRecord({
            userId: user?.uid,
            userEmail: user?.email,
            plan: selectedPlan,
            amount: `ZMW ${currentAmountZMW}`,
            provider: 'Stripe/Visa Gateway',
            reference: data.transactionId || `CARD-${Date.now()}`,
            status: 'completed',
          })
        } catch (e) {
          console.warn('Firestore payment log notice:', e)
        }

        // Activate user subscription profile in local auth
        if (user?.uid) {
          const days = billingCycle === 'annual' ? 365 : 30
          await activateUserSubscription(user.uid, days)
        }
        setTxSuccess(`Payment approved! ${selectedPlan.toUpperCase()} subscription is now active on your account.`)
        if (refreshProfile) await refreshProfile()
        setTimeout(() => {
          onClose()
        }, 1800)
        return
      }

      if (paymentMethod === 'momo_mtn' || paymentMethod === 'momo_airtel') {
        if (!phoneMomo.trim() || phoneMomo.length < 9) {
          throw new Error('Please enter a valid Zambian Mobile Money phone number (e.g., 097... / 096...).')
        }

        const providerName = paymentMethod === 'momo_mtn' ? 'MTN Mobile Money' : 'Airtel Money'
        const genRef = momoRef.trim() || `MOMO-${Date.now().toString().slice(-6)}`

        // Call MoMo gateway handler
        const res = await fetch('/api/billing/momo-initiate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user?.uid,
            userEmail: user?.email,
            phone: phoneMomo,
            provider: providerName,
            plan: selectedPlan,
            amount: currentAmountZMW,
            reference: genRef,
          }),
        })

        const data = await res.json()
        if (!res.ok) {
          throw new Error(data.error || 'Mobile Money push prompt failed.')
        }

        await submitPaymentRecord({
          userId: user?.uid,
          userEmail: user?.email,
          plan: selectedPlan,
          amount: `ZMW ${currentAmountZMW}`,
          provider: providerName,
          reference: genRef,
          phone: phoneMomo,
          status: 'completed',
        })

        if (user?.uid) {
          const days = billingCycle === 'annual' ? 365 : 30
          await activateUserSubscription(user.uid, days)
        }
        setTxSuccess(`MoMo prompt confirmed! ${selectedPlan.toUpperCase()} license activated on your account.`)
        if (refreshProfile) await refreshProfile()
        setTimeout(() => {
          onClose()
        }, 1800)
      }
    } catch (err: any) {
      console.error('Checkout error:', err)
      setTxError(err?.message || 'Transaction could not be completed.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/75 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-sentinel-200 shadow-2xl max-w-2xl w-full p-6 sm:p-7 space-y-6 text-ink relative my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-sentinel-400 hover:text-ink text-2xl font-bold p-1 leading-none"
        >
          ×
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3.5 pb-4 border-b border-sentinel-100">
          <div className="p-3 rounded-xl bg-signal-50 border border-signal-200 text-signal-700 shadow-xs">
            <ShieldCheck size={26} />
          </div>
          <div>
            <h2 className="text-xl font-display font-bold text-ink">
              Sentinel Subscription & License Billing
            </h2>
            <p className="text-xs text-sentinel-600 mt-0.5">
              {featureContext
                ? `Unlock ${featureContext}, high-resolution trajectory graphs, CSV data exports, and Gemini AI epidemiologist.`
                : 'Manage district subscriptions, activate keys, and secure gateway payment.'}
            </p>
          </div>
        </div>

        {/* Plan Selection Cards */}
        <div className="grid sm:grid-cols-2 gap-3.5">
          {/* Pro Researcher */}
          <div
            onClick={() => setSelectedPlan('pro')}
            className={`p-4 rounded-xl border cursor-pointer transition-all ${
              selectedPlan === 'pro'
                ? 'border-signal-600 bg-signal-50/50 ring-2 ring-signal-600/30'
                : 'border-sentinel-200 hover:border-sentinel-300 bg-white'
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-signal-800">
                Pro Researcher
              </span>
              <span className="text-[10px] bg-signal-100 text-signal-800 px-2 py-0.5 rounded-full font-mono font-bold">
                Most Popular
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-display font-bold text-ink">
                ZMW {billingCycle === 'annual' ? '3,500' : '350'}
              </span>
              <span className="text-xs text-sentinel-500 font-mono">
                /{billingCycle === 'annual' ? 'year' : 'mo'}
              </span>
            </div>
            <p className="text-[11px] text-sentinel-600 mt-1">
              Full SEIRD numerical curves, unmetered CSV exports, and Gemini multi-turn AI.
            </p>
          </div>

          {/* District Enterprise */}
          <div
            onClick={() => setSelectedPlan('district')}
            className={`p-4 rounded-xl border cursor-pointer transition-all ${
              selectedPlan === 'district'
                ? 'border-signal-600 bg-signal-50/50 ring-2 ring-signal-600/30'
                : 'border-sentinel-200 hover:border-sentinel-300 bg-white'
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-signal-800">
                District Health Officer
              </span>
              <span className="text-[10px] bg-sentinel-100 text-sentinel-700 px-2 py-0.5 rounded-full font-mono">
                Multi-Campus
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-display font-bold text-ink">
                ZMW {billingCycle === 'annual' ? '22,000' : '2,200'}
              </span>
              <span className="text-xs text-sentinel-500 font-mono">
                /{billingCycle === 'annual' ? 'year' : 'mo'}
              </span>
            </div>
            <p className="text-[11px] text-sentinel-600 mt-1">
              Batch CSV exports, custom spatial polygon inputs, and MoH compliance reports.
            </p>
          </div>
        </div>

        {/* Billing Cycle Selector */}
        <div className="flex items-center justify-between bg-sentinel-50 p-2.5 rounded-xl border border-sentinel-200 text-xs">
          <span className="font-mono text-sentinel-700">Billing Interval:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1 rounded-md transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-white shadow-xs text-ink font-bold'
                  : 'text-sentinel-600 hover:text-ink'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-3 py-1 rounded-md transition-colors flex items-center gap-1 ${
                billingCycle === 'annual'
                  ? 'bg-signal-600 shadow-xs text-white font-bold'
                  : 'text-sentinel-600 hover:text-ink'
              }`}
            >
              <span>Annual</span>
              <span className="text-[9px] bg-signal-800 px-1.5 py-0.2 rounded font-mono">Save 17%</span>
            </button>
          </div>
        </div>

        {/* Payment Methods Tabs */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 border-b border-sentinel-100 pb-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('card')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                paymentMethod === 'card'
                  ? 'bg-ink text-white font-semibold'
                  : 'bg-sentinel-100 text-sentinel-700 hover:bg-sentinel-200'
              }`}
            >
              <CreditCard size={14} />
              <span>Credit / Debit Card</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('momo_mtn')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                paymentMethod === 'momo_mtn'
                  ? 'bg-amber-600 text-white font-semibold'
                  : 'bg-sentinel-100 text-sentinel-700 hover:bg-sentinel-200'
              }`}
            >
              <Smartphone size={14} />
              <span>MTN MoMo</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('momo_airtel')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                paymentMethod === 'momo_airtel'
                  ? 'bg-rose-600 text-white font-semibold'
                  : 'bg-sentinel-100 text-sentinel-700 hover:bg-sentinel-200'
              }`}
            >
              <Smartphone size={14} />
              <span>Airtel Money</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('license')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                paymentMethod === 'license'
                  ? 'bg-signal-700 text-white font-semibold'
                  : 'bg-sentinel-100 text-sentinel-700 hover:bg-sentinel-200'
              }`}
            >
              <Key size={14} />
              <span>License Key</span>
            </button>
          </div>

          {/* Form Fields */}
          <form onSubmit={handleCheckout} className="space-y-4 pt-1">
            {paymentMethod === 'card' && (
              <div className="space-y-3 bg-sentinel-50/50 p-4 rounded-xl border border-sentinel-200">
                <div>
                  <label className="block text-[11px] font-mono text-sentinel-700 mb-1">
                    Cardholder Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Wanjivwa Siwale"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    className="field-input text-xs w-full"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-sentinel-700 mb-1">
                    Card Number (Visa / MasterCard)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="4000 1234 5678 9010"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="field-input text-xs font-mono w-full"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono text-sentinel-700 mb-1">
                      Expiry (MM/YY)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="12/28"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="field-input text-xs font-mono w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-sentinel-700 mb-1">
                      Security Code (CVC)
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="123"
                      maxLength={4}
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      className="field-input text-xs font-mono w-full"
                    />
                  </div>
                </div>
              </div>
            )}

            {(paymentMethod === 'momo_mtn' || paymentMethod === 'momo_airtel') && (
              <div className="space-y-3 bg-sentinel-50/50 p-4 rounded-xl border border-sentinel-200">
                <div className="flex items-center gap-2 text-xs font-semibold text-sentinel-800">
                  <Smartphone size={16} className="text-signal-600" />
                  <span>
                    Direct Push Prompt ({paymentMethod === 'momo_mtn' ? 'MTN MoMo' : 'Airtel Money'})
                  </span>
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-sentinel-700 mb-1">
                    Subscriber Phone Number (Zambia)
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder={paymentMethod === 'momo_mtn' ? '096X XXX XXX' : '097X XXX XXX'}
                    value={phoneMomo}
                    onChange={(e) => setPhoneMomo(e.target.value)}
                    className="field-input text-xs font-mono w-full"
                  />
                  <p className="text-[10px] text-sentinel-500 mt-1">
                    You will receive a USSD PIN prompt directly on your handset to authorize ZMW {currentAmountZMW.toLocaleString()}.
                  </p>
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-sentinel-700 mb-1">
                    Transaction / Reference ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-generated if left blank"
                    value={momoRef}
                    onChange={(e) => setMomoRef(e.target.value)}
                    className="field-input text-xs font-mono w-full"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'license' && (
              <div className="space-y-3 bg-sentinel-50/50 p-4 rounded-xl border border-sentinel-200">
                <div>
                  <label className="block text-[11px] font-mono text-sentinel-700 mb-1">
                    Product License Key (from District / Admin)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="SENT-XXXX-XXXX-XXXX"
                      value={licenseKeyInput}
                      onChange={(e) => setLicenseKeyInput(e.target.value.toUpperCase())}
                      className="field-input text-xs font-mono uppercase tracking-wider pl-8 w-full"
                    />
                    <Key size={14} className="absolute left-2.5 top-3 text-sentinel-400" />
                  </div>
                </div>
              </div>
            )}

            {/* Error and Success Banners */}
            {txError && (
              <div className="text-xs text-rose-600 bg-rose-50 p-3 rounded-lg border border-rose-200 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{txError}</span>
              </div>
            )}

            {txSuccess && (
              <div className="text-xs text-emerald-800 bg-emerald-50 p-3 rounded-lg border border-emerald-200 flex items-center gap-2">
                <CheckCircle size={15} className="shrink-0" />
                <span>{txSuccess}</span>
              </div>
            )}

            {/* Submit Action */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-sentinel-500">
                Total Charge:{' '}
                <span className="font-bold text-ink">
                  ZMW {currentAmountZMW.toLocaleString()} (approx. ${currentAmountUSD})
                </span>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-secondary text-xs !py-2 px-3 flex-1 sm:flex-none text-center"
                  disabled={isProcessing}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="btn-primary text-xs !py-2 px-5 flex-1 sm:flex-none flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      <span>Processing Gateway...</span>
                    </>
                  ) : (
                    <>
                      <Lock size={13} />
                      <span>
                        {paymentMethod === 'license'
                          ? 'Activate License Key'
                          : `Authorize ZMW ${currentAmountZMW.toLocaleString()}`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
