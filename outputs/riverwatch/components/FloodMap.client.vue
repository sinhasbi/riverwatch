<script setup lang="ts">
import { useFloodHistory } from '~/composables/client/useFloodHistory'
import { useFloodMap } from '~/composables/client/useFloodMap'

const host = useTemplateRef<HTMLElement>('host')
const { date, dates, events, features, loading, isDemo, reload } = useFloodHistory()
useFloodMap(host, features, isDemo)
</script>

<template>
  <div class="flood-history-tools">
    <label for="flood-date">事件日期</label>
    <select id="flood-date" v-model="date" :disabled="!dates.length">
      <option v-if="!dates.length" value="">選擇日期</option>
      <option v-for="day in dates" :key="day" :value="day">{{ day }}</option>
    </select>
    <button v-if="isDemo" class="secondary" type="button" :disabled="loading" @click="reload">重試</button>
    <p role="status">
      <template v-if="isDemo">
        <strong class="badge watch">虛構示範區域 · 非水利署調查</strong>
        {{ loading ? ' 正在重新載入歷史資料…' : ' 目前無法載入歷史資料。' }}
      </template>
      <template v-else-if="loading">歷史淹水資料載入中…</template>
      <template v-else-if="features.length">{{ events.map(event => event.name).join('、') }} · {{ features.length }} 筆調查圖形</template>
      <template v-else>這一天沒有可顯示的淹水圖形。</template>
    </p>
  </div>
  <div class="map-shell">
    <div ref="host" class="map-canvas" :aria-label="isDemo ? '虛構淹水示範地圖' : '歷史淹水調查地圖'"></div>
  </div>
</template>
