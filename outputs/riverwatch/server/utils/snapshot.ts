import { demoSnapshot } from '../../shared/demo'
import type { Snapshot } from '../../shared/river'
import { assembleSnapshot, parseStationCatalog, type StationMetadata } from './assembleSnapshot'
import { fetchWraRows } from './wraRows'

let cache: { snapshot: Snapshot; expires: number } | undefined
let inFlight: Promise<Snapshot> | undefined
let catalog: { expires: number; stations: StationMetadata[] } | undefined

async function fetchStationCatalog() {
  // Keep both attempts within the same time budget as the other feeds.
  const stations = parseStationCatalog(await fetchWraRows('station', 4500))
  if (!stations.length) throw new Error('No valid WRA station metadata')
  return stations
}

async function getStationCatalog() {
  if (catalog && catalog.expires > Date.now()) return catalog
  try {
    const stations = await fetchStationCatalog().catch(() => fetchStationCatalog())
    catalog = { expires: Date.now() + 86400_000, stations }
    return catalog
  } catch (error) {
    if (!catalog) throw error
    console.warn('[Snapshot] Using expired station catalog')
    return catalog
  }
}

async function refreshSnapshot() {
  const [water, stations, rain] = await Promise.allSettled([
    fetchWraRows('water'),
    getStationCatalog(),
    fetchWraRows('rain'),
  ])
  // Wait for every read to settle before allowing a new refresh to run.
  if (water.status === 'rejected') throw water.reason
  if (stations.status === 'rejected') throw stations.reason

  const previous = cache?.snapshot
  const result = assembleSnapshot(
    stations.value.stations,
    water.value,
    rain.status === 'fulfilled' ? rain.value : [],
    Date.now(),
    previous?.source === 'live' ? previous : undefined,
  )
  if (!result) throw new Error('No matching WRA stations with valid water observations')
  if (stations.value.expires <= result.fetchedAt) result.degraded = true
  return result
}

export async function getSnapshot(): Promise<Snapshot> {
  if (inFlight) return inFlight
  if (cache && Date.now() < cache.expires) return cache.snapshot

  inFlight = refreshSnapshot().then(result => {
    if (cache?.snapshot.degraded && !result.degraded) console.info('[Snapshot] Live WRA data restored')
    cache = { snapshot: result, expires: Date.now() + 60_000 }
    return result
  }).catch((error: unknown) => {
    const previous = cache?.snapshot
    const snapshot = { ...(previous ?? demoSnapshot()), degraded: true }
    cache = { snapshot, expires: Date.now() + 30_000 }
    console.warn('[Snapshot] Refresh failed', {
      fallback: snapshot.source === 'live' ? 'last_live' : 'demo',
      fetchedAt: snapshot.fetchedAt,
      error: error instanceof Error ? error.message : String(error),
    })
    return snapshot
  }).finally(() => { inFlight = undefined })

  return inFlight
}
