const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const root='./src/'
const {Pulse,options}=require('../src/music')
const sandbox={assert,console,document:{querySelector(){return {}}},performance,innerWidth:520,innerHeight:500,
 say(){},clearTimeout(){},setTimeout(){},timer:0,notice:null,panel:{hidden:true},bubble:{style:{}},acting:null,studying:false,down:null,
 canvas:{classList:{remove(){},add(){}},hasPointerCapture(){return false}},$(){return {style:{},setAttribute(){},removeAttribute(){},classList:{toggle(){}}}},
 prefs:{look:{energy:'normal',glass:'auto'},companion:options()},clamp:x=>Math.min(1,Math.max(-1,x))}
const src=['life','motion','repertoire','idle','stroke','dance'].map(n=>fs.readFileSync(root+n+'.js','utf8')).join('\n')
vm.runInNewContext(src+'\n('+function(){
 const now=performance.now()
 for(let h=0;h<24;h++){
  for(let day=1;day<=7;day++){
   const tags=dateTags(new Date(2026,0,day,h))
   assert(repertoire.chatter.some(x=>x[3]?.includes('整点')&&weight(x[3].replace('整点 ',''),tags)>0))
  }
 }
 assert(dateTags(new Date(2026,1,17)).includes('春节'))
 assert(dateTags(new Date(2026,1,16)).includes('除夕'))
 let checked=0
 function verify(steps,props){
  beginStory(steps,props,'preview',now)
  for(const [index,step] of steps.entries()){
   assert(step.secs>0)
   if(index)storyFrame(story.at+steps[index-1].secs*1000+1,()=>{})
   for(let t=0;t<step.secs;t+=.23){
    const x=storyFrame(story.at+t*1000,()=>{})
    for(const [k,v]of Object.entries(x.params))assert(Number.isFinite(v),k+' '+v+' in '+JSON.stringify(step))
    checked++
   }
  }
 }
 for(const scene of repertoire.scenes)verify(scene.steps,scene.props)
 for(const [text,cue,props] of repertoire.chatter)verify([{text,cue,secs:3.5}],props)
 for(const [name,m]of Object.entries(repertoire.motions))verify([{name,secs:m.secs}])
 cancelStory()
 for(const [seconds,stage]of [[.2,-1],[1,0],[3.5,1],[8.6,2],[19,2],[20.5,3],[30.5,4]]){
  const stamp=now-seconds*1000
  stroke={id:1,x:252,y:130,started:true,travel:0,moving:0,shy:0,deep:0,peak:0,velocity:0,lastX:252,stamp}
  for(let i=1;i<=seconds*20;i++)strokeSample({clientX:i%2?238:272,clientY:130,timeStamp:stamp+i*50})
  releaseRight({type:'pointerup'})
  assert.equal(story?.steps[0].stage??-1,stage)
  cancelStory()
 }
 const bag=[]
 for(let n=0;n<9;n++){
  danceFace(35);bag.push(dance.mood);danceFace(16);assert.equal(dance.mood,-1)
 }
 for(let i=0;i<9;i+=3)assert.equal(new Set(bag.slice(i,i+3)).size,3)
 console.log(checked,'finite motion frames, all hourly/day rules, 7 pat durations and 3 dance mood cycles OK')
}.toString()+')()',sandbox)
for(const speed of [45,60,72,87,100,120,135,150,175]){
 const pulse=new Pulse()
 let r
 for(let t=5000;t<21000;t+=25){const x=Math.exp(-((t-5000)%(60000/speed))/90);r=pulse.sample([t,1,.2+x*.3,.23*x,.11,.025])}
 assert(Math.abs(speed-r.bpm)<1.6)
 assert(!pulse.sample([23000,0,0,0,0,0]).bpm)
}
const tone=new Pulse()
for(let i=0;i<300;i++)assert(!tone.sample([2000+i*25,2,.13,.25,.15,.05]).bpm)
console.log('9 tempos, stop and non-rhythmic audio OK')
