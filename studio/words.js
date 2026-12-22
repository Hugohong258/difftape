const messages = {
  tagline: ['Git diff to animated SVG', '把代码改动变成动画'],
  cli: ['Command line guide', '命令行指南'],
  export: ['Export', '导出'],
  shareSvg: ['Share SVG', '分享版 SVG'],
  shareSvgNote: ['Animation only · no project data', '仅含动画，不含工程数据'],
  svg: ['Editable SVG', '可编辑 SVG'],
  svgNote: ['Stores the patch, including deletions', '内嵌源码，含删除行，可重新编辑'],
  saveSvg: ['Save editable SVG', '保存可编辑 SVG'],
  projectNote: [
    'This SVG stores the selected patch, including deleted lines, context and the file path. Anyone with the file can read and reopen it. For a README, use Share SVG after checking both versions for sensitive text.',
    '文件会保存所选片段的完整补丁，包括删除行、上下文和文件路径。拿到文件的人都能读出源码并重新编辑。写 README 时，建议先检查两版代码和路径，再导出分享版 SVG。',
  ],
  gif: ['Animated GIF', 'GIF 动图'],
  gifNote: ['For chats and social posts', '适合聊天和社交平台'],
  png: ['PNG image', 'PNG 图片'],
  pngNote: ['Current frame · 2× resolution', '当前画面，2 倍分辨率'],
  copy: ['Copy editable SVG', '复制可编辑 SVG'],
  copyShare: ['Copy share SVG', '复制分享版 SVG'],
  markdown: ['Copy Markdown for share SVG', '复制分享版的 Markdown 引用'],
  editLink: ['Share an editable link', '分享可编辑链接'],
  copyLink: ['Copy link', '复制链接'],
  shareNote: [
    'This link stores the selected patch, including deleted lines, context and the file path. Anyone with the link can read the code. Browsers may keep it in history. Check for secrets first.',
    '链接含所选片段的源码，包括删除行、上下文和文件路径。任何拿到链接的人都能查看这些内容，浏览器历史记录也可能保留链接。请先检查是否含有敏感信息。',
  ],
  tooLong: [
    'Too large for a link. Save an editable SVG to keep the project.',
    '片段过长，无法生成链接。请用可编辑 SVG 保存工程。',
  ],
  badLink: ['This editing link is invalid or incomplete.', '编辑链接无效或不完整。'],
  copyCommand: ['Copy command', '复制命令'],
  privacyExport: [
    'All animations show deleted code. Check both versions and the file path before sharing.',
    '所有动画都会显示删除行。分享前请检查改动前后的代码和文件路径。',
  ],
  source: ['Source', '源代码'],
  examples: ['Examples', '示例'],
  import: ['Import', '导入'],
  importTip: [
    'Open a patch, an editable DiffTape SVG or two source files',
    '打开补丁、可编辑的 DiffTape SVG 或两个源文件',
  ],
  git: ['Git diff', 'Git 补丁'],
  pair: ['Before & after', '前后对比'],
  paste: ['Paste from clipboard', '粘贴剪贴板内容'],
  reset: ['Reset example', '重置示例'],
  patchPlaceholder: ['Paste a unified git diff…', '粘贴 git diff 输出…'],
  beforePlaceholder: ['Original code…', '修改前的代码…'],
  afterPlaceholder: ['Revised code…', '修改后的代码…'],
  name: ['File name', '文件名'],
  swap: ['Swap before and after', '交换修改前后'],
  before: ['Before', '修改前'],
  after: ['After', '修改后'],
  choose: ['Select one change to export', '选择要导出的片段'],
  preview: ['Preview', '动画预览'],
  expand: ['Expand preview', '放大预览'],
  close: ['Close', '关闭'],
  play: ['Play', '播放'],
  pause: ['Pause', '暂停'],
  scrub: ['Seek through animation', '调整播放位置'],
  loop: ['Loop preview', '循环预览'],
  customize: ['Customize animation', '自定义动画'],
  background: ['Background', '背景'],
  theme: ['Code theme', '代码主题'],
  duration: ['Duration', '时长'],
  padding: ['Padding', '边距'],
  numbers: ['Line numbers', '行号'],
  highlight: ['Highlights', '高亮改动'],
  night: ['Midnight', '夜幕'],
  paper: ['Paper', '白纸'],
  ocean: ['Deep sea', '深海'],
  sunset: ['Sunset', '落日'],
  alpine: ['Alpine', '远山'],
  iris: ['Iris', '鸢尾'],
  lagoon: ['Lagoon', '碧波'],
  graphite: ['Graphite', '石墨'],
  grid: ['Grid', '方格纸'],
  clear: ['Transparent', '透明'],
  local: ['Your code stays on this device', '代码仅在本机处理'],
  offline: ['Save offline app', '保存离线版'],
  keys: ['Shortcuts', '快捷键'],
  encoding: ['Encoding GIF…', '正在生成 GIF…'],
  cancel: ['Cancel', '取消'],
  drop: ['Drop a patch, an editable SVG or two source files', '拖入补丁、可编辑 SVG 或两个源文件'],
  undo: ['Undo', '撤销'],
  invalid: ['Check your input', '请检查输入'],
  repair: ['Recount hunk lines', '修正片段行数'],
  parallel: ['Parallel requests', '并行请求'],
  python: ['List comprehension', '列表推导式'],
  rust: ['Iterator chain', '迭代器链'],
  css: ['Responsive grid', '响应式网格'],
  locale: ['Unicode greeting', '多语言问候'],
  patch: ['Multiple changes', '多处改动'],
  loaded: ['Example loaded', '已载入示例'],
  imported: ['Imported locally', '已在本机导入'],
  restored: ['Project restored', '已还原可编辑项目'],
  converted: ['Patch created from the two snippets', '已将两段代码转为补丁'],
  previousDraft: [
    'No valid comparison. Showing the previous patch.',
    '当前对比无法生成补丁，已显示先前的补丁。',
  ],
  pasted: ['Pasted from clipboard', '已粘贴'],
  fixDone: ['Updated hunk counts', '已修正行数'],
  clipboard: [
    'Clipboard unavailable. Paste directly into the editor.',
    '无法读取剪贴板，请直接粘贴到编辑框中。',
  ],
  copied: ['Copied to clipboard', '已复制到剪贴板'],
  copyError: ['Copy failed. Try the download instead.', '复制失败，请尝试下载。'],
  mdNote: [
    'Markdown copied. Save the share SVG beside your README.',
    '引用已复制。请把分享版 SVG 下载到 README 所在目录。',
  ],
  failed: [
    'Export failed. Try a smaller change or use SVG.',
    '导出失败，请缩小代码片段或改用 SVG。',
  ],
  badFiles: [
    'Choose one unified patch, one editable DiffTape SVG or a pair of source files.',
    '请选择一份统一格式补丁、一个可编辑的 DiffTape SVG 或两个源文件。',
  ],
  large: ['Each file must be UTF-8 text up to 2 MiB.', '每个文件须为不超过 2 MiB 的 UTF-8 文本。'],
  smaller: [
    'Choose a smaller change. A frame fits 36 lines and 160 columns.',
    '请选择更小的片段，每帧最多容纳 36 行、160 列。',
  ],
  same: ['Change one of the snippets to see a comparison.', '请修改任意一边的代码，预览差异。'],
  malformed: [
    'Paste a git diff with an @@ header and keep the space before unchanged lines. Or use two snippets.',
    '请粘贴带 @@ 行的 git diff，并保留未修改行开头的空格。也可以使用前后对比。',
  ],
  noProject: [
    'Open an editable DiffTape SVG. Share copies and stills cannot be reopened.',
    '此文件没有有效的工程数据。请打开可编辑 SVG，分享版和静态图无法重新编辑。',
  ],
  tooMany: [
    'For a large comparison, generate a patch with git diff first.',
    '较大的文件请先用 git diff 生成补丁。',
  ],
  unsafe: [
    'Remove unsupported control characters from the selection.',
    '请移除片段中的控制字符或方向控制符。',
  ],
  cliIntro: [
    'Try the CLI with Node.js 20+ and Git. The first run downloads DiffTape from GitHub.',
    '需要 Node.js 20 或更高版本及 Git。首次运行会从 GitHub 下载 DiffTape。',
  ],
  cliPipe: [
    'The default SVG stores the patch. Use --no-metadata for a share copy. Both animations show deleted code.',
    '默认 SVG 会内嵌补丁。用 --no-metadata 生成分享版。两种动画都会显示删除行。',
  ],
  cliMulti: [
    'Multiple changes? Use --list first, then --hunk 2 to render just the second one.',
    '如果有多处改动，先用 --list 查看，再用 --hunk 2 单独渲染第 2 处。',
  ],
  docs: ['Full CLI reference on GitHub', '在 GitHub 查看命令行用法'],
  toggle: ['Play or pause', '播放或暂停'],
  skip: ['Jump to before or after', '跳到修改前或修改后'],
  shortcutsIntro: [
    'When the editor is not focused, use these keys to inspect a change.',
    '编辑框未聚焦时，可以使用这些按键查看改动。',
  ],
  tip: [
    'Drop an editable SVG here to continue editing. Changes are kept only in this tab.',
    '把可编辑 SVG 拖回页面即可继续编辑。当前改动仅保留在此标签页。',
  ],
  space: ['Space', '空格'],
  second: ['s', '秒'],
  ready: ['Preview ready', '预览就绪'],
}

