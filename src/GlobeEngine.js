import * as THREE from 'three'
import { makePlaceholderPhotos, ASPECT_RATIOS, CONFIG, buildRings } from './photos.js'

// ─────────────────────────────────────────────────────────────────────────────
// GlobeEngine
// All cards live directly on this.globe (no sub-groups).
// Ring structure is pure math — latitude + azimuth on a sphere.
// Each card gets a tiny random Z-spin for the "floating polaroid" feel.
// ─────────────────────────────────────────────────────────────────────────────

const DEG  = Math.PI / 180
const TAU  = Math.PI * 2

export class GlobeEngine {
  constructor(canvas) {
    this.canvas = canvas
    this.width  = canvas.clientWidth
    this.height = canvas.clientHeight

    // Rotation — both axes fully unbounded (real globe feel)
    this.rotX = 0
    this.rotY = 0
    this.velX = 0
    this.velY = 0

    this._handDetected  = false
    this._prevHandPos   = null

    this._mouseDragging = false
    this._mouseLastX    = 0
    this._mouseLastY    = 0

    this._resetting = false
    this._animId    = null

    // Each entry: { mesh, localPos }
    // localPos = position in globe-local space (for depth calculation)
    this._cards = []

    // Reusable Three.js objects (avoid GC churn in hot loop)
    this._worldPos  = new THREE.Vector3()
    this._camPos    = new THREE.Vector3()
    this._camLocal  = new THREE.Vector3()
    this._globeInvQ = new THREE.Quaternion()

    this._init()
    this.rebuildSphere()
    this._bindMouse()
    this._animate()
  }

  // ─── Scene ───────────────────────────────────────────────────────────────

