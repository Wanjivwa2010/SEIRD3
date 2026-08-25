import React, { useState, useRef, useEffect } from 'react'
import {
  MessageSquare,
  Bot,
  User,
  Send,
  Sparkles,
  RefreshCw,
  Zap,
  Activity,
  Layers,
  ChevronDown,
  Lock,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { generateBuiltInAdvisory } from '../lib/builtinEpidemiologyAdvisory'
import { SubscriptionBillingManager } from './SubscriptionBillingManager'

export function GeminiChat({ simulationContext }) {
  const { isSubscribed } = useAuth()
  const [billingOpen, setBillingOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        "Hello! I am Sentinel's AI Epidemiologist. Ask me about disease transmission dynamics (R0, incubation periods), intervention strategies (closures, masks, vaccination thresholds), or how to optimize your SEIRD parameters.",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [role, setRole] = useState('epidemiologist')
  const [modelType, setModelType] = useState('general')
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading])

  async function handleSend(e) {
    if (e) e.preventDefault()
    if (!input.trim() || loading) return

    if (!isSubscribed) {
      setBillingOpen(true)
      return
    }

    const userMessage = { role: 'user', content: input.trim() }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
          role,
          modelType,
          simulationContext,
        }),
      })

      if (!res.ok) {
        // Fallback to offline built-in advisory engine
        const fallbackReply = generateBuiltInAdvisory(userMessage.content, simulationContext, role)
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: fallbackReply, modelUsed: 'sentinel-builtin-engine' },
        ])
        setLoading(false)
        return
      }

      const data = await res.json()
      if (data.reply) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.reply, modelUsed: data.model },
        ])
      } else {
        const fallbackReply = generateBuiltInAdvisory(userMessage.content, simulationContext, role)
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: fallbackReply, modelUsed: 'sentinel-builtin-engine' },
        ])
      }
    } catch (err) {
      const fallbackReply = generateBuiltInAdvisory(userMessage.content, simulationContext, role)
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: fallbackReply, modelUsed: 'sentinel-builtin-engine' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const promptSuggestions = [
    'How do I calculate the effective R0 from beta and gamma?',
    'What vaccination threshold prevents an outbreak for Measles?',
    'Evaluate the difference between Euler and RK4 numerical methods.',
    'Analyze my current outbreak curve and recommend interventions.',
  ]

  return (
    <div className="field-card overflow-hidden flex flex-col h-[650px] border-sentinel-200 relative">
      <SubscriptionBillingManager
        isOpen={billingOpen}
        onClose={() => setBillingOpen(false)}
        featureContext="Gemini AI Epidemiologist"
      />

      {/* Header */}
      <div className="p-4 border-b border-sentinel-100 bg-sentinel-900 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-signal-500/20 border border-signal-500/40 flex items-center justify-center text-signal-400">
            <Bot size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif font-bold text-sm tracking-wide text-paper">
                Sentinel Gemini Assistant
              </h3>
              <span className="inline-flex items-center gap-1 text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-sentinel-800 text-sentinel-300 border border-sentinel-700">
                <Sparkles size={10} className="text-signal-400" />
                Live
              </span>
            </div>
            <p className="text-xs text-sentinel-300">
              Multi-turn disease dynamics & policy counselor
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Role selector */}
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="text-xs bg-sentinel-800 border border-sentinel-700 text-paper rounded px-2.5 py-1.5 focus:outline-none focus:border-signal-500"
          >
            <option value="epidemiologist">Role: Epidemiologist</option>
            <option value="policy_advisor">Role: Policy Advisor</option>
            <option value="math_educator">Role: Math Educator</option>
          </select>

          {/* Model tier selector */}
          <select
            value={modelType}
            onChange={(e) => setModelType(e.target.value)}
            className="text-xs bg-sentinel-800 border border-sentinel-700 text-paper rounded px-2.5 py-1.5 focus:outline-none focus:border-signal-500"
          >
            <option value="fast">Fast (Flash Lite)</option>
            <option value="general">General (Flash)</option>
            <option value="complex">Complex (Pro Reasoning)</option>
          </select>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-paper/60">
        {messages.map((m, idx) => {
          const isUser = m.role === 'user'
          return (
            <div
              key={idx}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-full bg-sentinel-700 text-white flex items-center justify-center flex-shrink-0 text-xs mt-0.5">
                  <Bot size={14} />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-sentinel-800 text-white shadow-sm'
                    : m.isError
                    ? 'bg-red-50 text-red-800 border border-red-200'
                    : 'bg-white border border-sentinel-200/80 text-ink shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                }`}
              >
                <div className="whitespace-pre-wrap font-body text-xs md:text-sm">
                  {m.content}
                </div>
                {m.modelUsed && (
                  <div className="mt-2 pt-1 border-t border-sentinel-100 flex items-center gap-1.5 text-[10px] font-mono text-sentinel-400">
                    <Zap size={10} />
                    <span>Powered by {m.modelUsed}</span>
                  </div>
                )}
              </div>
              {isUser && (
                <div className="w-7 h-7 rounded-full bg-signal-500 text-white flex items-center justify-center flex-shrink-0 text-xs mt-0.5">
                  <User size={14} />
                </div>
              )}
            </div>
          )
        })}

        {loading && (
          <div className="flex gap-3 justify-start items-center text-sentinel-500 text-xs">
            <div className="w-7 h-7 rounded-full bg-sentinel-700 text-white flex items-center justify-center">
              <Bot size={14} />
            </div>
            <div className="bg-white border border-sentinel-200 rounded-xl px-4 py-2.5 flex items-center gap-2 shadow-sm">
              <RefreshCw size={12} className="animate-spin text-signal-500" />
              <span>Analyzing SEIRD dynamics...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      {messages.length <= 2 && (
        <div className="px-4 py-2 bg-sentinel-50/70 border-t border-sentinel-100 flex gap-2 overflow-x-auto text-[11px]">
          {promptSuggestions.map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setInput(prompt)
              }}
              className="flex-shrink-0 bg-white border border-sentinel-200 hover:border-sentinel-400 text-sentinel-700 px-2.5 py-1 rounded-full transition-colors truncate max-w-xs text-left"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input Box */}
      <form
        onSubmit={handleSend}
        className="p-3 bg-white border-t border-sentinel-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Gemini about epidemiology, R0, or outbreak interventions..."
          className="flex-1 field-input py-2 text-sm"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="btn-primary py-2 px-3.5 h-full text-xs flex items-center gap-1.5"
        >
          <span>Send</span>
          <Send size={14} />
        </button>
      </form>
    </div>
  )
}
