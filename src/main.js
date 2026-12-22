const {app,powerMonitor,BrowserWindow,Menu,Tray,nativeImage,screen,protocol,session,ipcMain,dialog}=require('electron')
const fs=require('fs'), path=require('path')
const Look=require('./look')
const Music=require('./music')
const installDir=path.resolve(__dirname,'../../..')
const localModel=path.join(installDir,'DeepSeek')
const defaultModel=String.raw`G:\DeepSeek免费公皮\DeepSeek`
const root=fs.existsSync(path.join(localModel,'大肥鱼.model3.json'))?localModel:defaultModel
const builtInCore=path.join(__dirname,'lib','core.js')
const coreFile=fs.existsSync(builtInCore)?builtInCore:path.join(installDir,'live2dcubismcore.min.js')
const file=path.join(app.getPath('userData'),'position.json')
const modes={follow:'看着我',mirror:'模仿双眼',mouse:'只跟随鼠标'}
let prefs={h:500,top:true,full:false}
try{Object.assign(prefs,JSON.parse(fs.readFileSync(file,'utf8')))}catch{}
if(!Object.hasOwn(modes,prefs.mode))prefs.mode=prefs.mirror?'mirror':'follow'
delete prefs.mirror
prefs.look=Look.clean(prefs.look)
prefs.companion=Music.options(prefs.companion,prefs.look.energy)
const origin='pet://local'
protocol.registerSchemesAsPrivileged([{scheme:'pet',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}])
let win,tray,drag,desk,dress,ignored=false,status='摄像头已关闭',camera=false
const send=(key,arg)=>{if(win&&!win.isDestroyed())win.webContents.send('event',key,arg)}
const music=Music.listen(send)
function save(){
 if(!win||win.isDestroyed())return
 const {x,y,height}=win.getBounds()
 try{
  fs.writeFileSync(file+'.new',JSON.stringify({...prefs,x,y,h:height}))
  fs.renameSync(file+'.new',file)
  return true
 }catch{return false}
}
function showDress(){
 if(dress&&!dress.isDestroyed()){
  if(dress.isMinimized())dress.restore()
  dress.show();dress.focus()
  return
 }
 const b=win.getBounds(),a=screen.getDisplayMatching(b).workArea
 const width=Math.min(362,a.width),height=Math.min(684,a.height-12)
 const left=b.x-width+12,right=b.x+b.width-12
 const x=Math.max(a.x,Math.min(a.x+a.width-width,left>=a.x?left:right))
 const y=Math.max(a.y,Math.min(a.y+a.height-height,b.y+b.height-height))
 dress=new BrowserWindow({title:'大肥鱼 · 装扮与动作',x,y,width,height,frame:false,resizable:false,show:false,
  icon:path.join(root,'大肥鱼.png'),backgroundColor:'#f1f7ff',alwaysOnTop:prefs.top,
  webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}})
 dress.setMenu(null)
 dress.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 dress.webContents.on('will-navigate',e=>e.preventDefault())
 dress.once('ready-to-show',()=>dress?.show())
 dress.on('closed',()=>{dress=null})
 dress.loadURL(origin+'/dress.html')
}
function fit(x,y,h,d){
 const r=d.workArea
 h=Math.round(Math.max(370,Math.min(h,r.height,920)))
 const w=Math.round(h*1.04)
 return {width:w,height:h,x:Math.round(Math.max(r.x,Math.min(r.x+r.width-w,x))),y:Math.round(Math.max(r.y,Math.min(r.y+r.height-h,y)))}
}
function place(reset=false){
 const saved=!reset&&Number.isFinite(prefs.x)&&Number.isFinite(prefs.y)
 const d=saved?screen.getDisplayNearestPoint({x:prefs.x+100,y:prefs.y+100}):screen.getPrimaryDisplay()
 const r=d.workArea,h=reset?500:prefs.h
 return fit(saved?prefs.x:r.x+r.width-h*1.04-16,saved?prefs.y:r.y+r.height-h,h,d)
}
function toggleIgnore(value){
 if(value===ignored||drag)return
 ignored=value
 win.setIgnoreMouseEvents(value,{forward:true})
}
function action(k,v){
 if(!win||win.isDestroyed())return
 switch(k){
 case 'quit':app.quit();break
 case 'tools':desk.show(v);break
 case 'dress':send('dismissPanel');showDress();break
 case 'wardrobe':
  if(prefs.look.energy!==v?.energy&&v?.energy!=='quiet'){
   prefs.companion.interval=v?.energy==='lively'?30:300
   send('companion',prefs.companion)
  }
  prefs.look=Look.clean(v)
  send('wardrobe',prefs.look)
  if(dress&&!dress.isDestroyed())dress.webContents.send('event','settings',prefs)
  {const saved=save();dress?.webContents.send('event','saved',saved)}
  break
 case 'perform':if(Object.hasOwn(Look.moves,v))send('perform',v);break
 case 'companion':
  prefs.companion=Music.options({...prefs.companion,...v},prefs.look.energy)
  music.configure(prefs.companion)
  send('companion',prefs.companion);save();break
 case 'home':win.setBounds(place(true));win.show();save();break
 case 'mode':
  if(!Object.hasOwn(modes,v)||prefs.mode===v)return
  prefs.mode=v
  send('settings',prefs);save();break
 case 'top': case 'full':
  prefs[k]=!prefs[k];if(k==='top'){win.setAlwaysOnTop(prefs.top);desk.top(prefs.top);dress?.setAlwaysOnTop(prefs.top)}
  dress?.webContents.send('event','settings',prefs)
  send('settings',prefs);save();break
 case 'camera':if(prefs.mode!=='mouse'){win.showInactive();send(k,v)}break
 case 'panel':win.showInactive();send(k,v);break
 case 'state':status=String(v.text).slice(0,50);camera=!!v.on;if(tray)tray.setToolTip('大肥鱼 · '+status);break
 case 'hit':toggleIgnore(!v);break
 case 'drag': if(v){toggleIgnore(false);drag={start:screen.getCursorScreenPoint(),b:win.getBounds()}}else{drag=null;save()}break
 case 'size':{
  const b=win.getBounds(),h=b.height+(v>0?35:-35)
  win.setBounds(fit(b.x+b.width/2-h*.52,b.y+b.height-h,h,screen.getDisplayMatching(b)));save();break}
 }
}
function menu(){
 const item=(label,k,v)=>({label,click:()=>action(k,v)})
 const c=prefs.companion
 const toggle=(label,k)=>({...item(label,'companion',{[k]:!c[k]}),type:'checkbox',checked:c[k]})
 return Menu.buildFromTemplate([item('装扮与动作','dress'),item('日常工具','tools'),item('待办清单','tools','todos'),item('日程提醒','tools','events'),{type:'separator'},{label:status,enabled:false},{...item(camera?'关闭摄像头':'开启摄像头','camera'),enabled:prefs.mode!=='mouse'},item('互动面板','panel'),{type:'separator'},
 ...Object.entries(modes).map(([mode,label])=>({...item(label,'mode',mode),type:'radio',checked:prefs.mode===mode})),
 {type:'separator'},
 {label:'随音乐摇摆',submenu:[toggle('音乐软件','players'),toggle('浏览器网页','web'),{type:'separator'},
  ...Object.entries({soft:'柔和',normal:'标准',strong:'激烈'}).map(([strength,label])=>({...item(label,'companion',{strength}),type:'radio',checked:c.strength===strength}))]},
 toggle('待机整点报时','chime'),
 ...[['full','全身显示'],['top','始终置顶']].map(([k,l])=>({...item(l,k),type:'checkbox',checked:prefs[k]})),
 item('回到右下角','home'),{type:'separator'},item('退出大肥鱼','quit')])
}
async function start(){
 const missing=[]
 if(!fs.existsSync(path.join(root,'大肥鱼.model3.json')))missing.push('角色模型  '+path.join(localModel,'大肥鱼.model3.json'))
 if(!fs.existsSync(coreFile))missing.push('Cubism Core  '+coreFile)
 if(missing.length){
  dialog.showErrorBox('大肥鱼 · 首次启动','请按「使用说明.txt」准备以下文件，再重新启动。\n\n'+missing.join('\n\n'))
  app.quit();return
 }
 const icon=nativeImage.createFromPath(path.join(root,'大肥鱼.png'))
 protocol.handle('pet',async req=>{
  const u=new URL(req.url)
  if(u.host!=='local')return new Response(null,{status:403})
  const name=decodeURIComponent(u.pathname.slice(1)),model=name.startsWith('model/')
  const rel=model?name.slice(6):name
  if(!rel||rel.includes('\\')||rel.includes(':')||rel.split('/').includes('..')||!/\.(js|cjs|html|css|wasm|task|png|json|moc3)$/.test(rel))return new Response(null,{status:403})
  try{
   const data=await fs.promises.readFile(name==='lib/core.js'?coreFile:path.join(model?root:__dirname,rel))
   const type=({html:'text/html; charset=utf-8',js:'text/javascript',cjs:'text/javascript',wasm:'application/wasm',json:'application/json',css:'text/css',png:'image/png'})[rel.split('.').pop()]||'application/octet-stream'
   return new Response(data,{headers:{'Content-Type':type,'Content-Length':String(data.length)}})
  }catch{return new Response(null,{status:404})}
 })
 const ses=session.defaultSession
 ses.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_,cb)=>cb({cancel:true}))
 ses.setPermissionCheckHandler((w,p,o)=>prefs.mode!=='mouse'&&w===win?.webContents&&p==='media'&&o.startsWith(origin))
 ses.setPermissionRequestHandler((w,p,cb,d)=>cb(prefs.mode!=='mouse'&&w===win?.webContents&&w.getURL().startsWith(origin+'/')&&p==='media'&&d.mediaTypes?.length===1&&d.mediaTypes[0]==='video'))
 win=new BrowserWindow({...place(),icon,frame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,resizable:false,skipTaskbar:true,show:false,alwaysOnTop:prefs.top,
 webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,nodeIntegration:false,backgroundThrottling:false}})
 win.setMenu(null)
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 ipcMain.on('action',(e,k,v)=>{
  if(e.sender===win.webContents||e.sender===dress?.webContents&&['full','wardrobe','perform'].includes(k))action(k,v)
 })
 ipcMain.handle('init',()=>({...prefs}))
 desk=require('./desk')(win,icon,send)
  tray=new Tray(icon.isEmpty()?nativeImage.createFromPath(process.execPath):icon.resize({width:32}))
  tray.setToolTip('大肥鱼 · 右键打开菜单')
  tray.on('right-click',()=>tray.popUpContextMenu(menu()))
  tray.on('click',()=>action('panel'))
  win.once('ready-to-show',()=>win.showInactive())
 setInterval(()=>{
  if(!win||win.isDestroyed())return
  const p=screen.getCursorScreenPoint()
  if(drag){
   const {b,start}=drag
   win.setPosition(b.x+p.x-start.x,b.y+p.y-start.y)
  }else{
   const b=win.getBounds()
   send('pointer',{x:p.x-b.x,y:p.y-b.y})
  }
 },33)
 let locked=false,suspended=false
 function syncPower(){
  if(locked||suspended){send('releaseCamera');send('cancelStroke')}
  music.pause(locked||suspended)
 }
 powerMonitor.on('lock-screen',()=>{locked=true;syncPower()})
 powerMonitor.on('unlock-screen',()=>{locked=false;syncPower()})
 powerMonitor.on('suspend',()=>{suspended=true;syncPower()})
 powerMonitor.on('resume',()=>{suspended=false;syncPower()})
 app.once('before-quit',()=>music.close())
 win.on('close',save)
 win.on('closed',()=>app.quit())
 app.on('second-instance',()=>{action('home');action('panel')})
 await win.loadURL(origin+'/index.html')
 music.configure(prefs.companion)
}
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(start).catch(e=>{dialog.showErrorBox('大肥鱼启动失败',String(e));app.exit(1)})
