export const themes = {
  night: {
    bg: '#191a23',
    header: '#20212b',
    edge: '#343641',
    title: '#e2e4ed',
    muted: '#818598',
    plain: '#f2f1fb',
    keyword: '#c69afb',
    string: '#b4e38a',
    call: '#80c6ff',
    type: '#ffca80',
    operator: '#fd97b9',
    number: '#ffb580',
    punctuation: '#c7cbde',
    comment: '#9b9eb3',
    add: '#64e1aa',
    remove: '#ff8a94',
  },
  paper: {
    bg: '#fcfbf9',
    header: '#f7f6f4',
    edge: '#e5e2df',
    title: '#252432',
    muted: '#747582',
    plain: '#262735',
    keyword: '#8542ae',
    string: '#257244',
    call: '#125cad',
    type: '#8d5307',
    operator: '#ad264c',
    number: '#b54b15',
    punctuation: '#4c4a5c',
    comment: '#6a717f',
    add: '#0c7851',
    remove: '#bf3348',
  },
  ocean: {
    bg: '#071d29',
    header: '#0d2936',
    edge: '#23404c',
    title: '#e0f7fa',
    muted: '#7796a3',
    plain: '#e1f2f5',
    keyword: '#44dbd2',
    string: '#d8e989',
    call: '#7dc2ff',
    type: '#fdd183',
    operator: '#abb3ff',
    number: '#ffb780',
    punctuation: '#c2dae5',
    comment: '#8baab6',
    add: '#79e987',
    remove: '#ff9197',
  },
}

export const backgrounds = ['sunset', 'alpine', 'iris', 'lagoon', 'graphite', 'grid', 'clear']

function gradient(id, colors, angle = 90) {
  const radians = (angle * Math.PI) / 180
  const u = Math.round(Math.cos(radians) * 50)
  const v = Math.round(Math.sin(radians) * 50)
  const stops = colors
    .map(
      (color, i) =>
        `<stop offset="${(i / (colors.length - 1)).toFixed(2)}" stop-color="${color}"/>`,
    )
    .join('')
  return `<linearGradient id="${id}" x1="${50 - u}%" y1="${50 - v}%" x2="${50 + u}%" y2="${50 + v}%">${stops}</linearGradient>`
}

const palettes = {
  sunset: [
    ['#857ae7', '#ec94bc', '#ffad86', '#ffdb96'],
    ['#fff9de', '#ffd781'],
    ['#b775cf', '#ff887b', '#ffb565'],
    ['#b455a9', '#f56e6b', '#fe984d'],
    ['#6043aa', '#c7529b', '#f96156'],
    ['#41308a', '#883896', '#c24389'],
  ],
  alpine: [
    ['#315c9b', '#6ab6e4', '#b6dfe6', '#f5dac0'],
    ['#ffffee', '#ffded4'],
    ['#4a88bd', '#7ebbd9', '#a8c6dd'],
    ['#3864a0', '#618cbe', '#4d9ac0'],
    ['#153d7a', '#3460a0', '#31659d'],
    ['#081d4c', '#173372', '#183c74'],
  ],
  graphite: [
    ['#252938', '#4b5162', '#6b7488', '#989cae'],
    ['#f0f2ff', '#b9bfd5'],
    ['#383d4d', '#515666', '#616783'],
    ['#252936', '#3a404f', '#35394e'],
    ['#131620', '#1e222f', '#272c3c'],
    ['#0d1018', '#11151f', '#191b24'],
  ],
}

// The same small vector artwork is used for the swatches, the player and files.
function landscape(palette) {
  const defs = palette
    .map((colors, i) => gradient('dt' + i, colors, [33, 90, 14, 10, 21, 12][i]))
    .join('')
  return `<defs>${defs}</defs>
<path fill="url(#dt0)" d="M0 0h1000v620H0z"/>
<circle cx="778" cy="112" r="79" fill="url(#dt1)" opacity=".93"/>
<g fill="#fff" opacity=".58"><circle cx="133" cy="112" r="2"/><circle cx="319" cy="39" r="1.8"/><circle cx="92" cy="59" r="1.3"/><circle cx="474" cy="77" r="1.6"/><path d="M214 45l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM49 155l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g>
<path fill="url(#dt2)" d="M0 136C80 125 99 206 210 196S442 93 599 179S862 57 1000 85V620H0Z"/>
<path fill="url(#dt3)" d="M0 220C91 174 225 310 345 285S605 165 780 213S965 160 1000 143V620H0Z"/>
<path fill="url(#dt4)" d="M0 366C170 271 288 512 487 450S687 348 802 369S912 302 1000 282V620H0Z"/>
<path fill="url(#dt5)" d="M0 452C100 474 188 601 420 554S601 479 766 498S958 379 1000 394V620H0Z"/>
<path fill="#1e1b57" opacity=".26" d="M0 550C163 523 170 641 479 584S777 637 1000 468V620H0Z"/>`
}

function folds(blue) {
  const shades = blue
    ? [
        ['#023859', '#077895', '#23c0b7', '#8eedc5'],
        ['#123457', '#128a99', '#aff5d8'],
        ['#154066', '#36d4c3', '#caf8d4'],
        ['#072942', '#067584', '#30c7b1'],
      ]
    : [
        ['#48278f', '#8261ea', '#b498fb', '#fab4df'],
        ['#4b37af', '#ab78ee', '#ffc8ff'],
        ['#584acb', '#df9aff', '#ffe4ea'],
        ['#361779', '#7745e7', '#ba83ff'],
      ]
  return `<defs>${shades.map((colors, i) => gradient('dt' + i, colors, [27, 42, 105, -45][i])).join('')}</defs>
<path fill="url(#dt0)" d="M0 0h1000v620H0z"/>
<path fill="url(#dt1)" d="M0 0H671C363 93 394 262 0 393Z"/>
<path fill="url(#dt2)" d="M200 0H485C334 7 264 193 0 219V120C73 123 213 39 200 0Z"/>
<path fill="url(#dt2)" d="M83 620C352 279 629 512 1000 82V620Z"/>
<path fill="url(#dt3)" d="M221 620C510 468 762 567 1000 188V620Z"/>`
}

export function artwork(name) {
  if (name === 'clear') return ''
  let body
  if (name === 'grid') {
    body =
      '<defs><pattern id="dt-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 22V0H22" fill="none" stroke="#d1d3d2"/></pattern></defs><path fill="#f3f2ee" d="M0 0h1000v620H0z"/><path fill="url(#dt-grid)" d="M0 0h1000v620H0z"/>'
  } else body = palettes[name] ? landscape(palettes[name]) : folds(name === 'lagoon')
  return `<svg width="100%" height="100%" viewBox="0 0 1000 620" preserveAspectRatio="none">${body}</svg>`
}
