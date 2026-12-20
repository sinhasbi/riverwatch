import Feature from 'ol/Feature'
import KML from 'ol/format/KML'
import Polygon from 'ol/geom/Polygon'
import { fromLonLat } from 'ol/proj'

interface FloodEvent {
  name: string
  features: Feature[]
}

function createDemoFeatures(): Feature[] {
  // 在近海放置幾何範例，避開實際聚落。
  const ring = [
    [119.89, 23.12], [119.93, 23.10], [119.98, 23.13],
    [119.96, 23.17], [119.91, 23.16], [119.89, 23.12],
  ].map(point => fromLonLat(point))
  return [new Feature(new Polygon([ring]))]
}

function parseHistory(archive: string) {
  // 官方 KML 使用 xsi:schemaLocation，但根元素未宣告 xsi。
  const xml = archive.replace(/<kml\b[^>]*>/, root =>
    /\bxmlns:xsi\s*=/.test(root)
      ? root
      : root.replace(/>$/, ' xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'),
  )
  const document = new DOMParser().parseFromString(xml, 'application/xml')
  if (document.getElementsByTagNameNS('*', 'parsererror').length) throw new Error('Invalid KML')

  // OpenLayers 仍會解析 KML 的共享樣式，先移除它們以避免載入外部圖示。
  for (const style of document.querySelectorAll('Style, StyleMap')) style.remove()
  const format = new KML({ extractStyles: false })
  const byDate = new Map<string, FloodEvent[]>()
  for (const event of document.getElementsByTagNameNS('*', 'Document')) {
    const name = Array.from(event.children).find(child => child.localName === 'name')?.textContent?.trim()
    // 使用事件名稱的民國年月日，未註明完整日期的調查不列入。
    const match = name?.match(/^(\d{2,3})-(\d{2})-(\d{2})(?!\d)/)
    if (!name || !match) continue
    const date = `${Number(match[1]) + 1911}-${match[2]}-${match[3]}`
    const features = format.readFeatures(event, { featureProjection: 'EPSG:3857' })
      .filter(feature => feature.getGeometry())
    if (!features.length) continue

    // 各資料夾可能重複使用同一個 Placemark ID。
    for (const feature of features) feature.setId(undefined)
    const events = byDate.get(date) ?? []
    events.push({ name: name.slice(match[0].length).trim() || name, features })
    byDate.set(date, events)
  }

  if (!byDate.size) throw new Error('No dated flood events')
  return byDate
}

export function useFloodHistory() {
  const history = shallowRef(new Map<string, FloodEvent[]>())
  const date = ref('')
  const loading = ref(true)
  const isDemo = ref(false)
  const controller = new AbortController()
  const demoFeatures = createDemoFeatures()

  const dates = computed(() => [...history.value.keys()].sort().reverse())
  const events = computed(() => history.value.get(date.value) ?? [])
  const features = computed(() => isDemo.value
    ? demoFeatures
    : events.value.flatMap(event => event.features))

  async function load() {
    loading.value = true
    try {
      const archive = await $fetch<string>('/api/flood-history', {
        responseType: 'text',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
        retry: 0,
      })
      if (controller.signal.aborted) return
      history.value = parseHistory(archive)
      date.value = dates.value[0] ?? ''
      isDemo.value = false
    } catch {
      if (!controller.signal.aborted) isDemo.value = true
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }

  onMounted(load)
  onBeforeUnmount(() => controller.abort())
  return { date, dates, events, features, loading, isDemo, reload: load }
}
