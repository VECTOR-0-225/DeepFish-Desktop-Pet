// Pair every activity with a genuine Live2D hand movement and expression.
const signs={
 focus:['Pointing_Up','✎','key11'],break:['Victory','♪','key7'],resume:['Open_Palm','☀','key9'],
 noted:['Pointing_Up','✓','key7'],task:['Open_Palm','♥','key4','key7'],
 event:['Pointing_Up','!','key12'],birthday:['Victory','★','key4','key7'],
 timer:['Pointing_Up','◷','key7'],alarm:['Open_Palm','!','key5'],
 watch:['Open_Palm','⚑','key9'],pause:['Victory','♪','key7'],
 habit:['Victory','♥','key4'],cycle:['Pointing_Up','⟳','key11'],
 water:['Open_Palm','♬','key7'],stretch:['Victory','✦','key5'],eyes:['Pointing_Up','☾','key7'],move:['Open_Palm','♪','key9']
}
let dailyState=null,studying=false,notice=null
function dailyFace(k,t,set){
 const wink=(a,b)=>Math.min(1,Math.max(0,Math.min(t-a,b-t)*9))
 if(['task','habit','resume','watch','move'].includes(k)){
  const w=wink(.5,1.18)
  if(w)set('ParamEyeLOpen',1-w)
 }
 if(['eyes','break','water'].includes(k)){
  const w=wink(.68,1.64)
  if(w){set('ParamEyeLOpen',1-w);set('ParamEyeROpen',1-w);set('EyeSmile',1)}
 }
 if(['event','timer','alarm','cycle'].includes(k)){
  const w=wink(.18,1.7)
  if(w){set('ParamBrowLY',w*.62);set('ParamBrowRY',w*.62)}
 }
}
function celebrate([key,line]){
 const [hand,symbol,...keys]=signs[key]||signs.noted
 acting={key,at:performance.now(),daily:true,pose:[...actions[hand].slice(0,5),...keys]}
 if(line)say(line,3100)
 sparkles(symbol)
}
function sparkles(symbol){
 const s=$('#spark')
 s.replaceChildren()
 for(let i=0;i<3;i++){
  const node=document.createElement('span')
  node.textContent=symbol
  node.style.setProperty('--index',i)
  node.onanimationend=()=>node.remove()
  s.append(node)
 }
}
function badge(){
 if(!dailyState)return
 const list=Organizer.badge(dailyState,Date.now())
 const b=$('#daily'),label=list.length?list[Math.floor(Date.now()/4000)%list.length]:'日常工具'+(dailyState.pending?' · '+dailyState.pending:'')
 b.dataset.tab=list.length?(/^(专注|休息)/.test(label)?'focus':'timer'):dailyState.pending?'todos':''
 if(b.lastElementChild.textContent!==label)b.lastElementChild.textContent=label
 b.classList.toggle('ticking',!!list.length)
 b.title=list.join('  ')||'打开日常工具'
}
function dailyUI(){
 $('#openDesk').onclick=()=>{panel.hidden=true;pet.send('tools')}
 $('#daily').onclick=()=>{
  panel.hidden=true
  pet.send('tools',$('#daily').dataset.tab||undefined)
 }
 $('#noticeText').onclick=()=>{if(notice)pet.send('tools',notice.tab)}
 for(const [id,op] of [['got','dismiss'],['later','later'],['next','next']]){
  $('#'+id).onclick=()=>{if(notice)pet.daily({op,id:notice.id})}
 }
 setInterval(badge,350)
}
function dailyEvent(k,v){
 if(k==='daily'){
  dailyState=v
  studying=Organizer.running(v.focus)&&v.focus.phase==='work'
  badge()
 }else if(k==='reaction')celebrate(v)
 else if(k==='notice'){
  notice=v
  $('#notice').hidden=!v
  if(!v)return
  $('#noticeText strong').textContent=v.name+(v.count>1?'  ·  共 '+v.count+' 条':'')
  $('#noticeText span').textContent=v.text
  $('#noticeText').title=v.text
  $('#next').hidden=v.source!=='focus'
  $('#next').textContent=v.kind==='break'?'开始休息':'继续专注'
  if(v.fresh){
   panel.hidden=true
   bubble.style.opacity=0
   celebrate([v.kind])
  }
 }
}
