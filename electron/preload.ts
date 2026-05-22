import { ipcRenderer, contextBridge } from 'electron'

type PublishResponse = {
  success: boolean
  name: string
  port: number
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

  getHostName:()=>ipcRenderer.invoke('getHostName'),
  publishHost:(port:number,name:string):Promise<PublishResponse>=>ipcRenderer.invoke('publishHost',port,name),
  getAllDevices:():Promise<void>=>ipcRenderer.invoke('getAllDevices'),
})
