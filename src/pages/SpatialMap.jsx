import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SpatialAreaMap } from '../components/SpatialAreaMap'
import { MapPin, Activity, ArrowRight, ShieldCheck, Compass, Info, Layers, Crosshair } from 'lucide-react'

export default function SpatialMap() {
  const navigate = useNavigate()
  const [selectedArea, setSelectedArea] = useState(null)

  const handleApplyToSimulation = (data) => {
    setSelectedArea(data)
  }

  const handleLaunchSimulation = () => {
    if (!selectedArea) return
    navigate('/simulate', {
      state: {
        spatialData: selectedArea,
      },
    })
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-signal-100 text-signal-700 rounded-lg shrink-0">
              <Compass size={22} />
            </span>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
              Location Pinning & Spatial Area Calculator
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-sentinel-600 mt-1 max-w-2xl">
            Drop and drag location pins across any school campus, hospital, or rural district to measure surface area ($m^2$, $km^2$, hectares) and calibrate transmission densities.
          </p>
        </div>

        {selectedArea && (
          <button
            type="button"
            onClick={handleLaunchSimulation}
            className="btn-primary text-xs sm:text-sm !py-2.5 px-4 flex items-center justify-center gap-2 shadow-xs shrink-0"
          >
            <Activity size={15} className="text-signal-400" />
            <span>Simulate Outbreak for {selectedArea.placeName}</span>
            <ArrowRight size={14} />
          </button>
        )}
      </div>

      {/* Main Interactive Map Component with Pinning & Theming */}
      <SpatialAreaMap
        initialPopulation={1000}
        onAreaCalculated={handleApplyToSimulation}
      />

      {/* Educational & Practical Integration Guide */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="field-card p-4 space-y-2">
          <div className="flex items-center gap-2 font-bold text-sentinel-900">
            <span className="p-1 bg-signal-100 text-signal-700 rounded font-mono">1</span>
            <span>Location Pinning & Boundary Enclosure</span>
          </div>
          <p className="text-sentinel-600 leading-relaxed">
            Click on any coordinate to drop numbered location pins. Dropping 3 or more pins automatically generates an enclosed polygon and computes the exact perimeter and surface area.
          </p>
        </div>

        <div className="field-card p-4 space-y-2">
          <div className="flex items-center gap-2 font-bold text-sentinel-900">
            <span className="p-1 bg-signal-100 text-signal-700 rounded font-mono">2</span>
            <span>Free Open-Access Cartography</span>
          </div>
          <p className="text-sentinel-600 leading-relaxed">
            Powered by OpenStreetMap and WGS84 geodesic spherical trigonometry. No paid API keys or subscription fees required to measure coordinates and land zones.
          </p>
        </div>

        <div className="field-card p-4 space-y-2">
          <div className="flex items-center gap-2 font-bold text-sentinel-900">
            <span className="p-1 bg-signal-100 text-signal-700 rounded font-mono">3</span>
            <span>SEIRD Density Synchronization</span>
          </div>
          <p className="text-sentinel-600 leading-relaxed">
            Calculated area is automatically converted into population density ($N / km^2$), scaling transmission coefficients ($\beta$) to account for campus crowding and isolation perimeters.
          </p>
        </div>
      </div>
    </div>
  )
}
