self.exports={}
importScripts('lib/vision_bundle.cjs','hearts.js')
const {FilesetResolver,FaceLandmarker,GestureRecognizer}=self.exports
let face,hand,lastHand=-Infinity,gesture=''
const clamp=x=>Math.max(-1,Math.min(1,x))
function track(frame,time){
 const res=face.detectForVideo(frame,time),p=res.faceLandmarks[0]
 let f=null
 if(p){
  const bs=Object.fromEntries(res.faceBlendshapes[0].categories.map(c=>[c.categoryName,c.score]))
  const l=p[468],r=p[473],dx=r.x-l.x,dy=r.y-l.y
  const iris=(i,a,b)=>clamp(((p[i].x-p[a].x)/(p[b].x-p[a].x)-.5)*5)
  f={x:clamp((.5-(l.x+r.x)/2)*3.6),y:clamp((.425-(l.y+r.y)/2)*3.9),
   tilt:clamp(Math.atan2(dy,dx)*1.8),
   lookX:-(iris(468,33,133)+iris(473,362,263))*.5,
   lookY:clamp((bs.eyeLookUpLeft+bs.eyeLookUpRight-bs.eyeLookDownLeft-bs.eyeLookDownRight)*1.25),
   left:bs.eyeBlinkLeft,right:bs.eyeBlinkRight,smile:(bs.mouthSmileLeft+bs.mouthSmileRight)/2}
 }
 let fresh=false
 if(time-lastHand>112){
  gesture=HandSigns.read(hand.recognizeForVideo(frame,time),frame.width,frame.height)
  fresh=true;lastHand=time
 }
 postMessage({f,gesture,fresh})
}
onmessage=async({data})=>{
 try{
  if(data.init){
   const files=await FilesetResolver.forVisionTasks(new URL('lib/wasm',location.href).href)
   const opts=name=>({runningMode:'VIDEO',baseOptions:{modelAssetPath:new URL('lib/'+name+'.task',location.href).href,delegate:'CPU'}})
   face=await FaceLandmarker.createFromOptions(files,{...opts('face'),numFaces:1,outputFaceBlendshapes:true})
   hand=await GestureRecognizer.createFromOptions(files,{...opts('hand'),numHands:2})
   postMessage({ready:true})
  }else track(data.frame,data.time)
 }catch(e){postMessage({error:String(e)})}
 finally{data.frame?.close()}
}
