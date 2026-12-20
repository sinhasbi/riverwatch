import assert from 'node:assert/strict'

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:3000')

async function get(path) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(22000) })
  assert.equal(response.status, 200, `HTTP ${response.status}`)
  return response
}

function requestSocket() {
  const url = new URL('/ws', base)
  url.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:'
  const socket = new WebSocket(url)
  let timer
  return new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('WebSocket timeout')), 18000)
    socket.onopen = () => socket.send('snapshot')
    socket.onerror = () => reject(new Error('WebSocket connection failed'))
    socket.onclose = () => reject(new Error('WebSocket closed before snapshot'))
    socket.onmessage = event => resolve(event.data)
  }).finally(() => {
    clearTimeout(timer)
    socket.close()
  }).then(JSON.parse)
}

function checkSnapshot(data) {
  assert.equal(data.source, 'live', data.error ?? 'Expected live source')
  assert.ok(!data.degraded, 'Serving a previous snapshot')
  const age = Date.now() - data.fetchedAt
  assert.ok(Number.isFinite(data.fetchedAt) && age >= -10000 && age < 90000, 'Unexpected fetch time')
  assert.ok(Array.isArray(data.stations) && data.stations.length, 'Missing stations')
  let latest = 0
  let rainCount = 0
  const inRange = time => Number.isFinite(time) && time >= data.fetchedAt - 48 * 3600000 && time <= data.fetchedAt
  const ids = new Set()
  for (const station of data.stations) {
    const { id, lat, lng, name, water, rain } = station
    assert.ok(id && !/^DEMO-/i.test(id) && !ids.has(id) && name, 'Invalid station')
    ids.add(id)
    assert.ok(Number.isFinite(lat) && Number.isFinite(lng) && lat >= 21.5 && lat <= 26.5 && lng >= 117.5 && lng <= 123.5, id)
    assert.ok(Array.isArray(water) && water.length && Array.isArray(rain), id)
    for (const [time, value] of water) {
      assert.ok(inRange(time) && Number.isFinite(value), id)
      latest = Math.max(latest, time)
    }
    for (const [time, value] of rain) {
      assert.ok(inRange(time) && Number.isFinite(value) && value >= 0, id)
      rainCount++
    }
  }
  console.log(`${ids.size} stations, latest water ${new Date(latest).toISOString()}, ${rainCount} rain points`)
  assert.ok(Date.now() - latest <= 3 * 3600000, 'No recent water measurements')
  assert.ok(data.rainAvailable && rainCount, 'No matched rainfall measurements')
  return data
}

async function checkFlood() {
  const archive = await (await get('/api/flood-history')).text()
  assert.match(archive, /<kml\b/, 'Missing KML')
  const events = archive.split(/<Document\b/).filter(section =>
    /<name>\s*(?:<!\[CDATA\[)?\d{2,3}-\d{2}-\d{2}/.test(section) &&
    /<Polygon\b/.test(section) && /<coordinates>\s*[-\d.]+,[-\d.]+/.test(section))
  assert.ok(events.length, 'Missing dated flood polygons')
  console.log(`${events.length} dated flood documents with coordinates`)
}

const checks = {
  '/api/snapshot': async () => checkSnapshot(await (await get('/api/snapshot')).json()),
  '/ws': async () => checkSnapshot(await requestSocket()),
  '/api/flood-history': checkFlood,
}
const results = await Promise.all(Object.entries(checks).map(async ([path, check]) => {
  try {
    const result = await check()
    console.log('PASS', path)
    return result
  } catch (error) {
    console.error('FAIL', path, error.message, error.cause?.message ?? '')
    process.exitCode = 1
  }
}))
const [http, ws] = results
if (http && ws && JSON.stringify(http) !== JSON.stringify(ws)) {
  console.error('FAIL HTTP and WebSocket snapshots differ')
  process.exitCode = 1
}
