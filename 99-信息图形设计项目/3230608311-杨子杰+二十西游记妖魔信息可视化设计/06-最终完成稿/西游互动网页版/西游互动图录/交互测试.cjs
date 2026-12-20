const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert');
process.chdir(__dirname);
const {chromium}=(()=>{try{return require('playwright')}catch{return require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))}})();
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--disable-background-networking','--disable-lcd-text','--disable-gpu','--disable-extensions']});
try{
const page=await browser.newPage({viewport:{width:1366,height:768}});
let errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message)});page.setDefaultTimeout(3000);
const url=pathToFileURL(path.resolve('西游妖魔二十录.html')).href;
await page.goto(url);
const click=async q=>{await page.locator(q).first().click();await page.waitForTimeout(85)},txt=async q=>page.locator(q).first().textContent(),show=async h=>{await page.evaluate(h=>{location.hash=h},h);await page.waitForTimeout(95)};
await click('.paired');assert((await txt('h1')).includes('青狮'));await click('.vs .who');await click('.row');assert.equal(await page.locator('.current.ev').getAttribute('data-ev'),'EV83');await click('[data-ev="EV90"]');await page.reload();assert.equal(await page.locator('.current.ev').getAttribute('data-ev'),'EV90');await page.goBack();await page.waitForTimeout(100);assert.equal(await page.locator('.current.ev').getAttribute('data-ev'),'EV83');console.log('comparison & 77 deep links pass');
await click('.towerGraphic [data-layer="4"] circle');assert.equal(await page.locator('#readout .row').count(),10);await click('.towerGraphic [data-event="EV42"] rect:nth-of-type(2)');assert((await txt('#readout h1')).includes('50'));await click('[data-cell="41"]');assert((await txt('#readout')).includes('三昧真火'));await page.keyboard.press('ArrowRight');await page.waitForTimeout(120);assert.equal(await page.evaluate(()=>document.activeElement.dataset.cell),'42');
for(let [i,n] of [[0,22],[1,32],[2,37]]){await click('.chapterGrid .tabs a:nth-child('+(i+1)+')');assert.equal(await page.locator('.cellGrid .lit,.cellGrid .extra').count(),n)}
await click('[data-cell="60"]');await click('.storyLink');for(let i of [2,3,4,5,1]){await click('[data-stop="'+i+'"]');assert.equal(await page.locator('.steps .current .stepIndex').textContent(),'0'+i)}console.log('tower & fan pass');
await click('nav a');for(let i of [1,4,9,12,19,20]){await click('[data-pick="'+i+'"] circle');assert.equal(await page.locator('.orbitPerson.selected').getAttribute('data-pick'),String(i))}
await click('.filters a:nth-child(2)');assert.equal(await page.locator('.orbitPerson.dim').count(),12);
await click('[data-do=find]');await page.fill('#search','九头虫');await page.keyboard.press('Enter');await page.waitForTimeout(85);assert.equal(await txt('#profile h1'),'九头虫');await click('[data-do=compare]');await page.fill('#search','黄风怪');await click('.rosterItem');assert((await txt('h1')).includes('黄风怪'));console.log('star and search pass');
await show('#study/8');await click('.act:last-child');assert((await txt('.actInfo')).includes('41'));await click('.actInfo .storyLink');await page.goBack();await page.waitForTimeout(140);assert((await txt('.actInfo')).includes('41'));console.log('action return pass');
for(const w of [320,390,768,860,1024,1280,1920]){
 await page.setViewportSize({width:w,height:840});for(let h of ['#star/4','#star/12?with=XY-122','#fan/2','#tower/77','#study/8','#study/1']){
 await show(h);let z=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);if(z[0]>z[1])console.log('overflow',h,z);
 }}
await page.setViewportSize({width:390,height:844});await show('#tower/77');await click('[data-do=toTower]');await click('.towerGraphic [data-event="EV42"] rect:nth-of-type(2)');assert((await page.locator('#readout h1').boundingBox()).y<360);
const coverage=await page.evaluate(()=>{let anchors=[...document.querySelectorAll('svg.library [id]')].map(x=>x.id);return [new Set(anchors).size,anchors.length]});console.log('symbols',coverage,'errors',errors);assert.equal(errors.length,0)
}finally{await browser.close()}
})().catch(err=>{console.error(err.stack.slice(0,1200));process.exitCode=1});
