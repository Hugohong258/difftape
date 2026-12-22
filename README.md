<div align="center">
  <h1><img src="./studio/mark.svg" width="32" alt=""> DiffTape</h1>
  <p><strong>Turn a git diff into an animated SVG for your README.</strong></p>
  <p>
    <a href="https://hugohong258.github.io/difftape/"><b>Try it in your browser</b></a> ·
    <a href="https://github.com/Hugohong258/difftape/releases/latest/download/DiffTape.html">Download offline</a> ·
    <a href="#cli">CLI</a> ·
    <a href="#javascript-api">JavaScript API</a> ·
    <a href="./README.zh-CN.md">简体中文</a>
  </p>
  <a href="https://hugohong258.github.io/difftape/?example=parallel">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="./assets/after.svg">
      <img src="./assets/example.svg" width="760" alt="Two sequential requests become one Promise.all call. Click to edit the example.">
    </picture>
  </a>
  <p><sub>Click to edit this five-second loop. Compare the <a href="./assets/example.svg">16 KB editable SVG</a> and <a href="./assets/demo.gif">271 KB GIF</a>.</sub></p>
</div>

```sh
git diff | npx -y github:Hugohong258/difftape --no-metadata -o change-share.svg
```

DiffTape follows the parts of your code that move, fades out deleted tokens, and highlights what arrives. Put the resulting file next to a Markdown document. It plays as an image, with no scripts, remote fonts, or video player.

**Check both versions before sharing.** The command above leaves out the editable project. The animation still shows deleted code, context and the file label. For the final frame alone, use `--still after`.

