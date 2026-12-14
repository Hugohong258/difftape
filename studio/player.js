import { renderSVG } from '../src/index.js'
import { icon } from './icons.js'
import { label } from './words.js'

export function updateRange(el) {
  const ratio = (Number(el.value) - Number(el.min)) / (Number(el.max) - Number(el.min))
  el.style.setProperty('--pct', ratio * 100 + '%')
}

export function player() {
  const screen = document.querySelector('#screen')
  const play = document.querySelector('#play')
  const elapsed = document.querySelector('#elapsed')
  const loop = document.querySelector('#loop')
  const timeline = document.querySelector('#timeline')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let animations = []
  let progress = reduce.matches ? 0.65 : 0
  let playing = !reduce.matches
  let last = 0
  let frameId
  let scene

  function redraw() {
    if (!scene) return
    const time = progress * scene.options.duration
    for (const animation of animations) animation.currentTime = time * 1000
    timeline.value = Math.round(progress * 1000)
    timeline.setAttribute('aria-valuetext', time.toFixed(1) + 's')
    elapsed.value = time.toFixed(1) + 's'
    updateRange(timeline)
    if (!animations.length) screen.innerHTML = renderSVG(scene, { progress })
  }

  function animate(now) {
    if (!playing || !scene) return
    if (last) progress += (now - last) / (1000 * scene.options.duration)
    last = now
    if (progress >= 0.86 && loop.getAttribute('aria-pressed') === 'false') {
      seek(0.86)
      return
    }
    if (progress >= 1) {
      progress %= 1
    }
    redraw()
    frameId = requestAnimationFrame(animate)
  }

  function sync() {
    cancelAnimationFrame(frameId)
    last = 0
    play.innerHTML = icon(playing ? 'pause' : 'play')
    label(play, playing ? 'pause' : 'play')
    for (const control of [timeline, play, loop]) control.disabled = !scene
    redraw()
    if (playing && scene) frameId = requestAnimationFrame(animate)
  }

  function seek(value) {
    playing = false
    progress = Math.min(1, Math.max(0, value))
    sync()
  }
  function toggle() {
    if (!scene) return
    if (!playing && progress >= 0.86 && loop.getAttribute('aria-pressed') === 'false') progress = 0
    playing = !playing
    sync()
  }
  function load(next, rewind = false) {
    scene = next
    if (rewind) progress = reduce.matches ? 0.65 : 0
    if (scene) {
      // Only render markup generated from validated hunks, never imported SVG.
      screen.innerHTML = renderSVG(scene, { player: true })
      screen.classList.toggle('checker', scene.options.background === 'clear')
      animations = screen.getAnimations?.({ subtree: true }) ?? []
      document.querySelector('#durationLabel').textContent = scene.options.duration.toFixed(1) + 's'
    } else {
      screen.replaceChildren()
      animations = []
      elapsed.value = '–'
    }
    screen.hidden = !scene
    sync()
  }
  play.addEventListener('click', toggle)
  loop.addEventListener('click', () =>
    loop.setAttribute('aria-pressed', String(loop.getAttribute('aria-pressed') !== 'true')),
  )
  timeline.addEventListener('input', () => seek(Number(timeline.value) / 1000))
  reduce.addEventListener('change', () => {
    if (reduce.matches) seek(0.65)
  })
  document.addEventListener('visibilitychange', () => {
    last = 0
  })
  return {
    load,
    seek,
    toggle,
    get progress() {
      return progress
    },
  }
}