  _init() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false })
    this.renderer.setSize(this.width, this.height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setClearColor(CONFIG.bgColor, 1)

    this.scene  = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(42, this.width / this.height, 0.1, 100)
    this.camera.position.set(0, 0, CONFIG.cameraZ)

    // Single globe group — direct parent of all cards
    this.globe = new THREE.Group()
    this.scene.add(this.globe)
    this.scene.add(new THREE.AmbientLight(0xffffff, 1))
  }

  // ─── Sphere / ring build ──────────────────────────────────────────────────

  rebuildSphere() {
    // Dispose all existing cards
    for (const { mesh: c } of this._cards) {
      this.globe.remove(c)
      c.geometry.dispose()
      c.material.dispose()
      if (c.material.map) c.material.map.dispose()
    }
    this._cards = []
    this.renderer.setClearColor(CONFIG.bgColor, 1)

    buildRings()

    const rings = CONFIG.rings
    if (!rings?.length) return

    const R       = CONFIG.radius
    const base    = CONFIG.cardBaseSize

    // Total cards = rings × photosPerRing
    const totalCards = rings.reduce((s, r) => s + r.photoCount, 0)
    const photos     = makePlaceholderPhotos(totalCards)

    let cardIndex = 0

    rings.forEach((ring, ringIdx) => {
      const latRad     = ring.latitude * DEG
      const cosLat     = Math.cos(latRad)
      const sinLat     = Math.sin(latRad)
      const n          = ring.photoCount
      const phaseRad   = ring.phaseOffset * DEG

      for (let j = 0; j < n; j++) {
        const photo   = photos[cardIndex % photos.length]
        const azimuth = phaseRad + (j / n) * TAU

        // ── Spherical coordinates → Cartesian ──
        // x = R·cos(lat)·cos(az)  (right)
        // y = R·sin(lat)          (up)
        // z = R·cos(lat)·sin(az)  (toward camera)
        const px = R * cosLat * Math.cos(azimuth)
        const py = R * sinLat
        const pz = R * cosLat * Math.sin(azimuth)

        // ── Card geometry ──
        const [aw, ah] = ASPECT_RATIOS[photo.aspectIndex]
        const longest  = Math.max(aw, ah)
        const cardW    = base * (aw / longest)
        const cardH    = base * (ah / longest)

        const geo = new THREE.PlaneGeometry(cardW, cardH)
        const mat = new THREE.MeshBasicMaterial({
          color: 0x1e1e28,
          transparent: true,
          opacity: 1,
          side: THREE.DoubleSide,   // always rendered regardless of facing direction
          depthWrite: false,
        })
        const card = new THREE.Mesh(geo, mat)
        card.position.set(px, py, pz)

        // Store local position for depth dot-product
        card.userData.localPos = new THREE.Vector3(px, py, pz)

        this.globe.add(card)
        this._cards.push({ mesh: card, localPos: card.userData.localPos })

        // Async texture load
        const idx = cardIndex
        new THREE.TextureLoader().load(
          photo.src,
          (tex) => {
            tex.colorSpace  = THREE.SRGBColorSpace
            mat.map         = tex
            mat.color.set(0xffffff)
            mat.needsUpdate = true
          },
          undefined,
          () => {}
        )

        cardIndex++
      }
    })
  }

  // ─── Mouse / touch fallback ───────────────────────────────────────────────

  _bindMouse() {
    const el = this.canvas

    const onDown = (e) => {
      this._mouseDragging = true
      this._mouseLastX    = e.clientX ?? e.touches?.[0]?.clientX
      this._mouseLastY    = e.clientY ?? e.touches?.[0]?.clientY
      this._resetting     = false
      this.velX = 0; this.velY = 0
    }
    const onMove = (e) => {
      if (!this._mouseDragging) return
      const cx = e.clientX ?? e.touches?.[0]?.clientX
      const cy = e.clientY ?? e.touches?.[0]?.clientY
      const dx = (cx - this._mouseLastX) * CONFIG.mouseSensitivity
      const dy = (cy - this._mouseLastY) * CONFIG.mouseSensitivity
      const mv = CONFIG.maxVelocity
      this.velY = Math.max(-mv, Math.min(mv, this.velY + dx))
      this.velX = Math.max(-mv, Math.min(mv, this.velX + dy))
      this._mouseLastX = cx
      this._mouseLastY = cy
    }
    const onUp = () => { this._mouseDragging = false }

    el.addEventListener('mousedown',  onDown)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup',   onUp)
    el.addEventListener('touchstart', onDown, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('touchend',  onUp)
    this._mouseCleanup = () => {
      el.removeEventListener('mousedown',  onDown)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup',   onUp)
      el.removeEventListener('touchstart', onDown)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend',  onUp)
    }
  }

  // ─── Hand input ──────────────────────────────────────────────────────────
  // hs.dx / hs.dy are already-smoothed frame-over-frame deltas from the hook.
  // This makes rotation truly delta-based from any starting hand position.

  updateHand(hs) {
    const was = this._handDetected
    this._handDetected = hs.detected

    if (hs.detected) {
      if (!was) {
        // Hand just appeared — cancel reset, preserve any existing inertia
        this._resetting = false
      }

      // dx/dy are pre-smoothed normalised deltas (already zeroed when no movement)
      const sens = CONFIG.handSensitivity * 0.04
      const mv   = CONFIG.maxVelocity

      this.velY += hs.dx * sens
      this.velX -= hs.dy * sens

      this.velX = Math.max(-mv, Math.min(mv, this.velX))
      this.velY = Math.max(-mv, Math.min(mv, this.velY))
    } else {
      if (was) {
        this._resetting = true
      }
    }
  }

  // ─── Animate ─────────────────────────────────────────────────────────────

  _animate() {
    this._animId = requestAnimationFrame(() => this._animate())

    // ── Rotation physics ──
    if (this._resetting && !this._mouseDragging) {
      const TAU2 = Math.PI * 2
      let nx = ((this.rotX % TAU2) + TAU2) % TAU2; if (nx > Math.PI) nx -= TAU2
      let ny = ((this.rotY % TAU2) + TAU2) % TAU2; if (ny > Math.PI) ny -= TAU2
      const e = CONFIG.resetEase
      this.rotX += (0 - nx) * e
      this.rotY += (0 - ny) * e
      this.velX = 0; this.velY = 0
      if (Math.abs(nx) < CONFIG.resetThreshold && Math.abs(ny) < CONFIG.resetThreshold) {
        this.rotX = 0; this.rotY = 0; this._resetting = false
      }
    } else {
      this.velX *= CONFIG.inertiaDecay
      this.velY *= CONFIG.inertiaDecay
      this.rotX += this.velX    // unbounded X
      this.rotY += this.velY    // unbounded Y
    }

    this.globe.rotation.x = this.rotX
    this.globe.rotation.y = this.rotY

    // Camera stays fixed — no zoom
    // this.camera.position.z is set once in _init and never changed

    // ── Per-card depth cue + pure billboard ──
    // Compute camera direction in globe-local space once per frame
    this.camera.getWorldPosition(this._camPos)
    this._globeInvQ.copy(this.globe.quaternion).invert()
    this._camLocal.copy(this._camPos).applyQuaternion(this._globeInvQ).normalize()

    const camQ = this.camera.quaternion

    for (const { mesh: card, localPos } of this._cards) {
      // Pure billboard — copies camera quaternion exactly, no added rotation.
      // This keeps every card a perfectly flat rectangle facing the viewer.
      card.quaternion.copy(camQ)

      // Depth: dot of normalised local position with local camera direction
      // -1 = fully behind sphere, +1 = fully in front
      const dot = localPos.clone().normalize().dot(this._camLocal)
      const t   = (dot + 1) * 0.5   // remap to 0–1

      card.scale.setScalar(THREE.MathUtils.lerp(CONFIG.minScale, CONFIG.maxScale, t))
      card.material.opacity = THREE.MathUtils.lerp(CONFIG.minOpacity, CONFIG.maxOpacity, t)
      // Never hide cards — back cards dim/shrink but stay visible
      card.visible = true
    }

    this.renderer.render(this.scene, this.camera)
  }

  // ─── Utils ───────────────────────────────────────────────────────────────

  resize(w, h) {
    this.width = w; this.height = h
    this.renderer.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  dispose() {
    cancelAnimationFrame(this._animId)
    this._mouseCleanup?.()
    for (const { mesh: c } of this._cards) {
      c.geometry.dispose()
      c.material.dispose()
      if (c.material.map) c.material.map.dispose()
    }
    this.renderer.dispose()
  }
}
