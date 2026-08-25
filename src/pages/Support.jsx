import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createSupportThread } from '../lib/firestoreDb.js'
import { db, collection, query, where, onSnapshot } from '../lib/firebase.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { LifeBuoy, PlusCircle, MessageSquare, Clock } from 'lucide-react'

export default function Support() {
  const { user, profile, isAdmin } = useAuth()
  const [threads, setThreads] = useState(null)
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('General')
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  // Real-time listener: tickets update instantly (new tickets, status changes,
  // new replies bumping updated_at) with no manual refresh needed.
  useEffect(() => {
    if (!user) return
    const threadsRef = collection(db, 'support_threads')
    const q = isAdmin ? threadsRef : query(threadsRef, where('user_id', '==', user.uid))

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const data = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0))
        setThreads(data)
      },
      (err) => {
        console.error('Support threads listener error:', err)
        setError(err.message || 'Failed to load tickets')
      }
    )

    return () => unsubscribe()
  }, [user?.uid, isAdmin])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!user) return
    setError('')
    setCreating(true)

    try {
      const thread = await createSupportThread(
        user.uid,
        subject,
        category,
        body,
        profile?.email || user.email
      )
      setSubject('')
      setBody('')
      navigate(`/support/${thread.id}`)
    } catch (err) {
      setError(err.message || 'Failed to submit ticket')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-sentinel-100 text-sentinel-800 flex items-center justify-center">
          <LifeBuoy size={20} />
        </div>
        <div>
          <h1 className="font-display font-bold text-2xl text-ink">Support Desk</h1>
          <p className="text-xs sm:text-sm text-sentinel-600">
            Submit district inquiries, calibration help, or payment verification tickets.
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-[1fr_340px] gap-8">
        <div>
          <h2 className="font-display font-bold text-base text-ink mb-3 flex items-center gap-2">
            <MessageSquare size={16} />
            <span>Your Tickets</span>
          </h2>

          {threads === null ? (
            <p className="text-sm font-mono text-sentinel-600">Loading tickets…</p>
          ) : threads.length === 0 ? (
            <div className="field-card p-8 text-center text-sentinel-500 text-xs sm:text-sm">
              No tickets submitted yet. Use the form to open a ticket.
            </div>
          ) : (
            <div className="field-card divide-y divide-sentinel-100 overflow-hidden shadow-sm">
              {threads.map((t) => (
                <Link
                  key={t.id}
                  to={`/support/${t.id}`}
                  className="flex items-center justify-between p-4 hover:bg-sentinel-50 transition-colors"
                >
                  <div>
                    <div className="text-sm font-medium text-ink flex items-center gap-2">
                      <span>{t.subject}</span>
                      <span className="text-[10px] font-mono text-sentinel-500 bg-sentinel-100 px-1.5 py-0.5 rounded">
                        {t.category || 'General'}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-sentinel-500 mt-1 flex items-center gap-1">
                      <Clock size={11} />
                      <span>{new Date(t.updated_at).toLocaleString()}</span>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded ${
                      t.status === 'open'
                        ? 'bg-signal-500/15 text-signal-700 font-semibold'
                        : 'bg-sentinel-100 text-sentinel-600'
                    }`}
                  >
                    {t.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="font-display font-bold text-base text-ink mb-3 flex items-center gap-1.5">
            <PlusCircle size={16} />
            <span>Open New Ticket</span>
          </h2>
          <form onSubmit={handleCreate} className="field-card p-5 space-y-3.5 shadow-sm">
            <div>
              <label className="field-label">Category</label>
              <select
                className="field-input text-xs"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="General">General Inquiry</option>
                <option value="Billing & License">Billing & Product Key</option>
                <option value="SEIRD Model">SEIRD Model Calibration</option>
                <option value="Feature Request">Feature Request</option>
              </select>
            </div>

            <div>
              <label className="field-label">Subject</label>
              <input
                required
                className="field-input text-xs"
                placeholder="e.g. Luwingu School payment confirmation"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">Message</label>
              <textarea
                required
                rows={5}
                className="field-input text-xs"
                placeholder="Provide detailed description of your request or issue…"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 p-2.5 rounded border border-red-200">
                {error}
              </p>
            )}

            <button type="submit" disabled={creating} className="btn-primary w-full text-xs !py-2.5">
              {creating ? 'Submitting to Firestore…' : 'Submit Ticket'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
