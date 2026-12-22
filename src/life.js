// Drive the rig inputs before Live2D evaluates its native hair, shoulder and tail physics.
const performances={
 peek:{lean:21,tilt:-8,brow:.56,smile:.45},
 wink:{tilt:12,wink:true,smile:.92,keys:['key7']},
 puff:{lean:9,tilt:-6,cheeks:1,smile:-.48,brow:-.5},
 heart:{lean:10,tilt:7,keys:['key4','key7'],smile:1,hand:'Open_Palm'},
 dizzy:{tilt:9,keys:['key3'],smile:-.15,shake:6},
 smug:{tilt:-12,brow:.46,keys:['key6'],smile:.68},
 shy:{tilt:8,lean:7,keys:['key7'],eyes:true,hand:'Open_Palm',smile:.8},
 tear:{keys:['key2'],smile:-.92,brow:-.59,shake:1.8},
 sweat:{keys:['key13'],tilt:-9,smile:-.19,brow:.6},
 dark:{keys:['key1'],tilt:6,smile:-.8,brow:-.65},
 loading:{keys:['key8'],duration:6.6},
 squint:{keys:['key5','key7'],smile:1,tilt:-7},
 wave:{hand:'Open_Palm',tilt:-6,wink:true,smile:.86},
 point:{hand:'Pointing_Up',tilt:8,brow:.65,smile:.68},
 grass:{hand:'Victory',tilt:-8,keys:['key7'],smile:.7}
}
let idleDue=0,lastIdle='',glanceDue=0,glance=null,nextBlink=2700
const randomRange=(min,max)=>min+Math.random()*(max-min)
const ease=n=>{const x=Math.max(0,Math.min(1,n));return x*x*(3-2*x)}
const windowWeight=(s,start,end,fade)=>ease((s-start)/fade)*ease((end-s)/fade)
function deferIdle(now){
 idleDue=now+1000*prefs.companion.interval
}
function perform(key,auto=false){
 const v=performances[key]
 if(!v)return
 const hand=actions[v.hand]
 const pose=[null,null,null,hand?.[3],hand?.[4],...(v.keys||[])]
 acting={key,pose,at:performance.now(),v,auto}
 deferIdle(acting.at)
 if(!auto){panel.hidden=true;bubble.style.opacity=0}
}
function life(now,mouse,faceTracked){
 const quiet=prefs.look.energy==='quiet'||studying
 if(acting&&now-acting.at>1000*(acting.v?.duration||3.05))acting=null
 if(acting?.auto&&(quiet||notice||!panel.hidden))acting=null
 const t=now/1000,s=acting?(now-acting.at)/1000:100
 const v=acting?.v||(acting?.key==='Heart'?performances.heart:null)
 const intensity=quiet ? .16 : prefs.look.energy==='lively' ? 1.18 : .8
 const w=windowWeight(s,0,2.86,.6)*(acting?.auto ? .77 : 1)
 const sway=(Math.sin(t*1.18)+.44*Math.sin(t*.62+.5))*intensity
 const pitch=(Math.sin(t*.81+.7)+.32*Math.cos(t*1.73))*intensity
 if(now>glanceDue){
  glanceDue=now+randomRange(3100,7100)
  glance={x:randomRange(-.20,.20),y:randomRange(-.1,.13),at:now,duration:randomRange(480,1050)}
 }
 const g=glance&&!mouse&&!faceTracked&&!quiet&&!acting?windowWeight(now-glance.at,0,glance.duration,110):0
 const beat=acting?.key==='Heart'||v===performances.heart
 const pulse=beat?w*(.65+.35*Math.sin(s*9)):0
 const manual=!!v&&!acting?.auto
 const head=mouse&&!manual?0:1
 return {v,w,s,beat,pulse,
  gazeX:(glance?.x||0)*g,gazeY:(glance?.y||0)*g,
  roll:head*(sway*2.55+w*((v?.tilt||0)+(v?.shake||0)*Math.sin(s*8))),
  pitch:head*(pitch*1.65+(v?.eyes?-5*w:0)+(v?.lean?1.8*w:0)),
  body:sway*1.9,weight:pitch*1.25,lean:-(v?.lean||0)*w-pulse*2.6,
  breath:.5+.42*Math.sin(t*1.70+.27*Math.sin(t*.61))+.046*Math.sin(t*3.4)}
}
function blinkLevel(now){
 if(now>nextBlink+210){
  nextBlink=now+(Math.random()<.10?randomRange(125,235):randomRange(2550,5650))
 }
 const x=now-nextBlink
 return ease(x/75)*ease((208-x)/133)
}
function finishPose(a,set,mouse,props){
 const {v,w,s}=a
 if(v?.wink)set('ParamEyeLOpen',1-windowWeight(s,.5,1.39,.14))
 if(v?.eyes){
  const close=windowWeight(s,.56,1.82,.32)
  if(close){set('ParamEyeLOpen',1-close);set('ParamEyeROpen',1-close);set('EyeSmile',1)}
 }
 if(v?.cheeks){set('CheeckPuff',v.cheeks*w);set('Mouthpucker',.52*w)}
 if(v?.brow){
  set('ParamBrowLY',v.brow*w)
  set('ParamBrowRY',v.brow*w*(acting.key==='smug'?-1:1))
 }
 if(a.beat){
  set('Param135',Math.sin(s*6)*w);set('Param6',Math.sin(s*9)*w);set('Param7',Math.sin(s*9-.5)*w)
 }
 if(acting?.key==='loading'&&clips['脱捕']){
  const clip=clips['脱捕'],pos=s*clip.Meta.Duration/v.duration
  const blend=windowWeight(s,0,v.duration,.34)
  pose((id,x)=>{
   if(mouse&&/^(Angle|Position)/.test(id))return
   const base=smoothed[id]??0
   set(id,base+(x-base)*blend)
  },'脱捕',pos)
 }
 const l=prefs.look
 const auto=l.glass==='auto'
 const reaction=acting?.pose?.slice(5)||[]
 const mono=auto?props?.key12||reaction.includes('key12'):l.glass==='mono'
 const black=auto?!mono&&(studying||props?.key11||reaction.includes('key11')):l.glass==='black'
 // Mutually exclusive lenses. An explicit choice always wins over temporary task costumes.
 set('key11',black?1:0);set('key12',mono?1:0)
 set('key10',l.pot||props?.key10?1:0)
 if(l.teeth)set('key9',1)
 if(l.blush)set('key7',1)
 set('Clothes1',l.long?0:1);set('Clothes4',l.bare?1:0);set('Clothes5',l.hide?0:1)
}
