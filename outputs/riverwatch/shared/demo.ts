import type { Snapshot, Station, Point } from './river'
const rows = [
  ['淡水河口', '淡水河', 25.174, 121.420, 2.1], ['關渡大橋', '淡水河', 25.124, 121.456, 3.28],
  ['社子島', '基隆河', 25.105, 121.485, 2.72], ['台北橋', '淡水河', 25.064, 121.504, 4.62],
  ['大直橋', '基隆河', 25.074, 121.551, 3.08], ['南湖大橋', '基隆河', 25.071, 121.611, 2.91],
  ['汐止站', '基隆河', 25.067, 121.659, 5.41], ['秀朗橋', '新店溪', 24.986, 121.531, 3.41],
  ['碧潭站', '新店溪', 24.954, 121.536, 2.85], ['中正橋', '新店溪', 25.019, 121.516, 3.18],
  ['浮洲橋', '大漢溪', 24.996, 121.443, 2.45], ['三峽站', '大漢溪', 24.934, 121.369, 3.72],
  ['新海橋', '大漢溪', 25.031, 121.455, 4.1], ['五堵站', '基隆河', 25.082, 121.669, 2.67],
  ['成蘆橋', '淡水河', 25.092, 121.466, 2.54], ['雙溪站', '雙溪', 25.031, 121.868, 3.31]
] as const
export function demoSnapshot(now = Date.now()): Snapshot {
  const end = Math.floor(now / 3600_000) * 3600_000
  const stations = rows.map(([name, river, lat, lng, value], index): Station => ({
    id: 'DEMO-' + (index + 1), name, river, lat, lng, thresholds: [5.2, 4.4, 4.2],
    water: Array.from({ length: 48 }, (_, i): Point => [
      end - (47 - i) * 3600_000, +(value + Math.sin((i - 47) / 4) * .29 + Math.sin((i - 47) * 1.6) * .09).toFixed(2)
    ]),
    rain: Array.from({ length: 48 }, (_, i): Point => [
      end - (47 - i) * 3600_000, +Math.max(0, Math.sin(i / 4 + index * .2) * 6 + Math.cos(i * 1.1) * 2 - 2).toFixed(1)
    ])
  }))
  return { stations, fetchedAt: now, source: 'demo', rainAvailable: true }
}
