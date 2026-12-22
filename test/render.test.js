import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  parsePatch,
  compare,
  createScene,
  renderSVG,
  readProject,
  toPatch,
  themes,
  backgrounds,
} from '../src/index.js'
import { examples } from '../src/examples.js'
import { cells, shorten, tokenize, matchTokens } from '../src/tokens.js'
import { pose } from '../src/motion.js'

const [demo] = parsePatch(examples.parallel)

test('every theme and background produces a deterministic editable loop', () => {
  for (const theme of Object.keys(themes))
    for (const background of backgrounds) {
      const options = {
        theme,
        background,
        duration: 3.5,
        padding: 113,
        numbers: false,
        highlight: true,
      }
      const scene = createScene(demo, options)
      const svg = renderSVG(scene)
      assert.match(svg, /prefers-reduced-motion/)
      assert.match(svg, /3.5s infinite/)
      assert.doesNotMatch(svg, /<script|<foreignObject|@import|href=|data:image/i)
      const restored = readProject(svg)
      assert.deepEqual(restored, { options, patch: toPatch(demo) })
      assert.equal(renderSVG(createScene(parsePatch(restored.patch)[0], restored.options)), svg)
      assert.equal(svg.includes('dt-shadow'), background !== 'clear')
      for (const [, fragment] of svg.matchAll(/url\(#([^)]+)\)/g))
        assert.ok(svg.includes(`id="${fragment}"`))
    }
})

test('share SVG keeps the animation but omits the entire project', () => {
  const scene = createScene(parsePatch(examples.locale)[0], { duration: 6, theme: 'paper' })
  const original = renderSVG(scene)
  const shared = renderSVG(scene, { editable: false })
  assert.equal(shared, original.replace(/<metadata\b[^>]*>.*?<\/metadata>/s, ''))
  assert.doesNotMatch(shared, /<metadata|difftape-v1|@@ |#edit=/)
  assert.throws(() => readProject(shared), /editable/)
  assert.equal(renderSVG(scene, { editable: true }), original)
  assert.equal(renderSVG(scene), original)
  assert.throws(() => renderSVG(scene, { editable: 'false' }), /editable/)
})

test('share SVG title never reveals a path prefix truncated on screen', () => {
  const name = 'UNSHOWN/' + 'long-folder/'.repeat(5) + '示例.ts'
  const scene = createScene(compare('OLD_TOKEN', 'NEW_TOKEN', { name })[0])
  assert.match(readProject(renderSVG(scene)).patch, /UNSHOWN/)
  const shared = renderSVG(scene, { editable: false })
  assert.match(shared, /<title>….*示例\.ts/)
  assert.doesNotMatch(shared, /UNSHOWN/)
  assert.match(shared, />OLD_TOKEN</)
  assert.match(shared, />NEW_TOKEN</)
  const after = renderSVG(scene, { progress: 0.65, editable: false })
  assert.doesNotMatch(after, /UNSHOWN|OLD_TOKEN|<metadata/)
})

test('no unselected content or editing data in static output', () => {
  const [hunk] = compare('OLD_TOKEN', 'NEW_TOKEN')
  const scene = createScene(hunk)
  const before = renderSVG(scene, { progress: 0 })
  const after = renderSVG(scene, { progress: 0.65 })
  assert.match(before, /OLD_TOKEN/)
  assert.doesNotMatch(before, /NEW_TOKEN|<metadata|@keyframes|AFTER/)
  assert.match(after, /NEW_TOKEN/)
  assert.doesNotMatch(after, /OLD_TOKEN|<metadata|@keyframes|BEFORE/)
  assert.equal(renderSVG(scene, { progress: 1 }), before)
  assert.throws(() => readProject(after), /editable/)
  assert.throws(() => renderSVG(scene, { progress: NaN }))
})

test('XML-looking code and names are data, including after reopening', () => {
  const [hunk] = compare('<button title="x & y">', '"</metadata><script>hi</script>"', {
    name: '<svg onload="x">&amp;.html',
  })
  const svg = renderSVG(createScene(hunk))
  assert.doesNotMatch(svg, /<script>|<svg onload|<button/)
  assert.match(svg, /&lt;script&gt;/)
  const loaded = readProject('<g>other content</g>' + svg + '<script>extra</script>')
  assert.equal(loaded.patch, toPatch(hunk))
  assert.doesNotMatch(loaded.patch, /extra/)
  assert.throws(() => readProject(svg.replace('sunset', 'url(fake)')), /Unknown background/)
  assert.throws(() => readProject('<metadata id="difftape-v1">{}</metadata>'))
  assert.throws(() => createScene({ ...demo, rows: ['-ok', '+bad\u202e'] }), /control characters/)
  assert.throws(() => createScene({ ...demo, rows: ['-bad\n+another'] }))
})

test('reject invalid render settings and outsize selections before drawing', () => {
  for (const options of [
    { theme: '__proto__' },
    { duration: '3' },
    { duration: Infinity },
    { background: 'none' },
    { padding: 1.1 },
    { padding: -1 },
    { highlight: 'false' },
    { numbers: 0 },
  ]) {
    assert.throws(() => createScene(demo, options))
  }
  assert.throws(() => createScene(compare('x', 'y'.repeat(161))[0]), /160 columns/)
  assert.throws(() => createScene(compare('', 'line\n'.repeat(37))[0]), /36 lines/)
  assert.throws(() => createScene(compare('', ('()'.repeat(70) + '\n').repeat(12))[0]), /tokens/)
})

test('monospace layout accounts for graphemes, East Asian text and tab stops', () => {
  assert.equal(cells('naïve'), 5)
  assert.equal(cells('e\u0301'), 1)
  assert.equal(cells('南京👋'), 6)
  assert.equal(cells('👨‍👩‍👧‍👧'), 2)
  assert.equal(shorten('路径/long.js', 8), '…long.js')
  assert.equal(tokenize('ab\tcd').width, 6)
  assert.deepEqual(
    tokenize('x // 3 # note', 'ratio.py').tokens.map((x) => x.text),
    ['x', '//', '3', '# note'],
  )
  assert.equal(tokenize('/* x */', 'a.js').tokens[0].role, 'comment')
})

test('keyframes settle on both states and a seamless loop', () => {
  for (const track of ['exit', 'move', 'enter']) {
    assert.deepEqual(pose(track, 0), pose(track, 100))
    assert.equal(pose(track, 10).opacity, track === 'enter' ? 0 : 1)
    assert.equal(pose(track, 60).opacity, track === 'exit' ? 0 : 1)
    for (let percent = 0; percent <= 100; percent += 0.5) {
      const { opacity, offset } = pose(track, percent)
      assert.ok(opacity >= 0 && opacity <= 1 && offset >= 0 && offset <= 1)
    }
  }
  assert.equal(pose('move', 36.5).offset, 0.5)
})

test('function names and matching arguments travel together without crossing', () => {
  const scene = createScene(demo)
  const moves = scene.nodes.filter((n) => n.track === 'move')
  const calls = moves.filter((n) => />get(User|Posts)</.test(n.markup))
  assert.equal(calls.length, 2)
  for (const call of calls) {
    const group = moves.filter((n) => n.dx === call.dx && n.dy === call.dy)
    assert.deepEqual(
      group.map((n) => n.markup.match(/>([^<]+)</)[1]),
      [call.markup.match(/>([^<]+)</)[1], '(', 'id', ')'],
    )
  }
  const token = (text, col, row) => ({ text, col, row, block: 0, length: text.length })
  const pairs = matchTokens(
    [token('apple', 0, 0), token('banana', 0, 1)],
    [token('banana', 0, 0), token('apple', 0, 1)],
  )
  assert.equal(pairs.filter(([a, b]) => a && b).length, 1)
  assert.equal(pairs.filter(([a]) => a).length, 2)
  assert.equal(pairs.filter(([, b]) => b).length, 2)
})
