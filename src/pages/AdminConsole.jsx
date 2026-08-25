import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getProductKeys,
  createProductKey,
  getSupportThreads,
  getAllProfiles,
  updateProfileAdmin,
} from '../lib/firestoreDb.js'
import { db, collection, getDocs, updateDoc, doc } from '../lib/firebase.js'
import { KeyRound, Shield, CheckCircle, Clock, AlertCircle, Plus, Users } from 'lucide-react'

function Section({ title, icon: Icon, children }) {
  return (
    <section className="mb-10">
      <div className="flex items-center gap-2 mb-3">
        {Icon && <Icon size={18} className="text-signal-600" />}
        <h2 className="font-display font-bold text-xl text-ink">{title}</h2>
      </div>
      {children}
    </section>
  )
}

function generateKeyCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const seg = (len) =>
    Array.from({ length: len }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join('')
  return `SENT-${seg(4)}-${seg(4)}-${seg(4)}`
}

export default function AdminConsole() {
  const [keys, setKeys] = useState(null)
  const [payments, setPayments] = useState(null)
  const [threads, setThreads] = useState(null)
  const [profiles, setProfiles] = useState(null)
  const [note, setNote] = useState('')
  const [durationDays, setDurationDays] = useState(365)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const loadAll = async () => {
    try {
      setError('')
      const [allKeys, allThreads, allProfiles] = await Promise.all([
        getProductKeys(),
        getSupportThreads(null, true),
        getAllProfiles(),
      ])
      setKeys(allKeys)
      setThreads(allThreads)
      setProfiles(allProfiles)

      const paySnap = await getDocs(collection(db, 'mock_payments'))
      setPayments(paySnap.docs.map((d) => ({ id: d.id, ...d.data() })))
    } catch (err) {
      console.error('Admin load error:', err)
      setError(err.message || 'Failed to load admin data')
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const handleCreateKey = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      const code = generateKeyCode()
      await createProductKey({
        code,
        price_zmw: 550,
        duration_days: durationDays,
        note: note || 'Admin Generated License Key',
      })
      setNote('')
      await loadAll()
    } catch (err) {
      setError(err.message || 'Failed to generate key')
    } finally {
      setCreating(false)
    }
  }

  const confirmPayment = async (paymentId) => {
    try {
      await updateDoc(doc(db, 'mock_payments', paymentId), {
        status: 'confirmed',
        confirmed_at: new Date().toISOString(),
      })
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const toggleAdminRole = async (userId, currentRole) => {
    try {
      await updateProfileAdmin(userId, { is_admin: !currentRole })
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-lg bg-signal-500 text-white flex items-center justify-center shadow-sm">
          <Shield size={20} />
        </div>
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
            Admin & License Console
          </h1>
          <p className="text-xs sm:text-sm text-sentinel-600">
            Cloud Firestore database administration, license generation, and user role management.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Product Key Manager */}
      <Section title="Product License Keys" icon={KeyRound}>
        <form onSubmit={handleCreateKey} className="flex flex-wrap items-center gap-3 mb-4">
          <input
            className="field-input flex-1 min-w-[240px] text-xs"
            placeholder="Recipient note (e.g. Luwingu District Council or MoH)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <select
            value={durationDays}
            onChange={(e) => setDurationDays(Number(e.target.value))}
            className="field-input w-36 text-xs"
          >
            <option value={30}>30 Days Trial</option>
            <option value={90}>90 Days Term</option>
            <option value={365}>365 Days (1 Year)</option>
            <option value={730}>730 Days (2 Years)</option>
          </select>
          <button
            type="submit"
            disabled={creating}
            className="btn-primary text-xs !py-2.5 flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>{creating ? 'Creating…' : 'Generate Key'}</span>
          </button>
        </form>

        {keys === null ? (
          <p className="text-xs font-mono text-sentinel-600">Loading keys from Firestore…</p>
        ) : (
          <div className="field-card divide-y divide-sentinel-100 overflow-x-auto shadow-sm">
            {keys.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between gap-4 p-3 text-xs min-w-[500px]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-bold text-sentinel-900 bg-sentinel-100 px-2 py-0.5 rounded border border-sentinel-200">
                    {k.code}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold uppercase ${
                      k.is_used
                        ? 'bg-sentinel-200 text-sentinel-700'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {k.is_used ? 'USED' : 'ACTIVE / UNUSED'}
                  </span>
                </div>
                <span className="text-sentinel-600 font-mono">{k.duration_days} days</span>
                <span className="text-sentinel-500 truncate max-w-xs">{k.note}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* User Profiles */}
      <Section title="Registered Users & Roles" icon={Users}>
        {profiles === null ? (
          <p className="text-xs font-mono text-sentinel-600">Loading user profiles…</p>
        ) : (
          <div className="field-card divide-y divide-sentinel-100 overflow-x-auto shadow-sm">
            {profiles.map((p) => {
              const isSub =
                p.subscription_expiry && new Date(p.subscription_expiry) > new Date()
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-4 p-3 text-xs min-w-[500px]"
                >
                  <div>
                    <span className="font-bold text-sentinel-900">{p.username}</span>
                    <span className="text-sentinel-500 font-mono ml-2">({p.email || p.id})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                        isSub ? 'bg-signal-100 text-signal-700' : 'bg-sentinel-100 text-sentinel-500'
                      }`}
                    >
                      {isSub ? 'Subscribed' : 'Free Tier'}
                    </span>
                    <button
                      onClick={() => toggleAdminRole(p.id, p.is_admin)}
                      className={`text-[10px] font-mono px-2 py-1 rounded border transition-colors ${
                        p.is_admin
                          ? 'bg-sentinel-800 text-white border-sentinel-900'
                          : 'bg-white text-sentinel-700 border-sentinel-300 hover:bg-sentinel-50'
                      }`}
                    >
                      {p.is_admin ? 'Admin (Revoke)' : 'Make Admin'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Section>

      {/* Support Tickets Overview */}
      <Section title="All Support Tickets" icon={Clock}>
        {threads === null ? (
          <p className="text-xs font-mono text-sentinel-600">Loading tickets…</p>
        ) : threads.length === 0 ? (
          <p className="text-xs text-sentinel-500">No support tickets.</p>
        ) : (
          <div className="field-card divide-y divide-sentinel-100 shadow-sm">
            {threads.map((t) => (
              <Link
                key={t.id}
                to={`/support/${t.id}`}
                className="flex items-center justify-between p-3.5 text-xs hover:bg-sentinel-50 transition-colors"
              >
                <div>
                  <span className="font-semibold text-ink">{t.subject}</span>
                  <span className="text-sentinel-500 ml-2">
                    by {t.user_email || 'User'} · {t.category}
                  </span>
                </div>
                <span
                  className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded ${
                    t.status === 'open'
                      ? 'bg-signal-500/15 text-signal-700 font-bold'
                      : 'bg-sentinel-100 text-sentinel-600'
                  }`}
                >
                  {t.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </Section>
    </div>
  )
}
