<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'
import type { Station, Status } from '~/shared/river'

const props = defineProps<{ station: Station; status?: Status; selected: boolean }>()
defineEmits<{ select: [id: Station['id']] }>()

const level = computed(() => props.station.water.at(-1)?.[1].toFixed(2) ?? '—')
</script>

<template>
  <button
    class="station"
    :class="{ chosen: selected }"
    :aria-pressed="selected"
    @click="$emit('select', station.id)"
  >
    <i :class="status"></i>
    <span class="station-name">{{ station.name }}<small>{{ station.river }}</small></span>
    <span class="station-value">{{ level }} <small>m</small></span>
    <ChevronRight :size="15" />
  </button>
</template>
