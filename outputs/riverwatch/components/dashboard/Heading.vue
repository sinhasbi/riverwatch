<script setup lang="ts">
import { clock, type Snapshot } from '~/shared/river'

const props = defineProps<{
  title: string
  description: string
  snapshot?: Snapshot | null
  unavailable: boolean
}>()

const degraded = computed(() => props.unavailable || Boolean(props.snapshot?.degraded))
const isDemo = computed(() => props.snapshot?.source === 'demo')
const sourceLabel = computed(() => {
  if (!props.snapshot) return props.unavailable ? '水情資料暫時無法取得' : '載入水情資料中'
  if (isDemo.value) return '示範資料 · 非實測'
  return degraded.value ? '更新暫時無法完成 · 暫存資料' : '水利署開放資料'
})
</script>

<template>
  <div class="title-row">
    <div>
      <h1>{{ title }}</h1>
      <p>{{ description }}</p>
    </div>
    <div v-if="snapshot !== undefined" class="source" role="status">
      <span :class="{ sample: !snapshot || degraded }"></span>
      <strong v-if="isDemo">{{ sourceLabel }}</strong>
      <template v-else>{{ sourceLabel }}</template>
      <ClientOnly>
        <small v-if="snapshot && !isDemo">{{ clock.format(snapshot.fetchedAt) }} 更新</small>
      </ClientOnly>
    </div>
  </div>
</template>
