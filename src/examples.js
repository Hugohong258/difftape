import { compare, toPatch } from './patch.js'

function sample(name, before, after) {
  return toPatch(compare(before, after, { name, context: 12 })[0])
}

export const examples = {
  parallel: sample(
    'src/profile.ts',
    `async function loadProfile(id) {
  const user = await getUser(id)
  const posts = await getPosts(id)

  return { user, posts }
}`,
    `async function loadProfile(id) {
  const [user, posts] = await Promise.all([
    getUser(id),
    getPosts(id),
  ])

  return { user, posts }
}`,
  ),
  python: sample(
    'scores.py',
    `def top_scores(scores):
    result = []
    for score in scores:
        if score >= 90:
            result.append(score)
    return result`,
    `def top_scores(scores):
    return [
        score for score in scores
        if score >= 90
    ]`,
  ),
  rust: sample(
    'src/lib.rs',
    `fn initials(name: &str) -> String {
    let mut out = String::new();
    for word in name.split_whitespace() {
        if let Some(c) = word.chars().next() {
            out.push(c);
        }
    }
    out
}`,
    `fn initials(name: &str) -> String {
    name.split_whitespace()
        .filter_map(|w| w.chars().next())
        .collect()
}`,
  ),
  css: sample(
    'styles/grid.css',
    `.gallery {
  display: flex;
  flex-wrap: wrap;
}
.card {
  width: 240px;
  margin: 12px;
}`,
    `.gallery {
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(240px, 1fr));
  gap: 24px;
}`,
  ),
  locale: sample(
    'ui/greeting.ts',
    `export function greet(name: string) {
  // 欢迎回来
  return "Hello, " + name + "!"
}`,
    `export function greet(name: string) {
  // 欢迎回来
  return "你好，" + name + "！👋"
}`,
  ),
  patch: `diff --git a/lib/price.js b/lib/price.js
--- a/lib/price.js
+++ b/lib/price.js
@@ -8,3 +8,3 @@
 export function total(items) {
-  return items.reduce((a, b) => a + b)
+  return items.reduce((a, b) => a + b, 0)
 }
@@ -30,3 +30,3 @@
 export function show(price) {
-  return '$' + price
+  return '$' + price.toFixed(2)
 }
diff --git a/test/price.js b/test/price.js
--- a/test/price.js
+++ b/test/price.js
@@ -2,1 +2,5 @@
 import { total } from '../lib/price.js'
+
+test('empty basket', () => {
+  expect(total([])).toBe(0)
+})
`,
}
