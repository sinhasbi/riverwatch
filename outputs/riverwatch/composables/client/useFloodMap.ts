import OlMap from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import XYZ from 'ol/source/XYZ'
import type Feature from 'ol/Feature'
import { isEmpty } from 'ol/extent'
import { fromLonLat } from 'ol/proj'
import { Circle, Fill, Stroke, Style } from 'ol/style'
import 'ol/ol.css'
import { basemapAttribution, basemapUrl } from '~/shared/basemap'

export function useFloodMap(
  host: Ref<HTMLElement | null>,
  features: Readonly<Ref<Feature[]>>,
  isDemo: Readonly<Ref<boolean>>,
) {
  const flood = new VectorSource()
  const officialStyle = new Style({
    fill: new Fill({ color: '#7657d650' }),
    stroke: new Stroke({ color: '#7455cf', width: 2 }),
    image: new Circle({
      radius: 5,
      fill: new Fill({ color: '#7455cf' }),
      stroke: new Stroke({ color: '#fff', width: 2 }),
    }),
  })
  const demoStyle = new Style({
    fill: new Fill({ color: '#a95b1760' }),
    stroke: new Stroke({ color: '#8e5209', width: 3, lineDash: [8, 5] }),
  })
  let map: OlMap | undefined
  let observer: ResizeObserver | undefined

  function drawEvent() {
    flood.clear(true)
    flood.addFeatures(features.value)
    const extent = flood.getExtent()
    if (map && extent && !isEmpty(extent)) {
      map.getView().fit(extent, { padding: [28, 28, 28, 28], maxZoom: 15 })
    }
  }

  onMounted(() => {
    if (!host.value) return
    map = new OlMap({
      target: host.value,
      layers: [
        new TileLayer({
          source: new XYZ({ url: basemapUrl, attributions: basemapAttribution, maxZoom: 18 }),
        }),
        new VectorLayer({
          source: flood,
          style: () => isDemo.value ? demoStyle : officialStyle,
        }),
      ],
      view: new View({ center: fromLonLat([120.95, 23.65]), zoom: 8, minZoom: 7 }),
    })
    observer = new ResizeObserver(() => map?.updateSize())
    observer.observe(host.value)
    drawEvent()
  })

  watch(features, drawEvent)
  onBeforeUnmount(() => {
    observer?.disconnect()
    map?.dispose()
  })
}
