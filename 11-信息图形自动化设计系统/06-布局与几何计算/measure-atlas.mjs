import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const pw=createRequire(import.meta.url)('playwright')
const b=await pw.chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true})
try{
 const p=await b.newPage({viewport:{width:1800,height:2400}})
 const target=process.argv[2]?pathToFileURL(process.argv[2]):new URL('../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/08-设计实施/展板排版试验/同征篇/atlas.svg',import.meta.url)
 await p.goto(target.href)
 const metrics=await p.evaluate(async()=>{
   await document.fonts.ready
   const svg=document.documentElement
   svg.setAttribute('width','1800')
   svg.setAttribute('height','2400')
   if(svg.localName!=='svg')throw Error('需要完整的展板 SVG')
   const text=[...document.querySelectorAll('text')].map(t=>({...t.getBoundingClientRect().toJSON(),label:t.textContent}))
   const overlaps=text.flatMap((a,i)=>text.slice(i+1).filter(c=>a.x<c.right&&a.right>c.x&&a.y<c.bottom&&a.bottom>c.y).map(c=>[a.label,c.label]))
   const outside=text.filter(a=>a.x<30||a.right>1770||a.top<30||a.bottom>2370)
   const routes=[...document.querySelectorAll('[data-target] path')].map(t=>({id:t.parentNode.parentNode.dataset.link,pts:Array.from({length:Math.ceil(t.getTotalLength())+1},(_,i)=>t.getPointAtLength(i))}))
   const issues=[]
   for(const [i,a] of routes.entries()){
     for(const c of routes.slice(i+1)){
       if(a.id===c.id)continue
       if(a.pts.some(v=>c.pts.some(w=>(v.x-w.x)**2+(v.y-w.y)**2<25)))issues.push([a.id,c.id])
     }
     for(const t of text){
       if(t.label===a.id)continue
       if(a.pts.some(v=>v.x>=t.x-3&&v.x<=t.right+3&&v.y>=t.y-3&&v.y<=t.bottom+3))issues.push([a.id,t.label])
     }
   }
   return {letters:text.length,overlaps,outside,routes:routes.length,issues}
 })
 console.log(metrics)
 assert(metrics.letters>0)
 assert.deepEqual([...metrics.overlaps,...metrics.outside,...metrics.issues],[])
 assert.equal(metrics.routes,11)
}finally{await b.close()}