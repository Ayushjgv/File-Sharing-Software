import { contextBridge, ipcRenderer } from 'electron'
import type { IpcRendererEvent } from 'electron'

type PublishResponse = {
  success: boolean
  name: string
  port: number
}

type NetworkDevice = {
  id: string
  name: string
  host: string
  port: number
  addresses: string[]
}

contextBridge.exposeInMainWorld('ipcRenderer', {
  on(...args: Parameters<typeof ipcRenderer.on>) {
    const [channel, listener] = args
    return ipcRenderer.on(channel, (event, ...args) => listener(event, ...args))
  },
  off(...args: Parameters<typeof ipcRenderer.off>) {
    const [channel, ...omit] = args
    return ipcRenderer.off(channel, ...omit)
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args
    return ipcRenderer.send(channel, ...omit)
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args
    return ipcRenderer.invoke(channel, ...omit)
  },

  getHostName: (): Promise<string> => ipcRenderer.invoke('getHostName'),
  publishHost: (port: number, name: string): Promise<PublishResponse> => ipcRenderer.invoke('publishHost', port, name),
  getAllDevices: (): Promise<NetworkDevice[]> => ipcRenderer.invoke('getAllDevices'),

  onServiceUp: (callback: (device: NetworkDevice) => void) => {
    const listener = (_event: IpcRendererEvent, service: NetworkDevice) => callback(service)
    ipcRenderer.on('service-up', listener)

    return () => ipcRenderer.removeListener('service-up', listener)
  },
  onServiceDown: (callback: (device: NetworkDevice) => void) => {
    const listener = (_event: IpcRendererEvent, service: NetworkDevice) => callback(service)
    ipcRenderer.on('service-down', listener)

    return () => ipcRenderer.removeListener('service-down', listener)
  },
})
