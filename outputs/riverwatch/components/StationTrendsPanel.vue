<script setup lang="ts">
import { Activity, Droplets, Waves } from 'lucide-vue-next'
import { trendHours, type TrendHours } from '~/shared/dashboard'
import { dateTime, statusLabels, type Point, type Station, type Status } from '~/shared/river'

const props = defineProps<{
  station?: Station
  status: Status
  end: number
  water: Point[]
  rain: Point[]
  rainAvailable: boolean
  isDemo: boolean
}>()
const hours = defineModel<TrendHours>('hours', { required: true })
const observedAt = computed(() => {
  const time = props.station?.water.at(-1)?.[0]
  return time === undefined ? null : dateTime.format(time)
})
</script>

<template>
  <section class="panel detail">
    <header class="panel-head">
      <div>
        <h2>
          <Activity :size="19" />{{ station?.name ?? '測站詳情' }}
          <span v-if="station" class="badge" :class="status">{{ statusLabels[status] }}</span>
        </h2>
        <p v-if="station">
          {{ station.river }} · {{ station.id }}
          <span v-if="isDemo" class="badge watch">示範資料 · 非實測</span>
          <ClientOnly v-else><span v-if="observedAt">· 水位觀測 {{ observedAt }}</span></ClientOnly>
        </p>
      </div>
      <div v-if="station" class="range" aria-label="圖表時間範圍">
        <button
          v-for="option in trendHours"
          :key="option"
          :class="{ on: hours === option }"
          :aria-pressed="hours === option"
          @click="hours = option"
        >
          {{ option }} 小時
        </button>
      </div>
    </header>

    <div v-if="station" class="charts">
      <div>
        <h3><Waves :size="17" />水位趨勢 <small>m</small></h3>
        <ClientOnly>
          <LazyTrendChart
            v-if="water.length"
            :points="water"
            :end="end"
            :hours="hours"
            :threshold="station.thresholds[0]"
            mode="water"
          />
          <div v-else class="chart-empty">所選期間沒有水位紀錄</div>
        </ClientOnly>
      </div>
      <div>
        <h3><Droplets :size="17" />上游集水區時雨量 <small>mm</small></h3>
        <ClientOnly>
          <LazyTrendChart v-if="rain.length" :points="rain" :end="end" :hours="hours" mode="rain" />
          <div v-else class="chart-empty">
            {{ rainAvailable ? '所選期間沒有雨量紀錄' : '雨量來源暫時無法取得' }}
          </div>
        </ClientOnly>
      </div>
    </div>
    <p v-else class="empty-list">請從地圖或測站清單選取測站。</p>
  </section>
</template>
