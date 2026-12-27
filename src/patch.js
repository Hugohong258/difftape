// Keep a hunk as its unified lines. The renderer and the editable export only
// receive this one selection, never the rest of the original patch.
export const MAX_INPUT = 2 * 1024 * 1024
const RANGE = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(?: .*)?$/

function clean(value) {
  if (
    typeof value !== 'string' ||
    value.length > MAX_INPUT ||
    new TextEncoder().encode(value).length > MAX_INPUT
  ) {
    throw new Error('Expected at most 2 MiB of UTF-8 text.')
  }
  if (value.includes('\0')) throw new Error('Binary input is not supported.')
  return value
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\x1b\[[\d;]*m/g, '')
}

function splitLines(value) {
  const lines = clean(value).split('\n')
  if (lines.at(-1) === '') lines.pop()
  if (lines.length > 100000) throw new Error('Too many lines. Limit the diff to one file.')
  return lines
}

// Git's quoted file names can contain a sequence of octal-escaped UTF-8 bytes.
function pathFromHeader(line) {
  let path = line.slice(4).split('\t')[0]
  if (path.startsWith('"') && path.endsWith('"')) {
    const escaped = { a: '\x07', b: '\b', t: '\t', n: '\n', v: '\v', f: '\f', r: '\r' }
    path = path.slice(1, -1).replace(/(?:\\[0-3][0-7]{2})+|\\(.)/g, (text, simple) => {
      if (simple) return escaped[simple] ?? simple
      const bytes = text
        .split('\\')
        .slice(1)
        .map((b) => parseInt(b, 8))
      return new TextDecoder().decode(new Uint8Array(bytes))
    })
  }
  return path === '/dev/null' ? '' : path
}

// Git writes a/ and b/ by default. With diff.mnemonicPrefix it names the sides
// instead (commit, index, worktree, object, or 1/ and 2/), and -R swaps them.
// The "diff --git" line tells such a prefix from a directory called w/.
function hasPrefixes(oldPath, newPath, header) {
  const sides = (a, b) =>
    (!oldPath || oldPath.startsWith(a + '/')) && (!newPath || newPath.startsWith(b + '/'))
  if (sides('a', 'b')) return true
  const git = header.match(/^diff --git "?([abciow12])\/.* "?([abciow12])\//)
  return !!git && git[1] !== git[2] && sides(git[1], git[2])
}

export function displayName(name) {
  if (typeof name !== 'string') throw new Error('Expected a file name.')
  const label = name.replace(/[\x00-\x1f\x7f]/g, ' ').trim() || 'snippet'
  if (label.length > 1024) throw new Error('File name is too long.')
  return label
}

function validateRange(start, count, line) {
  if (!Number.isSafeInteger(start) || start > 999999999 || count > 100000 || (count && !start)) {
    throw new Error(`Invalid hunk range on line ${line}.`)
  }
}

/** Parse a git diff or a bare unified hunk. Never merge disjoint ranges. */
export function parsePatch(input) {
  const lines = splitLines(input)
  const hunks = []
  let name = 'snippet'
  let gitHeader = ''
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/^diff --(?:git|cc|combined) /.test(line)) {
      name = 'snippet'
      gitHeader = line
    }
    if (line.startsWith('--- ') && lines[i + 1]?.startsWith('+++ ')) {
      let oldPath = pathFromHeader(line)
      let newPath = pathFromHeader(lines[++i])
      if (hasPrefixes(oldPath, newPath, gitHeader)) {
        oldPath = oldPath.slice(2)
        newPath = newPath.slice(2)
      }
      name = displayName(newPath || oldPath)
      continue
    }
    if (!line.startsWith('@@')) continue
    const match = line.match(RANGE)
    const header = i + 1
    if (!match) throw new Error(`Expected a unified @@ header on line ${header}.`)
    const [, a, aLen = '1', b, bLen = '1'] = match
    const oldStart = Number(a)
    const newStart = Number(b)
    let oldLeft = Number(aLen)
    let newLeft = Number(bLen)
    validateRange(oldStart, oldLeft, header)
    validateRange(newStart, newLeft, header)
    const rows = []
    while (oldLeft || newLeft) {
      const row = lines[++i]
      if (row?.startsWith('\\ ')) continue // "\\ No newline at end of file"
      if (!row || !' +-'.includes(row[0])) {
        throw new Error(`Incomplete hunk at line ${header}. Check @@ counts and leading spaces.`)
      }
      if (row[0] !== '+') oldLeft--
      if (row[0] !== '-') newLeft--
      if (oldLeft < 0 || newLeft < 0)
        throw new Error(`Line counts do not match the @@ header at line ${header}.`)
      rows.push(row)
    }
    if (lines[i + 1]?.startsWith('\\ ')) i++
    const next = lines[i + 1]
    if (
      next &&
      ' +-'.includes(next[0]) &&
      !(next.startsWith('--- ') && lines[i + 2]?.startsWith('+++ ')) &&
      next !== '-- '
    ) {
      throw new Error(`Extra lines after the hunk at line ${header}. Check the @@ counts.`)
    }
    if (rows.some((row) => row[0] !== ' ')) hunks.push({ name, oldStart, newStart, rows })
  }
  if (!hunks.length)
    throw new Error(
      'No text changes. Paste a unified git diff with an @@ header, or compare two snippets.',
    )
  return hunks
}

