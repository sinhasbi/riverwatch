<script setup lang="ts">
import { clock, type Snapshot } from '~/shared/river'

const props = defineProps<{ title: string; description: string; snapshot?: Snapshot }>()

const demo = computed(() => props.snapshot?.source === 'demo')
const sourceLabel = computed(() => {
  if (demo.value) return '示範資料'
  return props.snapshot?.degraded ? '上游中斷 · 暫存資料' : '水利署開放資料'
})
</script>

<template>
  <div class="title-row">
    <div>
      <h1>{{ title }}</h1>
      <p>{{ description }}</p>
    </div>
    <div v-if="snapshot" class="source">
      <span :class="{ sample: demo || snapshot.degraded }"></span>
      {{ sourceLabel }}
      <ClientOnly>
        <small>{{ clock.format(snapshot.fetchedAt) }} 更新</small>
      </ClientOnly>
    </div>
  </div>
</template>
