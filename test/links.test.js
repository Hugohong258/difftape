import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  parsePatch,
  compare,
  createScene,
  editLink,
  fromFragment,
  readProject,
  renderSVG,
} from '../src/index.js'
import { examples } from '../src/examples.js'

test('edit links round-trip Unicode and export only one selection', () => {
  for (const patch of [examples.locale, examples.patch]) {
    const hunk = parsePatch(patch).at(-1)
    const scene = createScene(hunk, { theme: 'paper', background: 'lagoon' })
    const url = new URL(editLink(scene))
    assert.equal(url.search, '')
    assert.equal(url.pathname, '/difftape/')
    assert.match(url.hash, /^#edit=[\w-]+$/)
    assert.deepEqual(fromFragment(url.hash), readProject(renderSVG(scene)))
  }
})

test('invalid and excessive links cannot silently open a different change', () => {
  for (const hash of [
    '#other=project',
    '#edit=',
    '#edit=AAA',
    '#edit=hi!',
    '#edit=' + 'x'.repeat(7500),
  ]) {
    assert.throws(() => fromFragment(hash), /Invalid/)
  }
  const line = 'a'.repeat(140)
  const edited = 'b'.repeat(140)
  const large = createScene(compare((line + '\n').repeat(25), (edited + '\n').repeat(25))[0])
  assert.throws(() => editLink(large), /too large/)
})