export let language = navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
const choice = new URLSearchParams(location.search).get('lang')
if (choice === 'en' || choice === 'zh') language = choice

export const t = (key) => messages[key]?.[language === 'zh' ? 1 : 0] ?? key
export function label(el, key) {
  el.dataset.tip = key
  el.title = t(key)
  el.setAttribute('aria-label', t(key))
}
export function translate(toggle = false) {
  if (toggle) language = language === 'zh' ? 'en' : 'zh'
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en'
  document.title = 'DiffTape — ' + t('tagline')
  document.querySelector('#lang span').textContent = language === 'zh' ? 'EN' : '中文'
  for (const el of document.querySelectorAll('[data-msg]')) el.textContent = t(el.dataset.msg)
  for (const el of document.querySelectorAll('[data-tip]')) label(el, el.dataset.tip)
  for (const el of document.querySelectorAll('[data-label]'))
    el.setAttribute('aria-label', t(el.dataset.label))
  for (const el of document.querySelectorAll('[data-placeholder]'))
    el.placeholder = t(el.dataset.placeholder)
}

export function errorText(error) {
  const msg = error.message
  if (language === 'en') return msg
  if (/SVG|project/.test(msg)) return t('noProject')
  if (/MiB|Binary|encoded/.test(msg)) return t('large')
  if (/Large comparison|Too many lines/.test(msg)) return t('tooMany')
  if (/36|160|too long|tokens/.test(msg)) return t('smaller')
  if (/No code/.test(msg)) return t('same')
  if (/control characters/.test(msg)) return t('unsafe')
  if (/hunk|@@|No text/.test(msg)) return t('malformed')
  return msg
}
