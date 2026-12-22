import { counts, parsePatch, toPatch } from './patch.js'
import { themes, artwork } from './themes.js'
import { cells, shorten, tokenize, matchTokens, checkText, escapeXml } from './tokens.js'
import { normalizeOptions, metadata } from './project.js'
import { styleSheet, animate } from './motion.js'

const FONT = 22
const STEP = 34
const CELL = FONT * 0.6
const BAR = 60
const LIMITS = { lines: 36, columns: 160 }
const round = (n) => Math.round(n * 100) / 100

function text(x, y, value, color, attrs = '') {
  return `<text x="${round(x)}" y="${round(y)}" fill="${color}"${attrs}>${escapeXml(value)}</text>`
}

function rect(x, y, w, h, color, radius = 0, opacity = 1) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${color}" opacity="${opacity}"/>`
}

function prepare(hunk) {
  const { added, removed } = counts(hunk)
  const before = hunk.rows.length - added
  const after = hunk.rows.length - removed
  const length = Math.max(before, after)
  if (length > LIMITS.lines)
    throw new Error('Over 36 lines in one frame. Select a smaller edit or reduce git diff context.')
  let width = 0
  let tokenCount = 0
  const rows = hunk.rows.map((row) => {
    if (row.length > 1024) throw new Error('Line too long. Use a shorter example.')
    const result = tokenize(row.slice(1), hunk.name)
    tokenCount += result.tokens.length
    if (tokenCount > 1600) throw new Error('Too many tokens for a clip. Select a smaller edit.')
    width = Math.max(width, result.width)
    if (width > LIMITS.columns)
      throw new Error('Over 160 columns. Wrap long lines before rendering.')
    return { kind: row[0], tokens: result.tokens }
  })
  return { before, after, length, width, rows, added, removed }
}

function backdrop(layout, options, colors, label) {
  const { pad, w, h, width } = layout
  const shadow =
    options.background !== 'clear' && pad > 0
      ? `<defs><filter id="dt-shadow" x="-50%" y="-75%" width="200%" height="250%" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#110c26" flood-opacity=".32"/></filter></defs><rect x="${pad}" y="${pad}" width="${w}" height="${h}" rx="18" fill="${colors.bg}" filter="url(#dt-shadow)"/>`
      : ''
  const dots = ['#ff6b65', '#ffc255', '#54d477']
    .map((c, i) => `<circle cx="${29 + i * 22}" cy="30" r="6.5" fill="${c}"/>`)
    .join('')
  return `${artwork(options.background)}${shadow}
<g transform="translate(${pad} ${pad})">
${rect(0, 0, w, h, colors.bg, 18)}
<path fill="${colors.header}" d="M0 18Q0 0 18 0H${w - 18}Q${w} 0 ${w} 18V${BAR}H0Z"/>
<path d="M0 ${BAR}H${w}" stroke="${colors.edge}"/>
<rect x=".65" y=".65" width="${w - 1.3}" height="${h - 1.3}" rx="17.35" fill="none" stroke="${colors.edge}" stroke-width="1.3"/>
${dots}${text(width / 2 - pad, 36, label, colors.title, ` font-size="18" text-anchor="middle" textLength="${round(cells(label) * 10.8)}" lengthAdjust="spacingAndGlyphs"`)}
</g>`
}

function badge(layout, isAfter, count, color) {
  const label = isAfter ? 'AFTER' : 'BEFORE'
  const prefix = isAfter ? '+' : '−'
  const x = layout.pad + layout.w - 132
  const y = layout.pad + 14
  const value = count ? `${label} ${prefix}${count}` : label
  return (
    rect(x, y, 112, 32, color, 9, 0.115) +
    text(x + 56, y + 21, value, color, ' text-anchor="middle" font-weight="bold" font-size="15"')
  )
}

