import { getSnapshot } from '../utils/snapshot'

export default defineWebSocketHandler({
  async message(peer, message) {
    if (message.text() !== 'snapshot') return
    const now = Date.now()
    const previous = Number(peer.context.lastRequest ?? 0)

    if (now - previous < 5000) return
    peer.context.lastRequest = now
    const snapshot = await getSnapshot()
    peer.send(JSON.stringify(snapshot))
  }
})
