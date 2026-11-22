export type Status = 'normal' | 'watch' | 'warning' | 'unknown'
export type MonitorConnection = 'connecting' | 'online' | 'offline'
export type Point = [time: number, value: number]
export interface Station {
  id: string
  name: string
  river: string
  lat: number
  lng: number
  thresholds: [number | null, number | null, number | null]
  water: Point[]
  rain: Point[]
}
export interface Snapshot {
  stations: Station[]
  fetchedAt: number
  source: 'live' | 'demo'
  degraded?: boolean
  rainAvailable: boolean
}


// 正常 	水位低於該站所有有值的警戒門檻
// 注意   未觸發「警戒」，且水位達到或超過二級或三級的任一門檻
// 警戒   水位達到或超過一級警戒門檻
// 未判定 沒有有效水位、最新有效水位距檢查時間超過 3 小時，或三個警戒門檻都缺值
export const statusLabels: Record<Status, string> = {
  normal: '正常', watch: '注意', warning: '警戒', unknown: '未判定'
}
export const colors: Record<Status, string> = {
  normal: '#089c83', watch: '#df8d25', warning: '#db4c54', unknown: '#647d92'
}
export function stationStatus(station: Station, reference: number): Status {
  const latest = station.water.at(-1)
  if (!latest || reference - latest[0] > 3 * 3600_000 || station.thresholds.every(t => t === null)) return 'unknown'
  const [first, second, third] = station.thresholds
  if (first !== null && latest[1] >= first) return 'warning'
  if ((second !== null && latest[1] >= second) || (third !== null && latest[1] >= third)) return 'watch'
  return 'normal'
}
export const clock = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
export const dateTime = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
