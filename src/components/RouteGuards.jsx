import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'

function Loading() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center text-sentinel-600 font-mono text-sm">
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 border-2 border-sentinel-600 border-t-transparent rounded-full animate-spin"></div>
        <span>Loading session…</span>
      </div>
    </div>
  )
}

export function RequireAuth({ children }) {
  const { loading, user } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  return children
}

export function RequireAdmin({ children }) {
  const { loading, user, isAdmin } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (!isAdmin) return <Navigate to="/simulate" replace />
  return children
}
