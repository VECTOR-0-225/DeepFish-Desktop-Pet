// Sample the original Cubism linear, stepped and unrestricted Bezier curves.
function valueAt(s,t){
 let x=s[0],y=s[1]
 for(let i=2;i<s.length;){
  const kind=s[i++],end=i+(kind===1?4:0),nx=s[end],ny=s[end+1]
  if(t<nx){
   if(kind===0)return y+(ny-y)*(t-x)/(nx-x)
   if(kind===2)return y
   if(kind===3)return ny
   const bez=(a,b,c,d,u)=>a*(1-u)**3+3*b*(1-u)**2*u+3*c*(1-u)*u*u+d*u**3
   let lo=0,hi=1
   for(let j=0;j<10;j++){
    const u=(lo+hi)/2
    if(bez(x,s[i],s[i+2],nx,u)<t)lo=u
    else hi=u
   }
   return bez(y,s[i+1],s[i+3],ny,(lo+hi)/2)
  }
  x=nx;y=ny;i=end+2
 }
 return y
}
const actions={
 Open_Palm:['🖐️','举手','嗨，我在这里！','默认手切举手','举手切默认手'],
 Pointing_Up:['☝️','食指','有个好主意！','竖手指切出来动画','竖手指切回默认'],
 Thumb_Up:['👍','点赞','收到你的赞啦！',null,null,'key4'],
 Victory:['✌️','比耶','耶！','狗尾草切换出来','狗尾草切回默认手','key7'],
 Closed_Fist:['✊','握拳','哎呀！',null,null,'key5'],
 Heart:['🫰','比心','收到你的心意啦！','默认手切举手','举手切默认手','key4','key7']
}
const clips={}
async function loadClips(){
 const names=['IDLE','脱捕',...Object.values(actions).flatMap(a=>a.slice(3,5)).filter(Boolean)]
 await Promise.all([...new Set(names)].map(async name=>{
  const res=await fetch('model/Animation/'+name+'.motion3.json')
  if(res.ok)clips[name]=await res.json()
 }))
}
function pose(set,name,t){
 const clip=clips[name]
 if(clip)for(const c of clip.Curves)set(c.Id,valueAt(c.Segments,t))
}
