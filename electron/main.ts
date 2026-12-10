import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  shell,
  Tray,
} from 'electron'
import { exec } from 'node:child_process'
import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'

// Prevent GPU process exit_code=34 black screen on restricted/incompatible Windows drivers
app.disableHardwareAcceleration()

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let staticServer: http.Server | null = null
let clipboardTimer: NodeJS.Timeout | null = null
let lastClipboardText = ''
let isQuitting = false
let minimizeToTray = true

const DATA_FILE = () => path.join(app.getPath('userData'), 'workbench-data.json')

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

function createTrayIcon() {
  // Programmatic 16x16 RGBA Studio Teal icon so no external .ico is required
  const size = 16
  const buf = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4
      const border = x === 0 || y === 0 || x === size - 1 || y === size - 1
      const inner = x >= 4 && x <= 11 && y >= 4 && y <= 11
      if (border) {
        buf[idx] = 20
        buf[idx + 1] = 184
        buf[idx + 2] = 166
        buf[idx + 3] = 255
      } else if (inner) {
        buf[idx] = 20
        buf[idx + 1] = 184
        buf[idx + 2] = 166
        buf[idx + 3] = 255
      } else {
        buf[idx] = 15
        buf[idx + 1] = 17
        buf[idx + 2] = 21
        buf[idx + 3] = 255
      }
    }
  }
  return nativeImage.createFromBuffer(buf, { width: size, height: size })
}

function showAndFocusWindow(triggerQuickCapture = false) {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
  if (triggerQuickCapture) {
    mainWindow.webContents.send('app:quick-capture')
  }
}

function setupTray() {
  if (tray) return
  tray = new Tray(createTrayIcon())
  tray.setToolTip('Workbench — Ctrl+Shift+Space for Quick Capture')
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Open Workbench', click: () => showAndFocusWindow(false) },
    {
      label: 'Quick Capture (Ctrl+Shift+Space)',
      click: () => showAndFocusWindow(true),
    },
    { type: 'separator' },
    {
      label: 'Quit Workbench',
      click: () => {
        isQuitting = true
        app.quit()
      },
    },
  ])
  tray.setContextMenu(contextMenu)
  tray.on('click', () => showAndFocusWindow(false))
}

function startClipboardWatcher() {
  try {
    lastClipboardText = clipboard.readText() || ''
  } catch {
    lastClipboardText = ''
  }
  clipboardTimer = setInterval(() => {
    try {
      const current = clipboard.readText() || ''
      if (current && current !== lastClipboardText && current.trim().length > 0) {
        lastClipboardText = current
        mainWindow?.webContents.send('clipboard:changed', current)
      }
    } catch {
      // Ignore transient clipboard lock errors on Windows
    }
  }, 1200)
}

function startStaticServer(distDir: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqPath = (req.url || '/').split('?')[0]
        const safeRel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '')
        let filePath = path.join(distDir, safeRel)
        try {
          const stat = await fs.stat(filePath)
          if (stat.isDirectory()) filePath = path.join(filePath, 'index.html')
        } catch {
          filePath = path.join(distDir, 'index.html')
        }
        const ext = path.extname(filePath).toLowerCase()
        const content = await fs.readFile(filePath)
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        })
        res.end(content)
      } catch (err) {
        res.writeHead(500)
        res.end(String(err))
      }
    })
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      staticServer = server
      const addr = server.address()
      if (addr && typeof addr === 'object') {
        resolve(`http://127.0.0.1:${addr.port}`)
      } else {
        reject(new Error('Failed to bind static server'))
      }
    })
  })
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    frame: false,
    backgroundColor: '#0F1115',
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })

  mainWindow.on('close', (event) => {
    if (!isQuitting && minimizeToTray) {
      event.preventDefault()
      mainWindow?.hide()
    }
  })

  mainWindow.webContents.on('did-fail-load', (_e, code, desc, url) => {
    console.error('[Workbench] did-fail-load:', code, desc, url)
  })
  mainWindow.webContents.on('render-process-gone', (_e, details) => {
    console.error('[Workbench] render-process-gone:', details)
  })
  mainWindow.webContents.on('console-message', (_e, level, message) => {
    if (level >= 2) console.error('[Renderer]', message)
  })

  const isDev = process.argv.includes('--dev')
  if (isDev) {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173'
    await mainWindow.loadURL(devUrl)
  } else {
    const distDir = path.join(__dirname, '../dist')
    const url = await startStaticServer(distDir)
    await mainWindow.loadURL(url)
  }

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized', true)
  })
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized', false)
  })
  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  createWindow()
  setupTray()
  startClipboardWatcher()

  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    showAndFocusWindow(true)
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    } else {
      showAndFocusWindow(false)
    }
  })
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  if (clipboardTimer) clearInterval(clipboardTimer)
  staticServer?.close()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !minimizeToTray) {
    app.quit()
  }
})

// Window Controls
ipcMain.handle('window:minimize', () => {
  mainWindow?.minimize()
})

ipcMain.handle('window:maximize', () => {
  if (!mainWindow) return false
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize()
    return false
  } else {
    mainWindow.maximize()
    return true
  }
})

ipcMain.handle('window:close', () => {
  if (minimizeToTray) {
    mainWindow?.hide()
  } else {
    isQuitting = true
    mainWindow?.close()
  }
})

ipcMain.handle('window:quit', () => {
  isQuitting = true
  app.quit()
})

