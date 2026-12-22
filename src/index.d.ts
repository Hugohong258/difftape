/** A single text change. Each row includes its unified diff prefix. */
export interface Hunk {
  name: string
  oldStart: number
  newStart: number
  rows: string[]
}
export interface RenderOptions {
  theme: 'night' | 'paper' | 'ocean'
  background: 'sunset' | 'alpine' | 'iris' | 'lagoon' | 'graphite' | 'grid' | 'clear'
  /** Loop length in seconds, between 2 and 15. */
  duration: number
  /** Frame padding in pixels, from 0 to 160. */
  padding: number
  numbers: boolean
  highlight: boolean
}
export interface Project {
  patch: string
  options: RenderOptions
}
declare const sceneId: unique symbol
export interface Scene {
  readonly [sceneId]: true
  readonly width: number
  readonly height: number
  readonly hunk: Hunk
  readonly options: Readonly<RenderOptions>
}

export const defaults: Readonly<RenderOptions>
export const backgrounds: readonly RenderOptions['background'][]
export const themes: Readonly<Record<RenderOptions['theme'], Readonly<Record<string, string>>>>
export function parsePatch(input: string): Hunk[]
export function toPatch(hunk: Hunk): string
export function snippets(hunk: Hunk): { before: string; after: string }
export function counts(hunk: Hunk): { added: number; removed: number }
export function compare(
  before: string,
  after: string,
  options?: { name?: string; context?: number },
): Hunk[]
export function createScene(hunk: Hunk, settings?: Partial<RenderOptions>): Scene
export function renderSVG(
  scene: Scene,
  options?: {
    /** Omit to animate. Set 0–1 for a still with no editing metadata. */
    progress?: number
    /** Defaults to true. False omits the project and limits the title to the displayed
     * path. The animation still contains both versions, including deleted code. */
    editable?: boolean
  },
): string
export function readProject(svg: string): Project
/** The URL contains both versions of the selected code. */
export function editLink(scene: Scene): string
export function fromFragment(hash: string): Project
