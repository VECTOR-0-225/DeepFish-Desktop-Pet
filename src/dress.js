const $=id=>document.getElementById(id)
const icons={
 auto:'M5 13a10 10 0 0 1 17-7l3 4m-6 0h6V4M27 14a10 10 0 0 1-17 6l-3-4m0 6v-6h6',
 none:'M5 4l22 18M24 19a10 10 0 1 0-16-12 10 10 0 0 0 16 12',
 black:'M2 9l2-5m26 5-2-5M2 9h11v5q0 5-5 5H7q-5 0-5-5zM19 9h11v5q0 5-5 5h-1q-5 0-5-5zM13 11q3-3 6 0',
 mono:'M22 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M20 16q1 6 8 6'
}
let look=Look.clean(),full=false,saveTime,activeButton,playTime
function render(){
 for(const id of ['glass','energy','extra']){
  for(const b of $(id).children)b.setAttribute('aria-pressed',String(id==='extra'?look[b.value]:look[id]===b.value))
 }
 $('view').textContent=full?'切回半身':'查看全身'
 $('pace').textContent=({quiet:'保留基础呼吸和眨眼',normal:'偶尔做个小动作',lively:'更常主动和你互动'})[look.energy]
}
function save(){
 render()
 pet.send('wardrobe',look)
}
function group(id,labels){
 for(const [key,label] of Object.entries(labels)){
  const b=document.createElement('button')
  b.value=key
  if(id==='glass')b.innerHTML='<svg viewBox="0 0 32 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'
  b.append(label)
  b.onclick=()=>{
   if(id==='play'){
    activeButton?.classList.remove('playing')
    activeButton=b;b.classList.add('playing')
    clearTimeout(playTime);playTime=setTimeout(()=>b.classList.remove('playing'),2800)
    pet.send('perform',key)
    return
   }
   if(id==='extra')look[key]=!look[key]
   else look[id]=key
   save()
  }
  $(id).append(b)
 }
}
group('glass',Look.glasses);group('extra',Look.extras);group('play',Look.moves);group('energy',Look.energy)
$('close').onclick=$('done').onclick=()=>window.close()
$('view').onclick=()=>pet.send('full')
$('reset').onclick=()=>{look=Look.clean({energy:look.energy});save()}
window.onkeydown=e=>{if(e.key==='Escape')window.close()}
function sync(p){look=Look.clean(p.look);full=p.full;render()}
pet.listen((k,v)=>{
 if(k==='settings')sync(v)
 if(k==='saved'){
  $('saved').textContent=v?'已保存，下次启动仍会保留':'已试穿，保存失败'
  clearTimeout(saveTime);saveTime=setTimeout(()=>$('saved').textContent='点选即生效 · 自动保存',2400)
 }
})
pet.init().then(sync)
