import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'
import { Sparkles, Shield, User, LogOut, Menu, X, Compass } from 'lucide-react'

const linkClass = ({ isActive }) =>
  `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
    isActive
      ? 'bg-sentinel-800 text-paper'
      : 'text-sentinel-100/80 hover:bg-sentinel-800/60 hover:text-paper'
  }`

export default function Navbar() {
  const { user, profile, isSubscribed, isAdmin, signOut, signInWithGoogle } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    setOpen(false)
    navigate('/login')
  }

  const links = user
    ? [
        ['/simulate', 'Simulator & AI'],
        ['/map', 'Spatial Map'],
        ['/history', 'History'],
        ['/subscribe', 'Membership'],
        ['/support', 'Support'],
        ['/about', 'About'],
        ...(isAdmin ? [['/admin', 'Admin Console']] : []),
      ]
    : [
        ['/map', 'Spatial Map'],
        ['/about', 'About'],
      ]

  return (
    <header className="bg-sentinel-900 sticky top-0 z-40 border-b border-sentinel-800">
      <nav className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <NavLink to={user ? '/simulate' : '/'} className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-signal-500/10 border border-signal-500/30 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="#E8944C" strokeWidth="1.8" />
              <circle cx="12" cy="12" r="2.5" fill="#E8944C" />
              <path
                d="M12 3v3.2M12 17.8V21M3 12h3.2M17.8 12H21"
                stroke="#E8944C"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            <span className="font-display font-bold text-lg text-paper tracking-tight">Sentinel</span>
            <span className="hidden sm:inline-block ml-2 text-[10px] uppercase font-mono tracking-widest text-signal-400">
              Epidemic SEIRD
            </span>
          </div>
        </NavLink>

        <div className="hidden md:flex items-center gap-1">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={linkClass}>
              {label}
            </NavLink>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-2.5 py-1 bg-sentinel-800/80 border border-sentinel-700/80 rounded-md">
                <div className="w-5 h-5 rounded-full bg-signal-500/20 text-signal-400 flex items-center justify-center text-xs font-mono">
                  {profile?.username?.charAt(0).toUpperCase() || 'U'}
                </div>
                <span className="text-xs font-mono text-sentinel-200">
                  {profile?.username || user.email?.split('@')[0]}
                </span>
                <span
                  className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                    isSubscribed
                      ? 'bg-signal-500/20 text-signal-300 border border-signal-500/40'
                      : 'bg-sentinel-700 text-sentinel-300'
                  }`}
                >
                  {isSubscribed ? 'ACTIVE' : 'FREE'}
                </span>
              </div>
              <button
                onClick={handleSignOut}
                className="text-xs text-sentinel-300 hover:text-paper flex items-center gap-1 transition-colors px-2 py-1"
              >
                <LogOut size={14} />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={signInWithGoogle}
                className="text-xs text-paper bg-sentinel-800 hover:bg-sentinel-700 border border-sentinel-700 px-3 py-2 rounded-md font-medium transition-colors flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.4l3.7 2.9C6.5 7.4 9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.6 14.7c-.2-.7-.4-1.5-.4-2.7 0-1.1.2-1.9.4-2.7L1.9 6.4C.7 8.8 0 10.8 0 12s.7 3.2 1.9 5.6l3.7-2.9z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.8-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.3L1.9 16c1.8 3.8 5.6 7 10.1 7z"
                  />
                </svg>
                <span>Google Sign In</span>
              </button>
              <NavLink to="/login" className="text-sm text-sentinel-200 hover:text-paper px-2">
                Log in
              </NavLink>
              <NavLink to="/signup" className="btn-signal !py-1.5 !px-3 text-xs">
                Sign up
              </NavLink>
            </div>
          )}
        </div>

        <button
          className="md:hidden text-paper p-2"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden bg-sentinel-900 border-t border-sentinel-800 px-4 pb-4 flex flex-col gap-1">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={linkClass} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
          {user ? (
            <div className="pt-2 border-t border-sentinel-800 flex flex-col gap-2">
              <div className="text-xs font-mono text-sentinel-300 px-3">
                Signed in as: {profile?.username || user.email}
              </div>
              <button
                onClick={handleSignOut}
                className="text-left px-3 py-2 text-sm text-red-300 hover:text-red-200"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-sentinel-800 flex flex-col gap-2">
              <button
                onClick={() => {
                  setOpen(false)
                  signInWithGoogle()
                }}
                className="btn-primary !py-2 text-xs"
              >
                Sign in with Google
              </button>
              <NavLink
                to="/login"
                className={linkClass}
                onClick={() => setOpen(false)}
              >
                Log in
              </NavLink>
              <NavLink
                to="/signup"
                className={linkClass}
                onClick={() => setOpen(false)}
              >
                Sign up
              </NavLink>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
