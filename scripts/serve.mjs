import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, relative } from 'node:path'
const port = Number(process.env.PORT || 4173)
const root = resolve('dist')
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    let path = decodeURIComponent(url.pathname)
    if (path.endsWith('/')) path += 'index.html'
    const file = resolve(root, '.' + path)
    if (relative(root, file).startsWith('..') || !file.endsWith('.html')) throw Error()
    const content = await readFile(file)
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
    res.end(content)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('没有找到这个景区')
  }
}).listen(port, '127.0.0.1', () => console.log('无锡漫游 http://127.0.0.1:' + port + '/'))
