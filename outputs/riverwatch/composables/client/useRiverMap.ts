import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { colors } from "~/shared/river";
import { basemapAttribution, basemapUrl } from "~/shared/basemap";

export function useRiverMap(host: Ref<HTMLElement | null>) {
  const monitor = useMonitor();
  const tileError = ref(false);
  let map: L.Map | undefined;
  let observer: ResizeObserver | undefined;
  const points = new Map<string, L.CircleMarker>();
  const renderer = L.canvas({ padding: 0.35 });
  const initial: L.LatLngTuple = [25.057, 121.514];
  function reset() {
    if (!map) return;
    if (monitor.snapshot.source === "live") map.setView([23.65, 120.95], 8);
    else map.setView(initial, 12);
  }
  function draw() {
    if (!map) return;
    // 依站號更新既有標記，篩選與選取時可保留地圖和縮放狀態。
    const visible = new Set(monitor.visible.map((station) => station.id));
    for (const [id, marker] of points)
      if (!visible.has(id)) {
        marker.remove();
        points.delete(id);
      }
    for (const station of monitor.visible) {
      const selected = station.id === monitor.selectedId;
      const style = {
        radius: selected ? 10 : 6,
        fillColor: colors[monitor.statuses.get(station.id) ?? "unknown"],
        color: "#fff",
        fillOpacity: 1,
        weight: selected ? 3 : 2,
      };
      let marker = points.get(station.id);
      if (!marker) {
        const label = document.createElement("span");
        label.textContent = station.name;
        marker = L.circleMarker([station.lat, station.lng], {
          renderer,
          ...style,
        })
          .addTo(map)
          .bindTooltip(label)
          .on("click", () => {
            monitor.selectedId = station.id;
          });
        points.set(station.id, marker);
      }
      marker.setStyle(style).setRadius(style.radius);
      if (selected) marker.bringToFront();
    }
  }
  onMounted(() => {
    if (!host.value) return;
    map = L.map(host.value, {
      zoomControl: false,
      preferCanvas: true,
      minZoom: 7,
      maxZoom: 18,
      scrollWheelZoom: false,
    });
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.tileLayer(basemapUrl, {
      attribution: basemapAttribution,
      maxZoom: 18,
    })
      .on("tileerror", () => {
        tileError.value = true;
      })
      .on("tileload", () => {
        tileError.value = false;
      })
      .addTo(map);
    observer = new ResizeObserver(() => map?.invalidateSize());
    observer.observe(host.value);
    reset();
    draw();
  });
  watch(() => [monitor.visible, monitor.statuses, monitor.selectedId], draw);
  watch(() => monitor.snapshot.source, reset);
  watch(
    () => monitor.selectedId,
    () => {
      const station = monitor.selected;
      if (
        map &&
        station &&
        !map.getBounds().pad(-0.12).contains([station.lat, station.lng])
      )
        map.panTo([station.lat, station.lng]);
    },
  );
  onBeforeUnmount(() => {
    observer?.disconnect();
    map?.remove();
  });
  return { reset, tileError };
}
