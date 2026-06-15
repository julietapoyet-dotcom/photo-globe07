// Minimal hand status — bottom-right, styled for dark background
export function StatusDot({ isReady, error, detected }) {
  const label = error
    ? 'Mouse drag'
    : detected
    ? 'Hand active'
    : isReady
    ? 'Show hand'
    : 'Loading…'

  const dotColor = error
    ? '#444'
    : detected
    ? 'rgba(255,255,255,0.75)'
    : isReady
    ? 'rgba(255,255,255,0.25)'
    : 'rgba(255,255,255,0.1)'

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 20,
        right: 20,
        display: 'flex',
        alignItems: 'center',
        gap: 7,
        fontFamily: '"Instrument Sans", sans-serif',
        fontSize: 9,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color: 'rgba(255,255,255,0.3)',
        userSelect: 'none',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: 4,
          height: 4,
          borderRadius: '50%',
          background: dotColor,
          transition: 'background 0.4s',
          flexShrink: 0,
        }}
      />
      {label}
    </div>
  )
}
