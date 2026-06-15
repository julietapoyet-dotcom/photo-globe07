import { useState, useCallback } from 'react'
import { CONFIG } from '../photos.js'

// Keys that need engine.rebuildSphere() after change
const REBUILD_KEYS = new Set(['numRings', 'photosPerRing', 'ringTilt', 'radius', 'cardBaseSize'])

const SLIDERS = [
  { key: 'numRings',         label: 'Rings',              min: 1,     max: 8,    step: 1,     decimals: 0 },
  { key: 'photosPerRing',    label: 'Photos per Ring',    min: 3,     max: 14,   step: 1,     decimals: 0 },
  { key: 'radius',           label: 'Sphere Radius',      min: 1.5,   max: 6.0,  step: 0.1,   decimals: 1 },
  { key: 'ringTilt',         label: 'Ring Tilt',          min: 0,     max: 25,   step: 1,     decimals: 0 },
  { key: 'handSensitivity',  label: 'Rotation Sensitivity', min: 0.5, max: 8.0,  step: 0.1,   decimals: 1 },
  { key: 'inertiaDecay',     label: 'Inertia',            min: 0.70,  max: 0.99, step: 0.01,  decimals: 2 },
  { key: 'handSmoothing',    label: 'Hand Smoothing',     min: 0.0,   max: 0.95, step: 0.05,  decimals: 2 },
  { key: 'minOpacity',       label: 'Back Opacity',       min: 0.0,   max: 0.55, step: 0.01,  decimals: 2 },
  { key: 'cardBaseSize',     label: 'Photo Size',         min: 0.20,  max: 1.20, step: 0.02,  decimals: 2 },
  { key: 'resetEase',        label: 'Return Speed',       min: 0.005, max: 0.12, step: 0.005, decimals: 3 },
]

const INITIAL = SLIDERS.map(({ key }) => ({ key, val: CONFIG[key] }))

export function ControlPanel({ onRebuild, onReset }) {
  const [open,   setOpen]   = useState(true)   // open by default to match reference
  const [values, setValues] = useState(() => {
    const v = {}
    SLIDERS.forEach(s => { v[s.key] = CONFIG[s.key] })
    return v
  })

  const handleChange = useCallback((key, raw) => {
    const val = parseFloat(raw)
    CONFIG[key] = val
    setValues(prev => ({ ...prev, [key]: val }))
    if (REBUILD_KEYS.has(key)) onRebuild()
  }, [onRebuild])

  const resetDefaults = useCallback(() => {
    const next = {}
    INITIAL.forEach(({ key, val }) => {
      CONFIG[key] = val
      next[key] = val
    })
    setValues(next)
    onRebuild()   // one rebuild at the end
    onReset?.()
  }, [onRebuild, onReset])

  const font    = '"Instrument Sans", sans-serif'
  const bg      = 'rgba(10,10,18,0.93)'
  const bdr     = '1px solid rgba(255,255,255,0.08)'
  const dim     = 'rgba(255,255,255,0.40)'
  const bright  = 'rgba(255,255,255,0.80)'
  const track   = 'rgba(255,255,255,0.13)'
  const fill    = 'rgba(255,255,255,0.52)'

  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, bottom: 0,
      width: open ? 228 : 0,
      zIndex: 20, fontFamily: font, userSelect: 'none',
      transition: 'width 0.25s ease',
      overflow: 'hidden',
    }}>
      {/* Side panel */}
      <div style={{
        width: 228, height: '100%',
        background: bg,
        borderRight: bdr,
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 16px 14px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          flexShrink: 0,
        }}>
          <span style={{ fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: bright, fontWeight: 500 }}>
            Controls
          </span>
          <button
            onClick={() => setOpen(false)}
            style={{
              background: 'none', border: 'none', color: dim, cursor: 'pointer',
              fontSize: 16, lineHeight: 1, padding: '0 2px',
              fontFamily: font,
            }}
          >×</button>
        </div>

        {/* Sliders */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 16px 16px' }}>
          {SLIDERS.map(({ key, label, min, max, step, decimals }) => {
            const val = values[key]
            const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100))
            return (
              <div key={key} style={{ marginBottom: 16 }}>
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
                  marginBottom: 7,
                }}>
                  <span style={{ fontSize: 10.5, color: dim, letterSpacing: '0.01em' }}>{label}</span>
                  <span style={{ fontSize: 11, color: bright, fontVariantNumeric: 'tabular-nums', minWidth: 36, textAlign: 'right' }}>
                    {val.toFixed(decimals)}
                  </span>
                </div>
                {/* Custom slider track */}
                <div style={{ position: 'relative', height: 3, background: track, borderRadius: 2 }}>
                  <div style={{
                    position: 'absolute', left: 0, top: 0, height: '100%',
                    width: `${pct}%`, background: fill, borderRadius: 2, pointerEvents: 'none',
                  }} />
                  {/* Thumb dot */}
                  <div style={{
                    position: 'absolute', top: '50%', left: `${pct}%`,
                    width: 10, height: 10, background: '#fff',
                    borderRadius: '50%', transform: 'translate(-50%, -50%)',
                    pointerEvents: 'none', boxShadow: '0 0 4px rgba(0,0,0,0.4)',
                  }} />
                  <input
                    type="range" min={min} max={max} step={step} value={val}
                    onChange={e => handleChange(key, e.target.value)}
                    style={{
                      position: 'absolute', inset: '-8px 0',
                      width: '100%', height: 'calc(100% + 16px)',
                      opacity: 0, cursor: 'pointer', margin: 0,
                    }}
                  />
                </div>
              </div>
            )
          })}

          {/* Reset View button */}
          <button
            onClick={resetDefaults}
            style={{
              marginTop: 8, width: '100%',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.10)',
              color: dim, fontFamily: font, fontSize: 10,
              letterSpacing: '0.05em', padding: '9px 0',
              borderRadius: 6, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              transition: 'background 0.18s, color 0.18s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.11)'; e.currentTarget.style.color = bright }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = dim }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M10.5 6A4.5 4.5 0 1 1 6 1.5" strokeLinecap="round"/>
              <polyline points="6,1.5 8.5,1.5 8.5,4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Reset View
          </button>
        </div>
      </div>

      {/* Open tab — visible when panel is closed */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          style={{
            position: 'absolute', top: 18, left: 0,
            background: bg, border: bdr, borderLeft: 'none',
            color: dim, fontFamily: font, fontSize: 9,
            letterSpacing: '0.16em', textTransform: 'uppercase',
            padding: '7px 12px 7px 10px',
            borderRadius: '0 4px 4px 0', cursor: 'pointer',
          }}
        >
          ⊞ Controls
        </button>
      )}
    </div>
  )
}
