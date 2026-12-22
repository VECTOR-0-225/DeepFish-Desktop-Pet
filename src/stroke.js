let stroke=null
function headPoint(x,y){
 const unit=innerHeight*(prefs.full?1.08:2.72)
 const cx=innerWidth*(prefs.full?.47:.5),cy=unit*.175-innerHeight*(prefs.full?.045:.16)
 const rx=unit*.068,ry=unit*.076
 const u=(x-cx)/rx,v=(y-cy)/ry
 return {u,v,rx,on:u*u+v*v<=1.1,face:v>.22&&v<1.02}
}
function pressRight(e){
 const {clientX:x,clientY:y,pointerId:id}=e
 stroke={x,y,id,started:headPoint(x,y).on,travel:0,moving:0,deep:0,shy:0,peak:0,side:0,
  stamp:e.timeStamp,velocity:0,lastX:x,engaged:false}
 canvas.setPointerCapture(id)
}
function moveRight(e){
 if(!stroke||e.pointerId!==stroke.id)return
 const samples=e.getCoalescedEvents?.()
 if(samples?.length)for(const sample of samples)strokeSample(sample)
 else strokeSample(e)
}
function strokeSample(e){
 const p=stroke
 const distance=Math.hypot(e.clientX-p.x,e.clientY-p.y)
 p.travel+=distance
 const dt=(e.timeStamp-p.stamp)/1000
 p.stamp=e.timeStamp
 p.x=e.clientX;p.y=e.clientY
 if(p.started&&!p.engaged&&p.travel>8&&headPoint(p.x,p.y).on){
  p.engaged=true
  cancelStory()
  if(!acting?.daily){acting=null;bubble.style.opacity=0}
  canvas.classList.add('stroking')
  $('#glove').removeAttribute('hidden')
 }
 // Use individual pointer sample timestamps even when Chromium combines many moves into one frame.
 if(!p.engaged||!(dt>0))return
 const on=headPoint(p.x,p.y).on
 const active=on?Math.min(.15,dt):0
 const moving=distance/dt>40?active:0,slow=distance/dt>25?active:0
 p.moving+=moving
 p.shy=Math.max(0,p.shy-(dt-moving)*(on?.25:1.25))+moving
 p.peak=Math.max(p.peak,p.shy)
 p.deep=Math.max(0,p.deep-(dt-slow)*(on?.1:1))+slow
 if(p.deep>=20)p.melt=true
 if(p.deep>=30)p.heart=true
}
function releaseRight(e){
 const p=stroke
 if(!p)return
 stroke=null
 $('#glove').setAttribute('hidden','')
 canvas.classList.remove('stroking')
 if(canvas.hasPointerCapture(p.id))canvas.releasePointerCapture(p.id)
 if(e?.type!=='pointerup')return
 if(!p.engaged){showPanel();return}
 const now=performance.now()
 deferIdle(now)
 if(acting?.daily||notice||p.moving<.4&&!p.melt)return
 const stage=p.heart?4:p.melt?3:p.peak>=8?2:p.peak>=3?1:0
 const name=['摸后失落','摸后不舍','摸后腻歪','摸后融化','摸后融化'][stage]
 const line=pick(repertoire.stroke[stage])
 beginStory([{name,text:line.replace(/〔.*?〕/g,''),cue:line.match(/〔(.*?)〕/g)?.join(' ')||'',stage,
   secs:repertoire.motions[name].secs}],null,'pet',now)
}
function strokeFrame(dt){
 if(!stroke?.engaged||!dt)return null
 const p=stroke,{u,v,rx,on,face}=headPoint(p.x,p.y)
 const vx=(p.x-p.lastX)/dt
 const damping=1-Math.exp(-dt/.06)
 p.velocity+=(vx-p.velocity)*damping
 p.lastX=p.x
 const hand=$('#glove')
 const size=Math.max(Math.min(34,innerHeight*.12),rx*.74)
 hand.style.width=size+'px'
 hand.style.transform='translate('+p.x+'px,'+p.y+'px) translate(-50%,-55%) rotate('+(-40+13*clamp(u))+'deg) scaleY('+(1-.22*Math.min(1,u*u+v*v))+')'
 const pause=Math.max(0,(performance.now()-p.stamp)/1000)
 const shy=p.shy-pause*.25
 if(!on&&!p.melt||acting?.daily||notice)return null
 if(Math.abs(u)>.65)p.side=Math.sign(u)
 else if(Math.abs(u)<.5)p.side=0
 const melt=p.melt?1:ease((p.deep-pause*.1-17)/3),open=.45*(1-melt)
 const closed=face&&!p.side
 const x=on?clamp(u):0,y=on?clamp(v):0
 return {weight:1,params:{
  AngleX:-x*22,AngleY:y*14,AngleZ:-x*7+clamp(p.velocity/600)*5+6*Math.sin(Math.PI*melt)+melt*3,
  PositionX:0,PositionY:0,PositionZ:0,LeanInput:-17*melt,
  ParamEyeBallX:x*.9,ParamEyeBallY:-y*.9,
  ParamEyeLOpen:closed||p.side>0?0:open,ParamEyeROpen:closed||p.side<0?0:open,
  EyeSmile:1,ParamMouthForm:1,MouthSmile_L:.65,MouthSmile_R:.65,
  BrowInnerUp:shy>=8?.5:0,MouthPressLipOpen:shy>=8?.4:0,
  key7:prefs.look.blush||shy>=3||p.melt?1:0
 }}
}
