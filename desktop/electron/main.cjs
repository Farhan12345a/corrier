const { app, BrowserWindow, ipcMain, screen, session } = require('electron')
const http = require('http')
const path = require('path')

// Suppress noisy Chromium network log spam (speech API errors etc.)
app.commandLine.appendSwitch('log-level', '3')

// Run as a background agent — no dock icon, no menu bar takeover
app.dock?.hide()

let barWindow = null
let server = null

// ── Permissions ───────────────────────────────────────────────────
// Grant mic + screen capture to the bar window

function setupPermissions() {
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const allowed = ['media', 'mediaKeySystem', 'display-capture', 'screen']
    callback(allowed.includes(permission))
  })

  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    const allowed = ['media', 'mediaKeySystem', 'display-capture', 'screen']
    return allowed.includes(permission)
  })
}

// ── Bar window ────────────────────────────────────────────────────

function createBarWindow(company, jobDesc) {
  if (barWindow && !barWindow.isDestroyed()) {
    barWindow.focus()
    return
  }

  const { width } = screen.getPrimaryDisplay().workAreaSize
  const barW = 640

  barWindow = new BrowserWindow({
    width: barW,
    height: 58,
    x: Math.floor((width - barW) / 2),
    y: 30,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  const params = new URLSearchParams({
    company: company || '',
    job: jobDesc || '',
  }).toString()

  barWindow.loadURL(`http://localhost:1420/bar?${params}`)
  barWindow.on('closed', () => { barWindow = null })
}

// ── IPC from the bar window itself ────────────────────────────────

ipcMain.on('close-bar', () => {
  if (barWindow && !barWindow.isDestroyed()) barWindow.close()
})

ipcMain.on('resize-bar', (_, { width, height }) => {
  if (barWindow && !barWindow.isDestroyed()) {
    const [x, y] = barWindow.getPosition()
    barWindow.setBounds({ x, y, width, height }, true)
  }
})

// ── HTTP bridge ───────────────────────────────────────────────────

function startBridge() {
  server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', 'http://localhost:1420')
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

    if (req.method === 'OPTIONS') { res.writeHead(200); res.end(); return }

    // Use WHATWG URL instead of deprecated url.parse()
    const parsed = new URL(req.url, 'http://127.0.0.1:1421')
    const pathname = parsed.pathname
    const company = parsed.searchParams.get('company') || ''
    const job = parsed.searchParams.get('job') || ''

    const ok = () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"ok":true}') }

    if (pathname === '/ping') {
      ok()
    } else if (pathname === '/open-bar') {
      createBarWindow(company, job)
      ok()
    } else if (pathname === '/close-bar') {
      if (barWindow && !barWindow.isDestroyed()) barWindow.close()
      ok()
    } else {
      res.writeHead(404); res.end()
    }
  })

  server.listen(1421, '127.0.0.1', () => {
    console.log('[Electron] Bridge on http://127.0.0.1:1421 — waiting for sessions')
  })

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error('[Electron] Port 1421 busy — run: lsof -ti:1421 | xargs kill -9')
      app.quit()
    } else {
      console.error('[Electron] Bridge error:', err.message)
    }
  })
}

// ── Lifecycle ─────────────────────────────────────────────────────

app.whenReady().then(() => {
  setupPermissions()
  startBridge()
})

app.on('window-all-closed', () => {}) // stay alive as background agent
