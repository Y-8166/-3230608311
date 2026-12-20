const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert');
process.chdir(__dirname);
const {chromium}=(()=>{try{return require('playwright')}catch{return require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))}})();
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--disable-background-networking','--disable-lcd-text','--disable-gpu','--disable-extensions']});
try{
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
let errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message)});page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});page.setDefaultTimeout(4000);
await page.goto(pathToFileURL(path.resolve('西游妖魔二十录.html')).href);
const check=async (h,key='')=>{await page.evaluate(h=>{if(location.hash!==h)location.hash=h;else render()},h);await page.waitForTimeout(125);let result=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,document.querySelector('main h1')?.textContent,[...document.querySelectorAll('main use')].filter(z=>!document.getElementById((z.getAttribute('href')||z.getAttribute('xlink:href')||'').slice(1))).length]);console.log(h,result.join(' / '));if(key)await page.screenshot({path:key+'.png',fullPage:true})};
await check('#star/XY-124','星盘');await check('#fan/2','真扇');await check('#tower/77?event=EV83','浮屠');await check('#star/XY-124?with=XY-122','对照');await check('#study/8?act=XY-072-行动线索-02','线索');await check('#study/6','脱困');
for(let s of [1,2,4,5,9,10])await check('#study/'+s);
await page.setViewportSize({width:390,height:844});await check('#star/12','手机星盘');await check('#fan/3','手机风带');await check('#tower/77','手机浮屠');await check('#study/8','手机线索');
assert.equal(errors.length,0)
}finally{await browser.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
