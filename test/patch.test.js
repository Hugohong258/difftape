import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compare, counts, parsePatch, snippets, toPatch, MAX_INPUT } from '../src/patch.js'
import { examples } from '../src/examples.js'

test('demo hunks reparse without losing rows or line numbers', () => {
  for (const patch of Object.values(examples)) {
    for (const hunk of parsePatch(patch)) assert.deepEqual(parsePatch(toPatch(hunk)), [hunk])
  }
  const hunks = parsePatch(examples.patch)
  assert.equal(hunks.length, 3)
  assert.equal(hunks[1].oldStart, 30)
  assert.equal(hunks[2].name, 'test/price.js')
  assert.deepEqual(counts(hunks[2]), { added: 4, removed: 0 })
})

test('quoted git file names, CRLF, colors, and missing final newline', () => {
  const patch =
    '--- "a/\\344\\270\\255.py"\r\n+++ "b/\\344\\270\\255.py"\r\n@@ -1 +1 @@ def\r\n-\x1b[31mold\x1b[0m\r\n\\ No newline at end of file\r\n+new\r\n\\ No newline at end of file'
  assert.deepEqual(parsePatch(patch), [
    { name: '中.py', oldStart: 1, newStart: 1, rows: ['-old', '+new'] },
  ])
})

test('added, deleted and file-like code lines', () => {
  assert.equal(
    parsePatch('--- /dev/null\n+++ b/hello world\n@@ -0,0 +1 @@\n+hi')[0].name,
    'hello world',
  )
  assert.equal(parsePatch('--- a/file.txt\n+++ /dev/null\n@@ -1 +0,0 @@\n-bye')[0].name, 'file.txt')
  const [hunk] = parsePatch('@@ -10 +12 @@\n--- old\n+++ new\n')
  assert.deepEqual(hunk.rows, ['--- old', '+++ new'])
  assert.deepEqual(snippets(hunk), { before: '-- old\n', after: '++ new\n' })
  assert.equal(parsePatch('--- x\t2026-10-10\n+++ y\t2026-10-11\n@@ -1 +1 @@\n-1\n+2')[0].name, 'y')
})

test('path prefixes from diff.mnemonicPrefix and reversed diffs', () => {
  const name = (header, before, after) =>
    parsePatch(`${header}\n--- ${before}\n+++ ${after}\n@@ -1 +1 @@\n-1\n+2`)[0].name
  for (const [a, b] of ['iw', 'ci', 'cw', 'ow', '12', 'wi', 'ba']) {
    const header = `diff --git ${a}/src/x.js ${b}/src/x.js`
    assert.equal(name(header, `${a}/src/x.js`, `${b}/src/x.js`), 'src/x.js')
    assert.equal(name(header, '/dev/null', `${b}/src/x.js`), 'src/x.js')
    assert.equal(name(header, `${a}/src/x.js`, '/dev/null'), 'src/x.js')
  }
  assert.equal(
    name('diff --git "i/\\303\\261.js" "w/\\303\\261.js"', '/dev/null', '"w/\\303\\261.js"'),
    'ñ.js',
  )
  // With diff.noprefix, or without a git header, these are real directories.
  assert.equal(name('diff --git w/x.js w/x.js', 'w/x.js', 'w/x.js'), 'w/x.js')
  assert.equal(name('diff --git w/x.js w/x.js', '/dev/null', 'w/x.js'), 'w/x.js')
  assert.equal(name('diff --git b/x.js b/x.js', '/dev/null', 'b/x.js'), 'b/x.js')
  assert.equal(name('diff --git a/x.js a/x.js', 'a/x.js', '/dev/null'), 'a/x.js')
  assert.equal(name('', 'i/x.js', 'w/x.js'), 'w/x.js')
})

test('rename and copy metadata distinguish real directories from Git prefixes', () => {
  for (const kind of ['rename', 'copy']) {
    for (const [before, after] of [
      ['i/x.txt', 'w/x.txt'],
      ['c/i/x.txt', 'i/w/x.txt'],
    ]) {
      const metadata = `${kind} from i/x.txt\n${kind} to w/x.txt`
      const patch = `diff --git ${before} ${after}\n${metadata}\n--- ${before}\n+++ ${after}\n@@ -1 +1 @@\n-1\n+2`
      assert.equal(parsePatch(patch)[0].name, 'w/x.txt')
    }
  }
})

test('no-index comparisons distinguish different paths from mnemonic prefixes', () => {
  for (const [before, after] of [
    ['i/old.txt', 'w/to.txt'],
    ['1/i/old.txt', '2/w/to.txt'],
    ['b/i/old.txt', 'a/w/to.txt'],
  ]) {
    const patch = `diff --git ${before} ${after}\n--- ${before}\n+++ ${after}`
    assert.equal(parsePatch(patch + '\n@@ -1 +1 @@\n-1\n+2')[0].name, 'w/to.txt')
  }
})

test('spaces before a prefix-like directory do not split the git header', () => {
  const patch =
    'diff --git i/lib i/sample.js w/lib i/sample.js\n--- i/lib i/sample.js\t\n+++ w/lib i/sample.js\t\n@@ -1 +1 @@\n-1\n+2'
  assert.equal(parsePatch(patch)[0].name, 'lib i/sample.js')
})

test('rejects incomplete, malformed, and oversized changes', () => {
  for (const patch of [
    '\0',
    'x'.repeat(MAX_INPUT + 1),
    '@@@ -1 +1 @@@',
    '@@ -1 +1 @@\n-no',
    '@@ -1 +1 @@\n-1\n+1\n+2',
    '@@ -0 +2 @@\n-1\n+2',
    '@@ -1 +1 @@\n-1\n-2\n+3',
    '@@ -2 +2 @@\n x',
  ]) {
    assert.throws(() => parsePatch(patch))
  }
  assert.throws(() => compare('hello', 'hello\n'), /No code/)
  assert.throws(() => compare('a'.repeat(10), '', { context: -1 }), /Context/)
  assert.throws(() => compare('a\n'.repeat(2100), 'b\n'.repeat(2100)), /Large comparison/)
})

test('split selection and zero-context start indices agree with unified diff', () => {
  const a = 'apple\npear\norange\nlime\nlemon\nbanana\nplum'
  const b = 'apple\nkiwi\npear\norange\nlime\nlemon\nplum'
  const hunks = compare(a, b, { context: 1 })
  assert.deepEqual(
    hunks.map(({ oldStart, newStart, rows }) => [oldStart, newStart, rows]),
    [
      [1, 1, [' apple', '+kiwi', ' pear']],
      [5, 6, [' lemon', '-banana', ' plum']],
    ],
  )
  const zero = compare(a, b, { context: 0 })
  assert.deepEqual(
    zero.map(({ oldStart, newStart }) => [oldStart, newStart]),
    [
      [1, 2],
      [6, 6],
    ],
  )
  assert.equal(compare('', 'hello')[0].oldStart, 0)
  assert.equal(compare('bye', '')[0].newStart, 0)
})

test('small randomized comparisons reconstruct both inputs exactly', () => {
  let seed = 0xb00
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const file = () =>
    Array.from(
      { length: Math.floor(random() * 20) },
      () => ['a', 'b', '', '🐾', ' -'][Math.floor(random() * 5)] + '\n',
    ).join('')
  for (let i = 0; i < 400; i++) {
    const before = file()
    const after = file()
    if (before === after) continue
    const [hunk] = compare(before, after, { context: 30 })
    assert.deepEqual(snippets(hunk), { before, after })
    assert.deepEqual(parsePatch(toPatch(hunk)), [hunk])
  }
})
