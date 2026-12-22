# Contributing to DiffTape

A useful patch can be as small as a three-line example that currently renders badly. Please use synthetic code and strip private file paths, credentials and other sensitive data from examples. Edited SVGs and playground links can contain deleted lines.

## Work locally

Use Node.js 20+ and npm. The CLI works straight from a checkout. The bundled browser editor and the GIF tests use development dependencies.

```sh
npm ci --ignore-scripts
npm run build
npm start
```

Open the loopback address printed by the server. Run `npm run build` after editing the source, then refresh the page. For UI changes, check a narrow viewport, keyboard controls and the reduced-motion preference.

When changing export behavior, try the parallel requests example in both languages.

- Download **Share SVG** and check that the Markdown reference matches its file name. Both states should play and the file should contain no `<metadata>`. Importing it should leave the current draft intact.
- Try saving and copying **Editable SVG**, pressing Ctrl/⌘ + Enter, and copying an edit link. Check the warning before confirming. Cancel once, then confirm and reopen the editable file.
- Save the offline editor and repeat the export with networking disabled.

## Where to look

| File | Responsibility |
| --- | --- |
| [src/patch.js](./src/patch.js) | Parse unified patches. Compare two texts with a bounded longest common subsequence table. Keep disjoint hunks separate. |
| [src/tokens.js](./src/tokens.js) | Measure display cells, highlight tokens, match nearby code and detect intersecting paths. |
| [src/render.js](./src/render.js) | Lay out one hunk and turn it into a scene. Only this hunk is available to the export functions. |
| [src/motion.js](./src/motion.js) | Use the same timing curves for CSS animation and deterministic static frames. |
| [src/project.js](./src/project.js) | Validate options and decode editable SVG metadata or links as data. Avoid attaching imported SVG markup to the DOM. |
| [studio](./studio) | Editor, translations, playback, download and raster export. |
| [bin/difftape.js](./bin/difftape.js) | Node.js command line, input limits and file output. |

## Add an example

1. Add an original before/after pair to [src/examples.js](./src/examples.js). Keep it legible on a phone and demonstrate one idea.
2. Add an English and Chinese label in [studio/words.js](./studio/words.js) and the matching short language label in [studio/app.js](./studio/app.js).
3. Open `/?example=yourKey` in the local editor. Check both endpoints and the transition between them.

## Before opening a pull request

- Reproduce the behavior with the smallest useful test. Keep the renderer usable without a browser and the CLI free of runtime dependencies.
- Run `npm run format`, `npm test` and `npm run build`. Include any changed generated files in `docs/index.html` and `assets/`. The HTML contains the application, fonts, example data and third-party license notices.
- Run `npm run verify` after staging your changes. It reruns the tests and checks that a rebuild leaves the tracked outputs unchanged.
- Describe the behavior you changed and how you verified it. For visual changes, include a small example or screenshot without private information.

DiffTape is distributed under the [MIT license](./LICENSE). The bundled editor includes [gifenc](https://github.com/mattdesl/gifenc) under MIT and the Latin subsets of [Geist](https://github.com/vercel/geist-font) and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) under the SIL Open Font License.
