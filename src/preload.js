const {ipcRenderer,contextBridge}=require('electron')
contextBridge.exposeInMainWorld('pet',{
 init:()=>ipcRenderer.invoke('init'),
 daily:p=>ipcRenderer.invoke('daily',p),
 desk:k=>ipcRenderer.send('desk',k),
 send:(k,v)=>ipcRenderer.send('action',k,v),
 listen:fn=>ipcRenderer.on('event',(_,k,v)=>fn(k,v))
})
