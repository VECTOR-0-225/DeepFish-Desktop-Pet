// Both windows and the scheduler share the same local-day and clock arithmetic.
const Organizer=(()=>{
 const minute=60000
 const pad=n=>String(n).padStart(2,'0')
 function day(ms=Date.now()){
  const d=new Date(ms)
  return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
 }
 function local(ms){const d=new Date(ms);return day(ms)+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
 function clock(ms,up=false){
  const n=Math.max(0,(up?Math.floor:Math.ceil)(ms/1000)),h=Math.floor(n/3600)
  return (h?pad(h)+':':'')+pad(Math.floor(n%3600/60))+':'+pad(n%60)
 }
 const elapsed=(c,now)=>c.spent+(c.at==null?0:Math.max(0,now-c.at))
 const remaining=(c,now)=>Math.max(0,c.total-elapsed(c,now))
 const running=c=>c.at!=null
 const fresh=total=>({total,spent:0,at:null})
 function initial(){
  return {version:1,seq:0,focus:{...fresh(25*minute),work:25,rest:5,phase:'work',counts:{}},
   down:{...fresh(10*minute),title:''},up:{...fresh(0),laps:[]},
   todos:[],events:[],habits:['喝水','运动','阅读','早睡'].map((title,i)=>({title,id:'h'+i,days:[]})),
   cycles:['久坐','护眼','喝水','站起来活动'].map((title,i)=>({title,id:'r'+i,minutes:[60,20,45,50][i],next:null})),
   alerts:[]}
 }
 function shiftYear(anchor,y){
  const d=new Date(anchor)
  const month=d.getMonth(),date=d.getDate()
  d.setFullYear(y,month,1)
  d.setDate(Math.min(date,new Date(y,month+1,0).getDate()))
  return +d
 }
 function occurrence(anchor,now){
  const y=new Date(now).getFullYear()
  if(anchor>=now)return anchor
  const v=shiftYear(anchor,y)
  return v>=now?v:shiftYear(anchor,y+1)
 }
 function number(n,min,max){
  if(!Number.isInteger(n)||n<min||n>max)throw Error('请输入 '+min+' 到 '+max+' 之间的整数')
  return n
 }
 function title(s){
  if(typeof s!=='string'||!s.trim())throw Error('请先填写名称')
  return s.trim().slice(0,80)
 }
 const find=(items,id)=>{
  const item=items.find(t=>t.id===id)
  if(!item)throw Error('此项目已更新，请重试')
  return item
 }
 function prune(s,source){s.alerts=s.alerts.filter(a=>a.source!==source)}
 function notify(s,now,source,tab,kind,name,text){
  s.alerts.push({id:'n'+ ++s.seq,source,tab,kind,name,text,when:now})
 }
 function reset(c){c.spent=0;c.at=null}
 function phase(c,next){
  reset(c);c.phase=next;c.total=c[next]*minute
 }
 function advance(s,now){
  let changed=false
  const f=s.focus,d=s.down
  if(running(f)&&!remaining(f,now)){
   const work=f.phase==='work'
   if(work){
    const k=day(f.at+f.total-f.spent)
    f.counts[k]=(f.counts[k]||0)+1
   }
   phase(f,work?'rest':'work')
   notify(s,now,'focus','focus',work?'break':'resume',work?'专注完成':'休息结束',work?'辛苦啦！休息 '+f.rest+' 分钟，伸个懒腰吧。':'充好电啦！要开始下一轮专注吗？')
   changed=true
  }
  if(running(d)&&!remaining(d,now)){
   d.at=null;d.spent=d.total
   notify(s,now,'down','timer','alarm','倒计时结束',(d.title||'你设置的倒计时')+'，时间到啦！')
   changed=true
  }
  for(const e of s.events){
   if(e.done||now<e.when-e.lead*minute)continue
   const due=now>=e.when
   if(!due&&e.warned)continue
   if(due)prune(s,e.id)
   const time=local(e.when).replace('T',' ')
   notify(s,now,e.id,'events',e.type==='生日'?'birthday':'event',e.type+(due?' · 已到时间':' · 即将到来'),e.title+' · '+time)
   if(due){
    if(e.yearly){e.when=occurrence(e.anchor,now+1);e.warned=false}
    else e.done=true
   }else e.warned=true
   changed=true
  }
  const messages={久坐:'坐了一会儿啦，换个姿势吧！',护眼:'抬头望望远处，让眼睛歇一歇。',喝水:'捧起杯子，喝口水吧！',站起来活动:'站起来走两步，我陪你伸个懒腰！'}
  for(const c of s.cycles){
   if(c.next==null||now<c.next)continue
   if(!s.alerts.some(a=>a.source===c.id)){
    const key=({久坐:'stretch',护眼:'eyes',喝水:'water',站起来活动:'move'})[c.title]
    notify(s,now,c.id,'cycles',key,c.title+'提醒',messages[c.title])
   }
   c.next=now+c.minutes*minute
   changed=true
  }
  return changed
 }
 function command(s,p,now){
  const id=p.id,tag=p.timer
  const c=['focus','down','up'].includes(tag)?s[tag]:null
  const today=day(now)
  switch(p.op){
   case 'start':{
    if(!c||running(c))return
    if(tag==='focus'&&!c.spent){
     const work=number(p.work,1,300),rest=number(p.rest,1,120)
     c.work=work;c.rest=rest;c.total=c[c.phase]*minute
    }
    if(tag==='down'&&(!c.spent||c.spent>=c.total)){
     c.total=number(p.seconds,1,359999)*1000;c.spent=0
     c.title=String(p.title||'').trim().slice(0,48)
    }
    prune(s,tag)
    c.at=now
    if(tag==='focus')return c.phase==='work'?['focus','我戴好眼镜，陪你一起专注！']:['break','休息一下，我帮你看时间。']
    return tag==='up'?['watch','开始计时，交给我吧！']:['timer',(c.title||'倒计时')+'开始啦！']
   }
   case 'pause':
    if(!c||!running(c))return
    c.spent=elapsed(c,now);c.at=null
    return ['pause','暂停啦，我记住进度了。']
   case 'reset':
    if(!c)return
    reset(c);prune(s,tag)
    if(tag==='up')c.laps=[]
    return ['pause','已重置，随时可以重新开始。']
   case 'phase':
    if(running(s.focus))throw Error('请先暂停专注或休息')
    if(!s.focus.spent&&p.work!=null){
     const work=number(p.work,1,300),rest=number(p.rest,1,120)
     s.focus.work=work;s.focus.rest=rest
    }
    phase(s.focus,s.focus.phase==='work'?'rest':'work');prune(s,'focus')
    return ['pause',s.focus.phase==='work'?'准备好就开始吧！':'准备休息啦。']
   case 'lap':
    if(!running(s.up))throw Error('请先开始正计时')
    s.up.laps.unshift(elapsed(s.up,now))
    return ['watch','记下来了！'+clock(s.up.laps[0],true)]
   case 'todo':
    if(id)find(s.todos,id).title=title(p.title)
    else s.todos.unshift({id:'t'+ ++s.seq,title:title(p.title),done:false})
    return ['noted',id?'任务改好啦！':'记下来啦，一件一件完成！']
   case 'check':{
    const t=find(s.todos,id);t.done=!t.done
    return t.done?['task',s.todos.every(a=>a.done)?'全部完成啦，你真棒！':'又完成一项，击个掌！']:['noted','已放回待办。']
   }
   case 'habit':
    if(s.habits.some(h=>h.title===title(p.title)))throw Error('这个习惯已经有啦')
    s.habits.push({id:'h'+ ++s.seq+'x',title:title(p.title),days:[]})
    return ['habit','新习惯，明天也一起坚持！']
   case 'punch':{
    const h=find(s.habits,id)
    if(h.days.includes(today)){h.days=h.days.filter(d=>d!==today);return ['noted','已撤销今天的打卡。']}
    h.days.push(today)
    return ['habit',h.title+'打卡成功！今天也很棒。']
   }
   case 'event':{
    if(!['会议','生日','截止日期','其他'].includes(p.type))throw Error('请选择日程类型')
    const anchor=new Date(p.date).getTime()
    if(!Number.isFinite(anchor)||local(anchor)!==p.date)throw Error('请选择有效的日期和时间')
    const when=p.yearly?occurrence(anchor,now):anchor
    if(when<=now)throw Error('提醒时间需要晚于现在')
    const item={title:title(p.title),type:p.type,anchor,when,yearly:!!p.yearly,lead:number(p.lead,0,10080),warned:false,done:false}
    if(id){Object.assign(find(s.events,id),item);prune(s,id)}
    else s.events.push({id:'e'+ ++s.seq,...item})
    return ['noted','日程记好啦，到时我提醒你！']
   }
   case 'remove':{
    if(!['todos','events','habits'].includes(p.group))throw Error('未知列表')
    const list=s[p.group]
    list.splice(list.indexOf(find(list,id)),1);prune(s,id)
    break
   }
   case 'cycle':{
    const r=find(s.cycles,id)
    const changed=r.minutes!==p.minutes
    r.minutes=number(p.minutes,1,1440)
    r.next=p.enabled?now+r.minutes*minute:null
    prune(s,id)
    if(changed&&!p.enabled)return ['noted','记住啦，打开开关后开始提醒。']
    return [p.enabled?'cycle':'pause',r.title+'提醒'+(p.enabled?'已开启，每 '+r.minutes+' 分钟一次。':'已关闭。')]
   }
   case 'dismiss':case 'later':case 'next':{
    const a=s.alerts.find(a=>a.id===id)
    if(!a)return
    if(p.op==='later'){
     a.when=now+5*minute
     return ['noted','好，5 分钟后再提醒。']
    }
    s.alerts=s.alerts.filter(n=>n.id!==id)
    if(p.op==='next'&&a.source==='focus'&&!running(s.focus)){
     s.focus.at=now
     return s.focus.phase==='rest'?['break','休息计时开始啦！']:['focus','下一轮，我们一起加油！']
    }
    if(p.op==='dismiss')return ['noted','收到！']
    break
   }
   default:throw Error('无法识别操作')
  }
 }
 function firstAlert(s,now){return s.alerts.filter(a=>a.when<=now).sort((a,b)=>a.when-b.when)[0]||null}
 function badge(s,now){
  const items=[]
  if(running(s.focus))items.push((s.focus.phase==='work'?'专注 ':'休息 ')+clock(remaining(s.focus,now)))
  if(running(s.down))items.push('倒计 '+clock(remaining(s.down,now)))
  if(running(s.up))items.push('正计 '+clock(elapsed(s.up,now),true))
  return items
 }
 return {day,pad,local,clock,remaining,running,elapsed,initial,advance,command,firstAlert,badge}
})()
if(typeof module!=='undefined')module.exports=Organizer
