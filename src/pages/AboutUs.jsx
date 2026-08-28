import React from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { Activity, CloudSun, LandPlot, Syringe, GraduationCap, LifeBuoy } from 'lucide-react'

const easeApple = [0.22, 1, 0.36, 1]

const PRINCIPLES = [
  {
    icon: Activity,
    title: 'A real compartmental model',
    body: 'Sentinel solves the full SEIRD system of differential equations numerically (Euler or 4th-order Runge-Kutta), not a simplified approximation — the same class of model epidemiologists use to reason about real outbreaks.',
  },
  {
    icon: CloudSun,
    title: 'Two original correction terms',
    body: 'A seasonal Weather Multiplier and a Saturation Area Density Modifier adjust the effective transmission rate based on time of year and how much physical space a population actually has — refinements built specifically for school and community settings.',
  },
  {
    icon: LandPlot,
    title: 'Grounded in a real place',
    body: 'The reference scenario throughout Sentinel is Luwingu Boarding Secondary School, Zambia — a real campus, not an abstract textbook population.',
  },
  {
    icon: Syringe,
    title: 'Built for decisions, not just curves',
    body: 'Vaccination rate, intervention comparisons, and plain-language briefs exist so a result can actually inform a decision — not just produce a chart.',
  },
]

function useVariants() {
  const reduced = useReducedMotion()
  return {
    hidden: { opacity: 0, y: reduced ? 0 : 20 },
    show: (i = 0) => ({
      opacity: 1,
      y: 0,
      transition: { duration: 0.55, delay: reduced ? 0 : i * 0.08, ease: easeApple },
    }),
  }
}

export default function AboutUs() {
  const v = useVariants()
  const reduced = useReducedMotion()

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
      <motion.p
        custom={0} variants={v} initial="hidden" animate="show"
        className="font-mono text-xs uppercase tracking-widest text-signal-600 mb-3 text-center"
      >
        About Sentinel
      </motion.p>
      <motion.h1
        custom={1} variants={v} initial="hidden" animate="show"
        className="font-display text-3xl sm:text-4xl text-ink text-center leading-tight mb-5"
      >
        Outbreak modelling built from the ground, not the textbook, up.
      </motion.h1>
      <motion.p
        custom={2} variants={v} initial="hidden" animate="show"
        className="text-sentinel-700 text-base leading-relaxed text-center max-w-2xl mx-auto mb-14"
      >
        Sentinel started as a science-fair mathematical modelling project — an attempt to ask what
        a standard SEIRD epidemic model is missing when applied to a real, specific school rather
        than an idealized population, and to build the corrections needed to close that gap.
      </motion.p>

      <div className="grid sm:grid-cols-2 gap-6 mb-16">
        {PRINCIPLES.map((p, i) => (
          <motion.div
            key={p.title}
            initial={{ opacity: 0, y: reduced ? 0 : 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: reduced ? 0 : i * 0.08, ease: easeApple }}
            className="field-card p-6 bg-white/70"
          >
            <div className="w-10 h-10 rounded-lg bg-sentinel-100 text-sentinel-700 flex items-center justify-center mb-4">
              <p.icon size={18} />
            </div>
            <h3 className="font-display text-lg text-sentinel-900 mb-2">{p.title}</h3>
            <p className="text-sm text-sentinel-700 leading-relaxed">{p.body}</p>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: reduced ? 0 : 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.55, ease: easeApple }}
        className="field-card p-8 bg-sentinel-50/70 border-sentinel-200 text-center"
      >
        <div className="w-11 h-11 rounded-full bg-sentinel-100 text-sentinel-700 flex items-center justify-center mx-auto mb-3">
          <GraduationCap size={20} />
        </div>
        <h2 className="font-display font-bold text-xl text-ink mb-2">Who's behind it</h2>
        <p className="text-sm text-sentinel-700 leading-relaxed max-w-xl mx-auto">
          Sentinel is developed and maintained by <strong>Siwale Wanjivwa</strong>, a student at
          Luwingu Boarding Secondary School in Zambia studying Additional Mathematics and Pure
          Sciences. He has been programming since Grade 7, and built Sentinel for JETS/TETS-style
          science fair competition — iterating it across several technical rewrites, from an
          original desktop prototype through to this cloud-connected version.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.1, ease: easeApple }}
        className="text-center mt-10"
      >
        <p className="text-sm text-sentinel-600 mb-3">
          Questions, feedback, or found something that doesn't look right?
        </p>
        <Link to="/support" className="btn-secondary text-xs inline-flex items-center gap-1.5">
          <LifeBuoy size={14} />
          <span>Get in touch via Support</span>
        </Link>
      </motion.div>
    </div>
  )
}