To keep a working copy, omit `--no-metadata`. Drop the editable SVG into the [editor](https://hugohong258.github.io/difftape/) to change the timing, theme, or code. The editor works offline and the CLI has zero runtime dependencies.

## Try a change

| Example | What to watch |
| --- | --- |
| [TypeScript](https://hugohong258.github.io/difftape/?example=parallel) | Follow both requests into `Promise.all`. |
| [Python](https://hugohong258.github.io/difftape/?example=python) | Turn a loop into a list comprehension. |
| [Rust](https://hugohong258.github.io/difftape/?example=rust) | Build initials with an iterator chain. |
| [CSS](https://hugohong258.github.io/difftape/?example=css) | Replace manual card spacing with a responsive grid. |
| [Unicode](https://hugohong258.github.io/difftape/?example=locale) | Compare a greeting with CJK text and emoji. |
| [Multiple files](https://hugohong258.github.io/difftape/?example=patch) | Pick one of three changes to export. |

### In the browser

1. [Open DiffTape](https://hugohong258.github.io/difftape/). Paste unified diff text, drop a `.patch` file, or choose **Before & after**. Dropping two source files also works. Use the swap button to reverse them.
2. Pick a change from the file selector if the patch contains several. Press **Space** to pause, **←** or **→** to inspect the two states, and **F** to expand the preview.
3. Choose **Export → Share SVG**. Save the file beside your README and select **Copy Markdown for share SVG**. For the parallel requests example, the reference looks like this.

```md
![Load a user and their posts concurrently](./profile-diff-share.svg)
```

| Output | Use it for | Detail |
| --- | --- | --- |
| Share SVG | READMEs, release notes | Animated, with no embedded project. Both versions remain readable. |
| Editable SVG | Saving a draft | Stores the selected patch and settings. Reopens in DiffTape. |
| Animated GIF | Chats and sites that block SVG | Loops at up to 1050 × 900. |
| PNG | Slides and screenshots | Captures the current frame at 2× resolution. |
| Edit link | Asking someone to tweak a clip | Contains the selected code and settings. No backend or account. |

The copy button beside each SVG copies that version's markup. **Ctrl/⌘ + Enter** opens the editable export confirmation. To share just the result, jump to **After** with **→** outside the editor, then export a PNG.

**Offline** · [Download DiffTape.html](https://github.com/Hugohong258/difftape/releases/latest/download/DiffTape.html) and open it in your browser. Everything the editor needs is in that file. Try dropping [demo.svg](https://github.com/Hugohong258/difftape/releases/latest/download/demo.svg) into the editor, then change the timing. Save an editable SVG before closing the tab to keep your work.

## CLI

Requires Node.js 20+ and Git for the GitHub install. Try it without creating any input files.

```sh
npx -y github:Hugohong258/difftape --demo -o demo.svg
```

For repeated use, install the CLI from this repository. You can also clone and run `node bin/difftape.js` directly without installing packages.

```sh
npm install -g github:Hugohong258/difftape

# Compare two snippets
difftape before.py after.py --background iris --theme paper -o refactor.svg

# Inspect a commit, then render just one hunk
git show --format= HEAD | difftape --list
git show --format= HEAD | difftape --hunk 1 -o change.svg

# Keep change.svg as the editable original
difftape change.svg --duration 7 --background alpine -o slower.svg
difftape change.svg --no-metadata --name example.ts -o share.svg
difftape change.svg --still after -o finished.svg
```

The CLI reads stdin, a patch file, an editable DiffTape SVG, or two source files. It writes editable SVG to stdout by default. Use `-o` for a file, especially on Windows. With multiple hunks it asks for an explicit selection. Numbers start at 1. Interactive terminals show a reminder on stderr before exporting an animation or link.

<details>
<summary>Options</summary>

| Option | Values |
| --- | --- |
| `-l, --list` · `-n, --hunk N` | Inspect or choose one change. |
| `--name FILE` · `--context N` | Override the displayed name. For two files, keep 0–50 nearby lines (default 3). |
| `--background NAME` | `sunset`, `alpine`, `iris`, `lagoon`, `graphite`, `grid`, `clear` |
| `--theme NAME` | `night`, `paper`, `ocean` |
| `--duration SEC` · `--padding PX` | 2–15 seconds (default 5), 0–160 pixels (default 64). |
| `--no-highlight` · `--no-numbers` | Hide line highlights or line numbers. |
| `--no-metadata` | Omit project data and limit the title to the displayed path. Cannot be combined with `--link` or `--list`. |
| `--still before` · `--still after` | Write a static SVG without edit metadata. |
| `--link` | Print an editable URL containing the selected code. |
| `-o, --output FILE` · `-f, --force` | Save a file. Existing files are protected unless you pass `--force`. |
| `--demo` · `--help` · `--version` | Try the bundled patch, see options, or check the version. |

</details>

## JavaScript API

Install with `npm install github:Hugohong258/difftape`. The renderer is ESM with TypeScript declarations and uses no DOM.

```js
import { compare, createScene, renderSVG } from 'difftape'

const [change] = compare(
  'const names = users.map(u => u.name)',
  'const names = users.map(({ name }) => name)',
  { name: 'users.ts' }
)
const scene = createScene(change, { background: 'lagoon', duration: 4 })
const animation = renderSVG(scene)
const share = renderSVG(scene, { editable: false })
const still = renderSVG(scene, { progress: 0.65 })
```

Use `parsePatch(text)` to get hunks from Git. `readProject(animation)` returns the selected patch and render settings. Share copies and stills have no project to read. See the [public types](./src/index.d.ts) for the complete API.

## What goes into a file?

DiffTape processes code locally. The editor has no analytics or upload endpoint.

- **Editable SVGs and edit links** store the selected patch, including deleted lines, context, the full file label and settings. Anyone with the file or link can recover that data. The URL fragment is unencrypted and may remain in browser history. Links support up to 5,600 bytes of project data.
- **Share SVGs** omit the embedded patch and settings. The animation still contains text from both versions, even when a viewer shows only the final frame. Check the code and file path first. Use `--name example.ts` to replace the path. GIFs also show both versions.
- **For only the final code**, use `--still after` or export a PNG at the final state. Review the remaining code and file label too.

- Each input is limited to 2 MiB of UTF-8 text. A clip supports 36 lines per side, 160 display columns, and 1,600 tokens. For a large change, try `git diff -U1 -- path/to/file` or extract a smaller example.
- The parser accepts ordinary unified text hunks. Binary changes, rename-only changes and combined merge diffs have no supported animation. Two-file comparisons normalize line endings and ignore a final newline difference.
- Highlighting uses a small lexer. Complex syntax and font metrics can vary across viewers. If a host blocks SVG or animation, use GIF or PNG. For reduced motion, see the [static fallback in this README](./assets/after.svg).

## Development

```sh
git clone https://github.com/Hugohong258/difftape.git
cd difftape
npm ci --ignore-scripts
npm run build
npm start
```

Run `npm test` for the test suite and `npm run verify` to check the generated editor and examples. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the rendering pipeline and how to add a demo.

[MIT license](./LICENSE) · [CI](https://github.com/Hugohong258/difftape/actions/workflows/ci.yml) · [Report a bug](https://github.com/Hugohong258/difftape/issues/new/choose)
