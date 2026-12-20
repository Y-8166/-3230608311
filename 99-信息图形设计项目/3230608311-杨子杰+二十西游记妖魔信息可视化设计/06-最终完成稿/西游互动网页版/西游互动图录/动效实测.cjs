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
await p.goto(url);await wait(1800)
const drag=async(x,y,x1,y1)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x1,y1,{steps:12});await p.mouse.up();await wait(260)}
const barDrag=async(fr,to)=>{let b=await p.locator('.rail input').boundingBox();await drag(b.x+b.width*fr,b.y+16,b.x+b.width*to,b.y+16)}
const tap=async s=>{await p.locator(s).first().click();await wait(180)}
const state=async tag=>console.log(tag,await p.evaluate(()=>[location.hash,document.querySelector('h1').textContent,document.querySelector('.rail input')?.value]))
await drag(382,340,612,340);await state('拨盘');await shot('拖动')
await wait(1120);assert.notEqual(await p.locator('h1').textContent(),'金翅大鹏雕')
await tap('#sound');await tap('.solo');await wait(2000);await state('巡星');await tap('.solo')
await show('#fan/1',300);await barDrag(.10,.87);await state('拖动真扇');assert.equal(await p.evaluate(()=>location.hash),'#fan/5')
await drag(370,423,237,448);await state('拨风带')
await tap('.auto');await wait(450);await tap('.auto');let dv=await p.locator('input').inputValue();await wait(200);assert.equal(dv,await p.locator('input').inputValue());console.log('pause',dv)
await show('#tower/77',2050)
await p.locator('[data-cell="27"]').hover();await wait(530);await shot('连线');await drag(194,405,197,245);await state('滑塔');assert.equal(await p.locator('#readout .row').count(),10)
await barDrag(.2,1);await state('逐灯');assert((await p.evaluate(()=>location.hash)).includes('EV100'))
await tap('.auto');await wait(2400);await state('巡灯');await tap('.auto')
await tap('#showtime');await wait(450);await shot('唤星');await p.keyboard.press('Escape');await wait(200);assert.equal(await p.locator('#showtime b').textContent(),'三卷连演');
await p.emulateMedia({reducedMotion:'reduce'});await show('#star/8',180);await show('#tower/27?event=EV12',190);assert.equal(await p.locator('.chosenLamp').getAttribute('data-event'),'EV12')
console.log('OK')
assert.equal(errors.length,0)
}finally{await browser.close()}
})().catch(err=>{console.error(err.stack.slice(0,1600));process.exitCode=1});
