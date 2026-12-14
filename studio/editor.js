import { compare, counts, parsePatch, readProject, snippets, toPatch } from '../src/index.js'
import { MAX_INPUT } from '../src/patch.js'
import { examples } from '../src/examples.js'
import { t, errorText } from './words.js'

const $ = (selector) => document.querySelector(selector)
const patch = $('#patch')
const paint = $('#paint')
const before = $('#before')
const after = $('#after')
const name = $('#name')
const select = $('#hunk')

function syncScroll() {
  paint.scrollTop = patch.scrollTop
  paint.scrollLeft = patch.scrollLeft
}

function colorize() {
  // Avoid constructing a DOM row per line on large pastes.
  const lines = patch.value.length > 140000 ? null : patch.value.split('\n')
  const plain = !lines || lines.length > 3000
  patch.classList.toggle('plain', plain)
  paint.replaceChildren()
  if (plain) return
  const fragment = document.createDocumentFragment()
  let inHunk = false
  let index = -1
  for (const line of lines) {
    const element = document.createElement('span')
    if (line.startsWith('diff --')) inHunk = false
    if (line.startsWith('@@')) {
      element.className = 'hunk'
      element.dataset.index = ++index
      inHunk = true
    } else if (!inHunk) element.className = 'head'
    else if (line[0] === '+') element.className = 'plus'
    else if (line[0] === '-') element.className = 'minus'
    element.textContent = line || '\u200b'
    fragment.append(element)
  }
  paint.append(fragment)
  syncScroll()
}

// A common edit in the playground is adding a line without updating @@ sizes.
// Offer a repair only for one unambiguous hunk, on explicit request.
export function recount(input) {
  if (input.length > MAX_INPUT) return
  const lines = input.split('\n')
  if (lines.at(-1) === '') lines.pop()
  const i = lines.findIndex((x) => x.startsWith('@@'))
  if (i < 0 || lines.slice(0, i).filter((x) => x.startsWith('diff --')).length > 1) return
  const header = lines[i].match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)$/)
  if (!header) return
  const rows = lines.slice(i + 1)
  if (!rows.length || rows.some((x) => !/^[ +\-]/.test(x) || /^(\+\+\+ |--- )/.test(x))) return
  const { added, removed } = counts({ rows })
  const a = rows.length - added,
    b = rows.length - removed
  const next = `@@ -${Math.max(a ? 1 : 0, Number(header[1]))},${a} +${Math.max(b ? 1 : 0, Number(header[2]))},${b} @@${header[3]}`
  if (lines[i] === next || !(added + removed)) return
  lines[i] = next
  return lines.join('\n') + '\n'
}