export function counts({ rows }) {
  let added = 0
  let removed = 0
  for (const row of rows) {
    if (row[0] === '+') added++
    if (row[0] === '-') removed++
  }
  return { added, removed }
}

export function toPatch({ name, oldStart, newStart, rows }) {
  const { added, removed } = counts({ rows })
  const path = displayName(name)
  return [
    `--- a/${path}`,
    `+++ b/${path}`,
    `@@ -${oldStart},${rows.length - added} +${newStart},${rows.length - removed} @@`,
    ...rows,
    '',
  ].join('\n')
}

// LCS on the edited middle only. Bound the table even on pathological inputs.
// Unmatched lines are emitted as deletions first, like a normal unified diff.
function editScript(a, b) {
  let start = 0
  let endA = a.length
  let endB = b.length
  while (start < endA && start < endB && a[start] === b[start]) start++
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }
  const m = endA - start
  const n = endB - start
  if (m * n > 4000000)
    throw new Error('Large comparison. Use git diff to generate the patch first.')
  const stride = n + 1
  const lcs = new Uint32Array((m + 1) * stride)
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      const k = i * stride + j
      lcs[k] =
        a[start + i] === b[start + j]
          ? 1 + lcs[k + stride + 1]
          : Math.max(lcs[k + 1], lcs[k + stride])
    }
  }
  const rows = a.slice(0, start).map((x) => ' ' + x)
  let i = 0
  let j = 0
  while (i < m || j < n) {
    const k = i * stride + j
    if (i < m && j < n && a[start + i] === b[start + j]) {
      rows.push(' ' + a[start + i++])
      j++
    } else if (j === n || (i < m && lcs[k + stride] >= lcs[k + 1])) {
      rows.push('-' + a[start + i++])
    } else rows.push('+' + b[start + j++])
  }
  for (let k = endA; k < a.length; k++) rows.push(' ' + a[k])
  return rows
}

/** Compare two pieces of text, splitting distant edits into selectable hunks. */
export function compare(before, after, { name = 'snippet.ts', context = 3 } = {}) {
  if (!Number.isInteger(context) || context < 0 || context > 50)
    throw new Error('Context must be 0–50 lines.')
  const file = displayName(name)
  const rows = editScript(splitLines(before), splitLines(after))
  const hunks = []
  let old = 0
  let next = 0
  let cursor = 0
  for (let i = 0; i < rows.length; i++) {
    if (rows[i][0] === ' ') continue
    const start = Math.max(i - context, 0)
    let end = i + context + 1
    // Join adjacent edits if their context touches.
    for (let j = i + 1; j < rows.length && j <= end + context; j++) {
      if (rows[j][0] !== ' ') end = j + context + 1
    }
    while (cursor < start) {
      if (rows[cursor][0] !== '+') old++
      if (rows[cursor][0] !== '-') next++
      cursor++
    }
    const part = rows.slice(start, end)
    hunks.push({
      name: file,
      oldStart: old + Number(part.some((x) => x[0] !== '+')),
      newStart: next + Number(part.some((x) => x[0] !== '-')),
      rows: part,
    })
    i = end - 1
  }
  if (!hunks.length) throw new Error('No code changes. Edit one of the two snippets.')
  return hunks
}

export function snippets(hunk) {
  const side = (skip) =>
    hunk.rows
      .filter((x) => x[0] !== skip)
      .map((x) => x.slice(1) + '\n')
      .join('')
  return { before: side('+'), after: side('-') }
}
