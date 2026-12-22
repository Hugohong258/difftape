#!/usr/bin/env node
import { createReadStream } from 'node:fs'
import { writeFile, readFile } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import { parseArgs } from 'node:util'
import {
  parsePatch,
  compare,
  createScene,
  renderSVG,
  counts,
  readProject,
  backgrounds,
  themes,
  editLink,
} from '../src/index.js'
import { MAX_INPUT, displayName } from '../src/patch.js'
import { examples } from '../src/examples.js'

const help = `DiffTape — turn a git diff into an animated SVG

  git diff -- src/profile.ts | difftape -o change.svg
  difftape before.py after.py --theme paper -o change.svg
  difftape changes.patch --list
  difftape changes.patch --hunk 2 -o second.svg
  difftape change.svg --background iris -o remix.svg
  difftape change.svg --no-metadata -o share.svg
  difftape --demo -o example.svg

Input
  A unified patch on stdin or in a file, an editable DiffTape SVG, or two source files.
  -l, --list              Show the available hunks instead of rendering
  -n, --hunk N            Select a hunk (1-based, required for multiple hunks)
      --context N         Context lines when comparing two files (0–50)
      --name FILE         Override the displayed file name
      --demo              Use an example patch

Output
  -o, --output FILE       Write an SVG file (default: stdout)
  -f, --force             Allow replacement of an existing output
      --theme NAME        ${Object.keys(themes).join(', ')}
      --background NAME   ${backgrounds.join(', ')}
      --duration SEC      Loop length, 2–15 (default 5)
      --padding PX        Outer padding, 0–160 (default 64)
      --no-numbers        Hide line numbers
      --no-highlight      Hide line tint and +/- markers
      --no-metadata       Omit project data. Animated code remains readable
      --still SIDE        Static SVG: before or after, without project data
      --link              Print a playground URL containing the selected code
  -h, --help              Show help
  -v, --version           Show version

Editable SVGs (default) and links store the selected patch, including deleted
lines, context and file path. Check both versions before sharing any animation.
Use --still after for only the final frame.`

async function input(path) {
  const stream = path && path !== '-' ? createReadStream(path) : process.stdin
  const buffers = []
  let size = 0
  for await (const chunk of stream) {
    size += chunk.length
    if (size > MAX_INPUT) throw new Error('Input exceeds 2 MiB. Narrow the diff to one file.')
    buffers.push(chunk)
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(buffers))
}

function numeric(value, label) {
  if (!/^\d+(?:\.\d+)?$/.test(value)) throw new Error(`Expected a number for --${label}.`)
  return Number(value)
}

async function main() {
  const str = { type: 'string' }
  const bool = { type: 'boolean' }
  const { values: args, positionals: files } = parseArgs({
    allowPositionals: true,
    options: {
      help: { ...bool, short: 'h' },
      version: { ...bool, short: 'v' },
      demo: bool,
      output: { ...str, short: 'o' },
      force: { ...bool, short: 'f' },
      list: { ...bool, short: 'l' },
      hunk: { ...str, short: 'n' },
      theme: str,
      background: str,
      duration: str,
      padding: str,
      name: str,
      still: str,
      context: str,
      link: bool,
      'no-metadata': bool,
      'no-numbers': bool,
      'no-highlight': bool,
    },
  })
  if (args.help) return console.log(help)
  if (args.version) {
    const pkg = await readFile(new URL('../package.json', import.meta.url), 'utf8')
    return console.log(JSON.parse(pkg).version)
  }
  if (files.length > 2 || (args.demo && files.length))
    throw new Error('Use a patch, two files, or --demo. See --help.')
  if (args.context !== undefined && files.length !== 2)
    throw new Error('--context requires two source files.')
  const editable = !args['no-metadata']
  if (!editable && (args.link || args.list))
    throw new Error('--no-metadata cannot be combined with --link or --list.')
  if (args.link && (args.still || args.output || args.list))
    throw new Error('--link cannot be combined with --still, --output or --list.')
  if (!files.length && !args.demo && process.stdin.isTTY) return console.log(help)
  if (files.length === 2 && files.every((name) => name === '-'))
    throw new Error('Only one input can be stdin.')
  if (args.still !== undefined && !['before', 'after'].includes(args.still))
    throw new Error('--still requires before or after.')

  let options = {}
  let hunks
  if (files.length === 2) {
    const [before, after] = await Promise.all(files.map(input))
    const name = basename(files[1] === '-' ? files[0] : files[1])
    const context = args.context === undefined ? 3 : numeric(args.context, 'context')
    hunks = compare(before, after, { name, context })
  } else {
    let data = args.demo ? examples.parallel : await input(files[0])
    if (extname(files[0] ?? '').toLowerCase() === '.svg' || /^\s*<svg[\s>]/.test(data)) {
      const project = readProject(data)
      options = project.options
      data = project.patch
    }
    hunks = parsePatch(data)
  }
  if (args.list) {
    hunks.forEach((h, i) => {
      const { added, removed } = counts(h)
      console.log(
        `${i + 1}\t${h.name.replace(/[\x80-\x9f\u202a-\u202e\u2066-\u2069]/g, '?')}:${h.newStart}\t+${added} -${removed}`,
      )
    })
    return
  }
  if (hunks.length > 1 && args.hunk === undefined)
    throw new Error(`Found ${hunks.length} hunks. Run --list, then select one with --hunk N.`)
  const n = numeric(args.hunk ?? '1', 'hunk')
  const hunk = hunks[n - 1]
  if (!hunk) throw new Error(`Select a hunk from 1 to ${hunks.length}.`)
  if (args.name !== undefined) hunk.name = displayName(args.name)
  for (const key of ['theme', 'background']) if (args[key] !== undefined) options[key] = args[key]
  for (const key of ['duration', 'padding'])
    if (args[key] !== undefined) options[key] = numeric(args[key], key)
  if (args['no-numbers']) options.numbers = false
  if (args['no-highlight']) options.highlight = false
  const scene = createScene(hunk, options)
  if (process.stderr.isTTY && !args.still)
    console.error(
      editable
        ? 'DiffTape: The project includes deleted lines, context and the file path. Review before sharing.'
        : 'DiffTape: No project data. Both versions, including deleted code, remain readable.',
    )
  if (args.link) return console.log(editLink(scene))
  const progress = args.still ? (args.still === 'before' ? 0 : 0.65) : undefined
  const svg = renderSVG(scene, { progress, editable }) + '\n'
  if (!args.output || args.output === '-') return process.stdout.write(svg)
  await writeFile(args.output, svg, { flag: args.force ? 'w' : 'wx' })
}

process.stdout.on('error', (error) => {
  if (error.code !== 'EPIPE') throw error
})
main().catch((error) => {
  console.error(
    'difftape: ' +
      (error.code === 'EEXIST'
        ? 'Output already exists. Use --force to replace it.'
        : error.message),
  )
  process.exitCode = 1
})
