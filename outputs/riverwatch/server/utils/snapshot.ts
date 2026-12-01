import proj4 from 'proj4'
import { demoSnapshot } from '../../shared/demo'
import type { Snapshot, Station, Point } from '../../shared/river'
type Row = Record<string, string | number | boolean | null | undefined>
const source = 'https://opendata.wra.gov.tw/api/v2/'
const resources = {
  water: '73c4c3de-4045-4765-abeb-89f9f9cd5ff0',
  station: 'c4acc691-7416-40ca-9464-292c0c00da92',
  rain: '01a17b56-ba21-72cd-ae77-3d058fe5680f'
}
type Resource = keyof typeof resources
let snapshot: Snapshot | undefined
let inFlight: Promise<Snapshot> | undefined
let catalog: { expires: number; rows: Row[] } | undefined
let nextAttempt = 0
const history = new Map<string, Map<number, number>>()
const text = (value: Row[string]) => String(value ?? '').trim()
const number = (value: Row[string]) => text(value) && Number.isFinite(Number(value)) ? Number(value) : null
function timestamp(value: string) {
  const iso = value.trim().replace(' ', 'T')
  return Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : iso + '+08:00')
}

// API
async function rows(resource: Resource): Promise<Row[]> {
  const startedAt = Date.now()
  const response = await $fetch.raw<unknown>(source + resources[resource], {
    query: { format: 'JSON', limit: 10000 },
    signal: AbortSignal.timeout(9500),
    retry: 0,
    ignoreResponseError: true,
  }).catch((error: unknown) => {
    const cause = error instanceof Error ? error.cause : undefined
    const networkCause = cause instanceof Error ? cause.cause ?? cause : undefined
    const code = networkCause instanceof Error && 'code' in networkCause ? networkCause.code : undefined
    console.warn('[Snapshot] Upstream request failed', {
      resource,
      durationMs: Date.now() - startedAt,
      errorName: error instanceof Error ? error.name : undefined,
      causeName: cause instanceof Error ? cause.name : undefined,
      causeCode: typeof code === 'string' && /^[A-Z0-9_]+$/.test(code) ? code : undefined,
    })
    throw new Error(`WRA ${resource} request failed`)
  })

  const data = response._data
  const validRows = Array.isArray(data)
    ? data.filter((row): row is Row => row !== null && typeof row === 'object' && !Array.isArray(row))
    : []

  if (!response.ok || !validRows.length || (Array.isArray(data) && validRows.length !== data.length)) {
    const reason = !response.ok ? 'http_error'
      : Array.isArray(data) ? (data.length ? 'invalid_rows' : 'empty_dataset')
      : data === undefined || data === null || data === '' ? 'empty_body'
      : 'invalid_format'
    const supportId = typeof data === 'string'
      ? data.match(/Your support ID is:\s*(\d{1,32})\b/i)?.[1]
      : undefined
    console.warn('[Snapshot] Upstream response issue', {
      resource,
      reason,
      status: response.status,
      contentType: response.headers.get('content-type'),
      contentLength: response.headers.get('content-length'),
      bodyBytes: typeof data === 'string' ? Buffer.byteLength(data) : undefined,
      retryAfter: response.headers.get('retry-after'),
      durationMs: Date.now() - startedAt,
      supportId,
      rowCount: Array.isArray(data) ? data.length : undefined,
      validRowCount: validRows.length,
    })
    if (!response.ok || !validRows.length) throw new Error(`WRA ${resource}: ${reason}`)
  }
  return validRows
}
async function stations() {
  if (catalog && catalog.expires > Date.now()) return catalog.rows
  try {
    const data = await rows('station')
    catalog = { expires: Date.now() + 86400_000, rows: data }
    return data
  } catch (err) {
    if (catalog) {
      console.warn('[Snapshot] Using expired station catalog')
      return catalog.rows
    }
    throw err
  }
}
function addPoint(target: Map<string, Map<number, number>>, id: string, time: number, value: number | null) {
  if (!id || !Number.isFinite(time) || value === null) return
  if (!target.has(id)) target.set(id, new Map())
  target.get(id)!.set(time, value)
}
function extract(target: Map<string, Map<number, number>>, id: string, oldest: number): Point[] {
  const points = target.get(id)
  return points ? [...points].filter(([t]) => t >= oldest).sort((a, b) => a[0] - b[0]) : []
}
async function refresh(): Promise<Snapshot> {
  const now = Date.now()
  const [water, meta, rainResult] = await Promise.all([
    rows('water'), stations(), rows('rain').catch(() => {
      console.warn('[Snapshot] Continuing without rainfall data')
      return null
    })
  ])
  const cutoff = now - 48 * 3600_000
  for (const [id, points] of history) {
    for (const time of points.keys()) if (time < cutoff) points.delete(time)
    if (!points.size) history.delete(id)
  }
  // 先處理水位
  const reported = new Set<string>()
  for (const row of water) {
    const id = text(row.stationid)
    const time = timestamp(text(row.datetime))
    const level = number(row.waterlevel)
    if (!id || text(row.checkresult).toLowerCase() === 'false' || !Number.isFinite(time) || time > now + 600_000 || level === null || level <= -999 || time < cutoff) continue
    reported.add(id)
    addPoint(history, id, time, level)
  }

  // 再處理降雨
  const rain = new Map<string, Map<number, number>>()
  for (const row of rainResult ?? []) {
    const day = text(row.date).split('T')[0]?.replaceAll('/', '-').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3')
    const hour = text(row.time)
    const time = timestamp(day + 'T' + (/^\d{1,2}$/.test(hour) ? hour.padStart(2, '0') + ':00' : hour.replace(/^(\d{2})(\d{2})$/, '$1:$2')))
    const amount = number(row.value)
    if (amount !== null && amount >= 0 && time <= now) addPoint(rain, text(row.locationid).replace(/^C(?=\d)/, ''), time, amount)
  }

  // 對上測站名稱組合
  const mercator = '+proj=tmerc +lat_0=0 +lon_0=121 +k=0.9999 +x_0=250000 +y_0=0 +ellps=GRS80 +units=m +no_defs'
  const seen = new Set<string>()
  const result: Station[] = []
  for (const row of meta) {
    const id = text(row.basinidentifier)
    if ((!reported.has(id) && !history.has(id)) || seen.has(id) || text(row.observationstatus).includes('已廢')) continue
    const [x, y] = text(row.locationbytwd97_xy).split(/[\s,]+/).map(Number)
    if (x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) continue
    const [lng, lat] = proj4(mercator, 'EPSG:4326', [x, y])
    if (lat === undefined || lng === undefined || lat < 21.5 || lat > 26.5 || lng < 117.5 || lng > 123.5) continue
    seen.add(id)
    result.push({
      id,
      name: text(row.observatoryname).replace(/\(即時\)/g, '') || id,
      river: text(row.rivername) || '其他河川', lng, lat,
      thresholds: [
        number(row.alertlevel1),
        number(row.alertlevel2),
        number(row.alertlevel3)],
      water: extract(history, id, cutoff),
      rain: extract(rain, id, cutoff)
    })
  }
  if (!result.length) {
    console.warn('[Snapshot] No matching WRA stations', {
      waterRowCount: water.length,
      stationRowCount: meta.length,
      reportedStationCount: reported.size,
    })
    throw new Error('No matching WRA stations')
  }
  return { stations: result, source: 'live', fetchedAt: now, rainAvailable: Boolean(rainResult) }
}
export async function getSnapshot(): Promise<Snapshot> {
  const now = Date.now()
  if (inFlight) return inFlight
  if (snapshot && now < nextAttempt) return snapshot
  inFlight = refresh().then(result => {
    nextAttempt = Date.now() + 60_000
    return snapshot = result
  }).catch((error: unknown) => {
    nextAttempt = Date.now() + 30_000
    const fallback = snapshot?.source === 'live' ? snapshot : demoSnapshot()
    console.warn('[Snapshot] Refresh failed; serving fallback', {
      fallback: fallback.source === 'live' ? 'last_live' : 'demo',
      errorName: error instanceof Error ? error.name : undefined,
    })
    return snapshot = { ...fallback, degraded: true }
  }).finally(() => { inFlight = undefined })
  return inFlight
}
