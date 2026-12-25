import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {sources} from '../05-图形创意变体/transfer/sources.mjs'
import {board} from './board.mjs'
import {controlledBoard} from './controlled-board.mjs'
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
const trials={}
const modulePattern=/<g id="(hero|matrix|counts|links)" data-trial-module="1" transform="translate\(([^)]*)\)">([\s\S]*?)<\/g><!-- \/trial-module -->/g
for(const variant of ['A-prime','B-prime']){
  const {svg,blocks}=controlledBoard(rows,variant)
  assert(svg.includes('width="900mm" height="1200mm" viewBox="0 0 1800 2400"'))
  assert(!svg.includes('fill="transparent"'))
  assert.equal([...svg.matchAll(/<rect\b[^>]* fill-opacity="0"[^>]*\/>/g)].length,8)
  assert(svg.includes('— 未采录，不等于没有；“无口”为原文明记。')&&svg.includes('>䍺<'))
  assert(svg.includes('两组统计同一批 33 条特征记录，不可相加。'))
  assert(svg.includes('尾部 6 条指 6 条特征记录，并非尾巴数量。两组共用 0–15 条量尺。'))
  const cells=[...svg.matchAll(/data-features="([^"]*)">([^]*?)<\/g>/g)]
  assert.equal(cells.length,72)
  assert.deepEqual(cells.flatMap(m=>m[1].split(' ').filter(Boolean)).sort(),rows.map(r=>r.特征ID).sort())
  for(const [,group,body] of cells){
    const names=group.split(' ').filter(Boolean).map(id=>rows.find(r=>r.特征ID===id).展示词)
    assert(body.includes('>'+(names.length?names.join('、'):'—')+'<'))
  }
  assert(cells.some(([,ids,body])=>ids==='S01-04-F02'&&body.includes('>无口<')))
  const modules=Object.fromEntries([...svg.matchAll(modulePattern)].map(([,key,xy,body])=>[key,{xy,body}]))
  assert.deepEqual(Object.keys(modules),variant==='A-prime'?['hero','matrix','counts','links']:['matrix','hero','counts','links'])
  for(const {key,x,y} of blocks)assert.equal(modules[key].xy,x+' '+y)
  const bars=[...modules.counts.body.matchAll(/<rect [^>]*?width="([\d.]+)" height="20"/g)].map(a=>+a[1])
  assert.equal(bars.length,18)
  ;[12,6,6,2,6,1,15,8,10].forEach((n,i)=>{
    assert.equal(bars[2*i],bars[0],'两组条形须共用同一几何量尺')
    assert(Math.abs(bars[2*i+1]/bars[2*i]-n/15)<1e-6)
  })
  assert.deepEqual(blocks.map(({x,y,w,h})=>[x,y,w,h]),[[84,268,1632,700],[84,1016,1632,700],[84,1764,1072,444],[1204,1764,512,444]])
  trials[variant]={blocks,modules,rest:svg.replace(modulePattern,'')}
  output[variant+'.svg']=svg
  output[variant+'.json']=JSON.stringify(blocks,null,2)+'\n'
}
const a=trials['A-prime'],b=trials['B-prime']
assert.equal(a.rest,b.rest,'公用标题、图例与页脚不应泄露比选顺序或引入变量')
for(const key of Object.keys(a.modules))assert.equal(a.modules[key].body,b.modules[key].body,key+' 模块仅允许整体移动')
for(const key of ['counts','links'])assert.equal(a.modules[key].xy,b.modules[key].xy)
assert.equal(a.modules.hero.xy,b.modules.matrix.xy)
assert.equal(a.modules.matrix.xy,b.modules.hero.xy)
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
console.log('PASS: A-prime/B-prime, identical module bodies and geometry, controlled entrance order, 72 text cells and 33 feature IDs')
