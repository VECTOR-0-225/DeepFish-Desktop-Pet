const $=s=>document.querySelector(s),canvas=$('#model'),panel=$('section'),bubble=$('#bubble')

let prefs,app,model,timer,acting,down,pointer={x:-100,y:0},inside=true
function say(text,ms=2100){
 clearTimeout(timer);bubble.textContent=text;bubble.style.opacity=1
 timer=setTimeout(()=>bubble.style.opacity=0,ms)
}
function react(k){
 if(!actions[k]||stroke?.engaged||acting?.daily&&performance.now()-acting.at<2700)return
 acting={key:k,at:performance.now()}
 if(k==='Heart')sparkles('♥')
 deferIdle(acting.at)
 say(actions[k][2],1700)
}
function layout(){
 if(!model)return
 app.renderer.resize(innerWidth,innerHeight)
 model.anchor.set(.5,0)
 model.scale.set(innerHeight*(prefs.full?1.08:2.72)/model.internalModel.height)
 model.position.set(innerWidth*(prefs.full ? .47 : .50),-innerHeight*(prefs.full ? .045 : .16))
}
function settings(p){
 const wasMouse=prefs?.mode==='mouse',mouse=p.mode==='mouse'
 prefs=p
 document.body.classList.toggle('full-body',p.full)
 for(const k of ['full','top'])$('#'+k).classList.toggle('on',p[k])
 for(const btn of document.querySelectorAll('.modes button')){
  const selected=btn.id===p.mode
  btn.classList.toggle('on',selected)
  btn.setAttribute('aria-pressed',String(selected))
 }
 if(mouse){
  if(!wasMouse){acting=null;bubble.style.opacity=0}
  stop()
  $('#tip').textContent='切换到「看着我」或「模仿双眼」可开启'
 }else if(wasMouse){
  state('摄像头已关闭')
  $('#tip').textContent='画面只在本机处理，不录制'
 }
 $('#full').textContent=p.full?'半身':'全身'
 layout()
}
function showPanel(){panel.hidden=!panel.hidden;if(!panel.hidden)bubble.style.opacity=0}
function ui(){
 settings(prefs)
 dailyUI()
 setupCompanion()
 $('#dress').onclick=()=>{panel.hidden=true;pet.send('dress')}
 $('#camera').onclick=()=>{if(!active)panel.hidden=true;toggleCamera()}
 $('#eye').onclick=showPanel;$('#close').onclick=showPanel
 for(const k of ['top','full','quit'])$('#'+k).onclick=()=>pet.send(k)
 for(const btn of document.querySelectorAll('.modes button'))btn.onclick=()=>pet.send('mode',btn.id)
 for(const [key,a] of Object.entries(actions)){
  const btn=document.createElement('button')
  if(key==='Heart')btn.title='单手拇指与食指交叉，或双手合成爱心'
  btn.textContent=a[0]+' '+a[1];btn.onclick=()=>{panel.hidden=true;react(key)}
  $('#demos').append(btn)
 }
 pet.listen((k,v)=>{
  if(k==='daily'||k==='reaction'||k==='notice')dailyEvent(k,v)
  if(k==='pointer')pointer=v
  if(k==='panel')showPanel()
  if(k==='settings')settings(v)
  if(k==='rhythm')receiveRhythm(v)
  if(k==='cancelStroke')releaseRight()
  if(k==='companion'){
   if(v.interval!==prefs.companion.interval)idleDue=0
   prefs.companion=v;syncCompanion()
  }
  if(k==='dismissPanel')panel.hidden=true
  if(k==='wardrobe'){
   if(v.energy!==prefs.look.energy)idleDue=0
   prefs.look=v
   syncCompanion()
  }
  if(k==='perform')perform(v)
  if(k==='camera')toggleCamera()
  if(k==='releaseCamera'&&active)stop()
 })
 // Windows fires contextmenu after pointerup, potentially targeting the panel we just opened.
 window.oncontextmenu=e=>e.preventDefault()
 window.addEventListener('pointerdown',e=>{
  if(e.button===2&&e.target!==canvas&&!down&&!stroke)showPanel()
 })
 window.onresize=layout
 canvas.onpointerdown=e=>{
  if(e.button===2&&!down){pressRight(e);return}
  if(e.button!==0||stroke)return
  if(!panel.hidden){panel.hidden=true;return}
  down={x:e.screenX,y:e.screenY,moved:false}
  canvas.setPointerCapture(e.pointerId)
  pet.send('drag',true)
 }
 canvas.onpointermove=e=>{
  if(stroke)moveRight(e)
  if(down&&Math.hypot(e.screenX-down.x,e.screenY-down.y)>4)down.moved=true
 }
 function release(e){
  if(stroke)releaseRight(e)
  if(!down)return
  pet.send('drag',false)
  if(e.type==='pointerup'&&!down.moved)react('Thumb_Up')
  down=null
 }
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=window.onblur=release
 canvas.onwheel=e=>{if(!stroke)pet.send('size',-e.deltaY)}
 window.onbeforeunload=()=>{if(active)stop()}
}
let hitTime=0
const pixel=new Uint8Array(4)
function checkHit(){
 if(down||stroke||performance.now()-hitTime<60)return
 hitTime=performance.now()
 const {x,y}=pointer
 let hit=false
 if(x>=0&&x<innerWidth&&y>=0&&y<innerHeight){
  if(document.elementFromPoint(x,y)!==canvas)hit=true
  else{
   const gl=app.renderer.gl,r=app.renderer.resolution
   gl.readPixels(Math.floor(x*r),gl.drawingBufferHeight-1-Math.floor(y*r),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   hit=pixel[3]>20
  }
 }
 if(inside!==hit){inside=hit;pet.send('hit',hit)}
}
const clamp=v=>Math.max(-1,Math.min(1,v)),smoothed={}
let last=0
function animate(){
 const m=model.internalModel,core=m.coreModel,now=performance.now(),t=now/1000
 const dt=Math.min(.12,(now-last)/1000);last=now
 const set=(id,x)=>{if(Number.isFinite(x))core.setParameterValueById(id,x)}
 const mouse=prefs.mode==='mouse'
 const f=!mouse&&now-seen<600?face:null
 const mouseX=clamp((pointer.x/innerWidth-.5)*1.1),mouseY=clamp((.405-pointer.y/innerHeight)*1.25)
 let x=f?f.x:.24*mouseX+.09*Math.sin(t*.77),y=f?f.y:.18*mouseY+.07*Math.sin(t*1.2)
 if(mouse){
  // Measure from the resting eye position. Keep the direction even far outside the window.
  const dx=pointer.x-innerWidth*(prefs.full ? .47 : .50)
  const dy=innerHeight*(prefs.full ? .18 : .405)-pointer.y
  const distance=Math.hypot(dx,dy,innerHeight*(prefs.full ? .30 : .45))
  x=dx/distance
  y=dy/distance
 }
 const mood=life(now,mouse,!!f),elapsed=mood.s
 let smile=Math.max(.13,(f?.smile||0)*.8),nod=0
 if(clips.IDLE)pose(set,'IDLE',t%clips.IDLE.Meta.Duration)
 if(acting){
  const a=acting.pose||actions[acting.key],w=Math.min(1,elapsed*6,Math.max(0,2.6-elapsed)*3)
  if(a[3])pose(set,elapsed<1.72?a[3]:a[4],elapsed<1.72?elapsed:elapsed-1.72)
  for(const key of a.slice(5))set(key,w)
  smile=mood.v?smile+((mood.v.smile??.2)-smile)*mood.w:Math.max(smile,.95*w)
  nod=Math.sin(elapsed*8)*Math.exp(-elapsed*1.6)*(acting.auto?4:11)
 }
 const extra=companionFrame(now,dt,set),p=extra?.params
 const smooth=(id,x,rate=9)=>{
  if(p?.[id]!==undefined)x+=(p[id]-x)*extra.weight
  let v=smoothed[id]??0
  v+=(x-v)*(1-Math.exp(-rate*dt));smoothed[id]=v;set(id,v)
 }
 if(p){
  if(p.EyeOpen!==undefined)p.ParamEyeLOpen=p.ParamEyeROpen=p.EyeOpen
  if(p.ParamMouthForm!==undefined)p.MouthSmile_L=p.MouthSmile_R=Math.max(0,p.ParamMouthForm)*.6
  for(const [k,value] of Object.entries(p)){
   if(/^key\d+$/.test(k))set(k,k==='key7'&&story?.kind==='pet'?value:value*extra.weight)
   else if(/^(BrowInnerUp|ParamBrow[LR]Y|MouthPressLipOpen|MouthFunnel|MouthX|CheeckPuff|Mouthpucker|[RL]EyeSquint|JawOpen)$/.test(k))set(k,value*extra.weight)
  }
 }
 smooth('AngleX',x*23);smooth('AngleY',y*18+(mouse?0:nod)+mood.pitch);smooth('AngleZ',(mouse?x*3:(f?.tilt||0)*15)+mood.roll)
 smooth('PositionX',x*8+mood.body,5);smooth('PositionY',y*6+mood.weight,6);smooth('PositionZ',mood.body+mood.roll*.36,5)
 smooth('LeanInput',mood.lean,8)
 set('ParamBreath',mood.breath)
 const mimic=prefs.mode==='mirror'&&f
 smooth('ParamEyeBallX',mimic?f.lookX:mouse?x:f?clamp(x*1.28):mouseX*.60+mood.gazeX,17)
 smooth('ParamEyeBallY',mimic?f.lookY:mouse?y:f?clamp(y*1.20):mouseY*.54+mood.gazeY,17)
 const blink=blinkLevel(now)
 const eye=q=>1-Math.min(1,Math.max(0,(q-.20)*1.8))
 smooth('ParamEyeLOpen',mimic?eye(f.left):1-blink,36)
 smooth('ParamEyeROpen',mimic?eye(f.right):1-blink,36)
 if(acting?.daily)dailyFace(acting.key,elapsed,set)
 smooth('ParamMouthForm',smile);smooth('EyeSmile',smile*.62)
 smooth('MouthSmile_L',smile*.6);smooth('MouthSmile_R',smile*.6)
 const mouth=mood.v?.cheeks?0:elapsed<1.36 ? (.12+.15*Math.abs(Math.sin(elapsed*10)))*(acting.auto ? .37 : 1):0
 set('ParamMouthOpenY',p?.ParamMouthOpenY===undefined?mouth:p.ParamMouthOpenY*extra.weight)
 finishPose(mood,set,mouse,p)
}
async function boot(){
 prefs=await pet.init()
 ui()
 app=new PIXI.Application({view:canvas,width:innerWidth,height:innerHeight,resolution:Math.min(1.6,devicePixelRatio),autoDensity:true,backgroundAlpha:0,antialias:true,autoStart:false})
 const [loaded]=await Promise.all([PIXI.live2d.Live2DModel.from('pet://local/model/大肥鱼.model3.json',{autoInteract:false,autoUpdate:false}),loadClips()])
 model=loaded;app.stage.addChild(model)
 const m=model.internalModel
 m.renderer._clippingManager.setClippingMaskBufferSize(1024)
 // Feed the original rig before its physics update so hair, eyes and clothes respond together.
 m.updateNaturalMovements=animate
 layout()
 app.ticker.maxFPS=30
 app.ticker.add(()=>model.update(app.ticker.deltaMS))
 app.renderer.on('postrender',checkHit)
 app.start()
 say('右键轻点打开面板 · 按住滑动摸头',5800)
 await pet.daily({op:'ready'})
}
boot().catch(e=>{console.error(e.message,e.stack);bubble.style.opacity=1;bubble.textContent='加载失败，请检查模型、Cubism Core 和显卡。右键可退出。'})
