let rhythm={kind:0,bpm:0,at:-Infinity}
const dance={amount:0,phase:0,mood:-1,left:30,bag:[],prev:-1,bpm:0,pulse:0}
const strengths={soft:[.4,2],normal:[.45,1.6],strong:[.5,1.2]}
function showRhythm(){
 const {players,web}=prefs.companion
 const {kind,bpm}=rhythm
 const name=kind===1?'音乐软件':'浏览器'
 const on=players||web
 $('#listening').classList.toggle('heard',on&&!!bpm)
 $('#musicState').textContent= !on?'已关闭 · 勾选上方来源即可开启':
   kind===-3?'无法读取播放状态，正在重试':
   kind===-2?'节拍组件未启动，正在重试':kind===-1?'等待连接音箱或耳机':
   !kind?'等待播放 · 只在本机分析节奏':
   !bpm?name+' · 正在找节拍':name+' · '+bpm+' BPM'+(studying?' · 专注中':'')
}
function receiveRhythm(value){
 const now=performance.now()
 if(value.hit)dance.pulse=1
 rhythm={...value,at:now}
 showRhythm()
}
function syncCompanion(){
 const c=prefs.companion
 for(const k of ['chime','players','web'])$('#'+k).checked=c[k]
 $('#interval').value=prefs.look.energy==='quiet'?0:c.interval
 $('#strength').value=c.strength
 showRhythm()
}
function setupCompanion(){
 for(const tab of ['live','idle'])$('#'+tab+'Tab').onclick=()=>{
  for(const t of ['live','idle']){
   $('#'+t+'Pane').hidden=t!==tab
   $('#'+t+'Tab').setAttribute('aria-pressed',String(t===tab))
  }
  panel.scrollTop=0
  showRhythm()
 }
 for(const k of ['chime','players','web','strength'])$('#'+k).onchange=e=>{
  pet.send('companion',{[k]:k==='strength'?e.target.value:e.target.checked})
 }
 $('#interval').onchange=e=>{
  const interval=Number(e.target.value)
  const energy=!interval?'quiet':interval<=30?'lively':'normal'
  if(energy!==prefs.look.energy)pet.send('wardrobe',{...prefs.look,energy})
  if(interval)pet.send('companion',{interval})
 }
 for(const scene of repertoire.scenes)$('#scene').add(new Option(scene.name,scene.name))
 $('#scene').value='跳舞'
 $('#tryIdle').onclick=()=>previewIdle()
 $('#tryScene').onclick=()=>previewIdle(repertoire.scenes.find(s=>s.name===$('#scene').value))
 syncCompanion()
}
function danceFace(dt){
 dance.left-=dt
 if(dance.left<=0){
  if(dance.mood!==-1){dance.mood=-1;dance.left=randomRange(27,33)}
  else{
   if(!dance.bag.length){
    dance.bag=[0,1,2]
    for(let i=2;i>0;i--){
     const j=Math.floor(Math.random()*(i+1))
     ;[dance.bag[i],dance.bag[j]]=[dance.bag[j],dance.bag[i]]
    }
    if(dance.bag[2]===dance.prev) dance.bag.reverse()
   }
   dance.mood=dance.prev=dance.bag.pop()
   dance.left=15
  }
 }
 if(dance.mood===-1)return {}
 return {EyeOpen:0,EyeSmile:dance.mood===2?0:1,ParamMouthForm:dance.mood===2?.28:1,
  ParamMouthOpenY:dance.mood===1?.46:.025,ParamBrowLY:dance.mood===2?.72:0,ParamBrowRY:dance.mood===2?.72:0}
}
// One crossing per step. The head turns against the shoulders and arrives 140 ms later.
function swayDance(phase,speed,size){
 const side=Math.sin(phase),lag=phase-.14*speed
 return {PositionX:side*19*size,PositionZ:side*11*size,AngleX:-Math.sin(lag)*24*size,
  AngleZ:-Math.sin(lag)*12*size,AngleY:(2.5+7*Math.cos(2*lag))*size,PositionY:Math.cos(2*phase)*3*size}
}
function musicOn(now){
 const {players,web}=prefs.companion
 return !!rhythm.bpm&&now-rhythm.at<1750&&(rhythm.kind===1?players:web)
}
function danceFrame(now,dt,blocked){
 if(now-rhythm.at>2500&&rhythm.kind>0)receiveRhythm({kind:0,bpm:0})
 const on=musicOn(now)
 if(!on&&dance.mood!==-1){dance.mood=-1;dance.left=30}
 const [size,stretch]=strengths[prefs.companion.strength]
 dance.amount=Math.min(1,Math.max(0,dance.amount+dt*(on&&!blocked?2:-2.5)))
 if(on){
  dance.bpm=dance.bpm?dance.bpm+(rhythm.bpm-dance.bpm)*(1-Math.exp(-dt*2)):rhythm.bpm
 }
 dance.pulse*=Math.exp(-dt*7)
 if(!dance.amount){dance.phase=0;dance.bpm=0;return null}
 const speed=Math.PI*Math.min(190,Math.max(40,dance.bpm))/60/stretch
 dance.phase+=speed*dt
 if(blocked)return null
 const params=swayDance(dance.phase,speed,size)
 params.PositionY-=dance.pulse*2.8
 params.AngleY-=dance.pulse*2
 if(on)Object.assign(params,danceFace(dt))
 return {params,weight:ease(dance.amount)}
}
