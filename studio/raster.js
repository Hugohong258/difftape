import gifenc from 'gifenc'
import { renderSVG } from '../src/index.js'
const { GIFEncoder, quantize, applyPalette } = gifenc

export const svgBlob = (svg) => new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })

export function download(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

function canvas(scene, scale) {
  const el = document.createElement('canvas')
  el.width = Math.round(scene.width * scale)
  el.height = Math.round(scene.height * scale)
  return el.getContext('2d', { willReadFrequently: scale <= 1 })
}

async function paint(ctx, scene, progress) {
  const { width, height } = ctx.canvas
  const url = URL.createObjectURL(svgBlob(renderSVG(scene, { progress })))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(img, 0, 0, width, height)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function png(scene, progress) {
  const ctx = canvas(scene, 2)
  await paint(ctx, scene, progress)
  return new Promise((resolve, reject) =>
    ctx.canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed.')))),
  )
}

// Encode holds once. GIF delays are in centiseconds, so quantize absolute
// boundaries instead of accumulating a rounding error at each frame.
export function frameTimes(duration) {
  const ticks = Math.round(duration * 100)
  const times = []
  for (const [start, end] of [
    [0, 0.22],
    [0.22, 0.52],
    [0.52, 0.86],
    [0.86, 1],
  ]) {
    const count =
      start === 0 || start === 0.52
        ? 1
        : Math.max(2, Math.round((end - start) * Math.min(duration, 7) * 20))
    for (let i = 0; i < count; i++)
      times.push(Math.round((start + ((end - start) * i) / count) * ticks))
  }
  return times.map((t, i) => ({ progress: t / ticks, delay: ((times[i + 1] ?? ticks) - t) * 10 }))
}

// One shared palette avoids flickering shadows between frames. Learn colors
// from both resting states so that neither red nor green text is lost.
async function paletteFor(ctx, scene) {
  const { width, height } = ctx.canvas
  const sample = []
  for (const progress of [0, 0.65]) {
    await paint(ctx, scene, progress)
    const { data } = ctx.getImageData(0, 0, width, height)
    const stride = 4 * Math.max(1, Math.floor((width * height) / 100000))
    for (let p = 0; p < data.length; p += stride) {
      if (data[p + 3] > 127) sample.push(data[p], data[p + 1], data[p + 2], 255)
    }
  }
  const palette = quantize(new Uint8Array(sample), 255)
  palette.push([0, 0, 0])
  return palette
}

// Background transparency is fixed for the whole clip. With GIF disposal 1,
// unchanged pixels can reuse the previous canvas instead of being encoded again.
export function markUnchanged(indexed, previous, transparent) {
  for (let p = 0; p < indexed.length; p++) {
    if (previous[p] === indexed[p]) indexed[p] = transparent
    else previous[p] = indexed[p]
  }
}

export async function gif(scene, signal, report) {
  const ctx = canvas(scene, Math.min(1, 1050 / scene.width, 900 / scene.height))
  const { width, height } = ctx.canvas
  const encoder = GIFEncoder()
  const frames = frameTimes(scene.options.duration)
  const palette = await paletteFor(ctx, scene)
  const transparentIndex = palette.length - 1
  const previous = new Uint8Array(width * height).fill(transparentIndex)
  for (const [i, frame] of frames.entries()) {
    signal.throwIfAborted()
    await paint(ctx, scene, frame.progress)
    const { data } = ctx.getImageData(0, 0, width, height)
    const indexed = applyPalette(data, palette.slice(0, -1))
    for (let p = 0; p < indexed.length; p++)
      if (data[p * 4 + 3] < 128) indexed[p] = transparentIndex
    markUnchanged(indexed, previous, transparentIndex)
    encoder.writeFrame(indexed, width, height, {
      palette: i === 0 ? palette : undefined,
      delay: frame.delay,
      transparent: true,
      transparentIndex,
      dispose: 1,
      repeat: 0,
    })
    report((i + 1) / frames.length)
    // Let the progress element repaint and the cancel action run.
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  signal.throwIfAborted()
  encoder.finish()
  return new Blob([encoder.bytesView()], { type: 'image/gif' })
}
