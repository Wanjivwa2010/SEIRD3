import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { DISEASES, runSimulation, generateSummary } from '../lib/engine.js'
import { saveSimulationRun } from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'
import SeirdChart from '../components/SeirdChart.jsx'
import { GeminiChat } from '../components/GeminiChat.jsx'
import { SeirdSimulationEngine } from '../components/SeirdSimulationEngine.tsx'
import { SpatialAreaMap } from '../components/SpatialAreaMap.tsx'
import { SubscriptionBillingManager } from '../components/SubscriptionBillingManager'
import InstitutionPicker from '../components/InstitutionPicker.jsx'
import { downloadCsvFile } from '../lib/exportCsv'
import { Bot, Play, Save, CheckCircle, Sparkles, Activity, Layers, Sliders, Download, Lock, Compass, MapPin } from 'lucide-react'

const initial = {
  location: 'Luwingu Secondary School',
  disease: 'Malaria',
  population: 1000,
  initial_exposed: 0,
  initial_infected: 1,
  days: 120,
  beta: 0.15,
  sigma: 0.15,
  gamma: 0.05,
  mu: 0.0,
  vaccination_rate: 0.0,
  weather_amplitude: 0.0,
  campus_area_m2: 2500,
  method: 'rk4',
}

const NUMERIC_FIELDS = [
  'population',
  'initial_exposed',
  'initial_infected',
  'days',
  'beta',
  'sigma',
  'gamma',
  'mu',
  'vaccination_rate',
  'weather_amplitude',
  'campus_area_m2',
]

function Field({ label, help, children }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
      {help && <p className="text-xs text-sentinel-500 mt-1">{help}</p>}
    </div>
  )
}

