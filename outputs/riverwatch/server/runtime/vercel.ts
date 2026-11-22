import { createServer } from 'node:http'
import nodeAdapter from 'crossws/adapters/node'
import vercelListener from 'nitropack/presets/vercel/runtime/vercel'
import { useNitroApp } from 'nitropack/runtime'

// Vercel can dispatch WebSocket upgrades to an exported Node HTTP server.
const server = createServer(vercelListener)
const { handleUpgrade } = nodeAdapter(useNitroApp().h3App.websocket)

server.on('upgrade', (request, socket, head) => {
  if (request.url?.split('?', 1)[0] !== '/ws') {
    socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
    return
  }

  void handleUpgrade(request, socket, head).catch(() => socket.destroy())
})

export default server
