import React, { useState, useMemo } from 'react'
import {
  simulateSeird,
  SeirdParameters,
  SeirdSimulationResult,
  calculateDensityModifier,
} from '../lib/seirdEngine'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts'
import {
  Activity,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  HeartPulse,
  ShieldCheck,
  Calendar,
  Layers,
  ChevronRight,
  Info,
  Download,
  Lock,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { generateSeirdCsv, downloadCsvFile } from '../lib/exportCsv'
import { SubscriptionBillingManager } from './SubscriptionBillingManager'

const DISEASE_PRESETS: Record<
  string,
  { name: string; beta: number; sigma: number; gamma: number; mu: number; desc: string }
> = {
  malaria: {
    name: 'Malaria Outbreak',
    beta: 0.18,
    sigma: 0.10,
    gamma: 0.05,
    mu: 0.008,
    desc: 'Mosquito-borne parasitic infection with seasonal variation in transmission.',
  },
  cholera: {
    name: 'Vibrio Cholerae',
    beta: 0.28,
    sigma: 0.35,
    gamma: 0.12,
    mu: 0.025,
    desc: 'Acute waterborne diarrheal disease with rapid incubation and high attack rate.',
  },
  measles: {
    name: 'Measles (High Contagion)',
    beta: 0.45,
    sigma: 0.12,
    gamma: 0.08,
    mu: 0.003,
    desc: 'Highly contagious viral infection transmitted via airborne respiratory droplets.',
  },
  covid19: {
    name: 'SARS-CoV-2 / Respiratory',
    beta: 0.32,
    sigma: 0.20,
    gamma: 0.10,
    mu: 0.006,
    desc: 'Respiratory viral transmission with latent incubation period.',
  },
  tb: {
    name: 'Tuberculosis (TB)',
    beta: 0.09,
    sigma: 0.04,
    gamma: 0.02,
    mu: 0.005,
    desc: 'Chronic bacterial lung infection with long incubation and slow recovery.',
  },
}

const DEFAULT_PARAMS: SeirdParameters = {
  population: 1200,
  initialExposed: 2,
  initialInfected: 1,
  initialRecovered: 0,
  initialDeceased: 0,
  days: 150,
  beta: 0.28,
  sigma: 0.20,
  gamma: 0.08,
  mu: 0.005,
  vaccinationRate: 0.0,
  weatherAmplitude: 0.15,
  campusAreaM2: 2500,
  method: 'rk4',
  dt: 0.5,
}

export function SeirdSimulationEngine() {
  const [params, setParams] = useState<SeirdParameters>(DEFAULT_PARAMS)
  const [selectedPreset, setSelectedPreset] = useState<string>('cholera')
  const [viewMode, setViewMode] = useState<'lines' | 'stacked' | 'r_eff'>('lines')
  const [activeDayHover, setActiveDayHover] = useState<number | null>(null)

  const [billingOpen, setBillingOpen] = useState(false)
  const [billingContext, setBillingContext] = useState('Premium Feature')
  const { isSubscribed } = useAuth()

  // Execute differential equations calculation
  const simulation: SeirdSimulationResult = useMemo(() => {
    return simulateSeird(params)
  }, [params])

  const handlePresetSelect = (presetKey: string) => {
    setSelectedPreset(presetKey)
    const p = DISEASE_PRESETS[presetKey]
    if (p) {
      setParams((prev) => ({
        ...prev,
        beta: p.beta,
        sigma: p.sigma,
        gamma: p.gamma,
        mu: p.mu,
      }))
    }
  }

  const handleParamChange = (field: keyof SeirdParameters, value: number | string) => {
    setParams((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const resetDefaults = () => {
    setParams(DEFAULT_PARAMS)
    setSelectedPreset('cholera')
  }

  const handleExportCsv = () => {
    if (!isSubscribed) {
      setBillingContext('SEIRD CSV Data Export')
      setBillingOpen(true)
      return
    }

    const csv = generateSeirdCsv(simulation, {
      location: DISEASE_PRESETS[selectedPreset]?.name || 'District Outbreak',
      modelName: 'SEIRD Differential Engine',
    })
    downloadCsvFile(
      csv,
      `SEIRD_simulation_${selectedPreset}_N${params.population}_${new Date().toISOString().slice(0, 10)}.csv`
    )
  }

  const chartData = useMemo(() => {
    return simulation.dailyStates.map((d) => ({
      day: d.day,
      S: Math.round(d.S),
      E: Math.round(d.E),
      I: Math.round(d.I),
      R: Math.round(d.R),
      D: Math.round(d.D),
      rEff: Number(d.rEffective.toFixed(2)),
      betaEff: Number(d.betaEffective.toFixed(3)),
      newInfections: Math.round(d.newInfections),
      newDeaths: Math.round(d.newDeaths),
    }))
  }, [simulation])

  const densityMod = calculateDensityModifier(params.campusAreaM2)

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      <SubscriptionBillingManager
        isOpen={billingOpen}
        onClose={() => setBillingOpen(false)}
        featureContext={billingContext}
      />

      {/* Engine Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-sentinel-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-signal-100 text-signal-700">
              <Activity size={20} />
            </span>
            <h2 className="text-2xl font-bold font-display text-ink">
              SEIRD Differential Equation Simulation Engine
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-sentinel-600 mt-1">
            Dynamic numerical integration of Susceptible <span className="font-semibold text-emerald-700">(S)</span>,
            Exposed <span className="font-semibold text-amber-600">(E)</span>,
            Infected <span className="font-semibold text-orange-600">(I)</span>,
            Recovered <span className="font-semibold text-teal-700">(R)</span>, and
            Deceased <span className="font-semibold text-rose-700">(D)</span> states.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className={`btn-primary !py-2 !px-3.5 text-xs flex items-center gap-1.5 ${
              !isSubscribed ? '!bg-amber-600 hover:!bg-amber-700' : ''
            }`}
            title="Export full SEIRD time-series to CSV (Paid Feature)"
          >
            {isSubscribed ? <Download size={14} /> : <Lock size={14} />}
            <span>Export CSV</span>
            {!isSubscribed && (
              <span className="text-[9px] bg-amber-800 text-amber-100 px-1 rounded uppercase font-mono">Paid</span>
            )}
          </button>

          <button
            onClick={resetDefaults}
            className="btn-secondary !py-2 !px-3 text-xs flex items-center gap-1.5"
            title="Reset parameters to initial defaults"
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {/* Outbreak Presets Selector */}
      <div className="bg-white p-4 rounded-xl border border-sentinel-200 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-sentinel-500">
            Disease Calibrations & Presets
          </span>
          <span className="text-[11px] font-mono text-sentinel-500">
            Current Solver: <span className="font-semibold text-sentinel-800 uppercase">{params.method}</span> (dt = {params.dt}d)
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {Object.entries(DISEASE_PRESETS).map(([key, item]) => {
            const isSelected = selectedPreset === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => handlePresetSelect(key)}
                className={`text-left p-3 rounded-lg border transition-all text-xs ${
                  isSelected
                    ? 'border-signal-600 bg-signal-50/70 shadow-xs ring-1 ring-signal-600'
                    : 'border-sentinel-200 hover:border-sentinel-300 bg-white'
                }`}
              >
                <div className="font-bold text-ink truncate">{item.name}</div>
                <div className="text-[10px] font-mono text-sentinel-500 mt-1">
                  β: {item.beta} · σ: {item.sigma} · γ: {item.gamma}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard
          label="Basic R₀"
          value={simulation.r0.toFixed(2)}
          sublabel={simulation.r0 > 1 ? 'Epidemic Spread (> 1)' : 'Subcritical (< 1)'}
          highlight={simulation.r0 > 1 ? 'alert' : 'safe'}
        />
        <MetricCard
          label="Peak Infectious (I)"
          value={Math.round(simulation.peakInfected).toLocaleString()}
          sublabel={`Day ${simulation.peakDay} (${((simulation.peakInfected / params.population) * 100).toFixed(1)}% pop)`}
          highlight="warning"
        />
        <MetricCard
          label="Peak Latent (E)"
          value={Math.round(simulation.peakExposed).toLocaleString()}
          sublabel={`Day ${simulation.peakExposedDay}`}
        />
        <MetricCard
          label="Total Attack Rate"
          value={`${simulation.attackRatePercent.toFixed(1)}%`}
          sublabel={`${Math.round(simulation.totalInfected).toLocaleString()} total cases`}
        />
        <MetricCard
          label="Total Recovered (R)"
          value={Math.round(simulation.totalRecovered).toLocaleString()}
          sublabel={`${((simulation.totalRecovered / params.population) * 100).toFixed(1)}% immunity`}
          highlight="success"
        />
        <MetricCard
          label="Total Fatalities (D)"
          value={Math.round(simulation.totalDeaths).toLocaleString()}
          sublabel={`CFR: ${simulation.caseFatalityRatePercent.toFixed(2)}%`}
          highlight="danger"
        />
      </div>

      {/* Main Grid: Visualizer & Controls */}
      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        {/* Visualization Stage */}
        <div className="bg-white p-5 rounded-xl border border-sentinel-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sentinel-100">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-sentinel-700">
                Epidemic Curve Trajectory
              </span>
              <span className="text-xs text-sentinel-400">· {params.days} Days Timeline</span>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-sentinel-100 p-1 rounded-lg text-xs font-mono">
              <button
                type="button"
                onClick={() => setViewMode('lines')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  viewMode === 'lines' ? 'bg-white text-ink shadow-xs font-bold' : 'text-sentinel-600 hover:text-ink'
                }`}
              >
                Line Curves
              </button>
              <button
                type="button"
                onClick={() => setViewMode('stacked')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  viewMode === 'stacked' ? 'bg-white text-ink shadow-xs font-bold' : 'text-sentinel-600 hover:text-ink'
                }`}
              >
                Stacked Area
              </button>
              <button
                type="button"
                onClick={() => setViewMode('r_eff')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  viewMode === 'r_eff' ? 'bg-white text-ink shadow-xs font-bold' : 'text-sentinel-600 hover:text-ink'
                }`}
              >
                R_eff(t) Dynamics
              </button>
            </div>
          </div>

          {/* Chart Rendering */}
          <div className="h-80 sm:h-96 w-full relative">
            {!isSubscribed && (
              <div className="absolute inset-0 z-20 backdrop-blur-xs bg-white/75 flex flex-col items-center justify-center p-6 text-center rounded-lg border border-amber-200 shadow-xs">
                <div className="p-3 bg-amber-100 text-amber-700 rounded-full mb-2.5 shadow-xs">
                  <Lock size={22} />
                </div>
                <h4 className="font-display font-bold text-base text-ink mb-1">
                  Interactive Trajectory Graphs (Paid Feature)
                </h4>
                <p className="text-xs text-sentinel-600 max-w-sm mb-3.5">
                  Dynamic visual curves, stacked compartmental areas, and effective R(t) trajectory analytics require an active subscription or district license.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBillingContext('Interactive Trajectory Graphs')
                    setBillingOpen(true)
                  }}
                  className="btn-primary text-xs !py-2 px-4 flex items-center gap-1.5"
                >
                  <Sparkles size={13} />
                  <span>Unlock Full Graphs & Export</span>
                </button>
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              {viewMode === 'lines' ? (
                <LineChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F0" />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: '#4A5B53' }}
                    label={{ value: 'Simulation Day (t)', position: 'insideBottom', offset: -4, fontSize: 11, fill: '#4A5B53' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#4A5B53' }} width={55} />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: '1px solid #D9EBE2',
                      backgroundColor: '#FFFFFF',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                    }}
                    formatter={(val: any, name: any) => [Number(val).toLocaleString(), name]}
                    labelFormatter={(d) => `Day ${d}`}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                  <Line type="monotone" dataKey="S" name="Susceptible (S)" stroke="#4A9C78" strokeWidth={2.2} dot={false} />
                  <Line type="monotone" dataKey="E" name="Exposed (E)" stroke="#D97706" strokeWidth={2.2} dot={false} />
                  <Line type="monotone" dataKey="I" name="Infectious (I)" stroke="#EA580C" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="R" name="Recovered (R)" stroke="#0D9488" strokeWidth={2.2} dot={false} />
                  <Line type="monotone" dataKey="D" name="Deceased (D)" stroke="#BE123C" strokeWidth={2.2} dot={false} />
                </LineChart>
              ) : viewMode === 'stacked' ? (
                <AreaChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F0" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#4A5B53' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#4A5B53' }} width={55} />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: '1px solid #D9EBE2',
                      backgroundColor: '#FFFFFF',
                    }}
                    formatter={(val: any, name: any) => [Number(val).toLocaleString(), name]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                  <Area type="monotone" dataKey="D" stackId="1" name="Deceased (D)" stroke="#BE123C" fill="#F43F5E" fillOpacity={0.7} />
                  <Area type="monotone" dataKey="I" stackId="1" name="Infectious (I)" stroke="#EA580C" fill="#FB923C" fillOpacity={0.7} />
                  <Area type="monotone" dataKey="E" stackId="1" name="Exposed (E)" stroke="#D97706" fill="#FBBF24" fillOpacity={0.7} />
                  <Area type="monotone" dataKey="R" stackId="1" name="Recovered (R)" stroke="#0D9488" fill="#2DD4BF" fillOpacity={0.7} />
                  <Area type="monotone" dataKey="S" stackId="1" name="Susceptible (S)" stroke="#4A9C78" fill="#A7F3D0" fillOpacity={0.7} />
                </AreaChart>
              ) : (
                <LineChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F0" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#4A5B53' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#4A5B53' }} width={55} domain={[0, 'auto']} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #D9EBE2' }}
                    labelFormatter={(d) => `Day ${d}`}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                  <Line type="monotone" dataKey="rEff" name="Effective R_eff(t)" stroke="#BE123C" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="betaEff" name="Effective Beta β_eff(t)" stroke="#0284C7" strokeWidth={2} dot={false} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Mathematical Equations Drawer */}
          <div className="p-4 bg-sentinel-50/70 rounded-lg border border-sentinel-200 text-xs font-mono space-y-1.5">
            <div className="font-bold text-sentinel-800 flex items-center justify-between">
              <span>Differential Equation System Formulations</span>
              <span className="text-[11px] font-normal text-sentinel-500">Density Modifier DM: {densityMod.toFixed(3)}</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-sentinel-700 text-[11px]">
              <div>• dS/dt = - β_eff · S · I / N - v · S</div>
              <div>• dE/dt = + β_eff · S · I / N - σ · E</div>
              <div>• dI/dt = + σ · E - γ · I - μ · I</div>
              <div>• dR/dt = + γ · I + v · S</div>
              <div>• dD/dt = + μ · I</div>
              <div>• β_eff(t) = β · [1 + w · sin(2πt/365)] · [A₀ / (A₀ + Area)]</div>
            </div>
          </div>
        </div>

        {/* Dynamic Differential Parameter Controls */}
        <div className="bg-white p-5 rounded-xl border border-sentinel-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-sentinel-100">
            <h3 className="font-display font-bold text-base text-ink flex items-center gap-1.5">
              <Sliders size={16} className="text-signal-600" />
              <span>Differential Parameters</span>
            </h3>
            <span className="text-[10px] font-mono uppercase bg-signal-100 text-signal-800 px-1.5 py-0.5 rounded font-bold">
              Active
            </span>
          </div>

          <div className="space-y-3.5 text-xs">
            {/* Population & Timeline */}
            <div>
              <div className="flex justify-between font-medium mb-1 text-sentinel-800">
                <span>Total Population (N)</span>
                <span className="font-mono font-bold text-ink">{params.population.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="100"
                max="50000"
                step="50"
                value={params.population}
                onChange={(e) => handleParamChange('population', Number(e.target.value))}
                className="w-full accent-signal-600"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1 text-sentinel-800">
                <span>Horizon (Days)</span>
                <span className="font-mono font-bold text-ink">{params.days} d</span>
              </div>
              <input
                type="range"
                min="30"
                max="365"
                step="5"
                value={params.days}
                onChange={(e) => handleParamChange('days', Number(e.target.value))}
                className="w-full accent-signal-600"
              />
            </div>

            {/* Transmission Rate Beta */}
            <div>
              <div className="flex justify-between font-medium mb-1 text-sentinel-800">
                <span>Contact Transmission (β)</span>
                <span className="font-mono font-bold text-ink">{params.beta.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="1.0"
                step="0.01"
                value={params.beta}
                onChange={(e) => handleParamChange('beta', Number(e.target.value))}
                className="w-full accent-signal-600"
              />
              <p className="text-[10px] text-sentinel-500 mt-0.5">Rate of infectious contact between S and I individuals.</p>
            </div>

            {/* Incubation Progression Rate Sigma */}
            <div>
              <div className="flex justify-between font-medium mb-1 text-sentinel-800">
                <span>Incubation Rate (σ)</span>
                <span className="font-mono font-bold text-ink">
                  {params.sigma.toFixed(3)} (1/σ ≈ {(1 / params.sigma).toFixed(1)}d)
                </span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.8"
                step="0.01"
                value={params.sigma}
                onChange={(e) => handleParamChange('sigma', Number(e.target.value))}
                className="w-full accent-signal-600"
              />
              <p className="text-[10px] text-sentinel-500 mt-0.5">Progression rate from Exposed (latent) to Infected.</p>
            </div>

            {/* Recovery Rate Gamma */}
            <div>
              <div className="flex justify-between font-medium mb-1 text-sentinel-800">
                <span>Recovery Rate (γ)</span>
                <span className="font-mono font-bold text-ink">
                  {params.gamma.toFixed(3)} (1/γ ≈ {(1 / params.gamma).toFixed(1)}d)
                </span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.5"
                step="0.01"
                value={params.gamma}
                onChange={(e) => handleParamChange('gamma', Number(e.target.value))}
                className="w-full accent-signal-600"
              />
              <p className="text-[10px] text-sentinel-500 mt-0.5">Rate of clearance and recovery from infectious state.</p>
            </div>

            {/* Disease Induced Mortality Rate Mu */}
            <div>
              <div className="flex justify-between font-medium mb-1 text-sentinel-800">
                <span>Mortality Rate (μ)</span>
                <span className="font-mono font-bold text-rose-700">{params.mu?.toFixed(4)}</span>
              </div>
              <input
                type="range"
                min="0.00"
                max="0.10"
                step="0.001"
                value={params.mu ?? 0}
                onChange={(e) => handleParamChange('mu', Number(e.target.value))}
                className="w-full accent-rose-600"
              />
            </div>

            {/* Vaccination Intervention Rate */}
            <div>
              <div className="flex justify-between font-medium mb-1 text-sentinel-800">
                <span>Daily Vaccination Rate (v)</span>
                <span className="font-mono font-bold text-teal-700">{((params.vaccinationRate ?? 0) * 100).toFixed(2)}%/day</span>
              </div>
              <input
                type="range"
                min="0.00"
                max="0.05"
                step="0.001"
                value={params.vaccinationRate ?? 0}
                onChange={(e) => handleParamChange('vaccinationRate', Number(e.target.value))}
                className="w-full accent-teal-600"
              />
            </div>

            {/* Spatial Density & Weather Seasonality */}
            <div className="pt-2 border-t border-sentinel-100 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-mono text-sentinel-600 mb-1">Campus Area (m²)</label>
                <input
                  type="number"
                  min="500"
                  max="100000"
                  step="500"
                  value={params.campusAreaM2}
                  onChange={(e) => handleParamChange('campusAreaM2', Number(e.target.value))}
                  className="field-input text-xs !py-1"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-sentinel-600 mb-1">Weather Seasonality (w)</label>
                <input
                  type="number"
                  min="0"
                  max="1.0"
                  step="0.05"
                  value={params.weatherAmplitude}
                  onChange={(e) => handleParamChange('weatherAmplitude', Number(e.target.value))}
                  className="field-input text-xs !py-1"
                />
              </div>
            </div>

            {/* Solver Algorithm Selection */}
            <div className="pt-2 border-t border-sentinel-100">
              <label className="block text-[10px] font-mono text-sentinel-600 mb-1">Integration Solver</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleParamChange('method', 'rk4')}
                  className={`p-2 rounded text-xs text-center border font-mono ${
                    params.method === 'rk4'
                      ? 'bg-signal-500 text-white border-signal-600 font-bold'
                      : 'bg-sentinel-50 text-sentinel-700 border-sentinel-200'
                  }`}
                >
                  Runge-Kutta 4 (RK4)
                </button>
                <button
                  type="button"
                  onClick={() => handleParamChange('method', 'euler')}
                  className={`p-2 rounded text-xs text-center border font-mono ${
                    params.method === 'euler'
                      ? 'bg-signal-500 text-white border-signal-600 font-bold'
                      : 'bg-sentinel-50 text-sentinel-700 border-sentinel-200'
                  }`}
                >
                  Euler Stepper
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function MetricCard({
  label,
  value,
  sublabel,
  highlight,
}: {
  label: string
  value: string | number
  sublabel?: string
  highlight?: 'safe' | 'alert' | 'warning' | 'danger' | 'success'
}) {
  let colorStyles = 'bg-white border-sentinel-200 text-ink'
  if (highlight === 'alert') colorStyles = 'bg-red-50/50 border-red-200 text-red-950'
  if (highlight === 'danger') colorStyles = 'bg-rose-50/50 border-rose-200 text-rose-950'
  if (highlight === 'warning') colorStyles = 'bg-amber-50/50 border-amber-200 text-amber-950'
  if (highlight === 'success') colorStyles = 'bg-teal-50/50 border-teal-200 text-teal-950'
  if (highlight === 'safe') colorStyles = 'bg-emerald-50/50 border-emerald-200 text-emerald-950'

  return (
    <div className={`p-3.5 rounded-xl border shadow-xs ${colorStyles}`}>
      <div className="font-mono text-[10px] uppercase tracking-wider text-sentinel-500 truncate">
        {label}
      </div>
      <div className="font-display text-xl font-bold mt-0.5">{value}</div>
      {sublabel && (
        <div className="text-[10px] font-mono text-sentinel-600 mt-1 truncate">{sublabel}</div>
      )}
    </div>
  )
}
