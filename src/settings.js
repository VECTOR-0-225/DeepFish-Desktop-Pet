const byId=id=>document.getElementById(id)
const pressed=(id,value)=>byId(id).setAttribute('aria-pressed',String(value))
const zoom=byId('zoom')
let prefs,cameraStatus,rhythm,focusing,zoomFrame,errorTimer

function drawZoom(){
 const value=zoom.valueAsNumber,min=Number(zoom.min),max=Number(zoom.max)
 zoom.style.setProperty('--level',(value-min)/Math.max(1,max-min)*100+'%')
 zoom.setAttribute('aria-valuetext',value+'%')
 byId('percent').textContent=value+'%'
 byId('smaller').disabled=value<=min
 byId('larger').disabled=value>=max
 byId('reset').disabled=value===Math.min(max,100)
}
function changeZoom(value,continuous=false){
 if(value!==undefined)zoom.value=value
 drawZoom()
 function apply(){
  zoomFrame=null
  pet.send('zoom',zoom.valueAsNumber)
 }
 if(continuous){
  if(!zoomFrame)zoomFrame=setTimeout(apply,16)
 }else{
  clearTimeout(zoomFrame)
  apply()
 }
}
function syncZoom(scale){
 zoom.min=scale.min
 zoom.max=scale.max
 zoom.title='可调范围 '+scale.min+'% – '+scale.max+'%'+(scale.max<200?'（受屏幕大小限制）':'')
 if(!zoomFrame&&!zoom.matches(':active'))zoom.value=scale.value
 drawZoom()
}
function showCamera(){
 const mouse=prefs.mode==='mouse'
 const {camera,status,cameraTip}=cameraStatus
 const button=byId('camera')
 button.disabled=mouse
 button.classList.toggle('enabled',!mouse&&camera)
 button.querySelector('span').textContent=!mouse&&camera?'关闭摄像头':'开启摄像头'
 byId('status').textContent=mouse?'鼠标跟随中':status
 byId('status').className=mouse?'mouse':camera?'active':''
 byId('tip').textContent=mouse?'切换到人脸模式可开启':cameraTip||'仅在本机识别人脸与手势'
}
function showMusic(){
 const {players,web}=prefs.companion
 const {kind,bpm}=rhythm
 const name=kind===1?'音乐软件':'浏览器'
 const on=players||web
 byId('listening').classList.toggle('heard',on&&!!bpm)
 byId('musicState').textContent=!on?'勾选上方来源，让大肥鱼随音乐摇摆':
  kind===-3?'无法读取播放状态，正在重试':
  kind===-2?'节拍组件未启动，正在重试':kind===-1?'等待连接音箱或耳机':
  !kind?'等待播放 · 只在本机分析节奏':
  !bpm?name+' · 正在找节拍':name+' · '+bpm+' BPM'+(focusing?' · 专注中':'')
}
function showOptions(){
 for(const mode of ['follow','mirror','mouse'])pressed(mode,prefs.mode===mode)
 pressed('whole',prefs.full)
 pressed('half',!prefs.full)
 byId('top').checked=prefs.top
 const c=prefs.companion
 byId('interval').value=prefs.look.energy==='quiet'?0:c.interval
 byId('strength').value=c.strength
 for(const key of ['chime','players','web'])byId(key).checked=c[key]
 showCamera()
 showMusic()
}
function switchTab(idle){
 byId('livePane').hidden=idle
 byId('idlePane').hidden=!idle
 pressed('liveTab',!idle)
 pressed('idleTab',idle)
}
function bindControls(){
 byId('close').onclick=()=>window.close()
 window.addEventListener('keydown',e=>{if(e.key==='Escape')window.close()})
 zoom.oninput=()=>changeZoom(undefined,true)
 zoom.onchange=()=>changeZoom()
 byId('smaller').onclick=()=>changeZoom(zoom.valueAsNumber-10)
 byId('larger').onclick=()=>changeZoom(zoom.valueAsNumber+10)
 byId('reset').onclick=()=>changeZoom(100)
 byId('whole').onclick=()=>{if(!prefs.full)pet.send('full')}
 byId('half').onclick=()=>{if(prefs.full)pet.send('full')}
 byId('liveTab').onclick=()=>switchTab(false)
 byId('idleTab').onclick=()=>switchTab(true)
 for(const id of ['camera','top','dress','quit'])byId(id).onclick=()=>pet.send(id)
 byId('openDesk').onclick=()=>pet.send('tools')
 for(const id of ['follow','mirror','mouse'])byId(id).onclick=()=>pet.send('mode',id)
 for(const [key,[emoji,label]] of Object.entries(actions)){
  const button=document.createElement('button'),icon=document.createElement('span')
  icon.textContent=emoji
  icon.setAttribute('aria-hidden','true')
  button.append(icon,label)
  button.onclick=()=>{
   pet.send('demo',key)
   button.classList.add('playing')
   setTimeout(()=>button.classList.remove('playing'),550)
  }
  byId('demos').append(button)
 }
 for(const key of ['chime','players','web'])byId(key).onchange=e=>pet.send('companion',{[key]:e.target.checked})
 byId('interval').onchange=e=>pet.send('interval',Number(e.target.value))
 byId('strength').onchange=e=>pet.send('companion',{strength:e.target.value})
 for(const {name} of repertoire.scenes)byId('scene').add(new Option(name,name,false,name==='跳舞'))
 byId('tryIdle').onclick=()=>pet.send('preview','')
 byId('tryScene').onclick=()=>pet.send('preview',byId('scene').value)
}
async function start(){
 const initial=await pet.init()
 prefs=initial.prefs
 cameraStatus=initial.cameraStatus
 rhythm=initial.rhythm
 focusing=initial.focusing
 bindControls()
 syncZoom(initial.scale)
 showOptions()
 pet.listen((key,value)=>{
  switch(key){
  case 'scale':syncZoom(value);break
  case 'cameraStatus':cameraStatus=value;showCamera();break
  case 'rhythm':rhythm=value;showMusic();break
  case 'focusing':focusing=value;showMusic();break
  case 'settings':prefs=value;showOptions();break
  case 'wardrobe':prefs.look=value;showOptions();break
  case 'companion':prefs.companion=value;showOptions();break
  case 'saveError':
   clearTimeout(errorTimer)
   byId('saveError').hidden=false
   errorTimer=setTimeout(()=>byId('saveError').hidden=true,4000)
  }
 })
}
start()
