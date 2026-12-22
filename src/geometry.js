// All sizes are Windows device-independent pixels. 500 px is the original pet height.
const base=500, step=base/100
const limit=(x,min,max)=>Math.max(min,Math.min(max,x))
function range(area){
 const max=Math.max(1,Math.min(200,Math.floor(area.height/step),Math.floor(area.width/(1.04*step))))
 return {min:Math.min(max,40),max}
}
function inside(area,x,y,width,height){
 return {x:Math.round(limit(x,area.x,area.x+area.width-width)),
  y:Math.round(limit(y,area.y,area.y+area.height-height)),width,height}
}
function dimensions(requested,area){
 const {min,max}=range(area)
 const height=limit(Math.round(Number.isFinite(requested)?requested:base),min*step,max*step)
 return {height,width:Math.round(height*1.04)}
}
function petBounds(x,y,requested,area){
 const {height,width}=dimensions(requested,area)
 return inside(area,x,y,width,height)
}
function scaleInfo(b,area){
 const {min,max}=range(area)
 return {min,max,value:limit(Math.round(b.height/step),min,max)}
}
function resize(b,percent,area){
 const {height,width}=dimensions(Math.round(percent)*step,area)
 // Keep the feet and center line in place until the display edge gets in the way.
 const center=b.x+Math.floor(b.width/2)
 return inside(area,center-Math.floor(width/2),b.y+b.height-height,width,height)
}
function panelBounds(pet,area,previous){
 const width=Math.min(396,area.width)
 const height=Math.min(646,Math.max(1,area.height-12))
 const left=pet.x-width-8,right=pet.x+pet.width+8
 const x=left>=area.x||pet.x-area.x>area.x+area.width-right?left:right
 const y=pet.y+pet.height-height
 return inside(area,previous?.x??x,previous?.y??y,width,height)
}
module.exports={petBounds,resize,scaleInfo,panelBounds}
