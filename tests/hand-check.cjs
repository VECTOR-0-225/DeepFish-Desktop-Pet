const {read}=require('../src/hearts')
const assert=require('node:assert/strict')
const finger=[
 [0,0],[-.31,-.22],[-.45,-.66],[-.33,-1.04],[-.16,-1.37],
 [-.29,-.83],[-.13,-1.13],[-.20,-1.31],[-.33,-1.48],
 [-.04,-1],[-.02,-1.16],[-.06,-.89],[-.09,-.67],
 [.23,-.93],[.26,-1.12],[.2,-.85],[.18,-.63],
 [.46,-.78],[.52,-.95],[.44,-.71],[.38,-.50]]
const left=[
 [-1.63,.85],[-1.10,.67],[-.75,.64],[-.39,.86],[-.04,.97],
 [-.93,-.03],[-.63,-.27],[-.30,-.19],[-.05,0],
 [-1.07,.02],[-.82,-.34],[-.55,-.45],[-.34,-.23],
 [-1.17,.06],[-1,-.32],[-.78,-.53],[-.65,-.36],
 [-1.34,.11],[-1.28,-.13],[-1.15,-.28],[-1.01,-.14]]
const right=left.map(([x,y])=>[-x,y])
function change(f,edits){return Object.assign(f.slice(),edits)}
const open=change(finger,{3:[-.85,-.84],4:[-1,-.95],8:[-.4,-1.9],12:[-.02,-2],16:[.32,-1.88],20:[.72,-1.54]})
const fist=change(finger,{3:[-.46,-.87],4:[-.22,-.78],7:[-.23,-.85],8:[-.28,-.63]})
const v=change(finger,{4:[-.08,-.83],8:[-.57,-1.95],12:[.25,-2.04]})
const up=change(fist,{3:[-.52,-1],4:[-.56,-1.35]})
const point=change(fist,{8:[-.48,-1.9]})
const old=change(open,{12:finger[12],16:finger[16]})
const horn=change(old,{4:fist[4]})
let count=0
for(const [label,expected,...hands] of [
 ['None','Heart',finger],['None','Heart',left,right],['None','Heart',right,left],
 ['ILoveYou','',old],['None','',horn],['Pointing_Up','Pointing_Up',point],
 ['Victory','Victory',v],['Open_Palm','Open_Palm',open],['Closed_Fist','Closed_Fist',fist],
 ['Thumb_Up','Thumb_Up',up],['None','',left],['None','',left,right.map(([x,y])=>[x+.8,y])],
 ['None','',fist,up],['None','',finger.map(([x,y])=>[0,0])],['None','']]){
 for(const ratio of [1,4/3,16/9])for(const scale of [.08,.18,.24])for(const sign of [-1,1])for(const a of [-.16,0,.16]){
  const points=hands.map(h=>h.map(([x,y])=>({x:.5+(x*Math.cos(a)-y*Math.sin(a))*scale*sign/ratio,y:.5+(x*Math.sin(a)+y*Math.cos(a))*scale})))
  assert.equal(read({landmarks:points,gestures:[[{categoryName:label,score:.95}]]},ratio,1),expected,label+'/'+hands.length)
  count++
 }
}
console.log(count,'landmark checks passed')
