// Builds the paper-cut scenery from the approved diorama sample.
// Usage (from frontend/): node scripts/gen-scene.js
//
// The scene is split so the browser never re-rasterises the heavy paper-edge
// filters on every animation frame:
//   public/scene/{day,dusk,night}.svg  everything that stays still, with that time of
//                                      day's colours (--pc-* in app/globals.css) baked in;
//                                      drawn once as an image.
//   components/sceneMotionData.ts      the moving pieces (stars, clouds, cranes, bamboo
//                                      leaves, lanterns, floaters, water glints), each
//                                      wrapped in its original ancestors' transforms so it
//                                      lands exactly where it was. SceneMotion.tsx gives
//                                      each its own small composited layer and animates
//                                      that layer, so the GPU moves it without repainting.
// Edit the art in design/paper-diorama.html, the colours in globals.css, then rerun.
const fs = require('fs')
const path = require('path')
const root = path.join(__dirname, '..')

const html = fs.readFileSync(path.join(root, 'design/paper-diorama.html'), 'utf8')
let js = html.slice(html.indexOf('<script>') + 8, html.indexOf('const CARD ='))
js = js.replace('${fox(338,714,1.25)}', '')                     // the fox is its own React component
const markup = new Function(js + '; return scene()')()
  .replace(/var\(--(?!pc-)/g, 'var(--pc-')                       // namespace colour tokens
  .replace(/<!--[\s\S]*?-->/g, '').replace(/\n\s*/g, '')
  .replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')

// ── tiny XML tree (the markup is our own, well-formed, with no text nodes) ──
function parse(src) {
  const rootNode = { tag: '#root', attrs: '', kids: [] }, stack = [rootNode]
  for (const [, close, tag, attrs, selfClose] of src.matchAll(/<(\/?)([\w:-]+)([^>]*?)(\/?)>/g)) {
    if (close) { stack.pop(); continue }
    const node = { tag, attrs, kids: [], parent: stack[stack.length - 1] }
    node.parent.kids.push(node)
    if (!selfClose) stack.push(node)
  }
  return rootNode
}
const ser = n => n.kids.length ? `<${n.tag}${n.attrs}>${n.kids.map(ser).join('')}</${n.tag}>` : `<${n.tag}${n.attrs}/>`
const CLASS = / class="([\w-]+)"/
const STYLE = / style="([^"]*)"/

