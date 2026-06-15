import { useEffect, useRef, useState, useCallback } from 'react'
import { CONFIG } from './photos.js'

// ─────────────────────────────────────────────────────────────────────────────
// useHandTracking
// Returns: { handState, videoRef, isReady, error }
// handState: {
//   detected: boolean,
//   dx: number,   // smoothed frame-over-frame delta X (mirrored, normalised)
//   dy: number,   // smoothed frame-over-frame delta Y (normalised)
// }
// Delta smoothing happens here, at MediaPipe callback rate (~30fps),
// completely independent of React render cycles.
// ─────────────────────────────────────────────────────────────────────────────

const WRIST       = 0
const INDEX_MCP   = 5   // index knuckle (base)
const PINKY_MCP   = 17  // pinky knuckle (base)
const INDEX_TIP   = 8
const MIDDLE_TIP  = 12
const RING_TIP    = 16
const PINKY_TIP   = 20
const THUMB_TIP   = 4

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

// Measure how "open" the hand is by comparing fingertip spread
// Returns 0 (fist) → 1 (fully open)
function measureOpenness(lm) {
  const wrist = lm[WRIST]
  // Average distance from wrist to each fingertip
  const tips = [INDEX_TIP, MIDDLE_TIP, RING_TIP, PINKY_TIP, THUMB_TIP]
  const avgDist = tips.reduce((sum, i) => sum + dist2D(wrist, lm[i]), 0) / tips.length
  // Also measure palm width as a normalizer
  const palmW = dist2D(lm[INDEX_MCP], lm[PINKY_MCP])
  // Ratio: big ratio = open hand, small = fist
  const ratio = palmW > 0.001 ? avgDist / palmW : 0
  // Calibrated: closed ~0.7, open ~1.5 → map to 0–1
  return Math.max(0, Math.min(1, (ratio - 0.65) / 0.85))
}

export function useHandTracking() {
  const videoRef    = useRef(null)
  const handsRef    = useRef(null)
  const cameraRef   = useRef(null)
  const [isReady, setIsReady]   = useState(false)
  const [error, setError]       = useState(null)

  // Internal refs for delta computation — live inside the MediaPipe callback,
  // never touched by React render cycles
  const prevPosRef  = useRef(null)   // { x, y } of last detected wrist position
  const smoothDXRef = useRef(0)      // exponentially smoothed delta X
  const smoothDYRef = useRef(0)      // exponentially smoothed delta Y

  const defaultState = {
    detected: false,
    dx: 0,
    dy: 0,
  }
  const [handState, setHandState] = useState(defaultState)

  const onResults = useCallback((results) => {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      // Hand lost — zero deltas, reset tracking state
      prevPosRef.current  = null
      smoothDXRef.current = 0
      smoothDYRef.current = 0
      setHandState(defaultState)
      return
    }

    const lm    = results.multiHandLandmarks[0]
    const wrist = lm[WRIST]

    // Mirror X so moving hand right = positive dx = globe rotates right
    const x = 1 - wrist.x
    const y = wrist.y

    let dx = 0
    let dy = 0

    if (prevPosRef.current) {
      const rawDX = x - prevPosRef.current.x
      const rawDY = y - prevPosRef.current.y

      // Low-pass exponential smoothing — reads CONFIG live so slider takes effect immediately
      const s = CONFIG.handSmoothing
      smoothDXRef.current = smoothDXRef.current * s + rawDX * (1 - s)
      smoothDYRef.current = smoothDYRef.current * s + rawDY * (1 - s)
      dx = smoothDXRef.current
      dy = smoothDYRef.current
    }

    prevPosRef.current = { x, y }

    setHandState({ detected: true, dx, dy })
  }, [])

  useEffect(() => {
    let cancelled = false

    async function init() {
      try {
        const { Hands }  = await import('@mediapipe/hands')
        const { Camera } = await import('@mediapipe/camera_utils')
        if (cancelled) return

        const hands = new Hands({
          locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`,
        })
        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 0,
          minDetectionConfidence: 0.72,
          minTrackingConfidence: 0.55,
        })
        hands.onResults(onResults)
        handsRef.current = hands

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' },
        })
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return }

        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
        }

        const camera = new Camera(videoRef.current, {
          onFrame: async () => {
            if (handsRef.current && videoRef.current) {
              await handsRef.current.send({ image: videoRef.current })
            }
          },
          width: 640,
          height: 480,
        })
        await camera.start()
        cameraRef.current = camera
        if (!cancelled) setIsReady(true)
      } catch (err) {
        if (!cancelled) {
          console.warn('Hand tracking unavailable:', err.message)
          setError(err.message)
        }
      }
    }

    init()

    return () => {
      cancelled = true
      try { cameraRef.current?.stop() } catch {}
      try { handsRef.current?.close() } catch {}
    }
  }, [onResults])

  return { handState, videoRef, isReady, error }
}
