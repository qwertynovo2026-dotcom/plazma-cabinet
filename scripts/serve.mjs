import { createServer } from 'node:http'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { extname, join, relative, sep } from 'node:path'

// Serve only packaged client files. Never resolve a request path on disk.
const root = fileURLToPath(new URL('../dist/client/', import.meta.url))
const files = new Map()
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const file = join(entry.parentPath, entry.name)
  files.set('/' + relative(root, file).split(sep).join('/'), {
    body: readFileSync(file),
    type: mime[extname(file)] || 'application/octet-stream',
  })
}
if (!files.has('/index.html')) throw new Error('Run npm run build first')
files.set('/', files.get('/index.html'))
const host = '127.0.0.1'
const port = Number(process.argv[2] ?? 4173)
const server = createServer((req, res) => {
  if (req.headers.host !== host + ':' + server.address().port) return res.writeHead(403).end()
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
  const file = files.get(req.url.split('?')[0])
  if (!file) return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': file.type,
    'Content-Length': file.body.length,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  })
  res.end(req.method === 'HEAD' ? undefined : file.body)
})
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE' && !process.argv[2]) server.listen(0, host)
  else throw error
})
server.on('listening', () => {
  console.log('http://' + host + ':' + server.address().port + '/#/orders/853933')
  console.log('Press Ctrl+C to stop.')
})
server.listen(port, host)
