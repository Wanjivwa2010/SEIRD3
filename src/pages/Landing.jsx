import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { LineChart, Line, XAxis, ResponsiveContainer } from 'recharts'
import { simulateSeird } from '../lib/seirdEngine.ts'
import { useAuth } from '../lib/AuthContext.jsx'

export default function Landing() {
  const { user } = useAuth()

  const demo = useMemo(() => simulateSeird({
    population: 1200, initialInfected: 3,
    initialExposed: 0, days: 90, beta: 0.4, gamma: 0.08, sigma: 0.14, mu: 0.003,
  }), [])

  const chartData = demo.I.map((v, i) => ({ day: i, infected: Math.round(v), recovered: Math.round(demo.R[i]) }))

  return (
    <div>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-signal-600 mb-3">
            SEIRD outbreak modelling
          </p>
          <h1 className="font-display text-4xl sm:text-5xl leading-[1.05] text-ink mb-5">
            Model an outbreak before it reaches your gate.
          </h1>
          <p className="text-sentinel-800/90 text-base leading-relaxed mb-8 max-w-md">
            Sentinel runs a full Susceptible–Exposed–Infected–Recovered–Dead simulation for a
            school, clinic catchment, or town — seasonal weather, crowding, and vaccination
            included — and turns the curve into a plain-language brief.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to={user ? '/simulate' : '/signup'} className="btn-signal">
              {user ? 'Run a simulation' : 'Create a free account'}
            </Link>
            <Link to="/map" className="btn-secondary flex items-center gap-1.5">
              <span>Spatial Area & Map</span>
            </Link>
            <Link to={user ? '/history' : '/login'} className="btn-secondary">
              {user ? 'View saved runs' : 'Log in'}
            </Link>
          </div>
        </div>

        <div className="field-card p-5">
          <div className="flex items-baseline justify-between mb-1">
            <span className="font-mono text-xs uppercase tracking-wider text-sentinel-600">Live example — Measles, pop. 1,200</span>
            <span className="font-mono text-xs text-signal-600">R₀ {demo.r0.toFixed(2)}</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData}>
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#4F9A78' }} tickLine={false} axisLine={{ stroke: '#D9EBE2' }} />
              <Line type="monotone" dataKey="infected" stroke="#D97B2E" strokeWidth={2} dot={false} name="Infectious" />
              <Line type="monotone" dataKey="recovered" stroke="#2C7A5B" strokeWidth={2} dot={false} name="Recovered" />
            </LineChart>
          </ResponsiveContainer>
          <p className="text-xs text-sentinel-600 mt-2">
            Peaks around day {demo.peakDay} at {Math.round(demo.peakInfected).toLocaleString()} infectious.
          </p>
        </div>
      </section>

      <section className="bg-sentinel-50 border-y border-sentinel-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid sm:grid-cols-3 gap-8">
          {[
            ['Weather forcing', 'A seasonal multiplier swings transmission up or down across the year, so the same disease reads differently depending on when day zero falls.'],
            ['Spatial crowding', 'A saturation-area constant caps transmission based on how much physical space your population actually has.'],
            ['Vaccination & intervention', 'Model a daily vaccination rate pulling susceptibles straight into the recovered pool, and compare Euler vs RK4 integration.'],
          ].map(([title, body]) => (
            <div key={title}>
              <h3 className="font-display text-lg text-sentinel-900 mb-2">{title}</h3>
              <p className="text-sm text-sentinel-700 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
