import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {suggest} from './case-guide.mjs'

const [input,dest,...rest]=process.argv.slice(2)
assert(input&&dest&&!rest.length,'用法：node free-plan.mjs <输入 JSON> <新目录>')
const job=JSON.parse(readFileSync(input,'utf8').replace(/^\uFEFF/,''))
assert(Object.keys(job).every(k=>['box','gap','items','task','terms','protect'].includes(k)),'未知设置')
const result=suggest(job)
const xml=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const rect=(r,fill,stroke)=>`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${fill}" stroke="${stroke}"/>`
function draw(layout){
  const {box,protect=[]}=job
  const content=layout.blocks.map((b,i)=>{
    const size=Math.min(36,b.h/2,b.w/2)
    const x=b.x+b.w/2,y=b.y+b.h/2
    return `<g id="slot-${i+1}"><title>${xml(b.key)}</title>${rect(b,'#e5ecdf','#25625f')}<text x="${x}" y="${y}" font-size="${size}" font-family="sans-serif" text-anchor="middle" dominant-baseline="central" fill="#123837">${i+1}</text></g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.w} ${box.h}"><title>${layout.mode}</title>${rect(box,'#fffcf3','none')}${protect.map(b=>rect(b,'#f7c9ae','#b64626')).join('')}${content.join('')}</svg>\n`
}
mkdirSync(dest)
const put=(name,body)=>writeFileSync(join(dest,name),body,{flag:'wx'})
put('plan.json',JSON.stringify(result,null,2)+'\n')
for(const layout of result.candidates)put(layout.mode+'.svg',draw(layout))
console.log(result.candidates.length+' 种可行，'+result.rejected.length+' 种退回。编号与输入模块顺序一致。')
if(!result.candidates.length)process.exitCode=2
