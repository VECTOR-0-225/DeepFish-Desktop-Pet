// Local-only sequences. Each step owns its bubble, gesture and props until it yields.
let story=null,lastChime='',lastLine='',lastScene=''
const pick=items=>items[Math.floor(Math.random()*items.length)]
const autoProps={思考:[.4,'单片眼镜'],张望:[.25,'单片眼镜'],得意:[.35,'兔牙'],叹气:[.2,'钢盆'],哼歌:[.15,'兔牙'],发呆:[.2,'黑框眼镜']}
const moods=Object.keys(repertoire.motions).filter(k=>!k.startsWith('摸后'))
const lunarCalendar=new Intl.DateTimeFormat('en-u-ca-chinese',{month:'numeric',day:'numeric'})
function dateTags(date){
 const h=date.getHours(),day=date.getDay(),d=date.getMonth()+1+'-'+date.getDate()
 const solar={'1-1':'元旦','2-14':'情人节','3-8':'妇女节','5-1':'劳动节','6-1':'儿童节','9-10':'教师节','10-1':'国庆','12-24':'平安夜','12-25':'圣诞','12-31':'跨年'}
 const lunar={'1/1':'春节','1/15':'元宵','5/5':'端午','7/7':'七夕','8/15':'中秋','9/9':'重阳'}
 const tomorrow=new Date(date)
 tomorrow.setDate(date.getDate()+1)
 const period=h<5?'深夜':h<8?'清晨':h<11?'上午':h<14?'中午':h<18?'下午':h<20?'傍晚':h<23?'晚上':'深夜'
 return [h+'点','周'+'日一二三四五六'[day],day>0&&day<6?'工作日':'周末',period,solar[d],lunar[lunarCalendar.format(date)],lunarCalendar.format(tomorrow)==='1/1'?'除夕':'']
}
function weight(when,tags){
 if(!when)return 1
 const groups=new Map()
 for(const item of when.split(/\s+/)){
  const type=/点$/.test(item)?0:/^周|工作日/.test(item)?1:/清晨|上午|中午|下午|傍晚|晚上|深夜/.test(item)?2:3
  groups.set(type,groups.get(type)||tags.includes(item))
 }
 return [...groups.values()].every(Boolean)?(groups.has(3)?35:groups.size>1?10:5):0
}
function weighted(items,condition,tags){
 const choices=items.flatMap(it=>Array(weight(condition(it),tags)).fill(it))
 return pick(choices)
}
function actionStep(h){
 let list=moods.filter(k=>k!==lastIdle)
 if(h>=23||h<6)list=list.flatMap(k=>/发呆|打瞌睡|打哈欠/.test(k)?[k,k,k,k]:[k])
 const name=lastIdle=pick(list),prop=autoProps[name]
 return {name,secs:repertoire.motions[name].secs,props:prop&&Math.random()<prop[0]?prop[1]:''}
}
function cancelStory(){
 if(!story)return
 if(story.caption&&bubble.textContent===story.caption){clearTimeout(timer);bubble.style.opacity=0}
 story=null
}
function beginStory(steps,props,kind,now){
 cancelStory()
 story={steps,props,kind,index:0,at:now,side:Math.random()<.5?-1:1,caption:null}
 deferIdle(now)
}
function previewIdle(scene){
 panel.hidden=true
 if(notice||acting?.daily&&performance.now()-acting.at<2500)return
 acting=null;bubble.style.opacity=0
 beginStory(scene?.steps||[actionStep(new Date().getHours())],scene?.props,'preview',performance.now())
}
function scheduleIdle(now){
 if(!idleDue)deferIdle(now)
 const date=new Date(),h=date.getHours()
 const hourKey=date.toDateString()+'-'+h
 const chime=prefs.companion.chime&&date.getMinutes()<3&&lastChime!==hourKey
 if(now<idleDue&&!chime)return
 const tags=dateTags(date)
 if(chime)lastChime=hourKey
 const roll=chime?.5:Math.random()
 if(roll>=.7){
  const scene=weighted(repertoire.scenes.filter(x=>x.name!==lastScene),x=>x.when,tags)
  if(scene){
   lastScene=scene.name
   beginStory(scene.steps,scene.props,'auto',now)
   return
  }
 }
 if(roll>=.35){
  const line=weighted(repertoire.chatter.filter(([text,,,when=''])=>text!==lastLine&&when.includes('整点')===chime),
   x=>x[3]?.replace('整点 ',''),tags)
  if(line){
   const [text,cue,props]=line
   lastLine=text
   beginStory([{text,cue,secs:Math.max(3.5,text.length*.19+1.4)}],props,'auto',now)
   return
  }
 }
 beginStory([actionStep(h)],null,'auto',now)
}

