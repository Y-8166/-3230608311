import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {parseTable} from '../05-图形创意变体/transfer/logic.mjs'
import {sequence,axes} from './atlas-plan.mjs'
import {render} from './atlas-board.mjs'

const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8').replaceAll('\r\n','\n')
const rows=parseTable(read('99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/山海异形谱-形态采录.csv'))
const {svg,plan}=render(rows)
assert.equal(plan.search.trials,103680)
assert.equal(plan.search.cross,0)
assert.equal(plan.entries.length,12)
assert(svg.includes('width="900mm" height="1200mm" viewBox="0 0 1800 2400"'))
assert(!svg.includes('NaN')&&!svg.includes('undefined'))
assert.deepEqual(plan.entries.map(e=>e.id).sort(),[...new Set(rows.map(a=>a.条目ID))].sort())
const ids=[]
let empty=0,double=0
for(const entry of plan.entries){
  const group=svg.split('data-entry="'+entry.id+'">')[1].split('<g data-entry=')[0]
  const cells=[...group.replace(/<g transform="translate\([^"]+\)"><path [^>]+\/><\/g>/g,'').matchAll(/<g data-axis="([^"]+)" data-features="([^"]*)">(.*?)<\/g>/g)]
  assert.equal(cells.length,6)
  for(const [i,[,axis,keys,body]] of cells.entries()){
    assert.equal(axis,axes[i])
    const expected=rows.filter(r=>r.条目ID===entry.id&&r.展示列===axis)
    assert.equal(keys,expected.map(r=>r.特征ID).join(' '))
    assert.deepEqual([...body.matchAll(/<text [^>]+>([^<]+)<\/text>/g)].map(m=>m[1]),expected.map(r=>r.展示词))
    if(!keys){empty++;assert(body.includes('h20'))}
    else ids.push(...keys.split(' '))
    if(expected.length===2)double++
  }
}
assert.deepEqual([empty,double],[42,3])
assert.deepEqual(ids.sort(),rows.map(a=>a.特征ID).sort())
assert.deepEqual(axes.map(k=>rows.filter(r=>r.展示列===k).length),[12,6,6,2,6,1])
const keys=['展示列','部位','属性','词项','数值','单位']
const buckets=new Map()
for(const a of rows){
  const key=JSON.stringify(keys.map(k=>a[k]))
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key).push(a.特征ID)
}
assert.deepEqual(plan.links.map(a=>a.ids.join('/')).sort(),[...buckets.values()].filter(g=>g.length>1).map(g=>g.join('/')).sort())
assert.equal(plan.links.reduce((s,e)=>s+e.ids.length,0),11)
for(const edge of plan.links){
  const part=svg.split('data-link="'+edge.label+'">')[1].split('<g data-link=')[0]
  const targets=[...part.matchAll(/data-target="([^"]+)"><path d="M([\d.]+) 1392/g)]
  assert.deepEqual(targets.map(m=>m[1]).sort(),edge.subjects.slice().sort())
  for(const [,name,x] of targets)assert(Math.abs(Number(x)-(232+129*plan.search.order.indexOf(name)))<45)
}
for(const g of plan.ranges){
  const n=rows.filter(r=>r.山系===g.label).length
  assert.equal(g.columns.at(-1)-g.columns[0]+1,g.columns.length)
  assert.equal(g.counts.reduce((a,b)=>a+b,0),n)
  assert(svg.includes(g.label+'  ·  '+n+' 条'))
  assert.equal(svg.split('data-range="'+g.label+'">')[1].split('<g data-range=')[0].split('M-19 17L-5-4').length-1,n)
}
assert.throws(()=>sequence([['a','a']],[],'a'))
assert.throws(()=>sequence([['a','b']],[['a','x']],'a'))
assert.throws(()=>sequence([Array.from({length:10},(_,i)=>i)],[],0))
assert.throws(()=>render(rows.slice(1)))
assert.throws(()=>render(rows.map(a=>a.条目ID==='S01-04'?{...a,展示名:'替换'}:a)))
assert.throws(()=>render(rows.map(a=>a.特征ID==='S01-05-F02'?{...a,词项:'黑'}:a)))
const args=process.argv.slice(2)
const files={'atlas.svg':svg,'atlas.json':JSON.stringify(plan,null,2)+'\n'}
if(args.length){
  assert(args.length===2&&args[0]==='--export'&&args[1].trim())
  mkdirSync(args[1])
  for(const [name,value] of Object.entries(files))writeFileSync(join(args[1],name),value,{flag:'wx'})
}else{
  for(const [name,value] of Object.entries(files))assert.equal(read('99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/08-设计实施/展板排版试验/同征篇/'+name)===value,true,name+' 与采录或排版代码不一致')
}
console.log('PASS: atlas / 12 entries, 72 cells, 33 records, 5 shared traits, 11 endpoints')
