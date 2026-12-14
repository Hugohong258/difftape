import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build, transform } from 'esbuild'
import { parsePatch, createScene, renderSVG } from '../src/index.js'
import { examples } from '../src/examples.js'

const text = async (path) => (await readFile(path, 'utf8')).replace(/\r\n/g, '\n')
const data = async (type, path) =>
  `data:${type};base64,${(await readFile(path)).toString('base64')}`
const geist = 'node_modules/@fontsource-variable/geist'
const mono = 'node_modules/@fontsource/jetbrains-mono'
const bundle = await build({
  entryPoints: ['studio/app.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2022',
  charset: 'utf8',
  platform: 'browser',
  format: 'iife',
  legalComments: 'inline',
})
const css = await transform(
  (await text('studio/style.css')) + '\n' + (await text('studio/overlays.css')),
  {
    loader: 'css',
    minify: true,
  },
)
const licenses = await Promise.all([
  text('LICENSE'),
  text('node_modules/gifenc/LICENSE.md'),
  text(geist + '/LICENSE'),
  text(mono + '/LICENSE'),
])
const fields = {
  icon: await data('image/svg+xml', 'studio/mark.svg'),
  geist: await data('font/woff2', geist + '/files/geist-latin-wght-normal.woff2'),
  mono: await data('font/woff2', mono + '/files/jetbrains-mono-latin-400-normal.woff2'),
  script: bundle.outputFiles[0].text,
  licenses: licenses.join('\n\n'),
}
const fill = (value) =>
  value.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in fields)) throw new Error('Missing template field ' + key)
    return fields[key]
  })
fields.style = fill(css.code)
const html = fill(await text('studio/index.html'))
await mkdir('docs', { recursive: true })
await mkdir('assets', { recursive: true })
await writeFile('docs/index.html', html)
const scene = createScene(parsePatch(examples.parallel)[0])
await writeFile('assets/example.svg', renderSVG(scene) + '\n')
await writeFile('assets/after.svg', renderSVG(scene, { progress: 0.65 }) + '\n')
console.log(
  `Built docs/index.html (${Math.round(Buffer.byteLength(html) / 1024)} KiB) and README examples.`,
)
