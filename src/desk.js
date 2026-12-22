const {app,BrowserWindow,screen,ipcMain,dialog}=require('electron')
const fs=require('fs'),path=require('path')
const O=require('./organizer')
module.exports=function install(win,icon,send){
 const file=path.join(app.getPath('userData'),'daily.json')
 let s=O.initial(),tools,ready=false,lastDay='',visible=null,changedAt=0,dirty=false,warned=false
 const announced=new Set()
 if(fs.existsSync(file)){
  try{
   const loaded=JSON.parse(fs.readFileSync(file,'utf8'))
   if(loaded.version!==1)throw Error('version')
   s=loaded
  }catch{
   fs.copyFileSync(file,file+'.'+Date.now()+'.bak')
   dialog.showErrorBox('日常工具','读取日常记录失败，已保留旧文件的备份。')
  }
 }
 function persist(){
  try{
   fs.writeFileSync(file+'.tmp',JSON.stringify(s),'utf8')
   fs.renameSync(file+'.tmp',file)
   dirty=warned=false
  }catch{
   dirty=true
   if(!warned){warned=true;dialog.showErrorBox('日常工具','记录暂时无法保存，请检查磁盘空间。程序会自动重试。')}
  }
 }
 const emit=(k,v)=>{if(tools&&!tools.isDestroyed())tools.webContents.send('event',k,v)}
 const summary=()=>({focus:s.focus,down:s.down,up:{...s.up,laps:[]},pending:s.todos.filter(t=>!t.done).length})
 function sync(){
  if(ready)send('daily',summary())
  emit('snapshot',s)
 }
 function updateAlerts(now,force=false){
  if(!ready)return
  const due=s.alerts.filter(a=>a.when<=now).sort((a,b)=>a.when-b.when)
  let cur=due.find(a=>a.id===visible)
  const next=due.find(a=>!announced.has(a.id))
  if(!cur||now-changedAt>=(next?5200:15000)){
   cur=next||due[(due.indexOf(cur)+1)%due.length]||null
  }
  const id=cur?.id||null
  if(!force&&visible===id)return
  visible=id;changedAt=now
  const fresh=!!cur&&!announced.has(id)
  if(fresh){
   announced.add(id)
   if(win.isMinimized())win.restore()
   win.showInactive();win.moveTop()
  }
  send('notice',cur?{...cur,count:due.length,fresh}:null)
 }
 function tick(){
  const now=Date.now(),today=O.day(now),changed=O.advance(s,now)
  if(changed||dirty)persist()
  if(changed||lastDay!==today){lastDay=today;sync()}
  updateAlerts(now,changed)
 }
 function execute(p){
  tick()
  try{
   const fx=O.command(s,p,Date.now())
   O.advance(s,Date.now())
   persist()
   if(p.op==='later')announced.delete(p.id)
   if(fx&&ready)send('reaction',fx)
   sync()
   updateAlerts(Date.now(),true)
   return {ok:true}
  }catch(e){return {error:e.message}}
 }
 ipcMain.handle('daily',(ev,p)=>{
  if(ev.sender!==win.webContents&&ev.sender!==tools?.webContents)return {error:'窗口不可用'}
  if(p.op==='ready'&&ev.sender===win.webContents){ready=true;sync();updateAlerts(Date.now(),true);return {ok:true}}
  if(p.op==='read')return s
  return execute(p)
 })
 function show(tab){
  if(tools&&!tools.isDestroyed()){
   if(tools.isMinimized())tools.restore()
   tools.show();tools.focus()
   if(tab)emit('tab',tab)
   return
  }
  const b=win.getBounds(),a=screen.getDisplayMatching(b).workArea
  const width=Math.min(438,a.width),height=Math.min(638,a.height-10)
  const left=b.x-width+18,right=b.x+b.width-18
  const x=Math.max(a.x,Math.min(a.x+a.width-width,left>=a.x?left:right))
  const y=Math.max(a.y,Math.min(a.y+a.height-height,b.y+b.height-height))
  tools=new BrowserWindow({title:'大肥鱼 · 日常工具',x,y,width,height,frame:false,resizable:false,show:false,icon,
   alwaysOnTop:win.isAlwaysOnTop(),backgroundColor:'#f4f8fe',autoHideMenuBar:true,
   webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}})
  tools.setMenu(null)
  tools.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  tools.webContents.on('will-navigate',e=>e.preventDefault())
  tools.once('ready-to-show',()=>tools?.show())
  tools.on('closed',()=>{tools=null})
  tools.loadURL('pet://local/tools.html#'+(tab||'focus'))
 }
 ipcMain.on('desk',(ev,op)=>{
  if(ev.sender!==tools?.webContents)return
  if(op==='close')tools.close()
  if(op==='min')tools.minimize()
 })
 const timer=setInterval(tick,400)
 app.on('before-quit',()=>{clearInterval(timer);if(dirty)persist()})
 tick()
 return {show,top:on=>tools?.setAlwaysOnTop(on)}
}
