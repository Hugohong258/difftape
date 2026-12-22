import {
  backgrounds,
  themes,
  defaults,
  createScene,
  renderSVG,
  editLink,
  fromFragment,
} from '../src/index.js'
import { artwork } from '../src/themes.js'
import { examples } from '../src/examples.js'
import { editor } from './editor.js'
import { t, label, translate, errorText } from './words.js'
import { icon, mountIcons } from './icons.js'
import { player, updateRange } from './player.js'
import { download, gif, png, svgBlob } from './raster.js'

// Take the offline copy before mounting the editor or accepting any user code.
const offlineApp = '<!doctype html>\n' + document.documentElement.outerHTML
const $ = (selector) => document.querySelector(selector)
const all = (selector) => Array.from(document.querySelectorAll(selector))
mountIcons()
const viewer = player()
const zoom = $('#zoom')
const errorBox = $('#error')
const settings = { ...defaults }
let scene
let activeMenu
let notification

function notify(message, undo) {
  const toast = $('#toast')
  clearTimeout(notification)
  toast.querySelector('span').textContent = message
  const button = toast.querySelector('button')
  button.hidden = !undo
  const dismiss = () => {
    toast.hidden = true
    button.onclick = null
  }
  button.onclick = () => {
    dismiss()
    undo?.()
  }
  toast.hidden = false
  notification = setTimeout(dismiss, undo ? 6500 : 3800)
}

function closeMenu(returnFocus = false) {
  if (!activeMenu) return
  const { button, list } = activeMenu
  button.setAttribute('aria-expanded', 'false')
  list.hidden = true
  if (returnFocus) button.focus()
  activeMenu = undefined
}

function popup(button, list) {
  button.addEventListener('click', () => {
    const visible = !list.hidden
    closeMenu()
    if (visible) return
    list.hidden = false
    list.scrollTop = 0
    button.setAttribute('aria-expanded', 'true')
    activeMenu = { button, list }
  })
  button.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    if (list.hidden) button.click()
    const buttons = list.querySelectorAll('button')
    buttons[e.key === 'ArrowDown' ? 0 : buttons.length - 1].focus()
  })
  list.addEventListener('keydown', (e) => {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const buttons = Array.from(list.querySelectorAll('button'))
    if (e.key === 'Home') return buttons[0].focus()
    if (e.key === 'End') return buttons.at(-1).focus()
    const delta = e.key === 'ArrowDown' ? 1 : -1
    const i = buttons.indexOf(document.activeElement)
    buttons[(i + delta + buttons.length) % buttons.length].focus()
  })
}
document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('.popup-root')) closeMenu()
})
document.addEventListener('focusin', (event) => {
  if (!event.target.closest('.popup-root')) closeMenu()
})
popup($('#export'), $('#exports'))
popup($('#examples'), $('#exampleList'))

function markDirty() {
  scene = null
  $('#export').disabled = true
  closeMenu()
}
function fail(error, repair = false) {
  markDirty()
  errorBox.hidden = false
  errorBox.querySelector('p').textContent = errorText(error)
  $('#repair').hidden = !repair
  viewer.load(null)
  $('#dimensions').textContent = ''
  $('#expand').disabled = true
}
function render(hunk, rewind = false) {
  if (!hunk) return
  try {
    scene = createScene(hunk, settings)
    errorBox.hidden = true
    $('#export').disabled = false
    $('#expand').disabled = false
    $('#dimensions').textContent = `${scene.width} × ${scene.height}`
    viewer.load(scene, rewind)
  } catch (error) {
    fail(error)
  }
}

function setOptions(options) {
  Object.assign(settings, options)
  $('#theme').value = settings.theme
  $('.theme-dot').style.setProperty('--tone', themes[settings.theme].bg)
  for (const key of ['numbers', 'highlight']) $('#' + key).checked = settings[key]
  for (const key of ['duration', 'padding']) {
    const range = $('#' + key)
    range.value = settings[key]
    updateRange(range)
  }
  $('#padValue').value = settings.padding + 'px'
  $('#durationValue').value = settings.duration + 's'
  for (const button of all('.swatch'))
    button.setAttribute('aria-pressed', String(button.dataset.bg === settings.background))
}

