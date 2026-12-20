<script setup lang="ts">
import { Activity, CloudRain, MapPin, TriangleAlert } from 'lucide-vue-next'

const props = defineProps<{ hours: number; rainTotal: string }>()
const monitor = useMonitor()
const metrics = computed(() => [
  { label: '監測測站', value: monitor.snapshot ? monitor.stations.length : '—', unit: '站', icon: MapPin, color: 'blue' },
  { label: '有水位紀錄', value: monitor.snapshot ? monitor.stations.filter(station => station.water.length).length : '—', unit: '站', icon: Activity, color: 'green' },
  { label: '注意與警戒', value: monitor.snapshot ? [...monitor.statuses.values()].filter(status => status === 'watch' || status === 'warning').length : '—', unit: '站', icon: TriangleAlert, color: 'orange' },
  { label: `所選站近 ${props.hours} 小時雨量`, value: props.rainTotal, unit: 'mm', icon: CloudRain, color: 'cyan' },
])
</script>

<template>
  <section class="metrics" aria-label="監測摘要">
    <article v-for="metric in metrics" :key="metric.color" class="metric">
      <span class="metric-icon" :class="metric.color"><component :is="metric.icon" :size="21" /></span>
      <div>
        {{ metric.label }}
        <strong>{{ metric.value }} <small>{{ metric.unit }}</small></strong>
      </div>
    </article>
  </section>
</template>
