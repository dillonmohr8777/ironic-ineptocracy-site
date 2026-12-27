import { sculpt } from './sculpt.js'
import { hair } from './hair.js'
export function portrait(cut, head, wear) {
  const animate = sculpt(cut, head, wear)
  const style = hair(cut, head, wear)
  return (t, voice, look, cap) => {
    const phase = ((t % 7.94) + 7.94) % 7.94
    const blink = Math.max(0, 1 - Math.min(Math.abs(phase-.61), Math.abs(phase-4.95), Math.abs(phase-5.26))/.097)
    const open = voice * Math.min(1,Math.max(0,Math.sin(t*3.6)+.59)*2.1) * (0.53 + 0.27 * Math.sin(t * 18.1) + 0.186 * Math.cos(t * 28.4))
    animate(t, open, blink, voice, look, 0.37 + 0.28 * Math.sin(t * 0.94))
    style.setCap(cap)
  }
}
