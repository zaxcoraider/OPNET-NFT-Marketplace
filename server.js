/**
 * Custom Next.js server with WebSocket support.
 *
 * Usage:
 *   npm run dev    →  node server.js
 *   npm start      →  NODE_ENV=production node server.js
 *
 * The WebSocketServer is attached to the same HTTP server as Next.js,
 * so it shares port 3000. All API routes can call broadcast() via
 * global.__wss without any extra network hop.
 */
const { createServer } = require('http')
const { parse }        = require('url')
const next             = require('next')
const { WebSocketServer } = require('ws')

const dev      = process.env.NODE_ENV !== 'production'
const hostname = process.env.HOSTNAME ?? 'localhost'
const port     = parseInt(process.env.PORT ?? '3000', 10)

const app    = next({ dev, hostname, port })
const handle = app.getRequestHandler()

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      await handle(req, res, parse(req.url, true))
    } catch (err) {
      console.error('Request error:', err)
      res.statusCode = 500
      res.end('Internal server error')
    }
  })

  // ── WebSocket server ──────────────────────────────────────────────────────
  const wss = new WebSocketServer({ server: httpServer })
  global.__wss = wss

  wss.on('connection', (ws, req) => {
    // Send a welcome frame so the client knows it's live
    ws.send(JSON.stringify({ event_type: 'CONNECTED', timestamp: Date.now() }))
    ws.on('error', (err) => console.error('[WS] client error:', err.message))
  })

  wss.on('error', (err) => console.error('[WSS] server error:', err.message))

  // ── Start ─────────────────────────────────────────────────────────────────
  httpServer.once('error', (err) => {
    console.error(err)
    process.exit(1)
  })

  httpServer.listen(port, () => {
    console.log(`\n> OPNet Marketplace ready on http://${hostname}:${port}`)
    console.log(`> WebSocket server attached on ws://${hostname}:${port}\n`)
  })
})