function layers(hunk, info, layout, options, palette) {
  const { pad, w, x } = layout
  const { rows, before, after, added, removed } = info
  const decorations = []
  const lettering = []
  const oldTokens = []
  const newTokens = []
  const push = (markup, track, dx = 0, dy = 0) => decorations.push({ markup, track, dx, dy })
  push(badge(layout, false, removed, palette.remove), 'exit')
  push(badge(layout, true, added, palette.add), 'enter')
  const y = pad + BAR + 27 + 24
  const oldOffset = before === 0 ? 0 : Math.floor(Math.max(0, info.length - before - 2) / 2)
  const newOffset = after === 0 ? 0 : Math.floor(Math.max(0, info.length - after - 2) / 2)
  let a = 0
  let b = 0
  let block = 0

  function gather(tokens, row, list) {
    tokens.forEach((token, i) =>
      list.push({
        ...token,
        block,
        row,
        left: tokens[i - 1]?.text,
        right: tokens[i + 1]?.text,
      }),
    )
  }
  function number(line, row) {
    if (!options.numbers) return ''
    return text(
      x - 30,
      y + row * STEP - 1,
      line,
      palette.muted,
      ' font-size="18" text-anchor="end"',
    )
  }
  function highlight(row, plus) {
    if (!options.highlight) return ''
    const color = plus ? palette.add : palette.remove
    const top = y + row * STEP - 24
    return (
      rect(pad + 1, top, w - 2, STEP, color, 0, 0.115) +
      rect(pad + 1, top, 4, STEP, color) +
      text(x - 15, top + 24, plus ? '+' : '−', color, ' font-size="18" text-anchor="middle"')
    )
  }

  for (const { kind, tokens } of rows) {
    const oldRow = a + oldOffset
    const newRow = b + newOffset
    if (kind === ' ') {
      const delta = (oldRow - newRow) * STEP
      if (options.numbers) {
        if (hunk.oldStart + a === hunk.newStart + b) {
          push(number(hunk.newStart + b, newRow), delta ? 'move' : undefined, 0, delta)
        } else {
          push(number(hunk.oldStart + a, oldRow), 'exit')
          push(number(hunk.newStart + b, newRow), 'enter')
        }
      }
      const markup = tokens.map((token) => word(token, newRow)).join('')
      if (markup) lettering.push({ markup, track: delta ? 'move' : undefined, dy: delta })
      block++
      a++
      b++
    } else if (kind === '-') {
      const decor = highlight(oldRow, false) + number(hunk.oldStart + a, oldRow)
      if (decor) push(decor, 'exit')
      gather(tokens, oldRow, oldTokens)
      a++
    } else {
      const decor = highlight(newRow, true) + number(hunk.newStart + b, newRow)
      if (decor) push(decor, 'enter')
      gather(tokens, newRow, newTokens)
      b++
    }
  }

  function word(token, row) {
    const attr = ` textLength="${round(token.length * CELL)}" lengthAdjust="spacingAndGlyphs"`
    return text(x + token.col * CELL, y + row * STEP, token.text, palette[token.role], attr)
  }

  for (const [src, dest] of matchTokens(oldTokens, newTokens)) {
    if (src && dest) {
      const dx = (src.col - dest.col) * CELL
      const dy = (src.row - dest.row) * STEP
      lettering.push({ markup: word(dest, dest.row), track: dx || dy ? 'move' : undefined, dx, dy })
    } else if (dest) {
      lettering.push({ markup: word(dest, dest.row), track: 'enter', dy: 9 })
    } else {
      lettering.push({ markup: word(src, src.row), track: 'exit', dy: -9 })
    }
  }
  return decorations.concat(lettering)
}

/** Validate once, then reuse this scene for playback, SVG, PNG and GIF. */
export function createScene(input, settings = {}) {
  const options = normalizeOptions(settings)
  if (!input || !Array.isArray(input.rows) || input.rows.length > LIMITS.lines * 2) {
    throw new Error('Select a hunk of at most 36 lines per frame.')
  }
  if (input.rows.some((row) => typeof row !== 'string' || !/^[ +\-][^\r\n]*$/.test(row)))
    throw new Error('Invalid patch row.')
  const patch = toPatch(input)
  checkText(patch)
  const [hunk] = parsePatch(patch)
  const info = prepare(hunk)
  const pad = options.padding
  const palette = themes[options.theme]
  const digits = String(
    Math.max(hunk.oldStart + info.before - 1, hunk.newStart + info.after - 1),
  ).length
  const left = options.numbers ? 72 + 11 * Math.max(0, digits - 2) : options.highlight ? 44 : 32
  const w = Math.max(678, Math.ceil(left + info.width * CELL + 35))
  const h = BAR + 54 + Math.max(3, info.length) * STEP
  const layout = { w, h, x: pad + left, pad, width: w + 2 * pad, height: h + 2 * pad }
  const label = shorten(hunk.name, Math.floor((w - 300) / 10.8))
  return {
    width: layout.width,
    height: layout.height,
    options,
    hunk,
    label,
    base: backdrop(layout, options, palette, label),
    nodes: layers(hunk, info, layout, options, palette),
  }
}

/** Both versions remain readable in a loop even when the editing data is omitted. */
export function renderSVG(scene, { progress, player = false, editable = true } = {}) {
  const { width, height, hunk, options, base, nodes } = scene
  if (typeof editable !== 'boolean') throw new Error('Expected a boolean for editable.')
  const still = progress !== undefined
  if (still && (!Number.isFinite(progress) || progress < 0 || progress > 1))
    throw new Error('Progress must be between 0 and 1.')
  const { added, removed } = counts(hunk)
  // A share copy must not expose a longer path in <title> than in the header.
  const title = `${editable ? hunk.name : scene.label} · ${removed} removed, ${added} added`
  const meta = editable && !still && !player ? metadata(hunk, options) : ''
  const css = still ? '' : `<style>${styleSheet(options.duration, player)}</style>`
  const body = nodes.map((node) => animate(node, still ? progress * 100 : undefined)).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, Liberation Mono, monospace" font-size="${FONT}" font-variant-ligatures="none" xml:space="preserve">
<title>${escapeXml(title)}</title>${meta}${css}
${base}
${body}
</svg>`
}
