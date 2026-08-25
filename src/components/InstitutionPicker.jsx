import React, { useState, useRef, useEffect } from 'react'
import { School, Search, MapPin } from 'lucide-react'
import { searchInstitutions } from '../lib/institutions.js'

/** Click-to-fill list of institutions. Selecting one calls onSelect({ name, areaM2 })
 *  so the caller can fill both the location name and campus area fields at once. */
export default function InstitutionPicker({ onSelect }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  const results = searchInstitutions(query).slice(0, 40)

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handlePick(inst) {
    onSelect({ name: inst.name, areaM2: inst.areaM2 })
    setQuery(inst.name)
    setOpen(false)
  }

  return (
    <div className="relative" ref={wrapRef}>
      <label className="field-label flex items-center gap-1.5">
        <School size={12} />
        <span>Institution lookup</span>
      </label>
      <div className="relative">
        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sentinel-400" />
        <input
          className="field-input !pl-8 text-xs"
          placeholder="Search school, district, or province…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
        />
      </div>

      {open && (
        <div className="absolute z-20 mt-1 w-full max-h-64 overflow-y-auto field-card bg-white shadow-lg divide-y divide-sentinel-100">
          {results.length === 0 ? (
            <p className="p-3 text-xs text-sentinel-500">No matching institution — enter details manually below.</p>
          ) : (
            results.map((inst) => (
              <button
                type="button"
                key={inst.name}
                onClick={() => handlePick(inst)}
                className="w-full text-left px-3 py-2 hover:bg-sentinel-50 transition-colors flex items-center justify-between gap-2"
              >
                <span className="min-w-0">
                  <span className="block text-xs font-medium text-ink truncate">{inst.name}</span>
                  <span className="flex items-center gap-1 text-[10px] font-mono text-sentinel-500">
                    <MapPin size={9} />
                    <span>{inst.province}</span>
                  </span>
                </span>
                <span className="shrink-0 text-[10px] font-mono text-sentinel-600 bg-sentinel-100 px-1.5 py-0.5 rounded">
                  {inst.areaM2.toLocaleString()} m²
                </span>
              </button>
            ))
          )}
        </div>
      )}
      <p className="text-xs text-sentinel-500 mt-1">
        Click an institution to auto-fill location & campus area below, or type your own.
      </p>
    </div>
  )
}