const input = editor({
  render,
  fail,
  notify,
  markDirty,
  getOptions: () => ({ ...settings }),
  setOptions,
})
for (const key of ['duration', 'padding', 'numbers', 'highlight', 'theme']) {
  const el = $('#' + key)
  el.oninput = () => {
    const value =
      el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value
    setOptions({ [key]: value })
    render(input.selected())
  }
}
for (const [index, bg] of backgrounds.entries()) {
  const button = document.createElement('button')
  button.className = 'swatch ' + bg
  button.dataset.bg = bg
  label(button, bg)
  // Independent gradient identifiers keep swatches from inheriting the preview.
  button.innerHTML = artwork(bg)
    .replaceAll('id="dt', 'id="sw' + index + '-dt')
    .replaceAll('url(#dt', 'url(#sw' + index + '-dt')
  button.onclick = () => {
    setOptions({ background: bg })
    render(input.selected())
  }
  $('#swatches').append(button)
}
const tags = ['TS', 'PY', 'RS', 'CSS', 'TS', 'DIFF']
Object.keys(examples).forEach((key, i) => {
  const item = document.createElement('button')
  item.innerHTML = `<span data-msg="${key}"></span><small>${tags[i]}</small>`
  item.onclick = () => {
    closeMenu(true)
    input.loadExample(key)
  }
  $('#exampleList').append(item)
})
setOptions(defaults)
translate()
const demoKey = new URLSearchParams(location.search).get('example')
function openLink(feedback = false) {
  if (!location.hash.startsWith('#edit=')) return
  try {
    input.openProject(fromFragment(location.hash), feedback)
  } catch {
    notify(t('badLink'))
  }
}
if (location.hash.startsWith('#edit=')) openLink()
else if (Object.hasOwn(examples, demoKey)) input.loadExample(demoKey, false)
window.addEventListener('hashchange', () => openLink(true))
$('#lang').onclick = () => {
  translate(true)
  if (!scene) input.reload()
}

const filename = (hunk) => {
  const stem = hunk.name
    .split(/[\\/]/)
    .at(-1)
    .replace(/\.[^\.]+$/, '')
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .slice(0, 72)
  return (stem || 'code') + '-diff'
}

async function copy(value, message = t('copied')) {
  try {
    await navigator.clipboard.writeText(value)
    notify(message)
    return true
  } catch {
    notify(t('copyError'))
    return false
  }
}

const sharing = $('#sharing')
$('#cancelShare').onclick = () => sharing.close()
sharing.onclose = () => {
  if (!sharing.open) $('#confirmShare').onclick = null
}

function save(type) {
  const selected = scene
  if (!selected) return
  closeMenu(true)
  if (!['svg', 'copy', 'link'].includes(type)) return exportSelection(type, selected)

  // Every route that hands out the patch, including the shortcut, goes through here.
  const link = type === 'link'
  $('#shareTitle').textContent = t(link ? 'editLink' : 'svg')
  $('#shareNote').textContent = t(link ? 'shareNote' : 'projectNote')
  const confirm = $('#confirmShare')
  confirm.textContent = t(link ? 'copyLink' : type === 'copy' ? 'copy' : 'saveSvg')
  confirm.onclick = () => {
    sharing.close()
    exportSelection(type, selected)
  }
  sharing.showModal()
}

async function exportSelection(type, selected) {
  const stem = filename(selected.hunk)
  const shareFile = stem + '-share.svg'
  try {
    if (['share', 'copyShare', 'svg', 'copy'].includes(type)) {
      const editable = type === 'svg' || type === 'copy'
      const svg = renderSVG(selected, { editable }) + '\n'
      if (type === 'copy' || type === 'copyShare') return copy(svg)
      return download(svgBlob(svg), editable ? stem + '.svg' : shareFile)
    }
    if (type === 'png') return download(await png(selected, viewer.progress), stem + '.png')
    if (type === 'md')
      return copy(`![Code change in ${stem.slice(0, -5)}](./${shareFile})`, t('mdNote'))
    if (type === 'link') {
      try {
        return copy(editLink(selected))
      } catch {
        return notify(t('tooLong'))
      }
    }
    const saving = $('#saving')
    const task = new AbortController()
    const bar = saving.querySelector('progress')
    const abort = () => task.abort()
    bar.value = 0
    saving.addEventListener('close', abort, { once: true })
    saving.showModal()
    try {
      const data = await gif(selected, task.signal, (v) => (bar.value = v))
      if (!task.signal.aborted) download(data, stem + '.gif')
    } finally {
      saving.removeEventListener('close', abort)
      saving.close()
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error(error)
      notify(t('failed'))
    }
  }
}
for (const button of all('[data-save]')) button.onclick = () => save(button.dataset.save)
$('#offline').onclick = () =>
  download(new Blob([offlineApp], { type: 'text/html;charset=utf-8' }), 'difftape.html')

