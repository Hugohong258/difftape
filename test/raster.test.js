import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frameTimes } from '../studio/raster.js'

test('GIF scheduling preserves holds and total duration in centiseconds', () => {
  for (let ticks = 200; ticks <= 1500; ticks++) {
    const frames = frameTimes(ticks / 100)
    assert.equal(
      frames.reduce((a, b) => a + b.delay, 0),
      ticks * 10,
    )
    assert.ok(frames.length < 70)
    assert.equal(frames[0].progress, 0)
    assert.ok(
      frames.every(
        ({ progress, delay }) => progress >= 0 && progress < 1 && delay >= 20 && delay % 10 === 0,
      ),
    )
    assert.ok(frames.some((f) => f.progress >= 0.51 && f.delay >= ticks * 3))
  }
})
