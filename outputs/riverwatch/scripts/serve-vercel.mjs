import assert from 'node:assert/strict'
import { createReadStream } from 'node:fs'
import { readFile, realpath, stat } from 'node:fs/promises'
import { Server } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const output = fileURLToPath(new URL('../.vercel/output/', import.meta.url))
const functions = join(output, 'functions')
const staticDir = await realpath(join(output, 'static'))
const buildConfig = JSON.parse(await readFile(join(output, 'config.json'), 'utf8'))
assert.equal(buildConfig.version, 3, 'Expected Vercel Build Output API v3')

// Nitro emits aliases to one server. Check the routes actually point to it.
const fallback = await realpath(join(functions, '__fallback.func'))
assert.ok(buildConfig.routes.some(route => route.src === '/(.*)' && route.dest === '/__fallback'))
for (const route of ['/api/snapshot', '/api/flood-history', '/ws']) {
  assert.ok(buildConfig.routes.some(entry => entry.src === route && entry.dest === route), `Missing Vercel route ${route}`)
  assert.equal(await realpath(join(functions, `${route.slice(1)}.func`)), fallback)
}

const { handler, runtime } = JSON.parse(await readFile(join(fallback, '.vc-config.json'), 'utf8'))
assert.match(runtime, /^nodejs\d+\.x$/)
const { default: server } = await import(pathToFileURL(join(fallback, handler)).href)
assert.ok(server instanceof Server, 'Expected the Vercel handler to export an HTTP server')
const [requestHandler] = server.listeners('request')
assert.equal(server.listenerCount('request'), 1, 'Expected one Nitro request handler')
assert.ok(server.listenerCount('upgrade'), 'The Vercel handler is missing WebSocket upgrades')

const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
])

async function serveStatic(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  const candidate = resolve(staticDir, `.${pathname}`)
  if (!candidate.startsWith(staticDir + sep)) return false

  const file = await realpath(candidate).catch(error => {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null
    throw error
  })
  if (!file?.startsWith(staticDir + sep)) return false
  const info = await stat(file)
  if (!info.isFile()) return false

  response.writeHead(200, {
    'Content-Type': contentTypes.get(extname(file)) ?? 'application/octet-stream',
    'Content-Length': info.size,
  })
  if (request.method === 'HEAD') response.end()
  else await pipeline(createReadStream(file), response)
  return true
}

server.removeListener('request', requestHandler)
server.on('request', (request, response) => {
  serveStatic(request, response).then(served => {
    if (!served) return requestHandler.call(server, request, response)
  }).catch(error => {
    if (response.destroyed) return
    if (response.headersSent) return response.destroy()
    response.writeHead(error instanceof URIError ? 400 : 500).end()
    if (!(error instanceof URIError)) console.error(error)
  })
})

const host = process.env.HOST ?? '127.0.0.1'
const port = Number(process.env.PORT ?? 3000)
server.listen(port, host, () => {
  console.log(`Vercel build listening at http://${host}:${server.address().port}`)
})
