<script setup lang="ts">
import { Waves } from 'lucide-vue-next'
import type { DashboardView } from '~/shared/dashboard'
import { dashboardViews } from './views'

const view = defineModel<DashboardView>({ required: true })
</script>

<template>
  <aside class="rail">
    <div class="brand">
      <span class="brand-icon"><Waves :size="24" /></span>
      <span>RiverWatch<small>智慧河川監控</small></span>
    </div>
    <nav aria-label="主選單">
      <button
        v-for="(item, id) in dashboardViews"
        :key="id"
        :class="{ active: view === id }"
        :aria-current="view === id ? 'page' : undefined"
        @click="view = id"
      >
        <component :is="item.icon" :size="19" />
        <span>{{ item.label }}</span>
      </button>
    </nav>
    <div class="rail-foot">
      <span></span> 臺灣河川監測 <small>UTC+8</small>
    </div>
  </aside>
</template>
