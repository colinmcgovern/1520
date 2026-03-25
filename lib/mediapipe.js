// Module-level singleton — survives HMR when PoseDetection.jsx changes.
// Holistic WASM is initialized once. Camera is restarted with the new
// video element on each component mount (fast — no WASM reload needed).

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return }
    const s = document.createElement('script')
    s.src = src; s.onload = resolve; s.onerror = reject
    document.head.appendChild(s)
  })
}

const mp = {
  scriptsLoaded: false,
  holistic: null,
  camera: null,
  onResults: null,
}

export async function initMediaPipe(videoElement) {
  if (!mp.scriptsLoaded) {
    await Promise.all([
      loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/holistic/holistic.js'),
      loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js'),
      loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js'),
    ])
    mp.scriptsLoaded = true

    mp.holistic = new window.Holistic({
      locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${f}`,
    })
    mp.holistic.setOptions({
      modelComplexity: 1,
      smoothLandmarks: true,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    })
  }

  // Always point to whatever callback the current component has set
  mp.holistic.onResults(r => { if (mp.onResults) mp.onResults(r) })

  // Restart camera with the (possibly new) video element from remounted component
  if (mp.camera) mp.camera.stop()
  mp.camera = new window.Camera(videoElement, {
    onFrame: async () => { await mp.holistic.send({ image: videoElement }) },
    width: 1280,
    height: 720,
  })
  await mp.camera.start()
}

export function setOnResults(fn) {
  mp.onResults = fn
}

export function stopCamera() {
  if (mp.camera) { mp.camera.stop(); mp.camera = null }
}
