import React, { useState, useEffect, useRef } from 'react'
import L from 'leaflet'
import {
  Search,
  MapPin,
  Compass,
  Layers,
  Info,
  CheckCircle,
  Pencil,
  Trash2,
  Users,
  Navigation,
  Moon,
  Sun,
  Globe,
  Plus,
  Crosshair,
  Ruler,
  Maximize2,
  RotateCcw,
  Copy,
  Check,
  Map as MapIcon,
  Tag,
  MousePointerClick,
  Sparkles,
} from 'lucide-react'
import {
  calculateGeoJsonArea,
  calculateBoundingBoxArea,
  calculateSphericalPolygonArea,
  calculatePerimeter,
  haversineDistance,
  formatAreaUnits,
  AreaFormattedResult,
} from '../lib/geoAreaCalculator'

// Fix standard Leaflet default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// Numbered Pin Icon Generator using SVG Leaflet DivIcon
function createNumberedPinIcon(number: number, color: string = '#E8944C'): L.DivIcon {
  return L.divIcon({
    className: 'custom-pin-marker',
    html: `
      <div style="position: relative; width: 32px; height: 42px; transform: translate(-50%, -100%); cursor: pointer;">
        <svg width="32" height="42" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 0C7.163 0 0 7.163 0 16C0 27.5 16 42 16 42C16 42 32 27.5 32 16C32 7.163 24.837 0 16 0Z" fill="${color}" stroke="#ffffff" stroke-width="2"/>
          <circle cx="16" cy="15" r="9" fill="#ffffff"/>
        </svg>
        <span style="position: absolute; top: 7px; left: 0; width: 32px; text-align: center; font-size: 11px; font-weight: bold; font-family: monospace; color: #1e293b;">
          ${number}
        </span>
      </div>
    `,
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -38],
  })
}

export type MapTheme = 'street' | 'satellite' | 'dark'

interface TileConfig {
  url: string
  attribution: string
  maxZoom?: number
}

const MAP_THEMES: Record<MapTheme, TileConfig> = {
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, GIS Community',
    maxZoom: 19,
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
}

export interface PinnedLocation {
  id: string
  number: number
  lat: number
  lng: number
  label: string
  address?: string
}

export interface SpatialAreaMapProps {
  onAreaCalculated?: (data: {
    placeName: string
    areaKm2: number
    areaM2: number
    hectares: number
    populationDensity?: number
    lat: number
    lon: number
    pinsCount?: number
  }) => void
  initialPopulation?: number
  defaultLocationName?: string
}

const PRESET_PLACES = [
  { name: 'Luwingu District', query: 'Luwingu, Northern Province, Zambia', coords: [-10.2625, 29.9272] as [number, number] },
  { name: 'Kasama District', query: 'Kasama, Zambia', coords: [-10.2129, 31.1808] as [number, number] },
  { name: 'UNZA Campus Lusaka', query: 'University of Zambia, Lusaka', coords: [-15.3929, 28.3289] as [number, number] },
  { name: 'Ndola Copperbelt', query: 'Ndola, Zambia', coords: [-12.9694, 28.6366] as [number, number] },
  { name: 'Kitwe Copperbelt', query: 'Kitwe, Zambia', coords: [-12.8024, 28.2132] as [number, number] },
  { name: 'Livingstone Southern', query: 'Livingstone, Zambia', coords: [-17.8419, 25.8543] as [number, number] },
]

