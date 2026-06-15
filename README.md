# 🌐 Photo Globe — Interactive Editorial Photo World

A minimal editorial photo globe controlled by hand tracking. 72 photo cards float on an invisible 3D sphere, rotating as one unified object in response to hand gestures.

---

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:3000 in Chrome or Edge.

---

## Hand Controls

| Gesture | Action |
|---|---|
| Move hand left/right | Rotate globe horizontally |
| Move hand up/down | Tilt globe vertically |
| Pinch (index + thumb) | Zoom in / zoom out |
| No hand | Slow idle rotation |
| Mouse drag | Fallback rotation |
| Scroll wheel | Zoom |

> Hand tracking requires camera permission. Works best in good lighting with your right hand visible.

---

## Replacing Photos

1. Drop your images into `public/assets/photos/`
2. Open `src/photos.js`
3. Comment out `PLACEHOLDER_PHOTOS` and uncomment `PHOTO_FILES`, listing your filenames:

```js
export const PHOTO_FILES = [
  'photo-01.jpg',
  'photo-02.jpg',
  // ...
]
```

4. In `GlobeEngine.js`, change the texture load line to:
```js
src: `/assets/photos/${photo.filename}`
```

---

## Structure

```
photo-globe/
├── public/
│   └── assets/
│       └── photos/        ← drop your images here
├── src/
│   ├── components/
│   │   ├── GlobeCanvas.jsx   ← Three.js canvas wrapper
│   │   ├── HandOverlay.jsx   ← Camera feed + status indicator
│   │   ├── Header.jsx        ← Top title
│   │   └── Footer.jsx        ← Bottom navigation
│   ├── App.jsx               ← Root component
│   ├── GlobeEngine.js        ← Three.js 3D engine
│   ├── useHandTracking.js    ← MediaPipe hook
│   ├── photos.js             ← Photo list + globe config
│   ├── index.css             ← Global styles
│   └── main.jsx              ← Entry point
├── index.html
├── vite.config.js
└── package.json
```

---

## Configuration

All globe physics live in `src/photos.js` → `GLOBE_CONFIG`:

```js
export const GLOBE_CONFIG = {
  radius: 2.8,              // sphere radius in 3D units
  minScale: 0.55,           // smallest card (back of sphere)
  maxScale: 1.0,            // largest card (front)
  minOpacity: 0.25,         // most transparent (back)
  idleRotationSpeed: 0.0008,// radians/frame, no hand
  inertiaDecay: 0.94,       // how fast inertia fades
  handSensitivity: 1.8,     // hand movement multiplier
}
```

---

## Tech Stack

- **React 18** + **Vite 5**
- **Three.js** — 3D rendering
- **MediaPipe Hands** — real-time hand landmark detection
- Fibonacci sphere distribution for even card placement
- Billboard rendering so cards always face the camera
- Depth-based scale + opacity for spatial depth feel
