import type { EventRequest, EventType } from '../types'

interface StoredEvent extends EventRequest {
  timestamp: string
}

/** 内存埋点表：Demo 阶段用于统计，重启后清空 */
const events: StoredEvent[] = []

export function recordEvent(event: EventRequest): StoredEvent {
  const stored: StoredEvent = {
    ...event,
    timestamp: event.timestamp || new Date().toISOString(),
  }
  events.push(stored)
  console.log('[event]', stored.eventType, stored.productName, stored.copywritingId || '-')
  return stored
}

/** 扩展接口用：按类型统计埋点数量 */
export function getEventStats(): Record<EventType | 'total', number> {
  const stats = { total: events.length, copy: 0, download: 0, regenerate: 0 }
  for (const e of events) stats[e.eventType] += 1
  return stats
}
