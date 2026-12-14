import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const host = '127.0.0.1'
const port = Number(process.env.PORT ?? 4173)
const server = createServer(async (req, res) => {
  const route = req.url.split('?')[0]
  if (!['/', '/index.html'].includes(route) || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404).end()
    return
  }
  try {
    const html = await readFile(new URL('../docs/index.html', import.meta.url))
    res
      .writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
      .end(html)
  } catch {
    res.writeHead(500).end('Run npm run build first.')
  }
})
server.listen(port, host, () => console.log(`DiffTape at http://${host}:${server.address().port}/`))
