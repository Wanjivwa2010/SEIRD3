import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSimulationRunById } from '../lib/firestoreDb.js'
import { generateSummary } from '../lib/engine.js'
import { useAuth } from '../lib/AuthContext.jsx'
import SeirdChart from '../components/SeirdChart.jsx'
import { GeminiChat } from '../components/GeminiChat.jsx'
import { ArrowLeft, Sparkles, Activity, RefreshCw } from 'lucide-react'

export default function RunDetail() {
  const { id } = useParams()
  const { isSubscribed } = useAuth()
  const [run, setRun] = useState(undefined)
  const [error, setError] = useState('')
  const [showAi, setShowAi] = useState(false)

  useEffect(() => {
    let active = true
    getSimulationRunById(id)
      .then((data) => {
        if (!active) return
        if (!data) {
          setError('Simulation run not found in Firestore.')
          setRun(null)
        } else {
          setRun(data)
        }
      })
      .catch((err) => {
        if (!active) return
        setError(err.message)
        setRun(null)
      })
    return () => {
      active = false
    }
  }, [id])

  if (run === undefined)
    return (
      <div className="text-center py-20 text-sentinel-600 font-mono text-sm flex items-center justify-center gap-2">
        <RefreshCw size={16} className="animate-spin text-sentinel-700" />
        <span>Loading simulation from Firestore…</span>
      </div>
    )

  if (run === null)
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <p className="text-red-700 bg-red-50 p-4 rounded-lg border border-red-200 text-sm">
          {error || 'Run not found.'}
        </p>
        <Link to="/history" className="btn-secondary !py-2 text-xs inline-block mt-4">
          &larr; Back to history
        </Link>
      </div>
    )

  const result = run.results_json || run

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between gap-4 mb-4">
        <Link
          to="/history"
          className="text-xs font-mono text-sentinel-600 hover:text-sentinel-900 inline-flex items-center gap-1"
        >
          <ArrowLeft size={13} />
          <span>Back to history</span>
        </Link>
        <button
          onClick={() => setShowAi((prev) => !prev)}
          className={`btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1.5 ${
            showAi ? 'bg-sentinel-900 text-white' : 'bg-signal-50 text-signal-700 border-signal-300'
          }`}
        >
          <Sparkles size={13} className={showAi ? 'text-signal-400' : 'text-signal-600'} />
          <span>{showAi ? 'Hide Gemini Analysis' : 'Analyze Run with Gemini'}</span>
        </button>
      </div>

      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
          {run.disease} — {run.location}
        </h1>
        <p className="text-xs font-mono text-sentinel-500 mt-1">
          {new Date(run.created_at).toLocaleString()} · Method: {(run.method || 'rk4').toUpperCase()} · Stored in Cloud Firestore
        </p>
      </div>

      {showAi && (
        <div className="mb-8">
          <GeminiChat simulationContext={result} />
        </div>
      )}

      <div className="field-card p-5 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
          <Stat label="R₀" value={Number(run.r0 || 0).toFixed(2)} />
          <Stat label="Population" value={Number(run.population || 0).toLocaleString()} />
          <Stat
            label="Peak Active (I)"
            value={Number(result.peak_infected || 0).toLocaleString()}
          />
          <Stat
            label="Total Infected"
            value={Number(result.total_infected || 0).toLocaleString()}
          />
          <Stat
            label="Fatalities"
            value={Number(result.total_deaths || 0).toLocaleString()}
          />
        </div>
        <SeirdChart result={result} />
      </div>

      <div className="field-card p-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-display font-bold text-base text-ink">Analytical Brief</h2>
          <span className="text-[10px] font-mono uppercase bg-sentinel-100 text-sentinel-700 px-2 py-0.5 rounded">
            SEIRD Dynamics
          </span>
        </div>
        {isSubscribed ? (
          <p className="text-sm text-sentinel-800 leading-relaxed whitespace-pre-line bg-paper/60 p-4 rounded-lg border border-sentinel-100 font-body">
            {generateSummary(result)}
          </p>
        ) : (
          <div className="text-sm text-sentinel-700 bg-sentinel-50 p-4 rounded-lg border border-sentinel-200">
            <p className="mb-3">Detailed analytical briefings are included with full membership.</p>
            <Link to="/subscribe" className="btn-signal text-xs">
              Unlock Summaries
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="p-3 rounded bg-sentinel-50/70 border border-sentinel-100">
      <div className="font-mono text-[10px] uppercase tracking-wider text-sentinel-500">
        {label}
      </div>
      <div className="font-display text-lg font-bold text-ink">{value}</div>
    </div>
  )
}
