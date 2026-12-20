import { defineStore } from 'pinia'
import { demoSnapshot } from '~/shared/demo'
import { stationStatus, type MonitorConnection, type Snapshot, type Station, type Status } from '~/shared/river'

const emptyStations: Station[] = []

export const useMonitor = defineStore('monitor', () => {
  const snapshot = shallowRef<Snapshot | null>(null)
  const unavailable = ref(false)
  const selectedId = ref('')
  const query = ref('')
  const filter = ref<Status | 'all'>('all')
  const connection = ref<MonitorConnection>('connecting')
  const statusTime = ref(0)
  const isDemo = computed(() => snapshot.value?.source === 'demo')
  const stations = computed(() => snapshot.value?.stations ?? emptyStations)
  const statuses = computed(() => {
    const reference = isDemo.value ? snapshot.value?.fetchedAt ?? 0 : statusTime.value
    return new Map(stations.value.map(s => [s.id, stationStatus(s, reference)]))
  })
  const visible = computed(() => {
    const term = query.value.trim().toLowerCase()
    return stations.value.filter(s => (filter.value === 'all' || statuses.value.get(s.id) === filter.value)
      && (!term || [s.name, s.river, s.id].some(value => value.toLowerCase().includes(term))))
  })
  const selected = computed(() => stations.value.find(s => s.id === selectedId.value))

  function apply(data: Snapshot) {
    const current = snapshot.value
    // 真實快照優先，並保留已收到的較新實測資料。
    if (current?.source === 'live' && (data.source === 'demo' || data.fetchedAt < current.fetchedAt)) {
      markUnavailable()
      return
    }
    statusTime.value = Date.now()
    snapshot.value = data
    unavailable.value = data.source === 'demo'
    if (selectedId.value && !selected.value) selectedId.value = ''
  }

  function markUnavailable() {
    statusTime.value = Date.now()
    unavailable.value = true
    snapshot.value ??= demoSnapshot(statusTime.value)
  }

  return {
    snapshot,
    unavailable,
    isDemo,
    selectedId,
    query,
    filter,
    connection,
    stations,
    statuses,
    visible,
    selected,
    apply,
    markUnavailable,
  }
})
