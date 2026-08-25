import React from 'react'
import { Link } from 'react-router-dom'
import { Activity, Compass, Shield, Heart, ExternalLink } from 'lucide-react'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-sentinel-950 border-t border-sentinel-800 text-sentinel-300 font-sans mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand & Purpose */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-signal-500/20 border border-signal-500/40 flex items-center justify-center text-signal-400 font-bold">
                <Activity size={16} />
              </div>
              <span className="font-display font-bold text-lg text-white tracking-tight">Sentinel</span>
              <span className="text-[10px] uppercase font-mono tracking-widest text-signal-400 bg-signal-500/10 px-2 py-0.5 rounded border border-signal-500/20">
                Epidemic SEIRD
              </span>
            </div>
            <p className="text-xs sm:text-sm text-sentinel-400 leading-relaxed max-w-md">
              A deterministic compartmental simulation and geodesic spatial cartography engine calibrated for educational institutions, boarding campuses, and rural healthcare districts in Zambia.
            </p>
            <div className="text-[11px] font-mono text-sentinel-500 flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
              <span>Runge-Kutta 4th-Order Integration</span>
              <span>•</span>
              <span>OpenStreetMap WGS84 Geodesics</span>
            </div>
          </div>

          {/* Core Navigation */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
              Simulation & Tools
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/simulate" className="text-sentinel-400 hover:text-white transition-colors flex items-center gap-1.5">
                  <Activity size={13} className="text-signal-400" />
                  <span>SEIRD Outbreak Simulator</span>
                </Link>
              </li>
              <li>
                <Link to="/map" className="text-sentinel-400 hover:text-white transition-colors flex items-center gap-1.5">
                  <Compass size={13} className="text-signal-400" />
                  <span>Spatial Map & Area Tool (Free)</span>
                </Link>
              </li>
              <li>
                <Link to="/history" className="text-sentinel-400 hover:text-white transition-colors">
                  Simulation Run History
                </Link>
              </li>
              <li>
                <Link to="/subscribe" className="text-sentinel-400 hover:text-white transition-colors">
                  Researcher Membership
                </Link>
              </li>
            </ul>
          </div>

          {/* Research & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
              Research & Support
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/support" className="text-sentinel-400 hover:text-white transition-colors">
                  Epidemiological Help Desk
                </Link>
              </li>
              <li>
                <Link to="/redeem" className="text-sentinel-400 hover:text-white transition-colors">
                  Institutional Voucher Redemption
                </Link>
              </li>
              <li className="text-sentinel-500 text-[11px]">
                Calibrated for Luwingu & Kasama District outbreaks
              </li>
            </ul>
          </div>
        </div>

        {/* Divider and Copyright Banner */}
        <div className="border-t border-sentinel-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="space-y-1">
            <p className="text-xs font-medium text-sentinel-200">
              © {currentYear} <strong className="text-white font-semibold">Siwale Wanjivwa</strong>. All rights reserved.
            </p>
            <p className="text-[11px] text-sentinel-500">
              Sentinel Campus SEIRD Epidemic Simulator & Spatial Cartography Engine
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-sentinel-400">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sentinel-900 border border-sentinel-800 text-[11px] font-mono text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              All Engines Operational
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
