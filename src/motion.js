// Each stop is [percent, opacity, offset multiplier, easing to next stop].
// The code settles before its replacement arrives. At the loop boundary,
// reposition only while invisible so a refactor never looks like an undo.
const curves = { in: [0, 0.22], out: [0.78, 1], smooth: [0, 1] }
const tracks = {
  exit: [
    [0, 1, 0],
    [22, 1, 0, 'in'],
    [29, 0, 1],
    [94, 0, 1, 'out'],
    [100, 1, 0],
  ],
  enter: [
    [0, 0, 1],
    [44, 0, 1, 'out'],
    [52, 1, 0],
    [86, 1, 0, 'in'],
    [93, 0, 1],
    [100, 0, 1],
  ],
  move: [
    [0, 1, 1],
    [29, 1, 1],
    [44, 1, 0],
    [86, 1, 0, 'in'],
    [93, 0, 0],
    [94, 0, 1, 'out'],
    [100, 1, 1],
  ],
}

const number = (v) => Math.round(v * 1000) / 1000

export function pose(track, percent) {
  const stops = tracks[track]
  let index = 0
  while (index < stops.length - 2 && stops[index + 1][0] < percent) index++
  const [from, opacity, offset, curve = 'smooth'] = stops[index]
  const [to, nextOpacity, nextOffset] = stops[index + 1]
  const t = (percent - from) / (to - from)
  const [c1, c2] = curves[curve]
  // Control points at x=1/3 and 2/3 make the Bézier time component linear.
  const fraction = 3 * (1 - t) * (1 - t) * t * c1 + 3 * (1 - t) * t * t * c2 + t * t * t
  return {
    opacity: number(opacity + (nextOpacity - opacity) * fraction),
    offset: offset + (nextOffset - offset) * fraction,
  }
}

export function styleSheet(seconds, player = false) {
  let css = '.dt-exit{opacity:0}'
  let motion = ''
  for (const [key, stops] of Object.entries(tracks)) {
    const frames = stops
      .map(([time, alpha, offset, curve = 'smooth']) => {
        const move = offset ? 'translate(var(--x),var(--y))' : 'translate(0,0)'
        const easing = `cubic-bezier(.33333,${curves[curve][0]},.66667,${curves[curve][1]})`
        return `${time}%{opacity:${alpha};transform:${move};animation-timing-function:${easing}}`
      })
      .join('')
    motion += `@keyframes dt-${key}{${frames}}.dt-${key}{animation:dt-${key} ${seconds}s infinite${player ? ' paused' : ''}}`
  }
  // Non-animated SVG readers and reduced-motion users get the finished code.
  if (player) return css + motion
  return css + `@media(prefers-reduced-motion:no-preference){${motion}}`
}

export function animate(node, percent) {
  const { track, markup, dx = 0, dy = 0 } = node
  if (!track) return markup
  if (percent === undefined) {
    return `<g class="dt-${track}" style="--x:${number(dx)}px;--y:${number(dy)}px"${track === 'exit' ? ' opacity="0"' : ''}>${markup}</g>`
  }
  const { opacity, offset } = pose(track, percent)
  if (opacity === 0) return ''
  if (opacity === 1 && !(offset && (dx || dy))) return markup
  return `<g opacity="${opacity}" transform="translate(${number(offset * dx)} ${number(offset * dy)})">${markup}</g>`
}
