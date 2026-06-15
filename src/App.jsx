import { useRef } from 'react'
import { useHandTracking } from './useHandTracking.js'
import { GlobeCanvas }     from './components/GlobeCanvas.jsx'
import { StatusDot }       from './components/StatusDot.jsx'
import { ControlPanel }    from './components/ControlPanel.jsx'

// Bottom hint bar
function HintBar() {
  const hints = [
    { icon: '✋', text: 'Move hand to rotate' },
    { icon: '🖱️', text: 'Mouse drag to rotate' },
  ]
  const font = '"Instrument Sans", sans-serif'
  return (
    <div style={{
      position: 'absolute', bottom: 24, left: '50%', transform: 'translateX(-50%)',
      display: 'flex', alignItems: 'center', gap: 2,
      background: 'rgba(10,10,18,0.80)', border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 40, padding: '8px 18px',
      backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
      pointerEvents: 'none', zIndex: 10,
    }}>
      {hints.map((h, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 10px' }}>
          <span style={{ fontSize: 16, opacity: 0.75 }}>{h.icon}</span>
          <span style={{
            fontFamily: font, fontSize: 10, letterSpacing: '0.04em',
            color: 'rgba(255,255,255,0.50)', whiteSpace: 'nowrap',
          }}>{h.text}</span>
          {i < hints.length - 1 && (
            <div style={{ width: 1, height: 14, background: 'rgba(255,255,255,0.12)', marginLeft: 10 }} />
          )}
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const { handState, videoRef, isReady, error } = useHandTracking()
  const globeRef = useRef(null)

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', background: '#080810' }}>

      {/* Hidden MediaPipe video */}
      <video
        ref={videoRef}
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
        playsInline muted
      />

      {/* Three.js canvas */}
      <GlobeCanvas ref={globeRef} handState={handState} />

      {/* Side control panel */}
      <ControlPanel
        onRebuild={() => globeRef.current?.rebuildSphere()}
        onReset={()  => globeRef.current?.resetRotation()}
      />

      {/* Bottom gesture hints */}
      <HintBar />

      {/* Hand status dot — bottom right */}
      <StatusDot isReady={isReady} error={error} detected={handState?.detected} />

    </div>
  )
}
