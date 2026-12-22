const O=Organizer,$=q=>document.querySelector(q),main=$('main')
const tabs={focus:'番茄专注',todos:'待办清单',events:'日程提醒',timer:'计时器',habits:'习惯打卡',cycles:'周期提醒'}
const paths={
 focus:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 6V2m-3 0h6m3 6 2-2M12 10v4l3 2',
 todos:'M4 5h16v16H4zM9 5V3h6v2M8 13l3 3 5-6',
 events:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 14h2m4 0h2M8 17h2',
 timer:'M5 3h14M5 21h14M7 3v4l5 5-5 5v4m10 0v-4l-5-5 5-5V3',
 habits:'M20 9a9 9 0 1 1-5-5M8 11l4 4 9-11',
 cycles:'M4 12a8 8 0 0 1 14-5l2 3m0-6v6h-6m6 3a8 8 0 0 1-14 4l-2-3m0 6v-6h6',
 bell:'M5 10a7 7 0 0 1 14 0v5l2 3H3l2-3zM10 21h4M12 2v1',
 check:'M4 12l5 5L20 6',add:'M12 4v16M4 12h16',
 edit:'M4 16 16 4l4 4L8 20H4zM13 7l4 4',
 remove:'M3 6h18M9 3h6m-10 3 1 15h12l1-15M10 11v6m4-6v6',
 久坐:'M6 4v11h12V9M6 11h12M7 15l-2 6m12-6 2 6',
 护眼:'M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 喝水:'M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13M9 15q0 2 2 3',
 站起来活动:'M14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M3 7l9 4 9-4M12 11v4l5 7m-5-7-5 7'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const btn=(op,text,classes='',attr='')=>'<button type="button" class="'+classes+'" data-op="'+op+'" '+attr+'>'+text+'</button>'
const svgBtn=(op,ico,name)=>btn(op,icon(ico),'ghost','aria-label="'+name+'" title="'+name+'"')
const plus=icon('add')
const empty=(ico,h,p)=>'<div class="empty">'+icon(ico)+'<h3>'+h+'</h3><p>'+p+'</p></div>'
const heading=(name,right='')=>'<div class="title between"><h2>'+name+'</h2>'+right+'</div>'
const pill=s=>'<span class="pill">'+s+'</span>'
const number=(id,value,min,max,attr='')=>'<input type="number" name="'+id+'" id="'+id+'" value="'+value+'" min="'+min+'" max="'+max+'" required '+attr+'>'
const inputTitle=(text='',placeholder='',n=80)=>'<input id="title" name="title" value="'+esc(text)+'" placeholder="'+esc(placeholder)+'" aria-label="'+esc(placeholder)+'" maxlength="'+n+'" required pattern=".*\\S.*" autocomplete="off">'
const options=(items,val)=>items.map(([k,l])=>'<option value="'+k+'" '+(String(k)===String(val)?'selected':'')+'>'+l+'</option>').join('')
const formatDate=ms=>O.local(ms).replace('T',' ')
let state,tab=location.hash.slice(1),edit=null,which='down',toastTimer,queued=false
const valid=k=>Object.hasOwn(tabs,k)||k==='alerts'
if(!valid(tab))tab='focus'
function toast(s){
 const el=$('#toast')
 el.textContent=s;el.hidden=false;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>el.hidden=true,2500)
}
function go(k){
 if(!valid(k))return
 tab=k;edit=null
 main.scrollTop=0
 render()
}
async function act(op,data={},note){
 if(queued)return
 queued=true
 try{
  const result=await pet.daily({op,...data})
  if(result.error){toast(result.error);return}
  if(['event','todo','habit','remove'].includes(op))edit=null
  state=await pet.daily({op:'read'})
  render()
  if(note)toast(note)
  if(op==='todo'||op==='habit')$('#title')?.focus()
 }catch{toast('暂时没有完成，请重试')}finally{queued=false}
}
function focus(){
 const f=state.focus,work=f.phase==='work',started=O.running(f),disabled=f.spent||started?'disabled':''
 const name=work?'专注':'休息'
 const label=started?'暂停':f.spent?'继续'+name:'开始'+name
 return heading('番茄钟',pill('今日完成 '+(f.counts[O.day()]||0)+' 轮'))+
 '<form class="card focus" id="clockForm"><div class="ring '+(work?'':'rest')+'"><div><small>'+(started?name+'中':f.spent?'已暂停':'准备'+name)+'</small><div id="digits"></div></div></div>'+
 '<div class="settings"><label>专注'+number('work',f.work,1,300,disabled)+'分</label><label>休息'+number('rest',f.rest,1,120,disabled)+'分</label></div>'+
 '<div class="actions"><button id="start" class="solid primary">'+label+'</button>'+btn('reset','重置')+btn('phase',work?'去休息':'去专注','',started?'disabled':'')+'</div></form>'+
 '<p class="cue">'+(work?'我会戴上眼镜，陪你安静专注。结束时提醒你休息。':'让眼睛休息一下，准备好再开始下一轮。')+'</p>'
}
function timers(){
 const up=which==='up',c=state[which],live=O.running(c)
 const done=!up&&c.spent>=c.total,active=live||c.spent>0&&!done
 const sec=c.total/1000
 let box='<div class="seg">'+['down','up'].map(k=>btn('which',k==='up'?'正计时':'倒计时',k===which?'on':'','data-key="'+k+'"')).join('')+'</div>'
 box+='<form id="clockForm" class="card timebox">'
 if(up||active){
  box+='<div class="center">'+pill(up?'正计时':esc(c.title||'倒计时'))+'</div><div id="readout"></div>'
 }else{
  box+='<div class="row">'+['考试 · 120 分','烹饪 · 10 分','会议 · 30 分'].map((s,i)=>btn('preset',s,'flex small','data-min="'+[120,10,30][i]+'"')).join('')+'</div>'
  box+='<input id="timerName" maxlength="48" placeholder="计时名称（选填）" value="'+esc(c.title)+'" aria-label="计时名称">'
  box+='<div class="digits"><label>'+number('hr',O.pad(Math.floor(sec/3600)),0,99)+'<small>时</small></label><b>:</b><label>'+number('minu',O.pad(Math.floor(sec/60)%60),0,59)+'<small>分</small></label><b>:</b><label>'+number('sec',O.pad(sec%60),0,59)+'<small>秒</small></label></div>'
 }
 box+='<div class="actions"><button class="solid primary" id="start">'+(live?'暂停':active?'继续':up?'开始正计时':'开始倒计时')+'</button>'+btn('reset','重置')+(up?btn('lap','记次','',live?'':'disabled'):'')+'</div></form>'
 if(up&&c.laps.length)box+=c.laps.map((v,i)=>'<div class="between card"><span>第 '+(c.laps.length-i)+' 次</span><b>'+O.clock(v,true)+'.'+O.pad(Math.floor(v%1000/10))+'</b></div>').join('')
 else box+='<p class="cue">'+(done?'上次倒计时已结束，可以直接再来一次。':'两种计时可以同时运行，切换后不会中断。')+'</p>'
 return '<div class="stack">'+box+'</div>'
}
function todos(){
 const list=state.todos,done=list.filter(t=>t.done).length
 const t=list.find(t=>t.id===edit)
 return heading('待办清单',pill('已完成 '+done+' / '+list.length))+
 '<form id="add" class="row">'+inputTitle(t?.title,'写下想完成的事')+'<button class="solid">'+(t?'保存':plus+'添加')+'</button>'+(t?btn('back','取消','ghost'):'')+'</form>'+
 '<div class="progress"><div style="width:'+(done/(list.length||1)*100)+'%"></div></div>'+
 (list.length?'<div class="stack">'+[...list].sort((a,b)=>a.done-b.done).map(t=>'<div class="line todo '+(t.done?'done':'')+'" data-id="'+t.id+'"><input type="checkbox" id="'+t.id+'" '+(t.done?'checked':'')+'><label for="'+t.id+'" class="flex">'+esc(t.title)+'</label>'+svgBtn('edit','edit','修改任务')+svgBtn('remove','remove','删除任务')+'</div>').join('')+'</div>':empty('todos','从一件小事开始','勾选完成时，我会为你举手庆祝！'))
}
function habits(){
 const today=O.day(),date=new Date()
 const week=Array.from({length:7},(_,i)=>O.day(new Date(date.getFullYear(),date.getMonth(),date.getDate()-6+i)))
 const count=state.habits.filter(h=>h.days.includes(today)).length
 return heading('习惯打卡',pill('今日 '+count+' / '+state.habits.length))+
 '<div class="stack">'+state.habits.map(h=>{
  const ok=h.days.includes(today)
  return '<div class="line" data-id="'+h.id+'"><div class="flex"><b>'+esc(h.title)+'</b><div class="dots" title="最近七天，最右是今天">'+week.map(d=>'<i title="'+d+'" class="'+(h.days.includes(d)?'filled':'')+'"></i>').join('')+'<small style="margin:0 0 0 5px">近 7 天</small></div></div>'+btn('punch',ok?icon('check')+'已打卡':'打卡','punch '+(ok?'ok':'solid'),ok?'title="再次点击撤销"':'')+svgBtn('remove','remove','删除习惯')+'</div>'
 }).join('')+'<form class="row" id="add">'+inputTitle('','添加一个新习惯',32)+'<button class="solid">'+plus+'添加</button></form></div>'
}
function events(){
 if(edit!==null){
  const e=state.events.find(a=>a.id===edit)
  return heading(e?'编辑日程':'新增日程',btn('back','返回列表','ghost'))+
  '<form id="agenda" class="stack card form"><label><span class="label">名称</span>'+inputTitle(e?.title,'例如，周会、朋友生日、提交作业')+'</label>'+
  '<label><span class="label">日期和时间 · 本地时间</span><input type="datetime-local" id="date" required value="'+(e?O.local(e.when):O.local(Date.now()+3600000))+'"></label>'+
  '<div class="split"><label><span class="label">类型</span><select id="type">'+options(['会议','生日','截止日期','其他'].map(a=>[a,a]),e?.type||'会议')+'</select></label>'+
  '<label><span class="label">提前提醒</span><select id="lead">'+options([[0,'仅到点'],[5,'提前 5 分钟'],[10,'提前 10 分钟'],[15,'提前 15 分钟'],[30,'提前 30 分钟'],[60,'提前 1 小时'],[1440,'提前 1 天'],[10080,'提前 1 周']],e?.lead??10)+'</select></label></div>'+
  '<div class="row"><input id="yearly" type="checkbox" '+(e?.yearly?'checked':'')+'><label for="yearly">每年重复</label></div><p>选择提前提醒后，到点时还会再提醒一次。</p><button class="solid primary">保存日程</button></form>'
 }
 const ordered=[...state.events].sort((a,b)=>a.done-b.done||(a.done?b.when-a.when:a.when-b.when))
 return heading('日程提醒',btn('new',plus+'新增日程','solid small'))+(ordered.length?'<div class="stack">'+ordered.map(e=>'<div class="line" data-id="'+e.id+'"><div class="flex"><div class="row"><small>'+esc(e.type)+(e.yearly?' · 每年':'')+' · '+formatDate(e.when)+'</small></div><b>'+esc(e.title)+'</b><small>'+(e.done?'已到时间':e.lead?'提前 '+(e.lead>=1440?e.lead/1440+' 天':e.lead+' 分钟')+' 和到点提醒':'到点提醒')+'</small></div>'+svgBtn('edit','edit','编辑日程')+svgBtn('remove','remove','删除日程')+'</div>').join('')+'</div>':empty('events','还没有日程','会议、生日、截止日期，都可以交给我。'))
}
function cycles(){
 return heading('周期提醒',pill('按分钟循环'))+'<div class="stack">'+state.cycles.map(c=>{
  const on=c.next!=null
  return '<form class="line cycle" data-id="'+c.id+'"><div class="badge-icon">'+icon(c.title)+'</div><div class="flex"><b>'+esc(c.title)+'</b><small>'+(on?'下次 '+(O.day(c.next)!==O.day()?'明天 ':'')+O.local(c.next).slice(-5):'未开启')+'</small></div><div class="cycle-input">'+number(c.id,c.minutes,1,1440,'aria-label="'+c.title+'间隔"')+'</div><small>分</small><button type="submit" title="'+(on?'关闭':'开启')+c.title+'" role="switch" aria-checked="'+on+'" class="switch '+(on?'yes':'')+'"><i></i></button></form>'
 }).join('')+'</div><p class="cue">修改分钟数后点击「保存」，从现在重新计时。<br>每条提醒可独立开关，间隔为 1 至 1440 分钟。</p>'
}
function alerts(){
 return heading('提醒中心',btn('back','返回','ghost'))+(state.alerts.length?'<div class="stack">'+[...state.alerts].sort((a,b)=>a.when-b.when).map(a=>'<div class="card stack" data-id="'+a.id+'"><div class="between"><b>'+esc(a.name)+'</b><small>'+(a.when>Date.now()?'稍后 · ':'')+formatDate(a.when)+'</small></div><div class="wrap">'+esc(a.text)+'</div><div class="row">'+btn('dismiss','知道了','small solid')+btn('later','5 分钟后','small')+btn('source','查看详情','small ghost')+'</div></div>').join('')+'</div>':empty('bell','暂时没有提醒','稍后提醒和未确认的消息会保留在这里。'))
}
let prev='focus'
function refreshClock(){
 if(!state)return
 const now=Date.now()
 if(tab==='focus'&&$('#digits')){
  const f=state.focus
  let total=f.total
  if(!O.running(f)&&!f.spent)total=(Number($('#'+f.phase).value)||0)*60000
  const remain=Math.max(0,total-O.elapsed(f,now))
  const text=O.clock(remain)
  if($('#digits').textContent!==text)$('#digits').textContent=text
  $('#digits').classList.toggle('long',text.length>5)
  $('.ring').style.setProperty('--arc',100*remain/(total||1)+'%')
 }
 if(tab==='timer'&&$('#readout')){
  const c=state[which],up=which==='up',v=up?O.elapsed(c,now):O.remaining(c,now)
  $('#readout').textContent=O.clock(v,up)+(up?'.'+O.pad(Math.floor(v%1000/10)):'')
 }
}
function render(){
 if(!state)return
 const date=new Date()
 $('#today').textContent=(date.getMonth()+1)+'月'+date.getDate()+'日 · 周'+'日一二三四五六'[date.getDay()]
 $('#history').innerHTML=icon('bell')+'提醒中心'+(state.alerts.length?' · '+state.alerts.length:'')
 for(const el of document.querySelectorAll('nav button')){
  el.classList.toggle('on',el.dataset.tab===tab)
  el.setAttribute('aria-pressed',String(el.dataset.tab===tab))
 }
 main.innerHTML=({focus,todos,events,timer:timers,habits,cycles,alerts})[tab]()
 refreshClock()
}
$('nav').innerHTML=Object.entries(tabs).map(([k,v])=>'<button data-tab="'+k+'">'+icon(k)+v+'</button>').join('')
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.tab)}
$('#min').onclick=()=>pet.desk('min')
$('#close').onclick=()=>pet.desk('close')
$('#history').onclick=()=>{if(tab!=='alerts')prev=tab;go('alerts')}
const dialog=$('dialog')
$('#cancel').onclick=()=>dialog.close()
function removeItem(id){
 const t=state[tab].find(a=>a.id===id),group=tab
 $('dialog h3').textContent='确认删除？'
 $('dialog p').textContent='「'+t.title+'」'+(tab==='habits'?'及全部打卡记录':'')+'将被删除。'
 $('#confirm').onclick=()=>{dialog.close();act('remove',{group,id})}
 dialog.showModal()
}
main.onclick=e=>{
 const btn=e.target.closest('button[data-op]')
 if(!btn)return
 const id=btn.closest('[data-id]')?.dataset.id,op=btn.dataset.op
 if(op==='new'||op==='edit'){edit=id||'';render();$('#title')?.focus();return}
 if(op==='back'){go(tab==='alerts'?prev:tab);return}
 if(op==='remove'){removeItem(id);return}
 if(op==='which'){which=btn.dataset.key;render();return}
 if(op==='preset'){
  const min=+btn.dataset.min
  $('#timerName').value=btn.textContent.split(' ')[0]
  $('#hr').value=O.pad(Math.floor(min/60));$('#minu').value=O.pad(min%60);$('#sec').value='00'
  return
 }
 if(op==='source'){go(state.alerts.find(a=>a.id===id).tab);return}
 if(op==='phase'){act(op,{work:+$('#work').value,rest:+$('#rest').value});return}
 if(op==='reset'||op==='lap'){act(op,{timer:tab==='focus'?'focus':which});return}
 act(op,{id},op==='later'?'将在 5 分钟后提醒':undefined)
}
main.onchange=e=>{
 const el=e.target
 if(el.closest('.todo'))act('check',{id:el.id})
 if(el.id==='type'){
  $('#yearly').checked=el.value==='生日'
  $('#lead').value=el.value==='生日'?'1440':el.value==='截止日期'?'60':'10'
 }
}
main.oninput=e=>{
 const form=e.target.closest('.cycle')
 if(form){
  const c=state.cycles.find(r=>r.id===form.dataset.id)
  const b=form.querySelector('button')
  const changed=+e.target.value!==c.minutes
  b.className=changed?'small':'switch '+(c.next?'yes':'')
  b.innerHTML=changed?'保存':'<i></i>'
  b.title=changed?'保存间隔':(c.next?'关闭':'开启')+c.title
  b.dataset.save=changed?'yes':'no'
 }
 refreshClock()
}
main.onsubmit=e=>{
 e.preventDefault()
 const form=e.target
 if(form.id==='add'){
  act(tab==='todos'?'todo':'habit',{id:edit,title:$('#title').value})
 }else if(form.id==='agenda'){
  act('event',{id:edit,title:$('#title').value,type:$('#type').value,date:$('#date').value,lead:+$('#lead').value,yearly:$('#yearly').checked})
 }else if(form.id==='clockForm'){
  const timer=tab==='focus'?'focus':which
  if(O.running(state[timer]))return act('pause',{timer})
  const p={timer}
  if(timer==='focus'){p.work=+$('#work').value;p.rest=+$('#rest').value}
  if(timer==='down'&&$('#hr')){
   p.seconds=+$('#hr').value*3600+(+$('#minu').value)*60+(+$('#sec').value)
   p.title=$('#timerName').value
   if(!p.seconds)return toast('请设置至少 1 秒')
  }
  act('start',p)
 }else if(form.classList.contains('cycle')){
  const id=form.dataset.id,c=state.cycles.find(t=>t.id===id),minutes=+form.querySelector('input').value
  const save=minutes!==c.minutes
  const enabled=save?!!c.next:!c.next
  act('cycle',{id,minutes,enabled},save?(enabled?'间隔已更新，重新开始计时':'已保存间隔，打开开关即可开始'):undefined)
 }
}
pet.listen((key,value)=>{
 if(key==='tab'){if(value==='timer')which=O.running(state?.up||{})&&!O.running(state?.down||{})?'up':'down';go(value);return}
 if(key!=='snapshot')return
 const before=state
 state=value
 if(queued)return
 // Preserve unfinished edits when an unrelated alarm arrives.
 const dayChanged=before&&$('#today').dataset.day!==O.day()
 const same=before&&!dayChanged&&JSON.stringify(before[tab==='timer'?which:tab])===JSON.stringify(value[tab==='timer'?which:tab])
 $('#today').dataset.day=O.day()
 if(same&&tab!=='alerts'){
  $('#history').innerHTML=icon('bell')+'提醒中心'+(state.alerts.length?' · '+state.alerts.length:'')
  return
 }
 const old=document.activeElement
 const draft=Array.from(main.querySelectorAll('input:not(:disabled):not([type=checkbox]),select,#yearly')).map(i=>[i.id,i.value,i.checked])
 render()
 for(const [id,v,checked] of draft){
  const field=document.getElementById(id)
  if(!field||field.disabled)continue
  field.value=v;field.checked=checked
  if(field.closest('.cycle'))field.dispatchEvent(new Event('input',{bubbles:true}))
  if(old?.id===id)field.focus()
 }
})
pet.daily({op:'read'}).then(s=>{state=s;if(O.running(s.up)&&!O.running(s.down))which='up';$('#today').dataset.day=O.day();render()})
setInterval(refreshClock,90)