ipcMain.handle('window:setMinimizeToTray', (_e, enabled: boolean) => {
  minimizeToTray = enabled
  return minimizeToTray
})

ipcMain.handle('window:isMaximized', () => {
  return mainWindow?.isMaximized() ?? false
})

// Workspace Storage
ipcMain.handle('workspace:load', async () => {
  try {
    const raw = await fs.readFile(DATA_FILE(), 'utf-8')
    const parsed = JSON.parse(raw)
    if (typeof parsed?.settings?.minimizeToTray === 'boolean') {
      minimizeToTray = parsed.settings.minimizeToTray
    }
    return parsed
  } catch {
    return null
  }
})

ipcMain.handle('workspace:save', async (_event, data: unknown) => {
  try {
    const file = DATA_FILE()
    await fs.mkdir(path.dirname(file), { recursive: true })
    await fs.writeFile(file, JSON.stringify(data, null, 2), 'utf-8')
    return { ok: true }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
})

// PC Launcher, File Pickers & Folder Inspector
ipcMain.handle('shell:openPath', async (_event, targetPath: string) => {
  const errMsg = await shell.openPath(targetPath)
  return { ok: !errMsg, error: errMsg || undefined }
})

ipcMain.handle('shell:openExternal', async (_event, url: string) => {
  await shell.openExternal(url)
  return { ok: true }
})

ipcMain.handle(
  'shell:openInApp',
  async (_event, targetPath: string, appKind: 'vscode' | 'terminal' | 'explorer') => {
    if (appKind === 'explorer') {
      const errMsg = await shell.openPath(targetPath)
      return { ok: !errMsg, error: errMsg || undefined }
    }
    const safePath = targetPath.replace(/"/g, '\\"')
    const cmd =
      appKind === 'vscode'
        ? `code "${safePath}"`
        : `start cmd.exe /K cd /d "${safePath}"`
    return new Promise<{ ok: boolean; error?: string }>((resolve) => {
      exec(cmd, (err) => {
        if (err) resolve({ ok: false, error: err.message })
        else resolve({ ok: true })
      })
    })
  },
)

ipcMain.handle('fs:listDir', async (_event, dirPath: string) => {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true })
    const items = await Promise.all(
      entries
        .filter((e) => e.name !== 'node_modules' && e.name !== '.git')
        .slice(0, 80)
        .map(async (e) => {
          const full = path.join(dirPath, e.name)
          let size = 0
          let mtime = ''
          try {
            const st = await fs.stat(full)
            size = st.size
            mtime = st.mtime.toISOString()
          } catch {
            // Ignore unreadable entry
          }
          return {
            name: e.name,
            path: full,
            isDir: e.isDirectory(),
            size,
            modifiedAt: mtime,
          }
        }),
    )
    items.sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1
      return a.name.localeCompare(b.name)
    })
    return { ok: true, items }
  } catch (err) {
    return { ok: false, items: [], error: String(err) }
  }
})

ipcMain.handle('dialog:pickFile', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    title: 'Select File or Application',
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

ipcMain.handle('dialog:pickFolder', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select Workspace Folder',
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

// Clipboard & Notifications
ipcMain.handle('clipboard:write', (_event, text: string) => {
  lastClipboardText = text
  clipboard.writeText(text)
  return { ok: true }
})

ipcMain.handle('notify:show', (_event, title: string, body: string) => {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show()
  }
  return { ok: true }
})

// Backup & Markdown Export
ipcMain.handle('backup:exportJson', async (_event, jsonString: string) => {
  if (!mainWindow) return { ok: false }
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Workbench Backup',
    defaultPath: `workbench-backup-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [{ name: 'JSON Backup', extensions: ['json'] }],
  })
  if (result.canceled || !result.filePath) return { ok: false }
  await fs.writeFile(result.filePath, jsonString, 'utf-8')
  return { ok: true, path: result.filePath }
})

ipcMain.handle('backup:importJson', async () => {
  if (!mainWindow) return { ok: false, data: null }
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Import Workbench Backup',
    properties: ['openFile'],
    filters: [{ name: 'JSON Backup', extensions: ['json'] }],
  })
  if (result.canceled || result.filePaths.length === 0) return { ok: false, data: null }
  const raw = await fs.readFile(result.filePaths[0], 'utf-8')
  return { ok: true, data: JSON.parse(raw) }
})

ipcMain.handle(
  'backup:exportMarkdown',
  async (_event, notes: Array<{ title: string; content: string }>) => {
    if (!mainWindow) return { ok: false, count: 0 }
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Choose Folder for Markdown Export',
      properties: ['openDirectory', 'createDirectory'],
    })
    if (result.canceled || result.filePaths.length === 0) {
      return { ok: false, count: 0 }
    }
    const targetDir = result.filePaths[0]
    let count = 0
    for (const note of notes) {
      const safeName = (note.title || 'untitled')
        .replace(/[<>:"/\\|?*]+/g, '-')
        .slice(0, 64)
      const filePath = path.join(targetDir, `${safeName}.md`)
      await fs.writeFile(filePath, note.content, 'utf-8')
      count++
    }
    return { ok: true, count, path: targetDir }
  },
)

ipcMain.handle('app:getInfo', () => {
  return {
    platform: process.platform,
    dataPath: DATA_FILE(),
    version: app.getVersion(),
  }
})