const cmd = 'npx -y github:Hugohong258/difftape'
function guide(cli) {
  const dlg = $('#guide')
  $('#guideHeading').textContent = t(cli ? 'cli' : 'keys')
  const text = $('#guideText')
  text.replaceChildren()
  function paragraph(key) {
    const p = document.createElement('p')
    p.textContent = t(key)
    text.append(p)
  }
  function snippet(value) {
    const row = document.createElement('div')
    row.className = 'snippet'
    row.innerHTML = `<pre></pre><button class="icon">${icon('copy')}</button>`
    row.querySelector('pre').textContent = value
    const button = row.querySelector('button')
    label(button, 'copyCommand')
    button.onclick = async () => {
      const ok = await copy(value)
      button.innerHTML = icon(ok ? 'check' : 'warning')
      setTimeout(() => {
        button.innerHTML = icon('copy')
      }, 1400)
    }
    text.append(row)
  }
  if (cli) {
    paragraph('cliIntro')
    snippet(cmd + ' --demo -o example.svg')
    paragraph('cliPipe')
    snippet('git diff | ' + cmd + ' --no-metadata -o change-share.svg')
    paragraph('cliMulti')
    const link = document.createElement('a')
    link.href = 'https://github.com/Hugohong258/difftape#cli'
    link.rel = 'noopener noreferrer'
    link.target = '_blank'
    link.textContent = t('docs')
    text.append(link)
  } else {
    paragraph('shortcutsIntro')
    const rows = [
      [t('space'), 'toggle'],
      ['← / →', 'skip'],
      ['F', 'expand'],
      ['Esc', 'close'],
      ['Ctrl / ⌘ + Enter', 'saveSvg'],
      ['?', 'keys'],
    ]
    const dl = document.createElement('dl')
    dl.innerHTML = rows
      .map(([key, explain]) => `<dt><kbd>${key}</kbd></dt><dd>${t(explain)}</dd>`)
      .join('')
    text.append(dl)
    paragraph('tip')
  }
  dlg.showModal()
}
$('#help').onclick = () => guide(false)
$('#cli').onclick = () => guide(true)

function toggleZoom() {
  if (zoom.open) {
    zoom.close()
    return
  }
  if (!scene) return
  zoom.append($('.preview'))
  zoom.showModal()
  $('#expand').innerHTML = icon('close')
  label($('#expand'), 'close')
  viewer.load(scene)
}
$('#expand').onclick = toggleZoom
zoom.onclose = () => {
  $('.preview-home').append($('.preview'))
  $('#expand').innerHTML = icon('expand')
  label($('#expand'), 'expand')
  viewer.load(scene)
  $('#expand').focus({ preventScroll: true })
}
for (const dlg of [zoom, $('#guide'), $('#sharing')])
  dlg.addEventListener('click', (event) => {
    if (event.target !== dlg) return
    const rect = dlg.getBoundingClientRect()
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dlg.close()
  })
document.addEventListener('keydown', (event) => {
  if (event.isComposing || $('#saving').open || $('#guide').open || $('#sharing').open) return
  const key = event.key
  if (activeMenu && key === 'Escape') {
    event.preventDefault()
    closeMenu(true)
    return
  }
  if (event.ctrlKey || event.metaKey) {
    if (key === 'Enter' && scene) {
      event.preventDefault()
      save('svg')
    }
    return
  }
  if (event.altKey || activeMenu || event.target.matches('input,textarea,select,[contenteditable]'))
    return
  if (key === ' ' && !event.target.matches('button,a')) {
    event.preventDefault()
    viewer.toggle()
  }
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    event.preventDefault()
    viewer.seek(key === 'ArrowLeft' ? 0 : 0.65)
  }
  if (key.toLowerCase() === 'f') toggleZoom()
  if (key === '?' && !zoom.open) guide(false)
})
