'use client'

/**
 * The scene's moving pieces (stars, clouds, cranes, bamboo, lanterns, floaters,
 * water glints), each on its own small composited layer.
 *
 * Animating shapes *inside* an SVG makes the browser repaint them on the main
 * thread every frame. Instead each piece is drawn once into its own little <svg>
 * "sprite", placed over the scene image with the same cover/bottom-centred maths
 * (see .pc-sprite in globals.css), and the sprite itself is moved, rotated or
 * faded — work the GPU compositor does without repainting anything.
 *
 * Sprite boxes are measured once after mount with getBBox (≈1 ms), so the art can
 * be regenerated (scripts/gen-scene.js) without hand-kept coordinates.
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { SCENE_MOTION, SCENE_MOTION_DEFS } from './sceneMotionData'

/** room around each piece for its paper shadow and edge displacement (scene units) */
const PAD = 16
/** pieces that move across the scene rather than fade or swing (see .pc-unit) */
const TRAVELS = new Set(['drift', 'glide', 'bob'])
type Box = { x: number; y: number; w: number; h: number }

/** "animation-delay:-2s;animation-duration:6s" → { animationDelay: '-2s', animationDuration: '6s' } */
const timingStyle = (timing: string): CSSProperties =>
  Object.fromEntries(timing.split(';').filter(Boolean).map(d => {
    const [k, v] = d.split(':')
    return [k.trim().replace(/-(\w)/g, (_, c: string) => c.toUpperCase()), v.trim()]
  }))

export default function SceneMotion() {
  const [boxes, setBoxes] = useState<Box[] | null>(null)

  useEffect(() => {
    // measure every piece in scene coordinates in one throwaway, invisible SVG
    const NS = 'http://www.w3.org/2000/svg'
    const probe = document.createElementNS(NS, 'svg')
    probe.setAttribute('viewBox', '0 0 1600 900')
    probe.setAttribute('width', '1600'); probe.setAttribute('height', '900')
    probe.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;pointer-events:none'
    probe.innerHTML = SCENE_MOTION.map(p => `<g>${p.svg}</g>`).join('')
    document.body.appendChild(probe)
    const out = Array.from(probe.children as HTMLCollectionOf<SVGGElement>).map(g => {
      const b = g.getBBox()
      return { x: b.x - PAD, y: b.y - PAD, w: b.width + PAD * 2, h: b.height + PAD * 2 }
    })
    probe.remove()
    setBoxes(out)
  }, [])

  return (
    <>
      {/* shared filters / gradients / clip for the sprites */}
      <svg aria-hidden="true" width="0" height="0" className="absolute" dangerouslySetInnerHTML={{ __html: SCENE_MOTION_DEFS }} />
      {boxes && SCENE_MOTION.map((p, i) => {
        const b = boxes[i]
        const travels = TRAVELS.has(p.kind)
        return (
          <div
            key={i}
            className={`pc-sprite pc-k-${p.kind}${p.flip ? '-flip' : ''}${travels ? ' pc-unit' : ''}${p.when ? ` pc-when-${p.when}` : ''}`}
            style={{ '--x': b.x, '--y': b.y, '--w': b.w, '--h': b.h, '--pad': PAD, ...timingStyle(p.timing) } as CSSProperties}
          >
            <svg viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} className={travels ? 'block overflow-visible' : 'block h-full w-full overflow-visible'} dangerouslySetInnerHTML={{ __html: p.svg }} />
          </div>
        )
      })}
    </>
  )
}
