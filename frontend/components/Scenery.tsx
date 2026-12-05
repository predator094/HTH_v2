/**
 * The paper-cut shrine-by-the-lake backdrop: low sun or moon, the peak, a shrine
 * between sakura on the far shore, a torii in the mirror lake, bamboo, a stone
 * lantern, the fox's mossy rock, a dock and a sakura canopy — plus falling
 * petals by day and fireflies by night. Purely decorative.
 *
 * The artwork is generated (components/sceneArt.ts, see scripts/gen-scene.js);
 * every colour is a --pc-* variable in globals.css, so the time of day switches
 * with CSS alone. The fox is drawn by Fox.tsx in the same 1600×900 coordinates.
 */
import { SCENE_SVG } from './sceneArt'

/** Shared by Scenery and Fox so the fox lands exactly on its rock. */
export const SCENE_VIEWBOX = '0 0 1600 900'
export const SCENE_FIT = 'xMidYMax slice'

const PETALS = [6, 14, 23, 31, 40, 48, 57, 66, 74, 83, 91]
const FLIES = [[12, 70], [22, 60], [30, 78], [44, 64], [52, 58], [60, 74], [36, 52], [8, 58], [48, 82]]

export default function Scenery() {
  return (
    <div aria-hidden="true" className="pc-scene pointer-events-none absolute inset-0 z-0 overflow-hidden max-sm:fixed">
      <svg
        viewBox={SCENE_VIEWBOX} preserveAspectRatio={SCENE_FIT}
        className="absolute inset-0 block h-full w-full"
        dangerouslySetInnerHTML={{ __html: SCENE_SVG }}
      />
      <div className="h2h-ambient pc-petals absolute inset-0">
        {PETALS.map((l, i) => (
          <i key={l} style={{ left: `${l}%`, animationDuration: `${14 + (i % 5) * 3}s`, animationDelay: `${-i * 2.3}s` }} />
        ))}
      </div>
      <div className="h2h-ambient pc-flies absolute inset-0">
        {FLIES.map(([l, t], i) => (
          <i key={i} style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${-i * 0.8}s`, animationDuration: `${5 + (i % 4)}s` }} />
        ))}
      </div>
    </div>
  )
}
