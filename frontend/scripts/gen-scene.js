// Builds components/sceneArt.ts from the approved paper-cut diorama sample.
// Usage (from frontend/): node scripts/gen-scene.js design/paper-diorama.html components/sceneArt.ts
const fs = require('fs')
const [,, src, out] = process.argv
const html = fs.readFileSync(src, 'utf8')
let js = html.slice(html.indexOf('<script>') + 8, html.indexOf('const CARD ='))
js = js.replace('${fox(338,714,1.25)}', '')                       // the fox is its own React component
const scene = new Function(js + '; return scene()')()
let svg = scene
  .replace(/var\(--(?!pc-)/g, 'var(--pc-')                         // namespace colour tokens
  .replace(/class="([\w-]+)"/g, 'class="pc-$1"')                    // namespace motion classes
  .replace(/ id="(?!pc-)([\w-]+)"/g, ' id="pc-$1"').replace(/url\(#(?!pc-)([\w-]+)\)/g, 'url(#pc-$1)') // namespace ids
  .replace(/<!--[\s\S]*?-->/g, '').replace(/\n\s*/g, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
fs.writeFileSync(out, `// Generated from the approved paper-cut diorama sample. Do not edit by hand.\n// 1600×900 scene drawn behind the app; colours come from --pc-* variables in globals.css.\nexport const SCENE_SVG = ${JSON.stringify(svg)}\n`)
console.log('bytes', svg.length, 'classes', [...new Set(svg.match(/class="[\w-]+"/g))].join(' '), 'ids', [...new Set(svg.match(/ id="[\w-]+"/g))].join(''))
