const pageSize = 7

export function useStationPagination() {
  const monitor = useMonitor()
  const page = ref(1)
  const pageCount = computed(() => Math.max(1, Math.ceil(monitor.visible.length / pageSize)))
  const stations = computed(() => {
    const start = (page.value - 1) * pageSize
    return monitor.visible.slice(start, start + pageSize)
  })

  watch(
    [() => monitor.query, () => monitor.filter, () => monitor.snapshot?.source],
    () => { page.value = 1 },
  )
  watch(pageCount, count => { page.value = Math.min(page.value, count) })

  function nextPage() {
    page.value = Math.min(page.value + 1, pageCount.value)
  }

  function previousPage() {
    page.value = Math.max(page.value - 1, 1)
  }

  return { page, pageCount, stations, nextPage, previousPage }
}
