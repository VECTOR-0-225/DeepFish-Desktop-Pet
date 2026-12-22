const {app,powerMonitor,BrowserWindow,Menu,Tray,nativeImage,screen,protocol,session,ipcMain,dialog}=require('electron')
const fs=require('fs'), path=require('path')
const Look=require('./look')
const Music=require('./music')
const Geometry=require('./geometry')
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
let panel,saveTimer,cameraTip='',rhythm={kind:0,bpm:0},focusing=false
function toPanel(key,arg){
 if(panel&&!panel.isDestroyed())panel.webContents.send('event',key,arg)
}
function send(key,arg){
 if(win&&!win.isDestroyed())win.webContents.send('event',key,arg)
 if(key==='daily'){
  focusing=arg.focus?.phase==='work'&&arg.focus.at!=null
  toPanel('focusing',focusing)
 }
 if(key==='rhythm'){
  if(rhythm.kind===arg.kind&&rhythm.bpm===arg.bpm)return
  rhythm={kind:arg.kind,bpm:arg.bpm}
  toPanel(key,rhythm)
 }
 if(['settings','wardrobe','companion'].includes(key))toPanel(key,arg)
}
const music=Music.listen(send)
function save(){
 clearTimeout(saveTimer)
 if(!win||win.isDestroyed())return
 const {x,y,height}=win.getBounds()
 Object.assign(prefs,{x,y,h:height})
 try{
  fs.writeFileSync(file+'.new',JSON.stringify(prefs))
  fs.renameSync(file+'.new',file)
  return true
 }catch{toPanel('saveError');return false}
}
function saveLater(){
 clearTimeout(saveTimer)
 saveTimer=setTimeout(save,220)
}
function scaleInfo(){
 const b=win.getBounds()
 return Geometry.scaleInfo(b,screen.getDisplayMatching(b).workArea)
}
function updateScale(value){
 if(!Number.isFinite(value)||drag)return
 const b=win.getBounds(),area=screen.getDisplayMatching(b).workArea
 const next=Geometry.resize(b,value,area)
 if(next.height!==b.height||next.width!==b.width){
  win.setBounds(next)
  saveLater()
  send('zoomed',scaleInfo().value)
 }
 toPanel('scale',scaleInfo())
}
function panelPlacement(){
 const pet=win.getBounds(),pos=prefs.panelPos
 const valid=Number.isFinite(pos?.x)&&Number.isFinite(pos?.y)
 const display=valid?screen.getDisplayNearestPoint({x:pos.x+100,y:pos.y+32}):screen.getDisplayMatching(pet)
 return Geometry.panelBounds(pet,display.workArea,valid?pos:null)
}
function rememberPanel(){
 if(!panel||panel.isDestroyed()||panel.isMinimized())return
 const {x,y}=panel.getBounds()
 prefs.panelPos={x,y}
 saveLater()
}
function openPanel(){
 if(panel&&!panel.isDestroyed()){
  if(panel.isMinimized())panel.restore()
  panel.show();panel.focus()
  return
 }
 const view=panel=new BrowserWindow({...panelPlacement(),title:'大肥鱼 · 桌宠设置',
  frame:false,resizable:false,maximizable:false,fullscreenable:false,show:false,
  backgroundColor:'#f3f7ff',alwaysOnTop:prefs.top,icon:path.join(root,'大肥鱼.png'),
  webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}})
 view.setMenu(null)
 view.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 view.webContents.on('will-navigate',e=>e.preventDefault())
 view.once('ready-to-show',()=>{if(!view.isDestroyed())view.show()})
 view.on('move',rememberPanel)
 view.on('close',rememberPanel)
 view.on('closed',()=>{if(panel===view)panel=null})
 view.loadURL(origin+'/settings.html')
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
function place(reset=false){
 const saved=!reset&&Number.isFinite(prefs.x)&&Number.isFinite(prefs.y)
 const d=saved?screen.getDisplayNearestPoint({x:prefs.x+100,y:prefs.y+100}):screen.getPrimaryDisplay()
 const r=d.workArea,h=reset?win.getBounds().height:prefs.h
 if(saved)return Geometry.petBounds(prefs.x,prefs.y,h,r)
 const {width,height}=Geometry.petBounds(r.x,r.y,h,r)
 return Geometry.petBounds(r.x+r.width-width-16,r.y+r.height-height,height,r)
}
function keepVisible(){
 if(!win||win.isDestroyed()||drag)return
 const b=win.getBounds(),r=screen.getDisplayMatching(b).workArea
 const next=Geometry.petBounds(b.x,b.y,b.height,r)
 if(Object.keys(next).some(k=>b[k]!==next[k]))win.setBounds(next)
 toPanel('scale',scaleInfo())
 saveLater()
}
function displaysChanged(){
 keepVisible()
 if(panel&&!panel.isDestroyed()&&!panel.isMinimized())panel.setBounds(panelPlacement())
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
 case 'dress':showDress();break
 case 'demo':if(typeof v==='string')send('demo',v);break
 case 'preview':if(typeof v==='string')send('preview',v);break
 case 'interval':{
  if(![0,15,30,60,180,300,600].includes(v))return
  const energy=v===0?'quiet':v<=30?'lively':'normal'
  prefs.look={...prefs.look,energy}
  if(v)prefs.companion.interval=v
  send('wardrobe',prefs.look);send('companion',prefs.companion)
  dress?.webContents.send('event','settings',prefs)
  save();break}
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
 case 'home':win.setBounds(place(true));win.show();toPanel('scale',scaleInfo());save();break
 case 'mode':
  if(!Object.hasOwn(modes,v)||prefs.mode===v)return
  prefs.mode=v
  send('settings',prefs);save();break
 case 'top': case 'full':
  prefs[k]=!prefs[k];if(k==='top'){win.setAlwaysOnTop(prefs.top);desk.top(prefs.top);dress?.setAlwaysOnTop(prefs.top);panel?.setAlwaysOnTop(prefs.top)}
  dress?.webContents.send('event','settings',prefs)
  send('settings',prefs);save();break
 case 'camera':if(prefs.mode!=='mouse'){win.showInactive();send(k,v)}break
 case 'panel':openPanel();break
 case 'state':
  status=String(v.text).slice(0,50);camera=!!v.on;cameraTip=String(v.tip||'').slice(0,120)
  toPanel('cameraStatus',{status,camera,cameraTip})
  if(tray)tray.setToolTip('大肥鱼 · '+status)
  break
 case 'hit':toggleIgnore(!v);break
 case 'drag': if(v){toggleIgnore(false);drag={start:screen.getCursorScreenPoint(),b:win.getBounds()}}else{drag=null;keepVisible()}break
 case 'size':if(v)updateScale(scaleInfo().value+(v>0?5:-5));break
 case 'zoom':updateScale(v);break
 }
}
function menu(){
 const item=(label,k,v)=>({label,click:()=>action(k,v)})
 const c=prefs.companion
 const toggle=(label,k)=>({...item(label,'companion',{[k]:!c[k]}),type:'checkbox',checked:c[k]})
 const {value,max}=scaleInfo()
 return Menu.buildFromTemplate([item('桌宠设置','panel'),
 {label:'桌宠大小 · '+value+'%',submenu:[...new Set([40,60,80,100,125,150,175,200,max])].filter(n=>n<=max).map(n=>({
  ...item(n===100?'100%（默认）':n+'%','zoom',n),type:'radio',checked:n===value}))},
 item('装扮与动作','dress'),item('日常工具','tools'),item('待办清单','tools','todos'),item('日程提醒','tools','events'),{type:'separator'},{label:status,enabled:false},{...item(camera?'关闭摄像头':'开启摄像头','camera'),enabled:prefs.mode!=='mouse'},{type:'separator'},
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
  if(e.sender===panel?.webContents&&['zoom','dress','tools','full','top','mode','camera','companion','interval','demo','preview','quit'].includes(k))return action(k,v)
  if(e.sender===win.webContents||e.sender===dress?.webContents&&['full','wardrobe','perform'].includes(k))action(k,v)
 })
 ipcMain.handle('init',e=>e.sender===panel?.webContents?
   {prefs,scale:scaleInfo(),cameraStatus:{status,camera,cameraTip},rhythm,focusing}:({...prefs}))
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
 screen.on('display-removed',displaysChanged)
 screen.on('display-metrics-changed',displaysChanged)
 app.once('before-quit',()=>music.close())
 win.on('close',save)
 win.on('closed',()=>app.quit())
 app.on('second-instance',()=>{action('home');action('panel')})
 await win.loadURL(origin+'/index.html')
 music.configure(prefs.companion)
}
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(start).catch(e=>{dialog.showErrorBox('大肥鱼启动失败',String(e));app.exit(1)})
