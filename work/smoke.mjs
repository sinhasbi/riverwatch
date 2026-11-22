import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const url = 'http://127.0.0.1:4317'
const app = spawn(process.execPath, ['.output/server/index.mjs'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: '4317' }, stdio: 'inherit'
})
try {
  let home
  for (let i = 0; i < 50 && !home; i++) {
    home = await fetch(url).catch(() => null)
    if (!home) await new Promise(r => setTimeout(r, 200))
  }
  assert.ok(home?.ok)
  assert.match(await home.text(), /智慧河川監控平台/)
  const res = await fetch(url + '/api/snapshot')
  assert.ok(res.ok)
  const snapshot = await res.json()
  assert.ok(snapshot.stations.length > 0)
  console.log('HTTP', JSON.stringify({ source: snapshot.source, stations: snapshot.stations.length, withRain: snapshot.stations.filter(s => s.rain.length).length, withWater: snapshot.stations.filter(s => s.water.length).length, rainAvailable: snapshot.rainAvailable }))
  const ws = new WebSocket('ws://127.0.0.1:4317/ws')
  const delay = AbortSignal.timeout(16000)
  delay.addEventListener('abort', () => ws.close(), { once: true })
  await once(ws, 'open', { signal: delay })
  ws.send('snapshot')
  const [event] = await once(ws, 'message', { signal: delay })
  const packet = JSON.parse(event.data)
  assert.equal(packet.source, snapshot.source)
  assert.equal(packet.stations.length, snapshot.stations.length)
  console.log('PASS SSR, HTTP, and WebSocket')
  ws.close()
} finally { app.kill() }
