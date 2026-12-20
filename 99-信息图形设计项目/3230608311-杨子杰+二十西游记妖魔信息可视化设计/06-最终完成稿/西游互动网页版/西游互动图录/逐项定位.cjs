const path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('node:assert');
process.chdir(__dirname);
const {chromium}=require('playwright');
const url=pathToFileURL(path.resolve('西游妖魔二十录.html')).href;
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--disable-background-networking','--disable-lcd-text','--disable-gpu','--disable-extensions']});
try{
const p=await browser.newPage({viewport:{width:1366,height:768}});
const errors=[];p.on('pageerror',e=>{errors.push(e.message);if(errors.length<=3)console.log('error',e.stack.slice(0,450))});p.setDefaultTimeout(5000);
const wait=t=>p.waitForTimeout(t),shot=async name=>p.screenshot({path:name+'.png'}),show=async (h,t=1300)=>{await p.evaluate(h=>location.hash=h,h);await wait(t)};

const before=process.argv.includes('--before')
await p.addInitScript(()=>{
 window.historyOfGlows=[]
 const proto=CanvasRenderingContext2D.prototype,arc=proto.arc,stroke=proto.stroke,clear=proto.clearRect
 let latest,marks=[]
 proto.clearRect=function(...args){if(this.canvas.id==='aura') marks=[];return clear.apply(this,args)}
 proto.arc=function(x,y,r,a,b,...rest){
  latest=null
  if(this.canvas.id==='aura'&&a===0&&b===Math.PI*2){
   const {a:m,b:n,c:o,d:q,e:left,f:top}=this.getTransform()
   latest={x:left+m*x+o*y,y:top+n*x+q*y,r:r*Math.hypot(m,n)}
  }
  return arc.apply(this,arguments)
 }
 proto.stroke=function(...args){if(latest&&Math.abs(this.lineWidth-1.3)<.001)marks.push(latest);latest=null;return stroke.apply(this,args)}
 const raf=window.requestAnimationFrame
 window.requestAnimationFrame=fn=>raf.call(window,t=>{
  fn(t)
  if(fn.name!=='loop'||!marks.length)return
  const canvas=document.querySelector('#aura'),bb=canvas.getBoundingClientRect()
  const scene=document.body.dataset.scene,q=s=>document.querySelector(s)
  function audit(code,el,pt){
   if(!pt||!el)return
   let b=el.getBoundingClientRect(),dx=pt.x*bb.width/canvas.width+bb.left-(b.left+b.width/2),dy=pt.y*bb.height/canvas.height+bb.top-(b.top+b.height/2)
   historyOfGlows.push({code,dx,dy,delta:Math.hypot(dx,dy),r:pt.r*bb.width/canvas.width,expected:b.width/2})
  }
  if(scene==='star'){
   audit('星盘选中',q('.orbitPerson[data-pick="'+state.n+'"] circle.chosen'),marks[0])
   if(q('.vs')){
    audit('对照头像',q('.vs .face'),marks[2])
    audit('第二头像',q('.vs>div+div .face'),marks[3])
    audit('对照星位',q('.orbitPerson[data-pick="'+role(state.q.get('with')).i+'"] circle.chosen'),marks[1])
   }
   else audit('人物头像',q('#profile .medallion'),marks[1])
   if(q('.sealFace.peek'))audit('盘心头像',q('.sealFace.peek .face'),marks[2])
  }
  if(scene==='fan'){
   audit('接扇',q('.windpick.holding circle'),marks[1])
   audit('交扇',q('.windpick.holding').previousElementSibling.querySelector('circle'),marks[0])
  }
  if(scene==='tower'&&marks.length===1)audit('塔灯',q('.chosenLamp rect:nth-of-type(2)'),marks[0])
 })
})
const summary=async(name)=>{
 let block=await p.evaluate(()=>{
  let hist=historyOfGlows.splice(0)
  let by={}
  for(let z of hist){
   let a=by[z.code]||={count:0,peak:0,last:0}
   a.peak=Math.max(a.peak,+z.delta.toFixed(2));a.last=+z.delta.toFixed(2);a.count++
  }
  return by
 })
 console.log(name,block)
 if(!before)for(let z of Object.values(block))assert(z.peak<.85, name+' '+JSON.stringify(block))
}

await p.emulateMedia({reducedMotion:'reduce'})
await p.goto(url)
await p.setViewportSize({width:1154,height:719})
const routes=await p.evaluate(()=>[...roles.map(r=>'#star/'+r.i),...fan.map((_,i)=>'#fan/'+(i+1)),...events.map(e=>chapter(e.ch,e.key))])
for(const h of routes){
 await p.evaluate(async h=>{
  let len=historyOfGlows.length
  history.replaceState(null,'',h);render()
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  if(historyOfGlows.length===len)throw Error('缺失 '+h)
 },h)
}
await summary('20 人 · 5 次交接 · 26 盏灯')
await p.emulateMedia({reducedMotion:'no-preference'})
const c=await p.context().newCDPSession(p)
await c.send('Emulation.setDeviceMetricsOverride',{width:1023,height:713,deviceScaleFactor:1.25,mobile:false})
await show('#star/11',1600)
await show('#star/11?with=XY-122',700)
await show('#fan/4',480)
await show('#tower/61?event=EV65',1580)
await p.evaluate(()=>{document.getElementById('readout').scrollTop=132;window.scrollTo(0,66)})
await wait(150)
await summary('125% 密度')

assert.equal(errors.length,0)
}finally{await browser.close()}
})().catch(err=>{console.error(err.stack.slice(0,1600));process.exitCode=1});
