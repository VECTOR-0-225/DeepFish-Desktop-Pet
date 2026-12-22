const {spawn}=require('node:child_process')
const path=require('node:path')
const readline=require('node:readline')

function options(p={},energy='normal'){
 const fallback=energy==='lively'?30:300
 return {players:p?.players!==false,web:p?.web===true,chime:p?.chime!==false,
  strength:['soft','normal','strong'].includes(p?.strength)?p.strength:'soft',
  interval:[15,30,60,180,300,600].includes(p?.interval)?p.interval:fallback}
}
const mask=p=>Number(p.players)+2*Number(p.web)
class Pulse {
 constructor(){
  this.previous=[0,0,0,0]
  this.events=[]
  this.avg=.05
  this.tempo=0
  this.heard=-Infinity
  this.last=-Infinity
  this.kind=0
 }
 // Estimate the fundamental beat from recent onsets, allowing skipped beats and syncopation.
 estimate(){
  const times=this.events
  let best=0,period=0
  for(let ms=320;ms<=1500;ms+=5){
   let score=0
   for(let j=1;j<times.length;j++){
    for(let i=j-1;i>=0;i--){
     const gap=times[j]-times[i], n=Math.round(gap/ms)
     if(n>6)break
     if(n<1)continue
     const error=(gap-n*ms)/Math.min(90,.13*ms)
     score+=Math.max(0,1-error*error)/n*(j===times.length-1?1.45:1)
    }
   }
   if(this.tempo&&Math.abs(60000/ms-this.tempo)<5)score*=1.08
   if(score>best){best=score;period=ms}
  }
  if(!period||best<2.1)return
  const next=60000/period
  this.tempo=this.tempo&&Math.abs(next-this.tempo)<14?this.tempo*.7+next*.3:next
 }
 sample([t,kind,peak,bass,mid,hi]){
  if(t-this.heard>1500&&this.kind||kind>0&&this.kind&&kind!==this.kind)Object.assign(this,new Pulse())
  let hit=false
  if(kind>0){
   this.kind=kind;this.heard=t
   const levels=[bass,mid,hi,peak],weights=[.48,.22,.18,.12]
   let flux=0
   for(let i=0;i<levels.length;i++){
    const last=this.previous[i],x=levels[i]
    flux+=weights[i]*Math.max(0,x-last)/(x+last+.002)
    this.previous[i]=x
   }
   hit=flux>Math.max(.046,this.avg*1.65)&&t-this.last>=235
   this.avg+=.055*(flux-this.avg)
   if(hit){
    this.last=t
    this.events.push(t)
    this.events=this.events.filter(n=>t-n<8000)
    if(this.events.length>=3)this.estimate()
   }
  }else this.previous.fill(0)
  const dancing=this.events.length>=3&&t-this.last<3400&&t-this.heard<1500&&!!this.tempo
  return {kind:kind<0?kind:this.kind,bpm:dancing&&kind>=0?Math.round(this.tempo):0,hit:hit&&dancing}
 }
}

function listen(send){
 let child=null,enabled=0,retry=null,paused=false,watch=null
 function stop(){
  clearTimeout(retry);clearInterval(watch)
  if(child){
   const old=child
   child=null
   old.stdin.end()
   setTimeout(()=>{if(old.exitCode===null&&!old.killed)old.kill()},1200).unref()
  }
  send('rhythm',{kind:0,bpm:0})
 }
 function start(){
  stop()
  if(!enabled||paused)return
  const worker=child=spawn(path.join(__dirname,'rhythm.exe'),[String(enabled)],{windowsHide:true,stdio:['pipe','pipe','ignore']})
  const pulse=new Pulse()
  let last=0,received=Date.now(),prev
  const failed=()=>{
   if(worker!==child)return
   child=null
   clearInterval(watch)
   send('rhythm',{kind:-2,bpm:0})
   retry=setTimeout(start,12000)
  }
  worker.stdin.on('error',()=>{})
  worker.once('error',failed)
  worker.once('close',failed)
  watch=setInterval(()=>{if(Date.now()-received>6500)worker.kill()},3500)
  readline.createInterface({input:worker.stdout}).on('line',line=>{
   if(worker!==child)return
   const values=line.trim().split(' ').map(Number)
   if(values.length!==6||!values.every(Number.isFinite))return
   received=Date.now()
   const state=pulse.sample(values)
   if(state.hit||prev!==state.kind||received-last>450){
    send('rhythm',state);last=received;prev=state.kind
   }
  })
 }
 return {
  configure(p){const next=mask(p);if(next!==enabled){enabled=next;start()}},
  pause(v){if(paused!==v){paused=v;start()}},
  close(){enabled=0;stop()}
 }
}
module.exports={listen,options,Pulse}
