import React from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const SERIES = [
  { key: 'S', label: 'Susceptible', color: '#82BBA0' },
  { key: 'E', label: 'Exposed', color: '#B2611F' },
  { key: 'I', label: 'Infectious', color: '#D97B2E' },
  { key: 'R', label: 'Recovered', color: '#1F6148' },
  { key: 'D', label: 'Dead', color: '#B3432E' },
]

export default function SeirdChart({ result, height = 340 }) {
  const data = result.S.map((_, i) => ({
    day: i,
    S: Math.round(result.S[i]),
    E: Math.round(result.E[i]),
    I: Math.round(result.I[i]),
    R: Math.round(result.R[i]),
    D: Math.round(result.D[i]),
  }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#D9EBE2" />
        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#194C39' }} label={{ value: 'Day', position: 'insideBottom', offset: -4, fontSize: 11, fill: '#4F9A78' }} />
        <YAxis tick={{ fontSize: 11, fill: '#194C39' }} width={56} />
        <Tooltip
          contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid #D9EBE2' }}
          formatter={(value, name) => [value.toLocaleString(), name]}
          labelFormatter={(d) => `Day ${d}`}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {SERIES.map((s) => (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
