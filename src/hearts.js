// Coordinates use the image aspect ratio. Distances are measured in palm lengths.
const HandSigns=(()=>{
 const familiar=new Set(['Open_Palm','Pointing_Up','Thumb_Up','Victory','Closed_Fist'])
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
 const dot=(a,b,c)=>((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/(dist(a,b)*dist(b,c)||1)
 function palm(landmarks,ratio){
  if(landmarks?.length!==21)return null
  const p=landmarks.map(({x,y})=>({x:x*ratio,y}))
  const d=(i,j)=>dist(p[i],p[j])
  const unit=Math.max(d(5,17)*1.04,d(0,9),d(0,5)*.88)
  if(!(unit>.028))return null
  const r=(i,j)=>d(i,j)/unit
  const extended=i=>r(0,i)>r(0,i-2)+.17&&dot(p[i-3],p[i-2],p[i])<-.52
  return {p,unit,r,extended}
 }
 function fingerHeart(h){
  const {p,r,extended}=h
  // Other three fingers fold against the palm. Reject horns, open OK and pointing.
  if([12,16,20].some(extended))return false
  if(r(4,8)>.38||r(4,8)>.96*r(4,5)+.03)return false
  if(Math.min(r(0,8),r(0,4))<1.015||r(8,5)<.32||r(4,2)<.3)return false
  const tips=mid(p[4],p[8])
  const folded=mid(p[12],p[16])
  if(dist(tips,folded)<h.unit*.34||dist(tips,p[0])<dist(folded,p[0])+h.unit*.15)return false
  // A raised thumb and index meet or cross just beyond the knuckles, not inside a fist.
  return r(0,8)>=r(0,6)-.12&&r(0,4)>=r(0,3)-.05&&r(4,8)<r(3,6)+.11
 }
 function handsHeart(a,b){
  const [l,r]=a.p[9].x<b.p[9].x?[a,b]:[b,a]
  const u=(a.unit+b.unit)/2
  if(Math.min(l.unit,r.unit)<Math.max(l.unit,r.unit)*.53)return false
  const left=l.p,right=r.p
  const top=mid(left[8],right[8]),bottom=mid(left[4],right[4])
  if(dist(left[8],right[8])>.49*u||dist(left[4],right[4])>.51*u)return false
  if(bottom.y-top.y<.48*u||Math.abs(top.x-bottom.x)>.66*u)return false
  if(right[9].x-left[9].x<1.02*u||right[0].x-left[0].x<1.12*u)return false
  // Both index fingers curve inward above separated palms. Their thumbs form the point.
  return [l,r].every((hand,i)=>{
   const {p,r:len}=hand,sign=i?-1:1
   return sign*(p[8].x-p[6].x)>.10*hand.unit&&sign*(p[4].x-p[2].x)>.12*hand.unit
    &&sign*(top.x-p[5].x)>.32*hand.unit&&len(4,8)>.49
    &&p[6].y<bottom.y-.50*u&&p[6].y<top.y+.15*u&&p[0].y>top.y+.12*u
  })
 }
 function read(result,width,height){
  const hands=(result.landmarks||[]).map(points=>palm(points,width/height))
  if(hands[0]&&hands[1]&&handsHeart(hands[0],hands[1]))return 'Heart'
  for(const h of hands)if(h&&fingerHeart(h))return 'Heart'
  for(const hit of result.gestures||[]){
   const g=hit[0]
   if(g?.score>.56&&familiar.has(g.categoryName))return g.categoryName
  }
  return ''
 }
 return {read}
})()
if(typeof module!=='undefined')module.exports=HandSigns
