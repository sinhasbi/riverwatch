import proj4 from 'proj4'
import type { Point, Snapshot, Station } from '../../shared/river'
import type { WraRow } from './wraRows'

export type StationMetadata = Omit<Station, 'water' | 'rain'>
type Series = Map<string, Map<number, number>>

const mercator = '+proj=tmerc +lat_0=0 +lon_0=121 +k=0.9999 +x_0=250000 +y_0=0 +ellps=GRS80 +units=m +no_defs'
const historyWindow = 48 * 3600_000

function text(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : ''
}

function number(value: unknown): number | null {
  const raw = text(value)
  if (!raw) return null
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : null
}

function timestamp(value: string): number {
  const iso = value.trim().replace(' ', 'T')
  return Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : iso + '+08:00')
}

export function parseStationCatalog(rows: WraRow[]): StationMetadata[] {
  const catalog = new Map<string, StationMetadata>()

  for (const row of rows) {
    const id = text(row.basinidentifier)
    if (!id || catalog.has(id) || text(row.observationstatus).includes('已廢')) continue

    const [easting, northing] = text(row.locationbytwd97_xy).split(/[\s,]+/)
    const x = number(easting)
    const y = number(northing)
    if (x === null || y === null) continue

    const [lng, lat] = proj4(mercator, 'EPSG:4326', [x, y])
    if (lat === undefined || lng === undefined || !Number.isFinite(lat) || !Number.isFinite(lng)) continue
    if (lat < 21.5 || lat > 26.5 || lng < 117.5 || lng > 123.5) continue

    catalog.set(id, {
      id,
      name: text(row.observatoryname).replace(/\(即時\)/g, '').trim() || id,
      river: text(row.rivername) || '其他河川',
      lat,
      lng,
      thresholds: [number(row.alertlevel1), number(row.alertlevel2), number(row.alertlevel3)],
    })
  }

  return [...catalog.values()]
}

function addPoint(series: Series, id: string, time: number, value: number) {
  const points = series.get(id)
  if (points) points.set(time, value)
  else series.set(id, new Map([[time, value]]))
}

function waterSeries(rows: WraRow[], cutoff: number, now: number): Series {
  const series: Series = new Map()
  for (const row of rows) {
    const id = text(row.stationid)
    const time = timestamp(text(row.datetime))
    const level = number(row.waterlevel)
    if (!id || row.checkresult === false || text(row.checkresult).toLowerCase() === 'false') continue
    if (level === null || level <= -999 || !Number.isFinite(time) || time < cutoff || time > now) continue
    addPoint(series, id, time, level)
  }
  return series
}

function rainSeries(rows: WraRow[], cutoff: number, now: number): Series {
  const series: Series = new Map()
  for (const row of rows) {
    const id = text(row.locationid).replace(/^C(?=\d)/i, '')
    const day = text(row.date).split(/[T ]/, 1)[0]?.replaceAll('/', '-').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3')
    const hour = text(row.time)
    const clock = /^\d{1,2}$/.test(hour) ? hour.padStart(2, '0') + ':00' : hour.replace(/^(\d{2})(\d{2})$/, '$1:$2')
    const time = timestamp(`${day}T${clock}`)
    const amount = number(row.value)
    if (!id || amount === null || amount < 0 || !Number.isFinite(time) || time < cutoff || time > now) continue
    addPoint(series, id, time, amount)
  }
  return series
}

function sortedPoints(points?: Map<number, number>): Point[] {
  return points ? [...points].sort(([first], [second]) => first - second) : []
}

export function assembleSnapshot(
  catalog: StationMetadata[],
  waterRows: WraRow[],
  rainRows: WraRow[],
  fetchedAt: number,
  previous?: Snapshot,
): Snapshot | undefined {
  const cutoff = fetchedAt - historyWindow
  const water = waterSeries(waterRows, cutoff, fetchedAt)
  if (!catalog.some(station => water.has(station.id))) return undefined

  const rain = rainSeries(rainRows, cutoff, fetchedAt)
  const history = new Map(previous?.stations.map(station => [station.id, station.water]))
  const stations: Station[] = []

  for (const station of catalog) {
    const points = new Map(history.get(station.id)?.filter(([time]) => time >= cutoff))
    for (const [time, level] of water.get(station.id) ?? []) points.set(time, level)
    if (!points.size) continue

    stations.push({ ...station, water: sortedPoints(points), rain: sortedPoints(rain.get(station.id)) })
  }

  return { stations, source: 'live', fetchedAt, rainAvailable: stations.some(station => station.rain.length > 0) }
}