// Moving pieces go to their own layers. Lantern glows stay in the image: drawn on
// top they would wash over the lanterns they light.
const MOVES = ['twinkle', 'drift', 'glide', 'flicker', 'swayT', 'sway', 'bob']
const tree = parse(markup)
const motion = []
function walk(n, out) {
  for (const k of [...n.kids]) {
    const c = (k.attrs.match(CLASS) || [])[1]
    if (c && MOVES.includes(c) && !(c === 'flicker' && k.tag === 'circle')) {
      // the animation (and its timing) moves to the piece's layer; the piece keeps the rest
      const decls = ((k.attrs.match(STYLE) || [])[1] || '').split(';').map(d => d.trim()).filter(Boolean)
      const timing = decls.filter(d => d.startsWith('animation')).join(';')
      const rest = decls.filter(d => !d.startsWith('animation')).join(';')
      k.attrs = k.attrs.replace(CLASS, '').replace(STYLE, rest ? ` style="${rest}"` : '')
      // keep the ancestors' placement and look (transform, filter, clip, opacity), not their other children
      let svg = ser(k), flip = false
      for (let a = n; a.tag !== '#root'; a = a.parent) {
        svg = `<${a.tag}${a.attrs.replace(CLASS, '')}>${svg}</${a.tag}>`
        if (/scale\(1(\.0+)?,-1/.test(a.attrs)) flip = true       // the lake reflection: swings mirrored
      }
      out.push(flip ? { kind: c, timing, flip, svg } : { kind: c, timing, svg })
      n.kids.splice(n.kids.indexOf(k), 1)
    } else walk(k, out)
  }
}
// Moving layers sit above the still image, so what is painted in front of the
// left bamboo (the ground, the stone lantern and the fox's mossy rock) is lifted
// out too, as still layers in its original order, so it stays in front. Lifting
// stops at the dock: nothing from there on overlaps a moving piece, and every
// lifted layer costs GPU memory. The paper grain stays in the image.
let front = false
for (const k of [...tree.kids]) {
  if (k.tag === 'defs' || /filter="url\(#pc-grain\)"/.test(k.attrs)) continue
  if (front && ser(k).includes('var(--pc-wood)')) front = false   // the dock: stop lifting
  const found = [], holder = { tag: '#root', attrs: '', kids: [k] }
  walk(holder, found)                                   // also catches a top-level piece that itself moves
  if (!holder.kids.length) { tree.kids.splice(tree.kids.indexOf(k), 1); motion.push(...found); continue }
  if (front) {
    motion.push({ kind: 'still', timing: '', svg: ser(k) }, ...found)
    tree.kids.splice(tree.kids.indexOf(k), 1)
  } else {
    motion.push(...found)
    if (found.some(p => p.kind === 'sway') && !motion.some(p => p.kind === 'still')) front = true
  }
}
// Pieces only visible at some times of day are tagged so CSS can pause them otherwise.
for (const p of motion) {
  if (p.kind === 'still') continue
  if (/opacity:var\(--pc-night\)/.test(p.svg)) p.when = 'night'
  else if (/opacity:var\(--pc-lit\)/.test(p.svg)) p.when = 'lit'
}
// Twinkles (stars, water glints) are many tiny pieces: merge each set into three
// staggered groups, so the page runs 6 animations instead of 25 and still shimmers.
const GROUPS = 3
for (const when of [undefined, 'night']) {
  const set = motion.filter(p => p.kind === 'twinkle' && p.when === when)
  if (set.length <= GROUPS) continue
  const at = motion.indexOf(set[0])
  const merged = Array.from({ length: GROUPS }, (_, g) => ({
    kind: 'twinkle', timing: `animation-delay:${(-g * 1.2).toFixed(1)}s`,
    svg: set.filter((_, i) => i % GROUPS === g).map(p => p.svg).join(''),
    ...(when ? { when } : {}),
  }))
  for (const p of set) motion.splice(motion.indexOf(p), 1)
  motion.splice(Math.min(at, motion.length), 0, ...merged)
}
const defs = tree.kids.find(k => k.tag === 'defs')
const staticMarkup = tree.kids.map(ser).join('').replace(/ class="[\w-]+"/g, '')

// ── still image per time of day ──
const css = fs.readFileSync(path.join(root, 'app/globals.css'), 'utf8')
const outDir = path.join(root, 'public/scene')
fs.mkdirSync(outDir, { recursive: true })
for (const theme of ['day', 'dusk', 'night']) {
  const block = css.match(new RegExp(`\\[data-theme='${theme}'\\] \\{([\\s\\S]*?)\\n\\}`))[1]
  const tokens = block.match(/--pc-[\w]+:[^;]+;/g).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" preserveAspectRatio="xMidYMax slice"><style>svg{${tokens}}</style>${staticMarkup}</svg>`
  fs.writeFileSync(path.join(outDir, `${theme}.svg`), svg)
  console.log(`${theme}.svg`, svg.length, 'bytes')
}

// ── moving pieces (ids prefixed so they can't clash with the page) ──
const prefixIds = s => s.replace(/ id="([\w-]+)"/g, ' id="m-$1"').replace(/url\(#([\w-]+)\)/g, 'url(#m-$1)')
const pieces = motion.map(m => ({ ...m, svg: prefixIds(m.svg) }))
fs.writeFileSync(path.join(root, 'components/sceneMotionData.ts'),
  '// Generated by scripts/gen-scene.js from design/paper-diorama.html. Do not edit by hand.\n' +
  '// The scene\'s moving pieces in 1600×900 scene coordinates; colours are --pc-* variables.\n' +
  `export type MotionKind = ${[...MOVES, 'still'].map(k => `'${k}'`).join(' | ')}\n` +
  '/** when: only visible at night / while lanterns are lit (dusk, night); paused otherwise */\n' +
  'export interface MotionPiece { kind: MotionKind; timing: string; svg: string; flip?: boolean; when?: \'night\' | \'lit\' }\n' +
  `export const SCENE_MOTION_DEFS = ${JSON.stringify(prefixIds(ser(defs)))}\n` +
  `export const SCENE_MOTION: MotionPiece[] = ${JSON.stringify(pieces)}\n`)
const count = {}; pieces.forEach(p => { count[p.kind] = (count[p.kind] || 0) + 1 })
console.log('motion pieces', pieces.length, count)
