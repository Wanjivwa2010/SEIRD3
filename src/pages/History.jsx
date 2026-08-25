import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getUserSimulationRuns, deleteSimulationRun } from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { Activity, Trash2, ArrowRight, PlusCircle, RefreshCw } from 'lucide-react'

export default function History() {
  const { user, isAdmin } = useAuth()
  const [runs, setRuns] = useState(null)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const loadRuns = async () => {
    if (!user) return
    try {
      setError('')
      const data = await getUserSimulationRuns(user.uid, isAdmin)
      setRuns(data)
    } catch (err) {
      console.error('Fetch runs error:', err)
      setError(err.message || 'Failed to fetch history')
    }
  }

  useEffect(() => {
    loadRuns()
  }, [user?.uid, isAdmin])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this simulation run from Firestore?')) return
    setDeletingId(id)
    try {
      await deleteSimulationRun(id)
      setRuns((prev) => prev.filter((r) => r.id !== id))
    } catch (err) {
      setError(err.message || 'Failed to delete run')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
            Simulation History
          </h1>
          <p className="text-xs sm:text-sm text-sentinel-600 mt-1">
            Persisted SEIRD runs stored in Google Cloud Firestore.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadRuns}
            className="btn-secondary !py-2 !px-3 text-xs flex items-center gap-1.5"
          >
            <RefreshCw size={13} />
            <span>Refresh</span>
          </button>
          <Link to="/simulate" className="btn-signal !py-2 !px-3.5 text-xs flex items-center gap-1.5">
            <PlusCircle size={14} />
            <span>New Simulation</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
          {error}
        </div>
      )}

      {runs === null ? (
        <div className="p-12 text-center text-sentinel-500 text-sm flex items-center justify-center gap-2">
          <RefreshCw size={16} className="animate-spin text-sentinel-700" />
          <span>Retrieving runs from Firestore...</span>
        </div>
      ) : runs.length === 0 ? (
        <div className="field-card p-12 text-center text-sentinel-500 text-sm space-y-3">
          <div className="w-12 h-12 rounded-full bg-sentinel-100 mx-auto flex items-center justify-center text-sentinel-500">
            <Activity size={24} />
          </div>
          <p className="font-serif font-semibold text-ink text-base">No saved simulations yet</p>
          <p className="text-xs text-sentinel-600 max-w-sm mx-auto">
            Configure disease parameters and execute a run in the simulator to save it to your permanent cloud history.
          </p>
          <Link to="/simulate" className="btn-primary !py-2 text-xs inline-flex items-center gap-1.5 mt-2">
            <span>Launch Simulator</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      ) : (
        <div className="field-card divide-y divide-sentinel-100 overflow-hidden shadow-sm">
          {runs.map((run) => (
            <div
              key={run.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-sentinel-50/50 transition-colors"
            >
              <Link to={`/history/${run.id}`} className="flex-1 min-w-[240px] group">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-base text-ink group-hover:text-signal-600 transition-colors">
                    {run.disease} — {run.location}
                  </span>
                  <span className="text-[10px] font-mono uppercase bg-sentinel-100 px-1.5 py-0.5 rounded text-sentinel-700">
                    {run.method || 'rk4'}
                  </span>
                </div>
                <div className="text-xs font-mono text-sentinel-500 mt-1">
                  {new Date(run.created_at).toLocaleString()} · Pop: {Number(run.population).toLocaleString()} · {run.days} days
                </div>
              </Link>

              <div className="flex items-center gap-4 text-xs font-mono">
                <div className="text-center px-2 py-1 bg-white rounded border border-sentinel-200">
                  <span className="text-[10px] text-sentinel-400 block">R₀</span>
                  <span className="font-bold text-sentinel-800">
                    {Number(run.r0 || 0).toFixed(2)}
                  </span>
                </div>
                <div className="text-center px-2 py-1 bg-white rounded border border-sentinel-200">
                  <span className="text-[10px] text-sentinel-400 block">Peak (I)</span>
                  <span className="font-bold text-sentinel-800">
                    {Number(run.peak_infected || 0).toLocaleString()}
                  </span>
                </div>
                <div className="text-center px-2 py-1 bg-white rounded border border-sentinel-200">
                  <span className="text-[10px] text-sentinel-400 block">Deaths</span>
                  <span className="font-bold text-red-700">
                    {Number(run.total_deaths || 0).toLocaleString()}
                  </span>
                </div>

                <button
                  onClick={() => handleDelete(run.id)}
                  disabled={deletingId === run.id}
                  className="p-1.5 text-sentinel-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                  title="Delete Run"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
