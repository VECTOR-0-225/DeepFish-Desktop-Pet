const assert=require('node:assert/strict')
const {petBounds,resize,scaleInfo,panelBounds}=require('../src/geometry')

const desktop={x:0,y:0,width:1920,height:1040}
const laptop={x:-1366,y:100,width:1366,height:728}
const small={x:30,y:40,width:350,height:580}
const base=petBounds(700,500,500,desktop)
assert.deepEqual(scaleInfo(base,desktop),{min:40,max:200,value:100})
assert.deepEqual(scaleInfo(base,laptop),{min:40,max:145,value:100})
assert.deepEqual(scaleInfo(base,small),{min:40,max:67,value:67})
assert.deepEqual(resize(base,-2,desktop),{x:856,y:800,width:208,height:200})
assert.deepEqual(resize(base,250,desktop),{x:440,y:0,width:1040,height:1000})
assert.deepEqual(resize(resize(base,150,desktop),100,desktop),base)
let dragged=base
for(let i=40;i<=200;i++)dragged=resize(dragged,i,desktop)
for(let i=200;i>=100;i--)dragged=resize(dragged,i,desktop)
assert.deepEqual(dragged,base)
assert.equal(petBounds(10,10,NaN,desktop).height,500)

function within(b,a){
 assert.ok(b.x>=a.x&&b.y>=a.y)
 assert.ok(b.x+b.width<=a.x+a.width&&b.y+b.height<=a.y+a.height)
}
for(const screen of [desktop,laptop,small]){
 for(let i=40;i<=200;i++){
  const b=resize(base,i,screen)
  within(b,screen)
  const info=scaleInfo(b,screen)
  assert.equal(info.value,Math.min(i,info.max))
  assert.deepEqual(resize(b,info.value,screen),b)
  if(screen===desktop){
   assert.equal(b.y+b.height,base.y+base.height)
   assert.ok(Math.abs(b.x+b.width/2-(base.x+base.width/2))<=0.5)
  }
  within(panelBounds(b,screen),screen)
  within(panelBounds(b,screen,{x:2000,y:-5000}),screen)
 }
}
const position={x:-1270,y:145}
assert.deepEqual(panelBounds(base,laptop,position),{...position,width:396,height:646})
assert.equal(panelBounds(base,desktop,position).x,0)
const left=petBounds(0,0,500,desktop)
assert.ok(panelBounds(left,desktop).x>left.width)
assert.ok(panelBounds(base,desktop).x+396<base.x)
console.log('Sizing, anchoring and independent settings window placement passed.')
