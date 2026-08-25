import React, { useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { LineChart, Line, XAxis, ResponsiveContainer } from 'recharts'
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion'
import { CloudSun, LandPlot, Syringe } from 'lucide-react'
import { simulateSeird } from '../lib/seirdEngine.ts'
import { useAuth } from '../lib/AuthContext.jsx'

const FEATURES = [
  {
    icon: CloudSun,
    title: 'Weather forcing',
    body: 'A seasonal multiplier swings transmission up or down across the year, so the same disease reads differently depending on when day zero falls.',
  },
  {
    icon: LandPlot,
    title: 'Spatial crowding',
    body: 'A saturation-area constant caps transmission based on how much physical space your population actually has.',
  },
  {
    icon: Syringe,
    title: 'Vaccination & intervention',
    body: 'Model a daily vaccination rate pulling susceptibles straight into the recovered pool, and compare Euler vs RK4 integration.',
  },
]

const easeApple = [0.22, 1, 0.36, 1]

function heroVariants(reduced) {
  return {
    hidden: { opacity: 0, y: reduced ? 0 : 18 },
    show: (i = 0) => ({
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, delay: reduced ? 0 : i * 0.09, ease: easeApple },
    }),
  }
}

/** Apple-product-page-style 3D tilt card: follows the cursor with spring physics,
 *  and idles with a slow float. Disabled entirely under prefers-reduced-motion. */
function TiltCard({ children, className = '' }) {
  const reduced = useReducedMotion()
  const ref = useRef(null)

  const mx = useMotionValue(0.5)
  const my = useMotionValue(0.5)
  const springCfg = { stiffness: 150, damping: 18, mass: 0.6 }
  const sx = useSpring(mx, springCfg)
  const sy = useSpring(my, springCfg)

  const rotateX = useTransform(sy, [0, 1], [9, -9])
  const rotateY = useTransform(sx, [0, 1], [-9, 9])
  const glowX = useTransform(sx, [0, 1], ['15%', '85%'])
  const glowY = useTransform(sy, [0, 1], ['15%', '85%'])

  function handleMove(e) {
    if (reduced || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    mx.set((e.clientX - rect.left) / rect.width)
    my.set((e.clientY - rect.top) / rect.height)
  }
  function handleLeave() {
    mx.set(0.5)
    my.set(0.5)
  }

  return (
    <div style={{ perspective: 1400 }} className={className}>
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={reduced ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        initial={{ opacity: 0, y: reduced ? 0 : 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.25, ease: easeApple }}
        className="relative field-card p-5 shadow-[0_20px_60px_-25px_rgba(15,31,28,0.35)]"
      >
        {!reduced && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-lg opacity-60"
            style={{
              background: `radial-gradient(320px circle at ${glowX} ${glowY}, rgba(217,123,46,0.14), transparent 65%)`,
            }}
          />
        )}
        <div style={{ transform: reduced ? undefined : 'translateZ(28px)' }}>{children}</div>
      </motion.div>
    </div>
  )
}

/** Slow-drifting blurred gradient blobs behind the hero — pure transform animation,
 *  GPU-cheap, and skipped under prefers-reduced-motion. */
function AmbientField() {
  const reduced = useReducedMotion()
  if (reduced) return null
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
      <motion.div
        className="absolute -top-24 -left-20 w-[420px] h-[420px] rounded-full bg-sentinel-300/25 blur-3xl"
        animate={{ x: [0, 30, -10, 0], y: [0, -20, 15, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-10 right-[-120px] w-[380px] h-[380px] rounded-full bg-signal-400/15 blur-3xl"
        animate={{ x: [0, -25, 10, 0], y: [0, 25, -15, 0] }}
        transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  )
}

function FeatureCard({ icon: Icon, title, body, index }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      initial={{ opacity: 0, y: reduced ? 0 : 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.55, delay: reduced ? 0 : index * 0.1, ease: easeApple }}
      whileHover={reduced ? undefined : { y: -6, transition: { duration: 0.25, ease: easeApple } }}
      className="field-card p-6 bg-white/70 backdrop-blur-sm hover:shadow-[0_18px_40px_-20px_rgba(15,31,28,0.3)] transition-shadow"
    >
      <div className="w-10 h-10 rounded-lg bg-sentinel-100 text-sentinel-700 flex items-center justify-center mb-4">
        <Icon size={18} />
      </div>
      <h3 className="font-display text-lg text-sentinel-900 mb-2">{title}</h3>
      <p className="text-sm text-sentinel-700 leading-relaxed">{body}</p>
    </motion.div>
  )
}

export default function Landing() {
  const { user } = useAuth()
  const reduced = useReducedMotion()
  const v = heroVariants(reduced)

  const demo = useMemo(() => simulateSeird({
    population: 1200, initialInfected: 3,
    initialExposed: 0, days: 90, beta: 0.4, gamma: 0.08, sigma: 0.14, mu: 0.003,
  }), [])

  const chartData = demo.I.map((v, i) => ({ day: i, infected: Math.round(v), recovered: Math.round(demo.R[i]) }))

  return (
    <div>
      <section className="relative overflow-hidden">
        <AmbientField />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-20 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <motion.p
              custom={0} variants={v} initial="hidden" animate="show"
              className="font-mono text-xs uppercase tracking-widest text-signal-600 mb-3"
            >
              SEIRD outbreak modelling
            </motion.p>
            <motion.h1
              custom={1} variants={v} initial="hidden" animate="show"
              className="font-display text-4xl sm:text-5xl leading-[1.05] text-ink mb-5"
            >
              Model an outbreak before it reaches your gate.
            </motion.h1>
            <motion.p
              custom={2} variants={v} initial="hidden" animate="show"
              className="text-sentinel-800/90 text-base leading-relaxed mb-8 max-w-md"
            >
              Sentinel runs a full Susceptible–Exposed–Infected–Recovered–Dead simulation for a
              school, clinic catchment, or town — seasonal weather, crowding, and vaccination
              included — and turns the curve into a plain-language brief.
            </motion.p>
            <motion.div custom={3} variants={v} initial="hidden" animate="show" className="flex flex-wrap gap-3">
              <Link to={user ? '/simulate' : '/signup'} className="btn-signal">
                {user ? 'Run a simulation' : 'Create a free account'}
              </Link>
              <Link to="/map" className="btn-secondary flex items-center gap-1.5">
                <span>Spatial Area & Map</span>
              </Link>
              <Link to={user ? '/history' : '/login'} className="btn-secondary">
                {user ? 'View saved runs' : 'Log in'}
              </Link>
            </motion.div>
          </div>

          <TiltCard>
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
          </TiltCard>
        </div>
      </section>

      <section className="bg-sentinel-50 border-y border-sentinel-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid sm:grid-cols-3 gap-8">
          {FEATURES.map((f, i) => (
            <FeatureCard key={f.title} {...f} index={i} />
          ))}
        </div>
      </section>
    </div>
  )
}
