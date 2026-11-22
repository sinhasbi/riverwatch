<script setup lang="ts">
import { Search } from 'lucide-vue-next'
import { statusLabels, type Status } from '~/shared/river'

const query = defineModel<string>('query', { required: true })
const filter = defineModel<Status | 'all'>('filter', { required: true })
</script>

<template>
  <div class="search-row">
    <label class="search">
      <Search :size="16" />
      <input v-model="query" aria-label="搜尋測站或河川" placeholder="搜尋測站或河川" />
    </label>
    <select v-model="filter" aria-label="篩選狀態">
      <option value="all">所有狀態</option>
      <option v-for="(label, status) in statusLabels" :key="status" :value="status">{{ label }}</option>
    </select>
  </div>
</template>
