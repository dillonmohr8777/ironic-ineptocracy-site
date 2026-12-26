import * as T from 'three'
export function groundShade() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d'),
    r = ctx.createRadialGradient(64, 64, 4, 64, 64, 63)
  r.addColorStop(0, '#19120dd4')
  r.addColorStop(0.48, '#24151869')
  r.addColorStop(1, '#160d0d00')
  ctx.fillStyle = r
  ctx.fillRect(0, 0, 128, 128)
  const plane = new T.Mesh(
    new T.PlaneGeometry(1.1, 0.76),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
      opacity: 0.79,
    }),
  )
  plane.rotation.x = -Math.PI / 2
  return plane
}
