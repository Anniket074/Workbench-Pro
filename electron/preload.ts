import { contextBridge, ipcRenderer } from 'electron'

const api = {
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    quit: () => ipcRenderer.invoke('window:quit'),
    setMinimizeToTray: (enabled: boolean): Promise<boolean> =>
      ipcRenderer.invoke('window:setMinimizeToTray', enabled),
    isMaximized: (): Promise<boolean> => ipcRenderer.invoke('window:isMaximized'),
    onMaximizedChange: (cb: (maximized: boolean) => void) => {
      const listener = (_e: Electron.IpcRendererEvent, value: boolean) => cb(value)
      ipcRenderer.on('window:maximized', listener)
      return () => ipcRenderer.removeListener('window:maximized', listener)
    },
    onQuickCapture: (cb: () => void) => {
      const listener = () => cb()
      ipcRenderer.on('app:quick-capture', listener)
      return () => ipcRenderer.removeListener('app:quick-capture', listener)
    },
  },
  workspace: {
    load: (): Promise<unknown> => ipcRenderer.invoke('workspace:load'),
    save: (data: unknown): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke('workspace:save', data),
  },
  shell: {
    openPath: (targetPath: string): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke('shell:openPath', targetPath),
    openExternal: (url: string): Promise<{ ok: boolean }> =>
      ipcRenderer.invoke('shell:openExternal', url),
    openInApp: (
      targetPath: string,
      appKind: 'vscode' | 'terminal' | 'explorer',
    ): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke('shell:openInApp', targetPath, appKind),
  },
  fs: {
    listDir: (
      dirPath: string,
    ): Promise<{
      ok: boolean
      items: Array<{
        name: string
        path: string
        isDir: boolean
        size: number
        modifiedAt: string
      }>
      error?: string
    }> => ipcRenderer.invoke('fs:listDir', dirPath),
  },
  dialog: {
    pickFile: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickFile'),
    pickFolder: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickFolder'),
  },
  clipboard: {
    write: (text: string): Promise<{ ok: boolean }> =>
      ipcRenderer.invoke('clipboard:write', text),
    onChanged: (cb: (text: string) => void) => {
      const listener = (_e: Electron.IpcRendererEvent, text: string) => cb(text)
      ipcRenderer.on('clipboard:changed', listener)
      return () => ipcRenderer.removeListener('clipboard:changed', listener)
    },
  },
  notify: {
    show: (title: string, body: string): Promise<{ ok: boolean }> =>
      ipcRenderer.invoke('notify:show', title, body),
  },
  backup: {
    exportJson: (jsonString: string): Promise<{ ok: boolean; path?: string }> =>
      ipcRenderer.invoke('backup:exportJson', jsonString),
    importJson: (): Promise<{ ok: boolean; data: unknown }> =>
      ipcRenderer.invoke('backup:importJson'),
    exportMarkdown: (
      notes: Array<{ title: string; content: string }>,
    ): Promise<{ ok: boolean; count: number; path?: string }> =>
      ipcRenderer.invoke('backup:exportMarkdown', notes),
  },
  app: {
    getInfo: (): Promise<{ platform: string; dataPath: string; version: string }> =>
      ipcRenderer.invoke('app:getInfo'),
  },
}

contextBridge.exposeInMainWorld('workbench', api)

export type WorkbenchAPI = typeof api
