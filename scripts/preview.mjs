import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, relative, isAbsolute } from 'node:path'

export function previewServer(directory = 'dist') {
  const root = resolve(directory)
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost')
      let path = decodeURIComponent(url.pathname)
      if (path === '/favicon.ico') {
        res.writeHead(204).end()
        return
      }
      if (path.endsWith('/')) path += 'index.html'
      const file = resolve(root, '.' + path)
      const rel = relative(root, file)
      if (isAbsolute(rel) || rel.startsWith('..') || !file.endsWith('.html')) throw Error()
      const content = await readFile(file)
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
      res.end(content)
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('没有找到这个景区')
    }
  })
}
