import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { mkdtempSync, readFileSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readProject } from '../src/index.js'
import { examples } from '../src/examples.js'

const bin = fileURLToPath(new URL('../bin/difftape.js', import.meta.url))
function run(args, input = '') {
  const result = spawnSync(process.execPath, [bin, ...args], {
    input,
    encoding: 'utf8',
    timeout: 10000,
  })
  if (result.error) throw result.error
  return result
}

test('stdin and bundled demo produce the same SVG with no diagnostic chatter', () => {
  const piped = run([], examples.parallel)
  assert.equal(piped.status, 0)
  assert.equal(piped.stderr, '')
  assert.equal(piped.stdout, run(['--demo']).stdout)
  assert.match(piped.stdout, /^<svg/)
  assert.equal(readProject(piped.stdout).patch, examples.parallel)
})

test('multiple hunks need an explicit choice and only that choice is exported', () => {
  assert.match(run([], examples.patch).stderr, /Found 3 hunks/)
  assert.match(run(['--list'], examples.patch).stdout, /2\tlib\/price.js:30\t\+1 -1/)
  const { stdout } = run(['-n', '2', '--background', 'iris', '--duration', '4.5'], examples.patch)
  assert.doesNotMatch(stdout, /basket|\breduce\b|test\/price/)
  assert.match(readProject(stdout).patch, /toFixed/)
  assert.equal(readProject(stdout).options.duration, 4.5)
})

test('two source files, exclusive writes, and SVG reimport', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'difftape test-'))
  const [a, b, out] = ['a.py', '示例.py', 'out.svg'].map((name) => join(dir, name))
  t.after(() => {
    for (const path of [a, b, out]) {
      try {
        unlinkSync(path)
      } catch (err) {
        if (err.code !== 'ENOENT') throw err
      }
    }
    rmdirSync(dir)
  })
  writeFileSync(a, 'print(1)\n')
  writeFileSync(b, 'print(2)\n')
  assert.equal(run([a, b, '-o', out]).status, 0)
  const first = readFileSync(out, 'utf8')
  assert.match(readProject(first).patch, /示例.py/)
  assert.match(run(['--demo', '-o', out]).stderr, /already exists/)
  assert.equal(readFileSync(out, 'utf8'), first)
  const remix = run([out, '--theme', 'paper', '--no-numbers'])
  assert.equal(readProject(remix.stdout).options.theme, 'paper')
  assert.equal(readProject(remix.stdout).options.numbers, false)
  assert.equal(run(['--demo', '-o', out, '--force']).status, 0)
  assert.notEqual(readFileSync(out, 'utf8'), first)
})

test('invalid arguments never produce a partial SVG', () => {
  for (const args of [
    ['--unknown'],
    ['--padding', 'x'],
    ['--duration', '0'],
    ['--context', '2'],
    ['--theme', 'constructor'],
    ['--hunk', '0'],
    ['--still', 'yes'],
  ]) {
    const result = run(args, examples.parallel)
    assert.equal(result.status, 1)
    assert.equal(result.stdout, '')
    assert.match(result.stderr, /difftape:/)
  }
})
