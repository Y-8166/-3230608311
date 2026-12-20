const path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('node:assert');
process.chdir(__dirname);
const {chromium}=require('playwright');
// 录制开场，先完整拨转一圈再对照。
const preview=path.resolve('录制专用-'+process.pid+'.html')
let source=fs.readFileSync('西游妖魔二十录.html','utf8')
function patch(before,after){assert(source.includes(before),before);source=source.replace(before,()=>after)}
patch('function begin(){','for(const beat of score.slice(1))beat[0]+=4; function begin(){')
patch('if(t>30){stop();return}','if(t>34){stop();return}')
patch('t/30}', 't/34}')
patch('spin=u===1?target:mix(from,target,1-(1-u)**3*cos(u*2.93))',
 'spin=tour&&tour.at===1?target+360*(smooth((T-tour.time-.45)/5.1)-1):u===1?target:mix(from,target,1-(1-u)**3*cos(u*2.93))')
patch('if(prevTick!==tick){ring(tick,.095);prevTick=tick}', 'if(prevTick!==tick){if(tour&&tour.at===1){if(T-tour.time>.4){partial(bus,T,scale[mod(tick,5)+2]*1.5,.036,.007,.32,.05);partial(bus,T,492,.014,.003,.083,.12);window.knocks.push(T)}}else ring(tick,.095);prevTick=tick}')
patch('const motion =','window.knocks=[];const motion =')
fs.writeFileSync(preview,source,{flag:"wx"})
const url=pathToFileURL(preview).href+'#star/12';
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--disable-background-networking','--disable-lcd-text','--disable-gpu','--disable-extensions']});
try{
const p=await browser.newPage({viewport:{width:1366,height:768}});
const errors=[];p.on('pageerror',e=>{errors.push(e.message);if(errors.length<=3)console.log('error',e.stack.slice(0,450))});p.setDefaultTimeout(5000);
const wait=t=>p.waitForTimeout(t),shot=async name=>p.screenshot({path:name+'.png'}),show=async (h,t=1300)=>{await p.evaluate(h=>location.hash=h,h);await wait(t)};

const {spawn}=require('child_process')
const samples=process.argv.includes('--sample'),fps=30,secs=34.5
await p.setViewportSize({width:1440,height:810})
await p.addInitScript(({secs})=>{
 let ms=0,tasks=new Map(),id=0
 Object.defineProperty(performance,'now',{value:()=>ms})
 window.requestAnimationFrame=cb=>{tasks.set(++id,cb);return id}
 window.cancelAnimationFrame=id=>tasks.delete(id)
 const an=Element.prototype.animate,animations=new Map()
 Element.prototype.animate=function(...args){
  let a=an.apply(this,args)
  a.pause();animations.set(a,ms);return a
 }
 window.step=instant=>{
  ms=instant*1000
  const cbs=[...tasks.values()]
  tasks.clear()
  const sync=()=>{
  for(let [a,origin] of animations){
   a.currentTime=ms-origin
   if(!a.effect?.target?.isConnected||a.currentTime>=a.effect?.getComputedTiming()?.endTime){a.cancel();animations.delete(a)}
  }
  for(let a of document.getAnimations())if(a instanceof CSSAnimation||a instanceof CSSTransition){a.pause();if(a.stamp==null)a.stamp=ms;a.currentTime=ms-a.stamp}
  }
  sync()
  for(let cb of cbs)cb(ms)
  sync()
 }
 window.AudioContext=function(){
  let audio=new OfflineAudioContext(2,44100*secs,44100)
  Object.defineProperty(audio,'currentTime',{get(){return ms*.001}})
  audio.resume=()=>{}
  let src=audio.createBufferSource.bind(audio)
  audio.createBufferSource=()=>{let o=src(),play=o.start.bind(o);o.start=()=>play(ms*.001);return o}
  window.synth=audio;return audio
 }
}, {secs})
await p.goto(url);await p.evaluate(()=>document.fonts.ready)
await p.evaluate(()=>{step(0);document.querySelector('#sound').click();document.querySelector('#showtime').click();step(.001)})
const moments=[.4,1.65,3,4.4,5.6,6.8,9,12.6,15.9,19.6,22.7,24.8,27.1,31.9,33.9]
const ff=samples?null:spawn('ffmpeg.exe',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-crf','18','-threads','4','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','画面.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
const done=ff?new Promise((res,rej)=>{ff.on('close',c=>c?rej(Error(String(c))):res());ff.on('error',rej)}):null
let idx=0,angles=[]
for(let i=0;i<fps*secs;i++){
 let t=i/fps
 if(samples&&t<moments[idx]&&!(i%4===0))continue
 let degree=await p.evaluate(t=>{step(t);return t<6?Number(document.querySelector('#rosette').getAttribute('transform').split('(')[1].split(' ')[0]):null},t)
 if(t>=.1&&t<6)angles.push(degree)
 let key=t>=moments[idx]
 if(key||!samples){
   const buf=await p.screenshot({type:'jpeg',quality:95,timeout:10000})
   if(key){
    console.log(t,await p.evaluate(()=>location.hash))
    fs.writeFileSync('镜头'+(++idx)+'.jpg',buf)
   }
   if(ff&&!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))
 }
}
if(ff){ff.stdin.end();await done}
const hits=await p.evaluate(()=>window.knocks)
console.log('rotation',angles[0],angles.at(-1),'wood',hits.length)
assert(Math.abs(angles.at(-1)-angles[0]-360)<.01 && angles.every((x,i)=>!i||x>=angles[i-1]-.001))
assert.equal(hits.length,20)
const length=await p.evaluate(async()=>{let clip=await synth.startRendering();window.pcm=new Int16Array(clip.length*2);
for(let c=0;c<2;c++){let data=clip.getChannelData(c);for(let i=0;i<clip.length;i++)pcm[i*2+c]=Math.min(1,Math.max(-1,data[i]))*32767}
return pcm.byteLength})
let sound=[]
for(let i=0;i<length;i+=240000){
 const a=await p.evaluate(i=>{let s='',bytes=new Uint8Array(pcm.buffer);for(let j=i;j<Math.min(i+240000,bytes.length);j+=12000)s+=String.fromCharCode(...bytes.subarray(j,Math.min(j+12000,i+240000)));return btoa(s)},i)
 sound.push(Buffer.from(a,'base64'))
}
fs.writeFileSync('声场.pcm',Buffer.concat(sound))
console.log('音频',length)

assert.equal(errors.length,0)
}finally{fs.unlinkSync(preview);await browser.close()}
})().catch(err=>{console.error(err.stack.slice(0,1600));process.exitCode=1});
