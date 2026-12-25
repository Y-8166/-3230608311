import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {sources} from '../05-图形创意变体/transfer/sources.mjs'
import {board} from './board.mjs'
import {arrange,validate} from './layout.mjs'
const rows=sources()[2].rows
const output={}
for(const variant of ['A','B']){
  const {svg,blocks}=board(rows,variant)
  // The reused portrait contains eight hit rectangles; they must never print as solid patches.
  assert(!svg.includes('fill="transparent"'))
  const hits=[...svg.matchAll(/<rect\b[^>]* fill-opacity="0"[^>]*\/>/g)].map(m=>m[0])
  assert.equal(hits.length,8)
  assert(hits.every(s=>s.includes('fill="#000000"')&&s.includes('pointer-events="visiblePainted"')&&!s.includes(' opacity=')))
  const cells=[...svg.matchAll(/data-features="([^"]*)">([^]*?)<\/g>/g)]
  assert.equal(cells.length,72)
  const ids=cells.flatMap(m=>m[1].split(' ').filter(Boolean))
  assert.deepEqual(ids.sort(),rows.map(r=>r.特征ID).sort())
  for(const [,group,body] of cells){
    const names=group.split(' ').filter(Boolean).map(id=>rows.find(r=>r.特征ID===id).展示词)
    if(!names.length)assert(body.includes('>—<'))
    else if(variant==='A')assert.equal(body.split('<ellipse ').length-1,names.length)
    else assert(body.includes('>'+names.join('、')+'<'))
  }
  const bars=[...svg.split('<g id="counts">')[1].split(/<g id="links">/)[0].matchAll(/<rect [^>]*?width="([\d.]+)" height="20"/g)].map(a=>+a[1])
  assert.equal(bars.length,18)
  ;[12,6,6,2,6,1,15,8,10].forEach((n,i)=>assert(Math.abs(bars[2*i+1]/bars[2*i]-n/15)<1e-6))
  output[variant+'.svg']=svg
  output[variant+'.json']=JSON.stringify(blocks,null,2)+'\n'
}
const box={x:0,y:0,w:100,h:100}
const tile={key:'a',minWidth:80,ratio:1}
assert.throws(()=>arrange([{min:120,weight:1,items:[tile]}],box))
assert.throws(()=>arrange([{min:20,weight:1,items:[tile,{...tile,key:'b'}]}],box))
assert.throws(()=>validate([box,box],box))
assert.throws(()=>validate([{...box,x:1}],box))
assert.throws(()=>board(rows.slice(1),'A'))
const args=process.argv.slice(2)
if(args.length){
  assert(args.length===2&&args[0]==='--export'&&args[1].trim())
  mkdirSync(args[1])
  for(const [name,data] of Object.entries(output))writeFileSync(join(args[1],name),data,{flag:'wx'})
}else{
  for(const [name,data] of Object.entries(output)){
    const file=new URL('../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/08-设计实施/展板排版试验/'+name,import.meta.url)
    assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n')===data,true,name+' 试排与源表不一致')
  }
}
console.log('PASS: A/B boards, geometry, 72 cells and 33 feature IDs')
