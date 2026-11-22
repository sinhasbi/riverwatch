import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const root = process.cwd()
const require = createRequire(resolve('package.json'))
const { build } = require('esbuild')
const bundle = await build({
  stdin: { contents: "export { getSnapshot } from './server/utils/snapshot.ts'", resolveDir: root },
  bundle: true, write: false, platform: 'node', format: 'esm'
})
globalThis.$fetch = async (url, { query, timeout }) => {
  const res = await fetch(url + '?' + new URLSearchParams(query), { signal: AbortSignal.timeout(timeout) })
  if (!res.ok) throw new Error(String(res.status))
  return res.json()
}
const { getSnapshot } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const data = await getSnapshot()
console.log(JSON.stringify({ source: data.source, stations: data.stations.length, withRain: data.stations.filter(s => s.rain.length).length, withWater: data.stations.filter(s => s.water.length).length, rainAvailable: data.rainAvailable }))
assert.equal(data.source,'live')
assert.ok(data.stations.length > 100)
assert.ok(data.stations.some(s => s.rain.length))
