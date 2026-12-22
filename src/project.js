import { parsePatch, toPatch, MAX_INPUT } from './patch.js'
import { themes, backgrounds } from './themes.js'
import { escapeXml, checkText } from './tokens.js'

export const defaults = Object.freeze({
  theme: 'night',
  background: 'sunset',
  duration: 5,
  padding: 64,
  numbers: true,
  highlight: true,
})

export function normalizeOptions(input = {}) {
  const result = {}
  for (const key of Object.keys(defaults)) result[key] = input[key] ?? defaults[key]
  if (typeof result.theme !== 'string' || !Object.hasOwn(themes, result.theme))
    throw new Error('Unknown code theme.')
  if (!backgrounds.includes(result.background)) throw new Error('Unknown background.')
  if (!Number.isInteger(result.padding) || result.padding < 0 || result.padding > 160)
    throw new Error('Padding must be 0–160 pixels.')
  if (!Number.isFinite(result.duration) || result.duration < 2 || result.duration > 15)
    throw new Error('Duration must be 2–15 seconds.')
  result.duration = Math.round(result.duration * 100) / 100
  if (typeof result.numbers !== 'boolean' || typeof result.highlight !== 'boolean')
    throw new Error('Expected booleans for numbers and highlight.')
  return result
}

const tag = '<metadata id="difftape-v1">'
const end = '</metadata>'

export function metadata(hunk, options) {
  const json = JSON.stringify({ patch: toPatch(hunk), options })
  return tag + escapeXml(json) + end
}

const maxLinkBytes = 5600
export const playground = 'https://hugohong258.github.io/difftape/'

// The fragment itself is the project. It must never be treated as a secret.
// Keep this format bounded and uncompressed so import has a hard size limit.
export function editLink({ hunk, options }) {
  const data = JSON.stringify({ patch: toPatch(hunk), options: normalizeOptions(options) })
  const bytes = new TextEncoder().encode(data)
  if (bytes.length > maxLinkBytes)
    throw new Error('This edit is too large for a link. Use an editable SVG to keep the project.')
  const str = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
  return playground + '#edit=' + str
}

export function fromFragment(hash) {
  const raw = hash.slice(6)
  if (
    !hash.startsWith('#edit=') ||
    raw.length > Math.ceil((maxLinkBytes * 4) / 3) ||
    !/^[\w-]+$/.test(raw)
  ) {
    throw new Error('Invalid DiffTape link.')
  }
  try {
    const chars = atob(raw.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(chars, (c) => c.charCodeAt(0))
    return parseProject(new TextDecoder('utf8', { fatal: true }).decode(bytes))
  } catch {
    throw new Error('Invalid DiffTape link.')
  }
}

// Treat dropped SVGs as text. Never mount, preview, or evaluate an imported DOM.
export function readProject(source) {
  if (typeof source !== 'string' || source.length > MAX_INPUT)
    throw new Error('Expected a DiffTape SVG under 2 MiB.')
  const start = source.indexOf(tag)
  const stop = source.indexOf(end, start + tag.length)
  if (start < 0 || stop < 0)
    throw new Error(
      'No editable project found. Open an editable DiffTape SVG. Share copies and stills cannot be reopened.',
    )
  const entities = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }
  const json = source
    .slice(start + tag.length, stop)
    .replace(/&(lt|gt|amp|quot|apos);/g, (_, k) => entities[k])
  return parseProject(json)
}

function parseProject(json) {
  let data
  try {
    data = JSON.parse(json)
  } catch {
    throw new Error('Invalid DiffTape project data.')
  }
  if (!data || typeof data.patch !== 'string' || typeof data.options !== 'object' || !data.options)
    throw new Error('Incomplete DiffTape project data.')
  const hunks = parsePatch(data.patch)
  if (hunks.length !== 1) throw new Error('A saved project must contain one hunk.')
  const patch = toPatch(hunks[0])
  checkText(patch)
  return { patch, options: normalizeOptions(data.options) }
}
