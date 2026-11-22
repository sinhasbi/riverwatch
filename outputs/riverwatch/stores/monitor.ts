import { defineStore } from 'pinia'
import { demoSnapshot } from '~/shared/demo'
import { stationStatus, type MonitorConnection, type Snapshot, type Status } from '~/shared/river'
export const useMonitor = defineStore('monitor', () => {
  const snapshot = shallowRef<Snapshot>(demoSnapshot())
  const selectedId = ref('DEMO-4')
  const query = ref('')
  const filter = ref<Status | 'all'>('all')
  const connection = ref<MonitorConnection>('connecting')
  const statusTime = ref(snapshot.value.fetchedAt)
  const statuses = computed(() => new Map(snapshot.value.stations.map(s => [s.id, stationStatus(s, statusTime.value)])))
  const visible = computed(() => {
    const term = query.value.trim().toLowerCase()
    return snapshot.value.stations.filter(s => (filter.value === 'all' || statuses.value.get(s.id) === filter.value)
      && (!term || [s.name, s.river, s.id].some(value => value.toLowerCase().includes(term))))
  })
  const selected = computed(() => snapshot.value.stations.find(s => s.id === selectedId.value))
  function apply(data: Snapshot) {
    // HTTP 和 WebSocket 可能同時回應，較舊的官方快照不應覆蓋新資料。
    if (data.source === snapshot.value.source && data.fetchedAt < snapshot.value.fetchedAt && data.source !== 'demo') return
    statusTime.value = Date.now()
    snapshot.value = data
    if (!selected.value) selectedId.value = (data.stations.find(s => s.name.includes('台北橋') || s.name.includes('臺北橋')) || data.stations[0])?.id ?? ''
  }
  return {
    snapshot,
    selectedId,
    query,
    filter,
    connection,
    statuses,
    visible,
    selected,
    apply
  }
})