export function editor({ render, fail, notify, getOptions, setOptions, markDirty }) {
  let pair = false
  let current = 'parallel'
  let hunks = []
  let selection = 0
  let dirty = false
  let previousHunk = 0
  let lastInput = before
  let timer

  function selected() {
    return hunks[selection]
  }
  function refresh(rewind = false) {
    const hunk = selected()
    const multi = hunks.length > 1
    for (const header of paint.querySelectorAll('.hunk')) {
      header.classList.toggle('chosen', multi && Number(header.dataset.index) === selection)
    }
    const path = $('#path')
    path.hidden = multi
    select.parentElement.hidden = !multi
    path.textContent = hunk?.name ?? '—'
    path.title = path.textContent
    const amount = hunk ? counts(hunk) : null
    $('.added').textContent = amount ? '+' + amount.added : ''
    $('.removed').textContent = amount ? '−' + amount.removed : ''
    if (hunk) render(hunk, rewind)
  }

  function parse(preferred = 0, rewind = true) {
    clearTimeout(timer)
    try {
      hunks = pair
        ? compare(before.value, after.value, { name: name.value.trim() || 'snippet.ts' })
        : parsePatch(patch.value)
      selection = Math.min(preferred, hunks.length - 1)
      select.replaceChildren()
      if (hunks.length > 1) {
        const items = document.createDocumentFragment()
        hunks.forEach((h, i) =>
          items.append(new Option(`${i + 1}/${hunks.length}  ${h.name}:${h.newStart}`, String(i))),
        )
        select.append(items)
        select.selectedIndex = selection
      }
      refresh(rewind)
    } catch (error) {
      hunks = []
      refresh()
      fail(error, !pair && !!recount(patch.value))
    }
  }
  function showMode(next) {
    pair = next
    $('#diffMode').setAttribute('aria-pressed', String(!pair))
    $('#pairMode').setAttribute('aria-pressed', String(pair))
    $('#patchBox').hidden = pair
    $('#pairBox').hidden = !pair
    if (!pair) colorize()
  }

  function putSnippets(a, b, file) {
    name.value = file
    before.value = a
    after.value = b
    for (const field of [before, after]) field.scrollTop = field.scrollLeft = 0
    lastInput = before
  }
  function putPatch(value) {
    patch.value = value
    patch.scrollTop = patch.scrollLeft = 0
    showMode(false)
    dirty = false
    parse()
  }
  function snapshot() {
    const values = {
      pair,
      current,
      selection,
      dirty,
      patch: patch.value,
      a: before.value,
      b: after.value,
      file: name.value,
      settings: getOptions(),
    }
    return () => {
      patch.value = values.patch
      current = values.current
      dirty = values.dirty
      putSnippets(values.a, values.b, values.file)
      setOptions(values.settings)
      showMode(values.pair)
      parse(values.selection)
    }
  }
  function loadExample(key, feedback = true) {
    const undo = snapshot()
    current = key
    putPatch(examples[key])
    if (feedback) notify(t('loaded'), undo)
  }
  function openProject(project, feedback = false) {
    const undo = feedback ? snapshot() : null
    setOptions(project.options)
    putPatch(project.patch)
    if (undo) notify(t('restored'), undo)
  }
  function onEdit(event) {
    if (pair) dirty = true
    else colorize()
    markDirty()
    clearTimeout(timer)
    timer = setTimeout(() => parse(selection), event?.target?.value?.length > 140000 ? 320 : 100)
  }
  function goPair() {
    if (pair) return
    parse(selection, false)
    if (selected()) {
      previousHunk = selection
      const { before: a, after: b } = snippets(selected())
      putSnippets(a, b, selected().name)
      dirty = false
    }
    showMode(true)
    parse()
  }
  function goDiff() {
    if (!pair) return
    parse(selection, false)
    const undo = snapshot()
    let next = previousHunk
    if (dirty && hunks.length) {
      next = selection
      patch.value = hunks.map(toPatch).join('')
      dirty = false
      notify(t('converted'), undo)
    } else if (dirty) {
      notify(t('previousDraft'), undo)
    }
    showMode(false)
    parse(next)
    revealSelection()
  }

  function acceptText(text, file = '') {
    const undo = snapshot()
    if (/\.svg$/i.test(file) || /^\s*<svg[\s>]/.test(text)) {
      const project = readProject(text)
      openProject(project)
      notify(t('restored'), undo)
    } else {
      if (file) parsePatch(text)
      putPatch(text)
      notify(t(file ? 'imported' : 'pasted'), undo)
    }
  }

  async function importFiles(files) {
    try {
      if (!files.length) return
      if (files.length > 2) throw new Error(t('badFiles'))
      if (files.some((f) => f.size > MAX_INPUT)) throw new Error(t('large'))
      const read = async (f) =>
        new TextDecoder('utf-8', { fatal: true }).decode(await f.arrayBuffer())
      if (files.length === 1) {
        acceptText(await read(files[0]), files[0].name)
        return
      }
      const [a, b] = await Promise.all(files.map(read))
      const undo = snapshot()
      putSnippets(a, b, files[1].name)
      dirty = true
      showMode(true)
      parse()
      notify(t('imported'), undo)
    } catch (err) {
      notify(errorText(err))
    }
  }

  patch.addEventListener('scroll', syncScroll)
  for (const el of [patch, before, after, name]) el.addEventListener('input', onEdit)
  for (const el of [before, after])
    el.addEventListener('focus', () => {
      lastInput = el
    })
  $('#diffMode').onclick = goDiff
  $('#pairMode').onclick = goPair
  $('#swap').onclick = () => {
    const old = before.value
    before.value = after.value
    after.value = old
    dirty = true
    parse()
  }
  $('#reset').onclick = () => loadExample(current)
  $('#repair').onclick = () => {
    const value = recount(patch.value)
    if (!value) return
    const undo = snapshot()
    putPatch(value)
    notify(t('fixDone'), undo)
  }
  function revealSelection() {
    if (pair) return
    const header = paint.querySelector('.chosen')
    if (header) {
      patch.scrollTop = Math.max(0, header.offsetTop - 16)
      patch.scrollLeft = 0
      syncScroll()
    }
  }
  select.onchange = () => {
    selection = select.selectedIndex
    refresh(true)
    revealSelection()
  }

  $('#paste').onclick = async () => {
    let text
    try {
      text = await navigator.clipboard.readText()
    } catch {
      ;(pair ? lastInput : patch).focus()
      notify(t('clipboard'))
      return
    }
    if (!text) return
    if (pair) {
      const undo = snapshot()
      lastInput.value = text
      dirty = true
      parse()
      notify(t('pasted'), undo)
    } else {
      try {
        acceptText(text)
      } catch (error) {
        notify(errorText(error))
      }
    }
  }
  patch.addEventListener('paste', (event) => {
    const text = event.clipboardData?.getData('text/plain')
    if (!text || !/^\s*<svg[\s>]/.test(text)) return
    event.preventDefault()
    try {
      acceptText(text)
    } catch (error) {
      notify(errorText(error))
    }
  })
  $('#import').onclick = () => $('#files').click()
  $('#files').onchange = () => {
    importFiles(Array.from($('#files').files))
    $('#files').value = ''
  }
  const drop = $('#drop')
  window.addEventListener('dragover', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return
    event.preventDefault()
    if (!document.querySelector('dialog[open]')) drop.hidden = false
  })
  window.addEventListener('dragleave', (event) => {
    if (!event.relatedTarget) drop.hidden = true
  })
  window.addEventListener('drop', (event) => {
    if (!event.dataTransfer.files.length) return
    event.preventDefault()
    drop.hidden = true
    if (!document.querySelector('dialog[open]')) importFiles(Array.from(event.dataTransfer.files))
  })
  putPatch(examples[current])
  return { selected, loadExample, openProject, reload: () => parse(selection, false) }
}
