// A compact lexical highlighter. No grammar downloads or source evaluation.
const keywords = new Set(
  'as async await break case catch class const continue def default defer do else elif enum export extends finally fn for from func function if impl import in interface let match mut new of package pub public private raise return self static struct switch throw try type use var while yield and or not is lambda with pass go range select where abstract protected final null true false None True False undefined void int str bool string number boolean char float auto sizeof include using namespace this super async await SELECT FROM WHERE GROUP BY ORDER LIMIT JOIN INNER OUTER LEFT RIGHT INSERT UPDATE INTO VALUES AS AND OR SET DISTINCT HAVING ON'.split(
    ' ',
  ),
)
const builtins = new Set(
  'Array Object Date String Math Promise Number Boolean JSON RegExp Map Set console window document print len list dict range zip enumerate range Vec Some Ok Err Result Option String Self Iterator Box std i32 u8 usize cout'.split(
    ' ',
  ),
)

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })
const wide =
  /[\u1100-\u115F\u2329\u232A\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE10-\uFE19\uFE30-\uFE6F\uFF01-\uFF60\uFFE0-\uFFE6\u{20000}-\u{3FFFD}\p{Emoji_Presentation}\uFE0F]/u

export function cells(text) {
  if (/^[\x20-\x7e]*$/.test(text)) return text.length
  let size = 0
  for (const { segment } of segmenter.segment(text)) size += wide.test(segment) ? 2 : 1
  return size
}

export function shorten(path, width) {
  if (cells(path) <= width) return path
  const parts = Array.from(segmenter.segment(path), ({ segment }) => segment)
  let size = 1
  let label = ''
  for (const part of parts.reverse()) {
    size += cells(part)
    if (size > width) break
    label = part + label
  }
  return '…' + label
}

export function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function checkText(text) {
  if (
    /[\x00-\x08\x0b\x0c\x0e-\x1f\u007f-\u009f\uFFFE\uFFFF\uD800-\uDFFF\u202A-\u202E\u2066-\u2069]/u.test(
      text,
    )
  ) {
    throw new Error('Remove control characters or directional overrides from this selection.')
  }
}

const lexer =
  /[^\S\t]+|\t|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\x60(?:\\.|[^\x60\\])*\x60|\/\/|\/\*|--|#|(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|[\p{L}_$][\p{L}\p{M}\d_$]*|===|!==|=>|->|::|\?\.|\?\?|&&|\|\||==|!=|<=|>=|\.\.\.|./gu

function color(word, tail) {
  if (/^["'\x60]/.test(word)) return 'string'
  if (/^\d/.test(word)) return 'number'
  if (keywords.has(word)) return 'keyword'
  if (builtins.has(word) || /^[A-Z]/.test(word)) return 'type'
  if (/^[\p{L}_$]/u.test(word)) return /^\s*\(/.test(tail) ? 'call' : 'plain'
  return /^[()[\]{}.,:;]$/.test(word) ? 'punctuation' : 'operator'
}

export function tokenize(text, file = '') {
  const tokens = []
  let col = 0
  const hash = /\.(?:py|pyi|rb|sh|yaml|yml|pl|ps1|toml|bash|zsh|r)$/i.test(file)
  const sql = /\.sql$/i.test(file)
  const css = /\.(?:css|scss|sass|less)$/i.test(file)
  for (const match of text.matchAll(lexer)) {
    const word = match[0]
    if (word === '\t') {
      col += 4 - (col % 4)
      continue
    }
    if (
      (word === '//' && !hash && !sql) ||
      word === '/*' ||
      (word === '#' && (hash || (!file.includes('.') && !css))) ||
      (word === '--' && sql)
    ) {
      const rest = text.slice(match.index).replaceAll('\t', '    ')
      const length = cells(rest)
      tokens.push({ text: rest, col, length, role: 'comment' })
      col += length
      break
    }
    const length = cells(word)
    if (word.trim())
      tokens.push({
        text: word,
        col,
        length,
        role: color(word, text.slice(match.index + word.length)),
      })
    col += length
  }
  return { tokens, width: col }
}

// Context is paired by row identity, so repeated lines never exchange places.
// For modified blocks, a nearby identifier with the same neighbors wins over
// a distant copy. Punctuation stays attached to a matching neighbor.
export function matchTokens(before, after) {
  const pools = new Map()
  for (const token of before) {
    const pool = pools.get(token.text) ?? []
    pool.push(token)
    pools.set(token.text, pool)
  }
  const used = new Set()
  const pairs = []
  for (const dest of after) {
    let best
    let score = -Infinity
    for (const src of pools.get(dest.text) ?? []) {
      if (used.has(src) || dest.block !== src.block) continue
      const left = dest.left === src.left && !!dest.left
      const right = dest.right === src.right && !!dest.right
      const dx = Math.abs(dest.col - src.col)
      const dy = Math.abs(dest.row - src.row)
      if (
        (dest.role === 'punctuation' || dest.role === 'operator') &&
        !left &&
        !right &&
        (dx > 3 || dy > 0)
      )
        continue
      const [previous, target] = pairs.at(-1) ?? []
      const together =
        previous &&
        src.row === previous.row &&
        dest.row === target.row &&
        src.col - previous.col === dest.col - target.col &&
        dest.col - target.col <= target.length + 1
      const value =
        (together ? 16 : 0) + Number(left) * 5 + Number(right) * 5 - dx * 0.09 - dy * 0.65
      if (value > score) {
        best = src
        score = value
      }
    }
    if (best) used.add(best)
    pairs.push([best, dest])
  }
  for (const src of before) if (!used.has(src)) pairs.push([src, undefined])
  return avoidCrossings(pairs)
}

// All slides use the same easing, so a single interpolation parameter can
// describe both boxes. Intersect the time intervals in which each axis overlaps.
function crosses(a, b) {
  let lo = 0
  let hi = 1
  function overlaps(start, end, min, max) {
    if (end === start) return start > min && start < max
    const enter = (min - start) / (end - start)
    const leave = (max - start) / (end - start)
    lo = Math.max(lo, Math.min(enter, leave))
    hi = Math.min(hi, Math.max(enter, leave))
    return lo < hi
  }
  return (
    overlaps(a.fromRow - b.fromRow, a.toRow - b.toRow, -0.72, 0.72) &&
    overlaps(a.fromCol - b.fromCol, a.toCol - b.toCol, -a.length + 0.05, b.length - 0.05)
  )
}

function avoidCrossings(pairs) {
  const runs = []
  for (const pair of pairs) {
    const [from, to] = pair
    if (!from || !to) continue
    const run = runs.at(-1)
    if (
      run &&
      run.fromRow === from.row &&
      run.toRow === to.row &&
      from.col - run.fromCol === to.col - run.toCol &&
      to.col - run.toCol <= run.length + 1
    ) {
      run.items.push(pair)
      run.length = to.col + to.length - run.toCol
    } else {
      runs.push({
        items: [pair],
        fromRow: from.row,
        toRow: to.row,
        fromCol: from.col,
        toCol: to.col,
        length: from.length,
        fixed: from.col === to.col && from.row === to.row,
      })
    }
  }
  runs.sort((a, b) => Number(b.fixed) - Number(a.fixed) || b.length - a.length)
  const kept = []
  const fade = new Set()
  for (const run of runs) {
    if (!run.fixed && kept.some((other) => crosses(run, other))) {
      for (const pair of run.items) fade.add(pair)
    } else kept.push(run)
  }
  return pairs.flatMap((pair) =>
    fade.has(pair)
      ? [
          [pair[0], undefined],
          [undefined, pair[1]],
        ]
      : [pair],
  )
}
