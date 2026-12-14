<div align="center">
  <h1><img src="./studio/mark.svg" width="32" alt=""> DiffTape</h1>
  <p><strong>把 git diff 变成可以嵌入 README 的 SVG 动画。</strong></p>
  <p>
    <a href="https://hugohong258.github.io/difftape/?lang=zh"><b>在线试用</b></a> ·
    <a href="https://github.com/Hugohong258/difftape/releases/latest/download/DiffTape.html">下载离线版</a> ·
    <a href="#命令行">命令行</a> ·
    <a href="#javascript-接口">JavaScript 接口</a> ·
    <a href="./README.md">English</a>
  </p>
  <a href="https://hugohong258.github.io/difftape/?lang=zh&amp;example=parallel">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="./assets/after.svg">
      <img src="./assets/example.svg" width="760" alt="把两个串行请求改成 Promise.all 并行请求，点击即可编辑示例">
    </picture>
  </a>
  <p><sub>点击图片就能修改示例。同一段 5 秒动画，<a href="./assets/example.svg">SVG 约 16 KB</a>，<a href="./assets/demo.gif">GIF 约 271 KB</a>。</sub></p>
</div>

```sh
git diff | npx -y github:Hugohong258/difftape -o change.svg
```

想在教程里解释一次重构？DiffTape 会把保留下来的代码移到新位置，让删除的内容淡出，再高亮新增行。生成的文件可以像普通图片一样嵌入文档，无需脚本、远程字体或视频播放器。