export function SpatialAreaMap({
  onAreaCalculated,
  initialPopulation = 1000,
  defaultLocationName = 'Luwingu, Zambia',
}: SpatialAreaMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const pinnedPolygonLayerRef = useRef<L.Polygon | null>(null)
  const pinnedPolylineLayerRef = useRef<L.Polyline | null>(null)
  const singlePinCircleLayerRef = useRef<L.Circle | null>(null)
  const pinMarkersRef = useRef<Map<string, L.Marker>>(new Map())

  // Search input
  const [searchQuery, setSearchQuery] = useState(defaultLocationName)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  // Map theme (street, satellite, dark)
  const [mapTheme, setMapTheme] = useState<MapTheme>('dark')

  // Map Viewport state (Default: Luwingu, Zambia)
  const [mapCenter, setMapCenter] = useState<[number, number]>([-10.2625, 29.9272])
  const [mapZoom, setMapZoom] = useState<number>(14)

  // Search Place metadata
  const [selectedPlaceName, setSelectedPlaceName] = useState<string>('Luwingu')
  const [placeAddress, setPlaceAddress] = useState<string>('Northern Province, Zambia')

  // START WITH EMPTY PINS: User taps/clicks on the map to place pins where they want to measure
  const [pins, setPins] = useState<PinnedLocation[]>([])

  // Single Pin Radius containment (when exactly 1 pin exists)
  const [singlePinRadiusMeters, setSinglePinRadiusMeters] = useState<number>(500)

  // Area stats (starts at 0 until user taps locations)
  const [areaStats, setAreaStats] = useState<AreaFormattedResult>({
    sqMeters: 0,
    sqKilometers: 0,
    hectares: 0,
    acres: 0,
    perimeterMeters: 0,
    perimeterKm: 0,
  })

  // Population density calculation
  const [populationInput, setPopulationInput] = useState<number>(initialPopulation)
  const [densityPerKm2, setDensityPerKm2] = useState<number>(0)
  const [copiedCoords, setCopiedCoords] = useState(false)

  // Fast refs for Leaflet event handlers
  const pinsRef = useRef(pins)
  pinsRef.current = pins
  const singlePinRadiusRef = useRef(singlePinRadiusMeters)
  singlePinRadiusRef.current = singlePinRadiusMeters

  // Recalculate area whenever pins change
  const recalculatePinnedArea = (currentPins: PinnedLocation[], radiusM = singlePinRadiusMeters) => {
    if (currentPins.length >= 3) {
      const coords: [number, number][] = currentPins.map((p) => [p.lat, p.lng])
      const sqM = calculateSphericalPolygonArea(coords)
      const perimM = calculatePerimeter(coords)
      const formatted = formatAreaUnits(sqM, perimM)
      setAreaStats(formatted)
      if (formatted.sqKilometers > 0) {
        setDensityPerKm2(Math.round((populationInput / formatted.sqKilometers) * 100) / 100)
      } else {
        setDensityPerKm2(0)
      }
    } else if (currentPins.length === 2) {
      const p1 = currentPins[0]
      const p2 = currentPins[1]
      const distM = haversineDistance(p1.lat, p1.lng, p2.lat, p2.lng)
      setAreaStats({
        sqMeters: 0,
        sqKilometers: 0,
        hectares: 0,
        acres: 0,
        perimeterMeters: Math.round(distM * 10) / 10,
        perimeterKm: Math.round((distM / 1000) * 100) / 100,
      })
      setDensityPerKm2(0)
    } else if (currentPins.length === 1) {
      // Circular containment area A = π r² around tapped pin
      const circleAreaM2 = Math.PI * radiusM * radiusM
      const perimM = 2 * Math.PI * radiusM
      const formatted = formatAreaUnits(circleAreaM2, perimM)
      setAreaStats(formatted)
      if (formatted.sqKilometers > 0) {
        setDensityPerKm2(Math.round((populationInput / formatted.sqKilometers) * 100) / 100)
      } else {
        setDensityPerKm2(0)
      }
    } else {
      setAreaStats({
        sqMeters: 0,
        sqKilometers: 0,
        hectares: 0,
        acres: 0,
        perimeterMeters: 0,
        perimeterKm: 0,
      })
      setDensityPerKm2(0)
    }
  }

  // 1. Initialize Leaflet Map (Click/Tap to Pin)
  useEffect(() => {
    if (!mapContainerRef.current) return
    if (mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: mapCenter,
      zoom: mapZoom,
      zoomControl: false,
    })

    L.control.zoom({ position: 'topright' }).addTo(map)

    const tile = L.tileLayer(MAP_THEMES[mapTheme].url, {
      attribution: MAP_THEMES[mapTheme].attribution,
      maxZoom: MAP_THEMES[mapTheme].maxZoom || 18,
    }).addTo(map)

    tileLayerRef.current = tile
    mapInstanceRef.current = map

    // MAP CLICK / TAP HANDLER:
    // Whenever user taps on the map, drop a new location pin at that exact point!
    map.on('click', (e: L.LeafletMouseEvent) => {
      const newPinNumber = pinsRef.current.length + 1
      const newPin: PinnedLocation = {
        id: `pin-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        number: newPinNumber,
        lat: Math.round(e.latlng.lat * 100000) / 100000,
        lng: Math.round(e.latlng.lng * 100000) / 100000,
        label: `Tapped Pin #${newPinNumber}`,
      }

      const updatedPins = [...pinsRef.current, newPin]
      setPins(updatedPins)
      recalculatePinnedArea(updatedPins, singlePinRadiusRef.current)
    })

    const timer = setTimeout(() => {
      map.invalidateSize()
    }, 200)

    return () => {
      clearTimeout(timer)
      map.remove()
      mapInstanceRef.current = null
    }
  }, [])

  // 2. Handle Map Theme Switch
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current)
    }

    const newTile = L.tileLayer(MAP_THEMES[mapTheme].url, {
      attribution: MAP_THEMES[mapTheme].attribution,
      maxZoom: MAP_THEMES[mapTheme].maxZoom || 18,
    }).addTo(map)

    tileLayerRef.current = newTile

    if (pinnedPolygonLayerRef.current) {
      pinnedPolygonLayerRef.current.setStyle({
        color: mapTheme === 'dark' ? '#38bdf8' : '#e11d48',
        fillColor: mapTheme === 'dark' ? '#0284c7' : '#f43f5e',
      })
    }
  }, [mapTheme])

  // 3. Synchronize Pin Markers & Dynamic Area Polygon on Map
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    // Clear existing pin markers
    pinMarkersRef.current.forEach((marker) => map.removeLayer(marker))
    pinMarkersRef.current.clear()

    // Clear polygon / polyline / circle layers
    if (pinnedPolygonLayerRef.current) {
      map.removeLayer(pinnedPolygonLayerRef.current)
      pinnedPolygonLayerRef.current = null
    }
    if (pinnedPolylineLayerRef.current) {
      map.removeLayer(pinnedPolylineLayerRef.current)
      pinnedPolylineLayerRef.current = null
    }
    if (singlePinCircleLayerRef.current) {
      map.removeLayer(singlePinCircleLayerRef.current)
      singlePinCircleLayerRef.current = null
    }

    // Add Draggable Numbered Markers for each tapped pin
    pins.forEach((pin, index) => {
      const pinNumber = index + 1
      const iconColor = mapTheme === 'dark' ? '#38bdf8' : '#e11d48'
      const marker = L.marker([pin.lat, pin.lng], {
        icon: createNumberedPinIcon(pinNumber, iconColor),
        draggable: true,
      }).addTo(map)

      marker.bindPopup(`
        <div style="font-family: sans-serif; font-size: 12px; padding: 2px;">
          <strong style="color: #0f172a;">${pin.label} (Pin #${pinNumber})</strong><br/>
          <span style="font-family: monospace; color: #475569; font-size: 11px;">
            ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}
          </span><br/>
          <small style="color: #64748b;">Drag to reposition perimeter corner</small>
        </div>
      `)

      // Marker Drag Handler: Recalculate Area when pin is moved
      marker.on('dragend', (e) => {
        const latlng = e.target.getLatLng()
        setPins((prevPins) => {
          const updated = prevPins.map((p) =>
            p.id === pin.id
              ? {
                  ...p,
                  lat: Math.round(latlng.lat * 100000) / 100000,
                  lng: Math.round(latlng.lng * 100000) / 100000,
                }
              : p
          )
          recalculatePinnedArea(updated, singlePinRadiusRef.current)
          return updated
        })
      })

      pinMarkersRef.current.set(pin.id, marker)
    })

    // If 3+ pins: Draw Enclosed Polygonal Area
    if (pins.length >= 3) {
      const latLngs = pins.map((p) => [p.lat, p.lng] as [number, number])
      const polygon = L.polygon(latLngs, {
        color: mapTheme === 'dark' ? '#38bdf8' : '#e11d48',
        fillColor: mapTheme === 'dark' ? '#0284c7' : '#f43f5e',
        fillOpacity: mapTheme === 'dark' ? 0.35 : 0.25,
        weight: 3,
      }).addTo(map)
      pinnedPolygonLayerRef.current = polygon
    } else if (pins.length === 2) {
      // 2 pins: Draw Distance Line
      const latLngs = pins.map((p) => [p.lat, p.lng] as [number, number])
      const polyline = L.polyline(latLngs, {
        color: mapTheme === 'dark' ? '#fbbf24' : '#d97706',
        weight: 3.5,
        dashArray: '6, 6',
      }).addTo(map)
      pinnedPolylineLayerRef.current = polyline
    } else if (pins.length === 1) {
      // 1 pin: Draw Circular Containment / Quarantine Radius
      const p = pins[0]
      const circle = L.circle([p.lat, p.lng], {
        radius: singlePinRadiusMeters,
        color: mapTheme === 'dark' ? '#a855f7' : '#9333ea',
        fillColor: mapTheme === 'dark' ? '#a855f7' : '#9333ea',
        fillOpacity: 0.25,
        weight: 2,
      }).addTo(map)
      singlePinCircleLayerRef.current = circle
    }
  }, [pins, mapTheme, singlePinRadiusMeters])

  // 4. Sync population density
  useEffect(() => {
    if (areaStats.sqKilometers > 0 && populationInput > 0) {
      setDensityPerKm2(Math.round((populationInput / areaStats.sqKilometers) * 100) / 100)
    }
  }, [populationInput, areaStats.sqKilometers])

  // Drop Pin at Center
  const handleDropPinAtCenter = () => {
    const map = mapInstanceRef.current
    if (!map) return
    const center = map.getCenter()
    const newPinNumber = pins.length + 1
    const newPin: PinnedLocation = {
      id: `pin-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      number: newPinNumber,
      lat: Math.round(center.lat * 100000) / 100000,
      lng: Math.round(center.lng * 100000) / 100000,
      label: `Pin #${newPinNumber} (Center)`,
    }
    const updated = [...pins, newPin]
    setPins(updated)
    recalculatePinnedArea(updated, singlePinRadiusMeters)
  }

  // Remove Individual Pin
  const handleRemovePin = (id: string) => {
    const updated = pins.filter((p) => p.id !== id).map((p, idx) => ({ ...p, number: idx + 1 }))
    setPins(updated)
    recalculatePinnedArea(updated, singlePinRadiusMeters)
  }

  // Clear all pins so user can start tapping fresh
  const handleClearAllPins = () => {
    setPins([])
    recalculatePinnedArea([], singlePinRadiusMeters)
  }

  // Fit view to pins
  const handleFitToPins = () => {
    const map = mapInstanceRef.current
    if (!map || pins.length === 0) return
    if (pins.length === 1) {
      map.setView([pins[0].lat, pins[0].lng], 14)
    } else {
      const bounds = L.latLngBounds(pins.map((p) => [p.lat, p.lng]))
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 })
    }
  }

  // Navigate map to a searched location without forcing pre-made pins
  const searchPlaceNominatim = async (query: string, zoomLevel = 14) => {
    if (!query.trim()) return
    setIsSearching(true)
    setSearchError(null)

    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        query.trim()
      )}&format=json&addressdetails=1&limit=1`

      const res = await fetch(url, {
        headers: {
          'Accept-Language': 'en',
          'User-Agent': 'SentinelEpidemiologyApp/1.0',
        },
      })

      if (!res.ok) throw new Error(`API returned status ${res.status}`)
      const results = await res.json()
      if (!results || results.length === 0) {
        throw new Error(`No geographic location found for "${query}".`)
      }

      const place = results[0]
      const lat = parseFloat(place.lat)
      const lon = parseFloat(place.lon)
      setSelectedPlaceName(place.name || query)
      setPlaceAddress(place.display_name)
      setMapCenter([lat, lon])

      const map = mapInstanceRef.current
      if (map) {
        map.setView([lat, lon], zoomLevel)
      }
    } catch (err: any) {
      console.error('Search error:', err)
      setSearchError(err?.message || 'Failed to navigate to location.')
    } finally {
      setIsSearching(false)
    }
  }

  // Quick preset jump
  const handlePresetSelect = (preset: typeof PRESET_PLACES[0]) => {
    setSearchQuery(preset.query)
    setSelectedPlaceName(preset.name)
    setPlaceAddress(preset.query)
    setMapCenter(preset.coords)
    const map = mapInstanceRef.current
    if (map) {
      map.setView(preset.coords, 14)
    }
  }

  // Reverse Geocode a Pin
  const handleReverseGeocodePin = async (pin: PinnedLocation) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${pin.lat}&lon=${pin.lng}&format=json`,
        { headers: { 'User-Agent': 'SentinelEpidemiologyApp/1.0' } }
      )
      if (res.ok) {
        const data = await res.json()
        const resolvedName = data.name || data.display_name?.split(',')[0] || `Pin #${pin.number}`
        setPins((prev) =>
          prev.map((p) => (p.id === pin.id ? { ...p, label: resolvedName, address: data.display_name } : p))
        )
      }
    } catch (e) {
      console.warn('Reverse geocode error:', e)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-sentinel-200 shadow-sm overflow-hidden flex flex-col space-y-0 w-full">
      {/* Header & Mode Bar - Fully Responsive */}
      <div className="p-4 sm:p-5 border-b border-sentinel-800 bg-sentinel-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-signal-500/20 text-signal-400 border border-signal-500/30 flex items-center justify-center font-bold shrink-0">
              <MousePointerClick size={18} />
            </div>
            <h3 className="font-display font-bold text-base sm:text-lg text-white">
              Tap-to-Measure Location Area Engine
            </h3>
            <span className="text-[10px] bg-emerald-900/80 border border-emerald-500/40 text-emerald-300 px-2 py-0.5 rounded font-mono font-medium">
              Free OpenStreetMap API
            </span>
          </div>
          <p className="text-xs sm:text-sm text-sentinel-300">
            Tap directly on the locations you want to measure. Tap 3 or more corners to calculate the exact geodesic enclosed area ($m^2$, $km^2$, ha).
          </p>
        </div>

        {/* Theme Switching Controls */}
        <div className="flex flex-wrap items-center gap-1.5 bg-sentinel-800 p-1.5 rounded-xl border border-sentinel-700 shadow-inner self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setMapTheme('street')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
              mapTheme === 'street'
                ? 'bg-white text-sentinel-900 font-bold shadow-xs'
                : 'text-sentinel-300 hover:text-white hover:bg-sentinel-700/60'
            }`}
          >
            <Sun size={13} className={mapTheme === 'street' ? 'text-amber-600' : ''} />
            <span>Street</span>
          </button>

          <button
            type="button"
            onClick={() => setMapTheme('satellite')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
              mapTheme === 'satellite'
                ? 'bg-white text-sentinel-900 font-bold shadow-xs'
                : 'text-sentinel-300 hover:text-white hover:bg-sentinel-700/60'
            }`}
          >
            <Globe size={13} className={mapTheme === 'satellite' ? 'text-emerald-600' : ''} />
            <span>Satellite</span>
          </button>

          <button
            type="button"
            onClick={() => setMapTheme('dark')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
              mapTheme === 'dark'
                ? 'bg-signal-500 text-white font-bold shadow-xs'
                : 'text-sentinel-300 hover:text-white hover:bg-sentinel-700/60'
            }`}
          >
            <Moon size={13} className={mapTheme === 'dark' ? 'text-white' : ''} />
            <span>Dark</span>
          </button>
        </div>
      </div>

      {/* Control Strip: Navigate to any City/Campus & Pin Controls */}
      <div className="p-3 sm:p-4 bg-sentinel-50 border-b border-sentinel-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search / Navigate to location */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            searchPlaceNominatim(searchQuery)
          }}
          className="flex-1 flex items-center gap-2"
        >
          <div className="relative flex-1 min-w-[200px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Jump to city, district, school, or campus (e.g., Luwingu, UNZA, Kasama)..."
              className="field-input text-xs pl-8.5 w-full bg-white text-ink border-sentinel-300 shadow-xs"
            />
            <Search size={15} className="absolute left-2.5 top-2.5 text-sentinel-400" />
          </div>
          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className="btn-primary text-xs !py-2 px-3.5 shrink-0 flex items-center gap-1.5"
          >
            {isSearching ? <span>Navigating...</span> : <>
              <Navigation size={13} />
              <span className="hidden sm:inline">Go to Place</span>
            </>}
          </button>
        </form>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDropPinAtCenter}
            className="btn-secondary text-xs !py-2 px-3 flex items-center gap-1.5 hover:bg-sentinel-100"
            title="Drop a location pin at the center of the current screen"
          >
            <Plus size={14} className="text-signal-600" />
            <span>Add Pin at Center</span>
          </button>

          {pins.length > 0 && (
            <button
              type="button"
              onClick={handleFitToPins}
              className="btn-secondary text-xs !py-2 px-2.5 hover:bg-sentinel-100"
              title="Fit map view to all tapped locations"
            >
              <Maximize2 size={13} />
              <span className="hidden sm:inline ml-1">Fit</span>
            </button>
          )}

          {pins.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllPins}
              className="btn-secondary text-xs !py-2 px-2.5 text-rose-700 hover:bg-rose-50 border-rose-200"
              title="Clear all tapped pins to start a fresh measurement"
            >
              <Trash2 size={13} />
              <span className="ml-1">Clear ({pins.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Place Presets Bar */}
      <div className="px-3 sm:px-4 py-2 bg-white border-b border-sentinel-100 flex items-center gap-2 overflow-x-auto text-xs">
        <span className="font-mono text-sentinel-500 text-[11px] shrink-0">Jump to:</span>
        {PRESET_PLACES.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handlePresetSelect(p)}
            className="px-2.5 py-1 rounded-md bg-sentinel-100 hover:bg-sentinel-200 text-sentinel-700 whitespace-nowrap transition-colors text-[11px] shrink-0"
          >
            {p.name}
          </button>
        ))}
      </div>

      {searchError && (
        <div className="p-3 mx-4 mt-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <Info size={15} className="shrink-0" />
          <span>{searchError}</span>
        </div>
      )}

      {/* Main Grid: Responsive Map + Area Measurement Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
        {/* Map Container */}
        <div className="lg:col-span-7 xl:col-span-8 h-[380px] sm:h-[440px] md:h-[500px] lg:h-[560px] relative z-0 cursor-crosshair">
          <div
            ref={mapContainerRef}
            className="w-full h-full"
            style={{ height: '100%', width: '100%', minHeight: '380px' }}
          />

          {/* Interactive Tap Helper Banner */}
          <div className="absolute top-3 left-3 z-[1000] max-w-[90%] sm:max-w-md bg-sentinel-900/95 text-white text-xs px-3.5 py-2.5 rounded-xl backdrop-blur-xs border border-white/20 shadow-xl flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-signal-400 shrink-0 animate-ping"></span>
            <div className="text-[11px] sm:text-xs">
              {pins.length === 0 && (
                <span>
                  <strong>Tap anywhere on the map</strong> to place your 1st boundary pin.
                </span>
              )}
              {pins.length === 1 && (
                <span>
                  <strong>1 Pin placed.</strong> Tap the 2nd boundary corner on the map.
                </span>
              )}
              {pins.length === 2 && (
                <span>
                  <strong>2 Pins placed.</strong> Tap a 3rd corner to enclose and measure the surface area ($m^2$).
                </span>
              )}
              {pins.length >= 3 && (
                <span>
                  <strong>{pins.length} Pins Enclosed.</strong> Tap more corners to refine, or drag any pin to adjust.
                </span>
              )}
            </div>
          </div>

          {/* Floating Theme Quick Selector on Map bottom */}
          <div className="absolute bottom-4 left-4 z-[1000] bg-white/90 dark:bg-sentinel-900/90 backdrop-blur-xs p-1 rounded-lg border border-sentinel-200 shadow-md flex items-center gap-1 text-[11px]">
            <button
              type="button"
              onClick={() => setMapTheme('street')}
              className={`px-2 py-1 rounded transition-colors ${
                mapTheme === 'street'
                  ? 'bg-sentinel-900 text-white font-bold'
                  : 'text-sentinel-700 hover:bg-sentinel-100'
              }`}
            >
              Street
            </button>
            <button
              type="button"
              onClick={() => setMapTheme('satellite')}
              className={`px-2 py-1 rounded transition-colors ${
                mapTheme === 'satellite'
                  ? 'bg-sentinel-900 text-white font-bold'
                  : 'text-sentinel-700 hover:bg-sentinel-100'
              }`}
            >
              Satellite
            </button>
            <button
              type="button"
              onClick={() => setMapTheme('dark')}
              className={`px-2 py-1 rounded transition-colors ${
                mapTheme === 'dark'
                  ? 'bg-signal-500 text-white font-bold'
                  : 'text-sentinel-700 hover:bg-sentinel-100'
              }`}
            >
              Dark
            </button>
          </div>
        </div>

        {/* Sidebar: Calculated Metrics & Tapped Location Pins List */}
        <div className="lg:col-span-5 xl:col-span-4 p-4 sm:p-5 bg-white border-t lg:border-t-0 lg:border-l border-sentinel-200 flex flex-col justify-between space-y-4 max-h-auto lg:max-h-[560px] overflow-y-auto">
          <div className="space-y-4">
            {/* Header & Area Result Banner */}
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sentinel-500 font-semibold">
                  Geodesic Calculation
                </span>
                <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
                  pins.length >= 3 
                    ? 'text-emerald-800 bg-emerald-50 border-emerald-300'
                    : pins.length > 0
                    ? 'text-amber-800 bg-amber-50 border-amber-300'
                    : 'text-sentinel-500 bg-sentinel-100 border-sentinel-200'
                }`}>
                  {pins.length === 0 ? 'Ready for Taps' : `${pins.length} Tapped Point${pins.length === 1 ? '' : 's'}`}
                </span>
              </div>
              <h4 className="font-display font-bold text-lg text-ink mt-0.5">
                {pins.length >= 3 ? 'Enclosed Area Measurement' : pins.length === 2 ? 'Linear Distance Segment' : pins.length === 1 ? 'Circular Containment Zone' : 'Tap Map to Measure Area'}
              </h4>
            </div>

            {/* Calculated Area Grid (4-card metric display) */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 bg-signal-50 rounded-xl border border-signal-200">
                <span className="text-[10px] font-mono uppercase tracking-wider text-signal-700 block">
                  Surface Area ($km^2$)
                </span>
                <span className="text-xl font-display font-bold text-signal-900 block mt-0.5 truncate">
                  {areaStats.sqKilometers > 0 ? areaStats.sqKilometers.toLocaleString() : '0.00'}
                </span>
                <span className="text-[10px] text-signal-700">Square Kilometers</span>
              </div>

              <div className="p-3 bg-sentinel-50 rounded-xl border border-sentinel-200">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sentinel-600 block">
                  Hectares ($ha$)
                </span>
                <span className="text-xl font-display font-bold text-ink block mt-0.5 truncate">
                  {areaStats.hectares > 0 ? areaStats.hectares.toLocaleString() : '0.00'}
                </span>
                <span className="text-[10px] text-sentinel-500">1 ha = 10,000 m²</span>
              </div>

              <div className="p-3 bg-sentinel-50 rounded-xl border border-sentinel-200">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sentinel-600 block">
                  Square Meters ($m^2$)
                </span>
                <span className="text-sm font-mono font-bold text-ink block mt-1 truncate">
                  {areaStats.sqMeters > 0 ? areaStats.sqMeters.toLocaleString() : '0'}
                </span>
                <span className="text-[10px] text-sentinel-500">Spherical Excess Formula</span>
              </div>

              <div className="p-3 bg-sentinel-50 rounded-xl border border-sentinel-200">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sentinel-600 block">
                  Perimeter / Border
                </span>
                <span className="text-base font-display font-bold text-ink block mt-0.5 truncate">
                  {areaStats.perimeterKm > 0 ? `${areaStats.perimeterKm.toLocaleString()} km` : '0 km'}
                </span>
                <span className="text-[10px] text-sentinel-500">
                  {areaStats.perimeterMeters > 0 ? `${areaStats.perimeterMeters.toLocaleString()} m` : '0 m'}
                </span>
              </div>
            </div>

            {/* Single Pin Containment Radius Selector */}
            {pins.length === 1 && (
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 space-y-2 text-xs">
                <div className="flex justify-between font-medium text-purple-900">
                  <span>Containment Radius:</span>
                  <span className="font-mono font-bold">{(singlePinRadiusMeters / 1000).toFixed(2)} km ({singlePinRadiusMeters} m)</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="5000"
                  step="50"
                  value={singlePinRadiusMeters}
                  onChange={(e) => {
                    const r = parseInt(e.target.value)
                    setSinglePinRadiusMeters(r)
                    recalculatePinnedArea(pins, r)
                  }}
                  className="w-full accent-purple-700"
                />
                <p className="text-[10px] text-purple-700">
                  Calculates circular quarantine / transmission zone around Pin #1: A = π · r²
                </p>
              </div>
            )}

            {/* Tapped Locations Pins List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-sentinel-100 pb-1.5">
                <span className="text-xs font-mono font-bold text-sentinel-800 uppercase tracking-wider">
                  Tapped Points ({pins.length})
                </span>
                {pins.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const coordsText = pins
                        .map((p) => `${p.label} (Pin #${p.number}): ${p.lat}, ${p.lng}`)
                        .join('\n')
                      navigator.clipboard.writeText(coordsText)
                      setCopiedCoords(true)
                      setTimeout(() => setCopiedCoords(false), 2000)
                    }}
                    className="text-[11px] text-signal-700 hover:text-signal-800 flex items-center gap-1 font-mono"
                  >
                    {copiedCoords ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedCoords ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>

              {pins.length === 0 ? (
                <div className="p-4 rounded-xl bg-sentinel-50 text-center text-xs text-sentinel-600 border border-dashed border-sentinel-300 space-y-1">
                  <p className="font-semibold text-sentinel-800">No pins on map yet</p>
                  <p className="text-[11px] text-sentinel-500">
                    Click or tap any boundary points directly on the map to measure the exact land area.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                  {pins.map((pin) => (
                    <div
                      key={pin.id}
                      className="p-2 rounded-lg bg-sentinel-50 border border-sentinel-200 text-xs flex items-center justify-between gap-2 hover:border-signal-300 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="w-5 h-5 rounded-full bg-signal-500 text-white font-bold text-[10px] flex items-center justify-center shrink-0 font-mono">
                          {pin.number}
                        </span>
                        <div className="min-w-0 flex-1">
                          <input
                            type="text"
                            value={pin.label}
                            onChange={(e) => {
                              const newLabel = e.target.value
                              setPins((prev) =>
                                prev.map((p) => (p.id === pin.id ? { ...p, label: newLabel } : p))
                              )
                            }}
                            className="text-xs font-semibold text-ink bg-transparent border-none p-0 focus:ring-0 w-full truncate"
                          />
                          <span className="font-mono text-[10px] text-sentinel-500 block truncate">
                            {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleReverseGeocodePin(pin)}
                          className="p-1 rounded hover:bg-sentinel-200 text-sentinel-600"
                          title="Identify place / address"
                        >
                          <Tag size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePin(pin.id)}
                          className="p-1 rounded hover:bg-rose-100 text-rose-600"
                          title="Remove this pin"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SEIRD Population Density Sync */}
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                  <Users size={14} className="text-amber-700" />
                  <span>SEIRD Outbreak Density</span>
                </span>
                <span className="text-xs font-mono font-bold text-amber-800">
                  {densityPerKm2 > 0 ? `${densityPerKm2} / km²` : '—'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-[11px] text-amber-800 shrink-0">Population (N):</label>
                <input
                  type="number"
                  min="1"
                  value={populationInput}
                  onChange={(e) => setPopulationInput(Math.max(1, parseInt(e.target.value) || 1))}
                  className="field-input text-xs !py-1 px-2 w-full bg-white border-amber-300 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Apply to Simulation Button */}
          {onAreaCalculated && (
            <button
              type="button"
              disabled={pins.length === 0}
              onClick={() => {
                const centerLat = pins.length > 0 ? pins.reduce((acc, p) => acc + p.lat, 0) / pins.length : mapCenter[0]
                const centerLon = pins.length > 0 ? pins.reduce((acc, p) => acc + p.lng, 0) / pins.length : mapCenter[1]
                onAreaCalculated({
                  placeName: pins.length >= 3 ? `Tapped Custom Area (${pins.length} Points)` : selectedPlaceName,
                  areaKm2: areaStats.sqKilometers,
                  areaM2: areaStats.sqMeters,
                  hectares: areaStats.hectares,
                  populationDensity: densityPerKm2,
                  lat: centerLat,
                  lon: centerLon,
                  pinsCount: pins.length,
                })
              }}
              className={`btn-primary text-xs !py-2.5 w-full justify-center flex items-center gap-2 shadow-xs ${
                pins.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <CheckCircle size={14} />
              <span>Apply Tapped Area to SEIRD Simulation</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
