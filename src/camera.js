let active=null,face=null,seen=-Infinity,stable='',repeat=0,lastGesture=-Infinity
let heartHeld=false,heartMissing=0
const video=document.createElement('video')
video.muted=true
function state(text){
 const mouse=prefs.mode==='mouse'
 if(mouse)text='鼠标跟随中'
 $('#status').textContent=text
 $('#camera').disabled=mouse
 $('#camera').textContent=mouse?'摄像头已关闭':active?'关闭摄像头':'开启摄像头'
 $('#eye span').textContent=mouse||active?text:'开启互动'
 $('#eye').classList.toggle('live',!!active)
 $('#eye').classList.toggle('mouse',mouse)
 pet.send('state',{text,on:!!active})
}
function stop(text='摄像头已关闭'){
 const old=active
 active=null;face=null;seen=-Infinity;stable='';repeat=0
 heartHeld=false;heartMissing=0
 clearTimeout(old?.timer);clearTimeout(old?.watch)
 old?.worker.terminate()
 old?.stream?.getTracks().forEach(t=>t.stop())
 video.srcObject=null
 state(text)
}
function fail(s,e){
 if(s!==active)return
 console.error(String(e))
 const reason=({NotAllowedError:'请在 Windows 设置中允许桌面应用使用摄像头',NotReadableError:'摄像头被占用，请关闭其他摄像应用',NotFoundError:'未找到摄像头，请检查设备'})[e.name]||'识别启动失败，请重新开启'
 stop('摄像头未连接');say(reason,5200);$('#tip').textContent=reason
}
function receive(data){
 const now=performance.now()
 if(data.f){
  if(now-seen>5000)say('看到你啦！')
  face=data.f;seen=now
 }
 if(data.fresh){
  let g=actions[data.gesture]?data.gesture:''
  if(g==='Heart')heartMissing=0
  else if(++heartMissing>=3)heartHeld=false
  if(g===stable)repeat++
  else{stable=g;repeat=1}
  if(g&&repeat>=2&&!heartHeld&&now-lastGesture>2450&&(!acting||acting.auto||now-acting.at>2700)){
   react(g);lastGesture=now;heartHeld=g==='Heart'
  }
 }
 const msg=now-seen<660?'双眼跟踪中':'寻找人脸'
 if($('#status').textContent!==msg)state(msg)
}
async function toggleCamera(){
 if(prefs.mode==='mouse')return
 if(active){stop();say('摄像头已关闭');return}
 const s=active={worker:new Worker('vision.js')}
 state('正在启动');$('#tip').textContent='画面只在本机处理，不录制'
 const watch=()=>{clearTimeout(s.watch);s.watch=setTimeout(()=>fail(s,Error('timeout')),18000)}
 watch()
 async function pump(){
  if(s!==active)return
  try{
   const frame=await createImageBitmap(video)
   if(s!==active){frame.close();return}
   s.sent=performance.now()
   s.worker.postMessage({time:s.sent,frame},[frame])
  }catch(e){fail(s,e)}
 }
 s.worker.onerror=e=>fail(s,e)
 s.worker.onmessage=async({data})=>{
  if(s!==active)return
  if(data.error)return fail(s,data.error)
  watch()
  if(data.ready){
   try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}},audio:false})
    if(s!==active){stream.getTracks().forEach(t=>t.stop());return}
    s.stream=stream
    stream.getVideoTracks()[0].onended=()=>fail(s,new Error('camera disconnected'))
    video.srcObject=stream;await video.play()
    pump()
   }catch(e){fail(s,e)}
  }else{
   receive(data)
   s.timer=setTimeout(pump,Math.max(4,62-(performance.now()-s.sent)))
  }
 }
 s.worker.postMessage({init:true})
}
