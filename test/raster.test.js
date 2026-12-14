import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frameTimes, markUnchanged } from '../studio/raster.js'

test('GIF delta frames reconstruct changing pixels and never erase static ones', () => {
  const previous = new Uint8Array(6).fill(255)
  const screen = previous.slice()
  for (const pixels of [
    [255, 1, 3, 7, 5, 255],
    [255, 9, 2, 7, 5, 255],
    [255, 9, 3, 7, 4, 255],
    [255, 1, 3, 7, 5, 255],
  ]) {
    const frame = new Uint8Array(pixels)
    const before = screen.slice()
    markUnchanged(frame, previous, 255)
    for (let p = 0; p < frame.length; p++) {
      if (before[p] === pixels[p]) assert.equal(frame[p], 255)
      if (frame[p] !== 255) screen[p] = frame[p]
    }
    assert.deepEqual(Array.from(screen), pixels)
  }
})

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
