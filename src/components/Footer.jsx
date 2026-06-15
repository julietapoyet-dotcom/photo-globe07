const NAV_ITEMS = [
  { label: 'Hands Free?', arrow: false },
  { label: 'Contact', arrow: false },
  { label: 'Photography', arrow: true },
  { label: 'Shop', arrow: true },
  { label: 'Instagram', arrow: true },
]

export function Footer() {
  return (
    <footer
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        padding: '0 0 18px',
        zIndex: 10,
        pointerEvents: 'none',
      }}
    >
      {/* Nav */}
      <nav
        style={{
          display: 'flex',
          gap: 2,
          alignItems: 'center',
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        {NAV_ITEMS.map((item, i) => (
          <button
            key={item.label}
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 9.5,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#1a1a1a',
              background: 'transparent',
              border: '1px solid #c8c8c8',
              borderRadius: 2,
              padding: '5px 11px',
              cursor: 'pointer',
              pointerEvents: 'all',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              transition: 'border-color 0.2s, background 0.2s',
              whiteSpace: 'nowrap',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = '#1a1a1a'
              e.currentTarget.style.background = '#f7f7f7'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = '#c8c8c8'
              e.currentTarget.style.background = 'transparent'
            }}
          >
            {item.label}
            {item.arrow && (
              <span style={{ fontSize: 9, opacity: 0.6 }}>↓</span>
            )}
          </button>
        ))}
      </nav>

      {/* Copyright */}
      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 8,
          letterSpacing: '0.1em',
          color: '#aaa',
          textTransform: 'uppercase',
        }}
      >
        © {new Date().getFullYear()} Creative Studio Ltd · All rights reserved
      </p>
    </footer>
  )
}