**SVG 本身也是工程文件。** 把它拖回[编辑器](https://hugohong258.github.io/difftape/?lang=zh)，就能继续改代码、配色和时长。浏览器版可离线使用，命令行版没有第三方运行时依赖。

## 直接试一个例子

| 示例 | 看看改了什么 |
| --- | --- |
| [TypeScript](https://hugohong258.github.io/difftape/?lang=zh&example=parallel) | 把用户和文章两个请求改为并行执行。 |
| [Python](https://hugohong258.github.io/difftape/?lang=zh&example=python) | 把循环改成列表推导式。 |
| [Rust](https://hugohong258.github.io/difftape/?lang=zh&example=rust) | 用迭代器提取首字母。 |
| [CSS](https://hugohong258.github.io/difftape/?lang=zh&example=css) | 用响应式网格替代手动设置的卡片间距。 |
| [中英文混排](https://hugohong258.github.io/difftape/?lang=zh&example=locale) | 中文、标点和表情符号的显示效果。 |
| [多文件补丁](https://hugohong258.github.io/difftape/?lang=zh&example=patch) | 从三个片段中挑一个导出。 |

### 浏览器用法

1. [打开编辑器](https://hugohong258.github.io/difftape/?lang=zh)，粘贴 `git diff` 输出、拖入补丁，或切换到「前后对比」。也可以一次拖入两个源文件，用交换按钮调整顺序。
2. 如果有多处改动，用编辑区下方的选择器切换片段。焦点在编辑框外时，按空格暂停，按左右方向键看改动前后，按 **F** 放大预览。
3. 点击「导出」。写 README 时，把导出的 SVG 放在文档旁边，在 Markdown 中引用文件名。

```md
![并行加载用户资料和文章](./change.svg)
```

| 输出 | 适用场景 | 特点 |
| --- | --- | --- |
| SVG 动画 | README、技术文档、发布说明 | 可缩放、可再次编辑，播放需要宿主支持 SVG 内的 CSS 动画。 |
| GIF 动图 | 聊天、社交平台 | 循环播放，最大 1050 × 900。 |
| PNG 图片 | 幻灯片、截图 | 以 2 倍分辨率保存当前画面。 |
| 可编辑链接 | 请别人调整示例 | 链接自带代码和配置，无需账号和后端。 |

**离线使用**　[下载 DiffTape.html](https://github.com/Hugohong258/difftape/releases/latest/download/DiffTape.html)，用浏览器打开即可。字体、示例和编辑器都包含在这一个文件里。试试把 [demo.svg](https://github.com/Hugohong258/difftape/releases/latest/download/demo.svg) 拖进编辑器，改一下动画时长。关闭标签页前请导出需要保留的改动。

<details>
<summary>查看中文编辑器截图</summary>

![左侧粘贴 Git 补丁，右侧预览代码移到 Promise.all 的效果](./assets/editor-zh.png)

</details>

## 命令行

使用 Node.js 20 或更高版本。从 GitHub 安装还需要 Git。可以先用内置示例生成一张图。

```sh
npx -y github:Hugohong258/difftape --demo -o demo.svg
```

经常使用可以从 GitHub 安装，或克隆仓库后直接运行 `node bin/difftape.js`。直接运行无需安装依赖。

```sh
npm install -g github:Hugohong258/difftape

# 对比两个文件
difftape before.py after.py --background iris --theme paper -o refactor.svg

# 先列出一次提交里的改动，再选第一个片段
git show --format= HEAD | difftape --list
git show --format= HEAD | difftape --hunk 1 -o change.svg

# 重新设置样式，或提取完成后的静态图
difftape change.svg --duration 7 --background alpine -o slower.svg
difftape change.svg --still after -o finished.svg
```

可以输入标准输入流、补丁文件、DiffTape SVG 或两个源文件。默认将 SVG 写到标准输出，Windows 用户建议使用 `-o` 直接保存。补丁含有多处改动时需明确选择，片段编号从 1 开始。

<details>
<summary>全部参数</summary>

| 参数 | 说明 |
| --- | --- |
| `-l, --list` · `-n, --hunk N` | 列出或选择片段。 |
| `--name FILE` · `--context N` | 自定义文件名。对比两个文件时保留 0 至 50 行上下文，默认 3 行。 |
| `--background NAME` | `sunset`、`alpine`、`iris`、`lagoon`、`graphite`、`grid`、`clear` |
| `--theme NAME` | `night`、`paper`、`ocean` |
| `--duration SEC` · `--padding PX` | 2 至 15 秒，默认 5 秒。边距 0 至 160 像素，默认 64。 |
| `--no-highlight` · `--no-numbers` | 隐藏改动高亮或行号。 |
| `--still before` · `--still after` | 输出不含工程数据的静态 SVG。 |
| `--link` | 输出包含所选代码的编辑链接。 |
| `-o, --output FILE` · `-f, --force` | 保存文件。默认保护已有文件，使用 `--force` 才会覆盖。 |
| `--demo` · `--help` · `--version` | 内置示例、帮助、版本。 |

</details>

## JavaScript 接口

通过 `npm install github:Hugohong258/difftape` 安装。渲染器提供 ESM 和 TypeScript 类型声明，无需 DOM。

```js
import { compare, createScene, renderSVG } from 'difftape'

const [change] = compare(
  'const names = users.map(u => u.name)',
  'const names = users.map(({ name }) => name)',
  { name: 'users.ts' }
)
const scene = createScene(change, { background: 'lagoon', duration: 4 })
const animation = renderSVG(scene)
const still = renderSVG(scene, { progress: 0.65 })
```

`parsePatch(text)` 可以解析 Git 补丁，`readProject(svg)` 可以读回片段和渲染配置。完整接口见[类型声明](./src/index.d.ts)。

## 分享前请留意

代码在本机处理，编辑器没有上传接口或统计脚本。**SVG 动画和编辑链接都包含所选片段修改前后的内容**，包括删除行、上下文和显示的文件路径。分享前请检查敏感信息。编辑链接把内容编码在网址的 `#` 之后，未加密，浏览器历史记录可能保留。任何获得链接的人都可以读到代码。链接最多承载 5,600 字节工程数据。

- 每份输入最多 2 MiB，使用 UTF-8。每帧最多 36 行、160 显示列，一个片段最多 1,600 个词法单元。较大改动可用 `git diff -U1 -- 文件路径` 或摘取更小的示例。
- 支持普通统一格式的文本补丁。二进制文件、纯重命名和合并提交的组合差异不生成动画。比较两个源文件时会统一换行符，忽略文件末尾换行的差别。
- 着色采用轻量词法分析，复杂语法和不同设备的字体可能影响显示。平台不支持 SVG 动画时，可以改用 GIF 或 PNG。本页为偏好减少动态效果的读者提供了[静态图片](./assets/after.svg)。

## 开发

```sh
git clone https://github.com/Hugohong258/difftape.git
cd difftape
npm ci --ignore-scripts
npm run build
npm start
```

运行 `npm test` 执行测试，`npm run verify` 还会核对网页和示例是否与源码一致。渲染流程和新增示例的说明见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

[MIT 许可](./LICENSE) · [自动检查](https://github.com/Hugohong258/difftape/actions/workflows/ci.yml) · [反馈问题](https://github.com/Hugohong258/difftape/issues/new/choose)
