import { useRef, useState } from 'react'

export function HandOverlay({ videoRef, isReady, error, handDetected }) {
  const [showCamera, setShowCamera] = useState(false)

  return (
    <>
      {/* Hidden video element for MediaPipe */}
      <video
        ref={videoRef}
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          opacity: 0,
          pointerEvents: 'none',
        }}
        playsInline
        muted
      />

      {/* Hand status pill */}
      <div
        style={{
          position: 'absolute',
          bottom: 56,
          right: 24,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'rgba(255,255,255,0.9)',
          border: '1px solid #e0e0e0',
          borderRadius: 20,
          padding: '6px 14px',
          fontFamily: 'var(--font-body)',
          fontSize: 10,
          letterSpacing: '0.12em',
          color: handDetected ? '#1a1a1a' : '#aaa',
          textTransform: 'uppercase',
          backdropFilter: 'blur(8px)',
          transition: 'all 0.3s ease',
          userSelect: 'none',
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: error
              ? '#ccc'
              : handDetected
              ? '#1a1a1a'
              : isReady
              ? '#bbb'
              : '#ddd',
            flexShrink: 0,
            transition: 'background 0.3s',
          }}
        />
        {error
          ? 'Mouse drag enabled'
          : handDetected
          ? 'Hand detected'
          : isReady
          ? 'Show your hand'
          : 'Loading hand tracking…'}
      </div>
    </>
  )
}
