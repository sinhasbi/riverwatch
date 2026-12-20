<script setup lang="ts">
import type { DashboardView } from '~/shared/dashboard'
import { dashboardViews } from './dashboard/views'

const view = defineModel<DashboardView>({ required: true })
const monitor = useMonitor()
const { refreshing, refresh } = useLiveMonitor()
const current = computed(() => dashboardViews[view.value])
</script>

<template>
  <div class="frame">
    <DashboardSidebar v-model="view" />

    <main>
      <DashboardTopBar
        :label="current.label"
        :connection="view === 'flood' ? undefined : monitor.connection"
        :refreshing="refreshing"
        @refresh="refresh"
      />

      <div class="content">
        <DashboardHeading
          :title="current.title"
          :description="current.description"
          :snapshot="view === 'overview' ? monitor.snapshot : undefined"
          :unavailable="monitor.unavailable"
        />
        <slot />
        <DashboardSources />
      </div>
    </main>
  </div>
</template>
