import React, { useEffect, useState, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { addSupportMessage, updateSupportThreadStatus } from '../lib/firestoreDb.js'
import { db, doc, onSnapshot, collection, query, where } from '../lib/firebase.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { ArrowLeft, Send, ShieldCheck } from 'lucide-react'

export default function SupportThread() {
  const { id } = useParams()
  const { user, profile, isAdmin } = useAuth()
  const [thread, setThread] = useState(undefined)
  const [messages, setMessages] = useState([])
  const [reply, setReply] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  // Real-time thread doc — status changes (e.g. admin closing the ticket)
  // appear instantly without a refresh.
  useEffect(() => {
    const threadRef = doc(db, 'support_threads', id)
    const unsubscribe = onSnapshot(
      threadRef,
      (snap) => {
        if (!snap.exists()) {
          setError('Ticket not found in database.')
          setThread(null)
          return
        }
        setThread({ id: snap.id, ...snap.data() })
      },
      (err) => {
        setError(err.message || 'Failed to load thread')
        setThread(null)
      }
    )
    return () => unsubscribe()
  }, [id])

  // Real-time messages — new replies from either side appear instantly.
  useEffect(() => {
    const msgsRef = collection(db, 'support_messages')
    const q = query(msgsRef, where('thread_id', '==', id))
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const msgs = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
        setMessages(msgs)
      },
      (err) => setError(err.message || 'Failed to load messages')
    )
    return () => unsubscribe()
  }, [id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages.length])

  const handleReply = async (e) => {
    e.preventDefault()
    if (!reply.trim() || !user) return
    setSending(true)
    try {
      await addSupportMessage(id, user.uid, reply.trim(), profile?.username || user.email)
      setReply('')
      // No manual reload — the onSnapshot listener above picks this up instantly.
    } catch (err) {
      setError(err.message || 'Failed to send reply')
    } finally {
      setSending(false)
    }
  }

  const toggleStatus = async () => {
    if (!thread) return
    const next = thread.status === 'open' ? 'closed' : 'open'
    try {
      await updateSupportThreadStatus(id, next)
      // No manual reload — the onSnapshot listener above picks this up instantly.
    } catch (err) {
      setError(err.message || 'Failed to toggle status')
    }
  }

  if (thread === undefined)
    return <p className="text-center py-16 text-sentinel-600 font-mono text-sm">Loading ticket…</p>
  if (thread === null)
    return <p className="text-center py-16 text-red-600 text-sm">{error || 'Ticket not found.'}</p>

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <Link
        to={isAdmin ? '/admin' : '/support'}
        className="text-xs font-mono text-sentinel-600 hover:text-sentinel-900 inline-flex items-center gap-1"
      >
        <ArrowLeft size={13} />
        <span>Back to tickets</span>
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-ink">{thread.subject}</h1>
          <p className="text-xs font-mono text-sentinel-500 mt-1">
            Category: {thread.category || 'General'} · Status:{' '}
            <span
              className={`font-semibold ${
                thread.status === 'open' ? 'text-signal-600' : 'text-sentinel-500'
              }`}
            >
              {thread.status.toUpperCase()}
            </span>
          </p>
        </div>
        {isAdmin && (
          <button onClick={toggleStatus} className="btn-secondary !py-1.5 !px-3 text-xs">
            Mark as {thread.status === 'open' ? 'Closed' : 'Open'}
          </button>
        )}
      </div>

      <div className="space-y-4 mb-6">
        {messages.map((m) => {
          const isSenderAdmin =
            m.sender_email === 'wanjivwasiwale@gmail.com' ||
            m.sender_email === 'admin@sentinel.org' ||
            m.sender === 'user-demo-admin-1'
          return (
            <div
              key={m.id}
              className={`field-card p-4 shadow-sm ${
                isSenderAdmin ? 'bg-sentinel-50/80 border-sentinel-300' : 'bg-white'
              }`}
            >
              <div className="flex items-center justify-between mb-2 pb-1 border-b border-sentinel-100/60">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-sentinel-900">
                    {m.sender_email || 'User'}
                  </span>
                  {isSenderAdmin && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-mono px-1.5 py-0.2 bg-signal-100 text-signal-700 rounded font-semibold">
                      <ShieldCheck size={11} />
                      Staff
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-mono text-sentinel-400">
                  {new Date(m.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-ink whitespace-pre-line leading-relaxed font-body">
                {m.body}
              </p>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {thread.status === 'open' ? (
        <form onSubmit={handleReply} className="field-card p-4 space-y-3 shadow-sm">
          <label className="field-label">Post a Reply</label>
          <textarea
            required
            rows={3}
            className="field-input text-xs"
            placeholder="Write your response…"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={sending || !reply.trim()}
            className="btn-primary text-xs !py-2 flex items-center gap-1.5"
          >
            <Send size={13} />
            <span>{sending ? 'Sending…' : 'Send Reply'}</span>
          </button>
        </form>
      ) : (
        <div className="p-4 bg-sentinel-100 rounded-lg text-xs font-mono text-sentinel-600 text-center">
          This support thread has been resolved and closed.
        </div>
      )}
    </div>
  )
}
