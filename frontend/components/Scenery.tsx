/**
 * The paper-cut shrine-by-the-lake backdrop: low sun or moon, the peak, a shrine
 * between sakura, a torii in the mirror lake, bamboo, a stone lantern, the fox's
 * mossy rock, a dock and a sakura canopy — plus falling petals by day and
 * fireflies by night. Purely decorative.
 *
 * Performance: everything that stays still is a pre-drawn image per time of day
 * (public/scene/*.svg), so its paper-edge filters are rasterised once rather than
 * on every animation frame; switching theme crossfades the images. The moving
 * pieces (stars, clouds, cranes, bamboo, lanterns, water glints) are each on their
 * own small GPU layer (SceneMotion), so moving them repaints nothing. Both are built
 * by scripts/gen-scene.js. Fox.tsx draws the fox in the same 1600×900 coordinates.
 */
import SceneMotion from './SceneMotion'

const THEMES = ['day', 'dusk', 'night'] as const
const PETALS = [6, 14, 23, 31, 40, 48, 57, 66, 74, 83, 91]
const FLIES = [[12, 70], [22, 60], [30, 78], [44, 64], [52, 58], [60, 74], [36, 52], [8, 58], [48, 82]]

export default function Scenery() {
  return (
    <div aria-hidden="true" className="pc-scene pointer-events-none absolute inset-0 z-0 overflow-hidden max-sm:fixed">
      {THEMES.map(t => (
        // eslint-disable-next-line @next/next/no-img-element -- static vector art; next/image adds nothing here
        <img
          key={t} src={`/scene/${t}.svg`} alt="" decoding="async" draggable={false}
          data-scene={t} className="pc-scene-img absolute inset-0 h-full w-full select-none object-cover object-bottom"
        />
      ))}
      <SceneMotion />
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
