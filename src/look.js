const Look=(()=>{
 const glasses={auto:'自动',none:'不戴',black:'黑框眼镜',mono:'单片眼镜'}
 const extras={pot:'钢盆帽',teeth:'兔牙',blush:'脸红',long:'长裙',hide:'隐藏尾巴',bare:'脱鞋'}
 const energy={quiet:'安静',normal:'自然',lively:'活泼'}
 const moves={peek:'探头',wink:'眨眼',puff:'鼓脸',heart:'爱心眼',dizzy:'圈圈眼',smug:'得意',shy:'害羞',tear:'泪汪汪',sweat:'冒冷汗',dark:'黑脸',loading:'加载中',squint:'挤眼笑',wave:'举手',point:'竖食指',grass:'狗尾草'}
 function clean(v){
  const obj={glass:Object.hasOwn(glasses,v?.glass)?v.glass:'auto',energy:Object.hasOwn(energy,v?.energy)?v.energy:'normal'}
  for(const k of Object.keys(extras))obj[k]=v?.[k]===true
  return obj
 }
 return {glasses,extras,energy,moves,clean}
})()
if(typeof module!=='undefined')module.exports=Look
