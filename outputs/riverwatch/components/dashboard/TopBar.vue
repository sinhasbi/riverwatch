<script setup lang="ts">
import { ChevronRight, Radio, RefreshCw, Waves } from 'lucide-vue-next'
import type { MonitorConnection } from '~/shared/river'

defineProps<{ label: string; connection?: MonitorConnection; refreshing: boolean }>()
defineEmits<{ refresh: [] }>()

const connectionLabels: Record<MonitorConnection, string> = {
  online: 'WebSocket 已連線',
  connecting: '連線中',
  offline: 'HTTP 備援',
}
</script>

<template>
  <header class="top">
    <div class="breadcrumb">
      <Waves :size="17" />水情監測<ChevronRight :size="14" />
      <strong>{{ label }}</strong>
    </div>
    <div v-if="connection" class="top-actions">
      <span class="link-state" :class="connection">
        <Radio :size="15" />{{ connectionLabels[connection] }}
      </span>
      <button
        class="icon-button"
        :class="{ spinning: refreshing }"
        :disabled="refreshing"
        title="重新整理"
        aria-label="重新整理"
        @click="$emit('refresh')"
      >
        <RefreshCw :size="16" />
      </button>
    </div>
  </header>
</template>