function track(keys,t){
 for(let i=2;i<keys.length;i+=2)if(t<=keys[i]){
  const u=ease((t-keys[i-2])/(keys[i]-keys[i-2]))
  return keys[i-1]+(keys[i+1]-keys[i-1])*u
 }
 return keys.at(-1)
}
const rig={FaceAngleX:'AngleX',FaceAngleY:'AngleY',FaceAngleZ:'AngleZ'}
function actionParams(m,s,side){
 const values={...m.base}
 for(const [k,keys] of Object.entries(m.tracks)){
  values[k]=(m.base[k]??(k==='EyeOpen'?1:0))+track(keys,s)
 }
 const p={}
 for(const [k,v] of Object.entries(values)){
  if(k==='ViewSquash')p.PositionY=-v*92
  else if(k==='ViewY')p.PositionY=(p.PositionY||0)+v*160
  else p[rig[k]||k]=/FaceAngle[XZ]|ParamEyeBallX/.test(k)?-v*(m.flip?side:1):v
 }
 return p
}
const propKeys={单片眼镜:'key12',黑框眼镜:'key11',钢盆:'key10',兔牙:'key9',脸红:'key7',冷汗:'key13',黑脸:'key1',眼泪:'key2',屑屑眼:'key6',爱心眼:'key4','＞＜':'key5'}
function cueParams(cue,s,duration,sign){
 const p={},sin=Math.sin,pi=Math.PI,u=s/duration,side=/:左/.test(cue)?-1:/:右/.test(cue)?1:sign
 if(/剧场摇摆一/.test(cue))Object.assign(p,swayDance(u*12*pi,12*pi/duration,.7))
 if(/剧场摇摆二|慢摇/.test(cue)){
  const slow=cue.includes('慢摇'),phase=slow?pi*(4*u-u*u):pi*6*u,a=slow?1-.8*u:1
  p.AngleZ=sin(phase)*14*a;p.AngleX=sin(phase-.3)*8*a;p.PositionX=-p.AngleX
  p.PositionZ=sin(phase)*8*a;p.AngleY=4*Math.cos(2*phase)*a;p.PositionY=p.AngleY
 }
 if(/微笑|笑眼|偷笑|撒娇|大笑|得救|得瑟|鬼点子|坏笑/.test(cue))p.ParamMouthForm=.95
 if(/瘪嘴|哭|抓狂|害怕/.test(cue))p.ParamMouthForm=-.7
 if(/笑眼|眯眼笑|偷笑|撒娇/.test(cue))p.EyeSmile=1
 if(/眯眼笑|闭眼|得救/.test(cue))p.EyeOpen=0
 else if(/半睁|无语|斜眼|犯困/.test(cue))p.EyeOpen=.45
 else if(/睁大|吓一跳|傻眼|警觉/.test(cue))p.EyeOpen=1.23
 if(/犯困/.test(cue)){p.AngleY=-6-10*u;p.EyeOpen-=.4*u;p.AngleZ=9*u}
 if(/眨眼/.test(cue))p.EyeOpen=1-windowWeight(s,.45,/慢眨/.test(cue)?1.45:.9,.18)
 if(/眨单眼/.test(cue))p.ParamEyeLOpen=1-windowWeight(s,.38,1.42,.22)
 if(/张嘴|大笑|傻眼/.test(cue))p.ParamMouthOpenY=.45+.12*sin(s*10)
 if(/鼓腮/.test(cue))p.CheeckPuff=1
 if(/嘟嘴/.test(cue))p.Mouthpucker=.85
 if(/抿嘴/.test(cue))p.MouthPressLipOpen=.5
 if(/八字眉|感动|害怕/.test(cue))p.BrowInnerUp=.85
 if(/皱眉|挑.*眉|坏笑/.test(cue)){
  p.ParamBrowLY=/皱眉/.test(cue)?-.65:.8
  p.ParamBrowRY=/坏笑/.test(cue)?-.4:p.ParamBrowLY
 }
 if(/歪|撒娇|偷笑|鬼点子/.test(cue))p.AngleZ=side*(12+sin(3*s)*2)
 if(/晃头|得瑟/.test(cue))p.AngleZ=sin(s*5)*10
 if(/低头|看下面/.test(cue))p.AngleY=-12
 if(/抬头|看上面/.test(cue))p.AngleY=10
 if(/看上面|看下面/.test(cue))p.ParamEyeBallY=p.AngleY/15
 if(/看左边|看右边|瞟一眼|斜眼/.test(cue)){
  const dir=cue.includes('看左边')?-1:cue.includes('看右边')?1:side
  p.ParamEyeBallX=dir*.85;p.AngleX=dir*9
 }
 if(/转头/.test(cue))p.AngleX=side*19
 if(/摇头|左右张望|抓狂|害怕/.test(cue)){
  p.AngleX=sin(s*(/快|抓狂/.test(cue)?11:/慢|张望/.test(cue)?3:6))*(/微|害怕/.test(cue)?4:15)
  p.ParamEyeBallX=p.AngleX/22
 }
 if(/点头/.test(cue)){
  const n=Number(cue.match(/点头×(\d)/)?.[1]||2)
  p.AngleY=-Math.pow(sin(pi*n*u),2)*(/微点/.test(cue)?6:14)
 }
 if(/前倾|撒娇/.test(cue))p.LeanInput=/大前倾/.test(cue)?-24:-15
 if(/后仰|缩一下|吓一跳/.test(cue))p.LeanInput=12
 if(/叹气/.test(cue))Object.assign(p,actionParams(repertoire.motions.叹气,s,side))
 if(/冷汗|抓狂|害怕/.test(cue))p.key13=1
 if(/感动/.test(cue))p.key2=1
 if(/撒娇/.test(cue))p.key7=1
 return p
}
function storyFrame(now,set){
 const play=story
 let step=play.steps[play.index]
 let s=(now-play.at)/1000
 if(s>=step.secs){
  step=play.steps[++play.index]
  if(!step){cancelStory();deferIdle(now);return null}
  play.at=now;s=0;play.caption=null
 }
 const {name,text='',cue='',secs,stage}=step,m=repertoire.motions[name]
 if(play.caption===null){
  play.caption=text
  if(text)say(text,secs*1000)
  else bubble.style.opacity=0
 }
 const deep=stage>=3
 const p={AngleX:0,AngleY:0,AngleZ:0,ParamEyeBallX:0,ParamEyeBallY:0,PositionX:0,PositionZ:0,
  ...(m?actionParams(m,s,play.side):{})}
 if(cue&&stage!==4)Object.assign(p,cueParams(cue,s,secs,play.side))
 if(stage===4){
  if(s<2.6){p.EyeOpen=0;p.EyeSmile=1;p.AngleZ=Math.sin(s*5)*9}
  else p.key4=1
 }
 if(text&&s<Math.min(secs-.4,text.length*.16+.6)&&!p.CheeckPuff)
  p.ParamMouthOpenY??=.065+.17*Math.abs(Math.sin(s*10))
 const hand=m?.hand||(/竖手指/.test(cue)?actions.Pointing_Up.slice(3,5):/抚胸/.test(cue)?actions.Open_Palm.slice(3,5):null)
 if(hand){
  const back=Math.max(.8,secs-1.2)
  pose(set,s<back?hand[0]:hand[1],s<back?s:s-back)
 }
 const clothes=[play.props,step.props,m?.props,cue].filter(Boolean).join(' ')
 for(const [label,key] of Object.entries(propKeys)){
  if(clothes.includes(label)&&!(key==='key4'&&stage===4&&s<2.6))p[key]=1
 }
 const fade=deep?ease((secs-s)/.5):windowWeight(s,0,secs,.26)
 return {params:p,weight:fade}
}
function companionFrame(now,dt,set){
 const hand=strokeFrame(dt)
 const busy=!!(acting||notice||down||stroke?.engaged||!panel.hidden)
 const quiet=prefs.look.energy==='quiet'||studying
 if(story&&(busy||story.kind==='auto'&&quiet))cancelStory()
 if(quiet||busy)deferIdle(now)
 else if(!story&&!musicOn(now))scheduleIdle(now)
 const sway=danceFrame(now,dt,busy||studying||!!story)
 if(hand)return hand
 return story?storyFrame(now,set):sway
}
