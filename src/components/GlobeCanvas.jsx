import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react'
import { GlobeEngine } from '../GlobeEngine.js'

export const GlobeCanvas = forwardRef(function GlobeCanvas({ handState }, ref) {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)

  useImperativeHandle(ref, () => ({
    rebuildSphere: () => engineRef.current?.rebuildSphere(),
    resetRotation: () => {
      const e = engineRef.current
      if (e) { e.rotX = 0; e.rotY = 0; e.velX = 0; e.velY = 0; e._resetting = false }
    },
  }))

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = new GlobeEngine(canvas)
    engineRef.current = engine
    const onResize = () => engine.resize(canvas.clientWidth, canvas.clientHeight)
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener('resize', onResize); engine.dispose() }
  }, [])

  useEffect(() => {
    if (engineRef.current && handState) engineRef.current.updateHand(handState)
  }, [handState])

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', cursor: 'grab' }}
    />
  )
})
