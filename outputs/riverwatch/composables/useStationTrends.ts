import type { TrendHours } from "~/shared/dashboard";
import type { Point, Status } from "~/shared/river";

export function useStationTrends() {
  const monitor = useMonitor();
  const hours = ref<TrendHours>(24);
  const station = computed(() => monitor.selected);
  const status = computed<Status>(
    () => monitor.statuses.get(monitor.selectedId) ?? "unknown",
  );
  // 水位、雨量與累計值共用同一個快照時間作為區間終點。
  const end = computed(() => monitor.snapshot?.fetchedAt ?? 0);
  const start = computed(() => end.value - hours.value * 3600_000);
  const rainAvailable = computed(() => monitor.snapshot?.rainAvailable ?? false);
  const isDemo = computed(() => monitor.isDemo);

  function inRange([time]: Point) {
    return time >= start.value && time <= end.value;
  }

  const water = computed(() => station.value?.water.filter(inRange) ?? []);
  const rain = computed(() => station.value?.rain.filter(inRange) ?? []);
  const rainTotal = computed(() =>
    rain.value.length
      ? rain.value.reduce((sum, [, amount]) => sum + amount, 0).toFixed(1)
      : "—",
  );

  return { hours, station, status, end, water, rain, rainTotal, rainAvailable, isDemo };
}