export default function Simulate() {
  const location = useLocation()
  const [form, setForm] = useState(initial)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeTab, setActiveTab] = useState('chart') // 'chart' | 'engine' | 'map' | 'ai'
  const [billingOpen, setBillingOpen] = useState(false)
  const [billingContext, setBillingContext] = useState('Paid Feature')
  const { user, isSubscribed } = useAuth()

  useEffect(() => {
    if (location.state && location.state.spatialData) {
      const spatial = location.state.spatialData
      setForm((prev) => ({
        ...prev,
        location: spatial.placeName || prev.location,
        campus_area_m2: Math.round(spatial.areaM2) || prev.campus_area_m2,
        population: spatial.populationDensity ? Math.round(spatial.populationDensity * spatial.areaKm2) || prev.population : prev.population,
      }))
    }
  }, [location.state])

  const handleExportCsv = () => {
    if (!isSubscribed) {
      setBillingContext('CSV Data Export')
      setBillingOpen(true)
      return
    }

    if (!result || !result.timeline) return

    const headers = ['Day', 'Susceptible (S)', 'Exposed (E)', 'Infected (I)', 'Recovered (R)', 'Deceased (D)']
    const rows = result.timeline.map((row) => [
      row.day,
      Math.round(row.S),
      Math.round(row.E),
      Math.round(row.I),
      Math.round(row.R),
      Math.round(row.D),
    ])

    const meta = [
      `# Sentinel SEIRD Outbreak Export`,
      `# Location: ${result.location}`,
      `# Disease: ${result.disease}`,
      `# Population: ${result.population}`,
      `# Basic R0: ${result.r0.toFixed(3)}`,
      `# Peak Day: Day ${result.peak_day}`,
      `# Export Date: ${new Date().toISOString()}`,
      '',
    ]

    const csvText = meta.join('\n') + headers.join(',') + '\n' + rows.map((r) => r.join(',')).join('\n')
    downloadCsvFile(csvText, `Sentinel_${result.location.replace(/\s+/g, '_')}_SEIRD.csv`)
  }

  const onDiseaseChange = (e) => {
    const disease = e.target.value
    const preset = DISEASES[disease]
    setForm((f) => ({
      ...f,
      disease,
      ...(preset
        ? {
            beta: preset.beta,
            gamma: preset.gamma,
            sigma: preset.sigma,
            mu: preset.mu,
          }
        : {}),
    }))
  }

  const onChange = (key) => (e) => {
    const raw = e.target.value
    setForm((f) => ({
      ...f,
      [key]: NUMERIC_FIELDS.includes(key)
        ? raw === ''
          ? ''
          : Number(raw)
        : raw,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaved(false)

    const pop = Number(form.population)
    const initI = Number(form.initial_infected)
    const initE = Number(form.initial_exposed) || 0
    if (initI + initE >= pop) {
      setError('Initial exposed + initial infected cannot exceed total population.')
      return
    }

    const res = runSimulation({
      location: form.location,
      disease: form.disease,
      population: pop,
      initialInfected: initI,
      initialExposed: initE,
      days: Number(form.days),
      beta: Number(form.beta),
      gamma: Number(form.gamma),
      sigma: Number(form.sigma),
      mu: Number(form.mu),
      vaccinationRate: Number(form.vaccination_rate),
      weatherAmplitude: Number(form.weather_amplitude),
      campusAreaM2: Number(form.campus_area_m2),
      method: form.method,
    })
    setResult(res)

    if (user) {
      setSaving(true)
      try {
        await saveSimulationRun(user.uid, res)
        setSaved(true)
      } catch (err) {
        console.error('Firestore run save error:', err)
        setError(`Simulation completed, but cloud save failed: ${err.message}`)
      } finally {
        setSaving(false)
      }
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <SubscriptionBillingManager
        isOpen={billingOpen}
        onClose={() => setBillingOpen(false)}
        featureContext={billingContext}
      />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
            SEIRD Epidemic Simulator
          </h1>
          <p className="text-sentinel-600 text-sm mt-1">
            Solve differential compartmental models client-side with numerical RK4/Euler and persist to Firebase Firestore.
          </p>
        </div>

        {/* View Switcher */}
        <div className="flex flex-wrap items-center gap-1 bg-sentinel-200/60 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('chart')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === 'chart'
                ? 'bg-white text-sentinel-900 shadow-sm font-semibold'
                : 'text-sentinel-600 hover:text-sentinel-900'
            }`}
          >
            <Activity size={14} />
            <span>Standard Run</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('engine')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === 'engine'
                ? 'bg-white text-sentinel-900 shadow-sm font-semibold'
                : 'text-sentinel-600 hover:text-sentinel-900'
            }`}
          >
            <Sliders size={14} />
            <span>Interactive SEIRD Engine</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === 'map'
                ? 'bg-white text-sentinel-900 shadow-sm font-semibold'
                : 'text-sentinel-600 hover:text-sentinel-900'
            }`}
          >
            <Compass size={14} className="text-signal-600" />
            <span>Spatial Area Map</span>
            <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1 rounded uppercase font-mono font-bold">Free</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === 'ai'
                ? 'bg-sentinel-900 text-white shadow-sm font-semibold'
                : 'text-sentinel-600 hover:text-sentinel-900'
            }`}
          >
            <Sparkles size={14} className="text-signal-400" />
            <span>Gemini AI Consultant</span>
          </button>
        </div>
      </div>

      {activeTab === 'map' ? (
        <div className="mb-10 space-y-4">
          <SpatialAreaMap
            initialPopulation={Number(form.population) || 1000}
            defaultLocationName={form.location || 'Luwingu, Zambia'}
            onAreaCalculated={(spatial) => {
              setForm((prev) => ({
                ...prev,
                location: spatial.placeName || prev.location,
                campus_area_m2: Math.round(spatial.areaM2) || prev.campus_area_m2,
                population: spatial.populationDensity ? Math.round(spatial.populationDensity * spatial.areaKm2) || prev.population : prev.population,
              }))
              setActiveTab('chart')
            }}
          />
        </div>
      ) : null}

      {activeTab === 'engine' ? (
        <div className="mb-10">
          <SeirdSimulationEngine />
        </div>
      ) : null}

      <div className={`grid lg:grid-cols-[380px_1fr] gap-8 ${activeTab === 'engine' || activeTab === 'map' ? 'hidden' : ''}`}>
        {/* Left Form */}
        <form onSubmit={handleSubmit} className="field-card p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between pb-2 border-b border-sentinel-100">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-sentinel-800">
              Model Parameters
            </span>
            <span className="text-[11px] font-mono text-signal-600 bg-signal-50 px-2 py-0.5 rounded border border-signal-200">
              Differential Eqs
            </span>
          </div>

          <InstitutionPicker
            onSelect={({ name, areaM2 }) =>
              setForm((f) => ({ ...f, location: name, campus_area_m2: areaM2 }))
            }
          />

          <Field label="Location name">
            <input
              className="field-input"
              value={form.location}
              onChange={onChange('location')}
              required
            />
          </Field>

          <Field label="Disease Preset">
            <select
              className="field-input font-medium"
              value={form.disease}
              onChange={onDiseaseChange}
            >
              {Object.keys(DISEASES).map((d) => (
                <option key={d} value={d}>
                  {d} (R0 ≈ {DISEASES[d].r0_est})
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Population">
              <input
                type="number"
                min={2}
                className="field-input font-mono"
                value={form.population}
                onChange={onChange('population')}
                required
              />
            </Field>
            <Field label="Simulation days">
              <input
                type="number"
                min={1}
                max={1000}
                className="field-input font-mono"
                value={form.days}
                onChange={onChange('days')}
                required
              />
            </Field>
            <Field label="Initial exposed (E)">
              <input
                type="number"
                min={0}
                className="field-input font-mono"
                value={form.initial_exposed}
                onChange={onChange('initial_exposed')}
              />
            </Field>
            <Field label="Initial infected (I)">
              <input
                type="number"
                min={1}
                className="field-input font-mono"
                value={form.initial_infected}
                onChange={onChange('initial_infected')}
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="β Transmission rate">
              <input
                type="number"
                step="0.01"
                min={0}
                max={1}
                className="field-input font-mono"
                value={form.beta}
                onChange={onChange('beta')}
              />
            </Field>
            <Field label="σ Incubation rate">
              <input
                type="number"
                step="0.01"
                min={0}
                max={1}
                className="field-input font-mono"
                value={form.sigma}
                onChange={onChange('sigma')}
              />
            </Field>
            <Field label="γ Recovery rate">
              <input
                type="number"
                step="0.01"
                min={0}
                max={1}
                className="field-input font-mono"
                value={form.gamma}
                onChange={onChange('gamma')}
              />
            </Field>
            <Field label="μ Daily mortality">
              <input
                type="number"
                step="0.001"
                min={0}
                max={1}
                className="field-input font-mono"
                value={form.mu}
                onChange={onChange('mu')}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="V Vaccination rate" help="Daily share vaccinated">
              <input
                type="number"
                step="0.01"
                min={0}
                max={1}
                className="field-input font-mono"
                value={form.vaccination_rate}
                onChange={onChange('vaccination_rate')}
              />
            </Field>
            <Field label="w Seasonal forcing" help="0 = flat, 0.2 = ±20%">
              <input
                type="number"
                step="0.01"
                min={0}
                max={1}
                className="field-input font-mono"
                value={form.weather_amplitude}
                onChange={onChange('weather_amplitude')}
              />
            </Field>
          </div>

          <Field label="Campus area (m²)" help="Density adjustment threshold">
            <input
              type="number"
              min={1}
              className="field-input font-mono"
              value={form.campus_area_m2}
              onChange={onChange('campus_area_m2')}
            />
          </Field>

          <Field label="Integration method">
            <select
              className="field-input font-mono"
              value={form.method}
              onChange={onChange('method')}
            >
              <option value="rk4">Runge-Kutta 4 (Accurate 4th-order ODE)</option>
              <option value="euler">Euler Method (1st-order step)</option>
            </select>
          </Field>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 p-2.5 rounded border border-red-200" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn-primary w-full flex items-center justify-center gap-2"
            disabled={saving}
          >
            <Play size={16} />
            <span>{saving ? 'Solving & Saving to Firestore…' : 'Run Simulation'}</span>
          </button>

          {saved && (
            <div className="flex items-center gap-1.5 text-xs text-green-700 font-medium bg-green-50 p-2 rounded border border-green-200">
              <CheckCircle size={14} />
              <span>Simulation saved to your Firestore database.</span>
            </div>
          )}
        </form>

        {/* Right Output View */}
        <div className="space-y-6">
          {activeTab === 'ai' ? (
            <GeminiChat simulationContext={result || form} />
          ) : !result ? (
            <div className="field-card p-12 text-center text-sentinel-500 space-y-4">
              <div className="w-12 h-12 rounded-full bg-sentinel-100 mx-auto flex items-center justify-center text-sentinel-600">
                <Activity size={24} />
              </div>
              <div>
                <h3 className="font-serif font-semibold text-ink text-base">
                  No active simulation computed
                </h3>
                <p className="text-xs text-sentinel-500 max-w-sm mx-auto mt-1">
                  Adjust parameter values or pick a disease preset on the left, then click &ldquo;Run Simulation&rdquo; to visualize the SEIRD curve.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Stats Bar */}
              <div className="field-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-sentinel-100 mb-4">
                  <div>
                    <h3 className="font-serif font-bold text-lg text-ink">
                      {result.location} — {result.disease}
                    </h3>
                    <p className="text-xs font-mono text-sentinel-500">
                      N = {result.population.toLocaleString()} | Solver: {result.method.toUpperCase()} | Effective β = {result.effective_beta.toFixed(3)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className={`btn-primary !py-1.5 !px-3 text-xs flex items-center gap-1.5 ${
                        !isSubscribed ? '!bg-amber-600 hover:!bg-amber-700' : ''
                      }`}
                      title="Export run results to CSV (Paid Feature)"
                    >
                      {isSubscribed ? <Download size={13} /> : <Lock size={13} />}
                      <span>Export CSV</span>
                      {!isSubscribed && (
                        <span className="text-[9px] bg-amber-800 text-amber-100 px-1 rounded uppercase font-mono">Paid</span>
                      )}
                    </button>
                    <button
                      onClick={() => setActiveTab('ai')}
                      className="btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1.5 bg-signal-50 text-signal-700 border-signal-300 hover:bg-signal-100"
                    >
                      <Sparkles size={13} className="text-signal-600" />
                      <span>Ask Gemini</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  <Stat label="Basic R₀" value={result.r0.toFixed(2)} highlight={result.r0 > 1.5} />
                  <Stat label="Peak Day" value={`Day ${result.peak_day}`} />
                  <Stat label="Peak Active (I)" value={result.peak_infected.toLocaleString()} />
                  <Stat label="Total Infected" value={result.total_infected.toLocaleString()} />
                  <Stat label="Fatalities" value={result.total_deaths.toLocaleString()} />
                </div>

                <div className="mt-6 relative">
                  {!isSubscribed && (
                    <div className="absolute inset-0 z-20 backdrop-blur-xs bg-white/75 flex flex-col items-center justify-center p-6 text-center rounded-lg border border-amber-200 shadow-xs">
                      <div className="p-3 bg-amber-100 text-amber-700 rounded-full mb-2.5 shadow-xs">
                        <Lock size={22} />
                      </div>
                      <h4 className="font-display font-bold text-base text-ink mb-1">
                        High-Resolution Epidemic Curves (Paid Feature)
                      </h4>
                      <p className="text-xs text-sentinel-600 max-w-sm mb-3">
                        Visualizing interactive compartmental trajectory graphs requires an active institutional license or subscription.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setBillingContext('Epidemic Trajectory Graphs')
                          setBillingOpen(true)
                        }}
                        className="btn-primary text-xs !py-2 px-4 flex items-center gap-1.5"
                      >
                        <Sparkles size={13} />
                        <span>Unlock Visual Graphs & CSV Export</span>
                      </button>
                    </div>
                  )}
                  <SeirdChart result={result} />
                </div>
              </div>

              {/* Summary Brief */}
              <div className="field-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display font-bold text-base text-ink">
                    Epidemiological Brief
                  </h2>
                  <span className="text-[10px] font-mono uppercase bg-sentinel-100 text-sentinel-700 px-2 py-0.5 rounded">
                    Auto-synthesized
                  </span>
                </div>
                {isSubscribed ? (
                  <p className="text-sm text-sentinel-800 leading-relaxed whitespace-pre-line bg-paper/60 p-4 rounded-lg border border-sentinel-100 font-body">
                    {generateSummary(result)}
                  </p>
                ) : (
                  <div className="text-sm text-sentinel-700 bg-sentinel-50 p-4 rounded-lg border border-sentinel-200">
                    <p className="mb-3">
                      Detailed written analytical briefs and intervention plans are available on your active subscription.
                    </p>
                    <Link to="/subscribe" className="btn-signal text-xs">
                      Unlock Full Analytical Briefs
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, highlight }) {
  return (
    <div className="p-2.5 rounded-lg bg-sentinel-50/70 border border-sentinel-100">
      <div className="font-mono text-[10px] uppercase tracking-wider text-sentinel-500">
        {label}
      </div>
      <div className={`font-display text-lg font-bold ${highlight ? 'text-signal-600' : 'text-ink'}`}>
        {value}
      </div>
    </div>
  )
}
