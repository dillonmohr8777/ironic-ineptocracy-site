import { surfaceKit } from './surfaces.js'
// All exterior artwork is drawn at startup. No font, texture or model requests.
import * as T from 'three'

export function stream(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function pigments() {
  const rand = stream(235454)
  const mats = {}
  const wind = { value: 0 }
  function paint(id, w, h, draw, opts = {}, unlit = false) {
    let map = null
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas')
      cv.width = w
      cv.height = h
      draw(cv.getContext('2d'), w, h)
      map = new T.CanvasTexture(cv)
      map.colorSpace = T.SRGBColorSpace
      map.wrapS = map.wrapT = T.RepeatWrapping
      map.anisotropy = 4
      map.name = id
    }
    const Mat = unlit ? T.MeshBasicMaterial : T.MeshLambertMaterial
    return (mats[id] = new Mat({ name: id, map, vertexColors: true, ...opts }))
  }
  function grain(c, w, h, strength) {
    const im = c.getImageData(0, 0, w, h),
      a = im.data
    for (let i = 0; i < a.length; i += 4) {
      const g = (rand() - 0.5) * strength
      a[i] += g
      a[i + 1] += g
      a[i + 2] += g
    }
    c.putImageData(im, 0, 0)
  }
  function masonry(id, nx, ny, base, hue, mortar, gap, running) {
    paint(id, 512, 512, (c, w, h) => {
      c.fillStyle = mortar
      c.fillRect(0, 0, w, h)
      const a = w / nx,
        b = h / ny
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const x = (i - (j % 2 && running ? 0.5 : 0)) * a,
            y = j * b
          const tone = base + (rand() - 0.5) * hue,
            t = rand() - 0.5
          for (const dx of x < 0 ? [x, w + x] : [x]) {
            c.fillStyle = 'rgb(' + tone + ',' + tone * (1 - 0.06 * t) + ',' + tone * (1 - 0.16 * t) + ')'
            c.fillRect(dx + 0.25 * gap, y + 0.4 * gap, a - gap, b - gap)
            c.fillStyle = 'rgba(0,0,0,.12)'
            c.fillRect(dx, y + b - gap, a - gap, gap * 0.7)
            c.fillStyle = 'rgba(255,254,240,.14)'
            c.fillRect(dx, y + 0.4 * gap, a - gap, gap * 0.7)
          }
        }
      grain(c, w, h, 30)
    })
  }
  masonry('slate', 12, 15, 189, 44, '#57534c', 2.0, true)
  paint(
    'shade',
    96,
    96,
    (c, w, h) => {
      const g = c.createRadialGradient(48, 48, 0, 48, 48, 47)
      g.addColorStop(0, 'rgba(16,11,6,.64)')
      g.addColorStop(0.55, 'rgba(22,10,7,.36)')
      g.addColorStop(1, 'rgba(32,17,7,0)')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    },
    { transparent: true, depthWrite: false },
    true,
  )
  paint(
    'sash',
    256,
    384,
    (c, w, h) => {
      const g = c.createLinearGradient(100, 0, 140, 384)
      ;['#bfd6dd', '#758d96', '#3c5059', '#334448', '#6b5d4c'].forEach((v, i) =>
        g.addColorStop(i * 0.25, v),
      )
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#141e2599'
      c.fillRect(0, 0, 20, h)
      c.fillRect(0, 0, w, 17)
      for (let i = 0; i < 130; i++) {
        c.fillStyle = ['#142a3122', '#2c3e3d3d', '#73858342'][i % 3]
        const x = rand() * w
        c.beginPath()
        c.arc(x, 130 + Math.sin(x * 0.016) * 90 + rand() * 160, rand() * 32 + 3, 0, Math.PI * 2)
        c.fill()
      }
      c.fillStyle = '#ede3bf55'
      c.fillRect(0, 0, 38, h)
      c.fillRect(w - 37, 0, 37, h)
      c.fillStyle = '#ecf5f31a'
      c.beginPath()
      c.moveTo(30, 0)
      c.lineTo(w, 0)
      c.lineTo(w, 120)
      c.lineTo(0, 240)
      c.closePath()
      c.fill()
      c.fillStyle = '#ddcfb5'
      for (let i = 1; i <= 2; i++) c.fillRect((w * i) / 3 - 2, 0, 4, h)
      for (let i = 1; i < 4; i++) c.fillRect(0, (h * i) / 4 - 2, w, 4)
      grain(c, w, h, 9)
    },
    {},
    true,
  )
  paint(
    'room',
    256,
    384,
    (c, w, h) => {
      const g = c.createLinearGradient(60, 0, 120, 384)
      ;['#4b2f21', '#f4b762', '#ffdc92', '#c6864e', '#4b2f22'].forEach((v, i) =>
        g.addColorStop(i * 0.25, v),
      )
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#271820'
      c.fillRect(126, 0, 4, 110)
      c.fillRect(0, 331, 256, 12)
      c.fillStyle = '#532e1e'
      c.beginPath()
      c.moveTo(112, 108)
      c.lineTo(144, 108)
      c.lineTo(166, 136)
      c.lineTo(90, 136)
      c.closePath()
      c.fill()
      c.fillStyle = '#fff0bb'
      c.fillRect(91, 135, 74, 7)
      for (let i = 0; i < 22; i++) {
        c.fillStyle = ['#2e2324', '#674231', '#734627'][i % 3]
        c.fillRect(rand() * w, rand() * 63 + 268, 10 + rand() * 8, 87)
      }
      c.fillStyle = '#291d17b3'
      c.fillRect(0, 0, 29, h)
      c.fillRect(w - 29, 0, 29, h)
      grain(c, w, h, 15)
    },
    {},
    true,
  )
  paint(
    'dial',
    512,
    512,
    (c) => {
      c.translate(256, 256)
      c.strokeStyle = '#e6bb6b'
      c.fillStyle = '#173136'
      c.beginPath()
      c.arc(0, 0, 254, 0, Math.PI * 2)
      c.fill()
      for (const r of [246, 220, 160]) {
        c.lineWidth = r === 246 ? 9 : 3
        c.beginPath()
        c.arc(0, 0, r, 0, Math.PI * 2)
        c.stroke()
      }
      c.font = '45px Georgia,serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#fff2c4'
      const digits = 'XII I II III IV V VI VII VIII IX X XI'.split(' ')
      for (let i = 0; i < 60; i++) {
        c.fillRect(-2, -239, 4, i % 5 === 0 ? 18 : 9)
        if (i % 5 === 0) c.fillText(digits[i / 5], 0, -188)
        c.rotate(Math.PI / 30)
      }
      for (const [a, l] of [
        [-2.72, 119],
        [2.8, 165],
      ]) {
        c.save()
        c.rotate(a)
        c.fillStyle = '#f4d692'
        c.beginPath()
        c.moveTo(-9, 30)
        c.lineTo(-6, -l + 30)
        c.lineTo(-15, -l + 30)
        c.lineTo(0, -l)
        c.lineTo(15, -l + 30)
        c.lineTo(6, -l + 30)
        c.lineTo(9, 30)
        c.closePath()
        c.fill()
        c.restore()
      }
      c.beginPath()
      c.arc(0, 0, 15, 0, Math.PI * 2)
      c.fill()
    },
    { alphaTest: 0.3 },
    true,
  )
  surfaceKit(mats, wind)
  return { mats, wind }
}
