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
const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
const m=await context.newPage()
m.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
const c=await context.newCDPSession(m)
await m.goto(url)
const tap=async s=>{await m.locator(s).first().tap();await wait(200)}
const drag=async(x,y,a,b)=>{
 const point=z=>[{x:x+(a-x)*z,y:y+(b-y)*z,id:1}]
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(0)})
 for(let i=1;i<=12;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(i/12)})
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await wait(220)
 console.log(await m.evaluate(()=>[location.hash,scrollY,document.querySelector('input')?.value]))
}
await wait(2000)
await drag(153,295,305,296)
await m.screenshot({path:'手机唤星.png'})
assert.notEqual(await m.locator('#profile h1').textContent(),'金翅大鹏雕')
await tap('nav a:nth-child(2)')
let r=await m.locator('.rail input').boundingBox()
await drag(r.x+6,r.y+r.height*.5,r.x+.71*r.width,r.y+r.height*.5)
assert((await m.evaluate(()=>location.hash)).startsWith('#fan/4'))
await m.screenshot({path:'手机运扇.png'})
await tap('nav a:nth-child(3)')
await wait(1500)
await drag(93,434,98,282)
await m.screenshot({path:'手机选层.png'})
assert.equal(await m.locator('#readout .row').count(),10)
await tap('#showtime');await wait(7600);console.log(await m.evaluate(()=>location.hash));await wait(900);await tap('#showtime')
await m.setViewportSize({width:320,height:654})
for(let h of ['#star/12','#star/12?with=XY-122','#fan/2','#tower/77']){
 await m.evaluate(h=>location.hash=h,h);await wait(270)
 let data=await m.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,...Array.from(document.querySelectorAll('button,a,header,section')).filter(el=>el.getBoundingClientRect().right>innerWidth+1&&el.offsetWidth).map(el=>el.textContent.slice(0,19))])
 console.log(h,data)
}
await m.screenshot({path:'窄屏.png'})
await context.close()
assert.equal(errors.length,0)
}finally{await browser.close()}
})().catch(err=>{console.error(err.stack.slice(0,1600));process.exitCode=1});
