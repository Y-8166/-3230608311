import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {build,compare,checkFolder} from './study.mjs'
import {verifyChoice} from './candidates.mjs'
import {tower} from '../../99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/08-设计实施/主题图形变体验证/source.mjs'
import {traits,totals} from '../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/主题图形变体验证/source.mjs'

const entries=traits(),chapters=tower()
const features=totals().map((row,i)=>({...row,keys:entries.flatMap(e=>e.cells[i]??[]).map(r=>r.key)}))
const events=Array.from({length:10},(_,i)=>{
  const keys=chapters.slice(i*10,i*10+10).flatMap(c=>c.events)
  return {id:'bin-'+(i+1),name:(i*10+1)+'–'+(i*10+10)+'回',value:keys.length,keys}
})
const paths=['../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/主题图形变体验证/04-特征计数比选/','../../99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/08-设计实施/主题图形变体验证/04-事件计数比选/']
for(const [i,rows] of [features,events].entries()){
  const dir=new URL(paths[i],import.meta.url)
  const load=k=>JSON.parse(readFileSync(new URL(k+'.json',dir),'utf8').replace(/^\uFEFF/,''))
  assert.deepEqual(load('data'),rows)
  const s=load('spec'), files=build(rows,s)
  const plan=JSON.parse(files['plan.json'])
  assert.equal(plan.order[0],i?'C':'A')
  assert.equal(plan.shape,i?'scroll':'feather')
  assert.equal(files['C.svg'].split('data-key=').length-1,i?26:33)
  checkFolder(fileURLToPath(dir))
  const bad=(f)=>{const a=structuredClone(rows);f(a);assert.throws(()=>build(a,s))}
  bad(a=>a[1].keys.pop())
  bad(a=>a[1].keys[1]=a[1].keys[0])
  bad(a=>a[1].value=null)
  assert.throws(()=>build(rows,{...s,relation:'关系网络'}))
  const skip=(a,spec)=>assert(!Object.hasOwn(build(a,spec),'C.svg'))
  skip(rows.map(({keys,...r})=>r),s)
  skip(rows,{...s,entity:'未定义对象'})
  skip(rows,{...s,max:24,tick:2})
  skip(rows.map(r=>({...r,value:0,keys:[]})),s)
  assert.throws(()=>verifyChoice(files['C.svg'].replace('data-key="','data-key="X'),rows,s,plan.shape))
  assert.throws(()=>verifyChoice(files['C.svg'].replace('translate(','translate(9'),rows,s,plan.shape))
  assert.throws(()=>verifyChoice(files['B.svg'].replace('<circle cx="','<circle cx="9'),rows,s,'dots'))

  // Synthetic results live only in this test. Never fill the projects' reader records.
  const review=JSON.parse(files['review.json'])
  const result=()=>compare(files,review)
  assert.equal(result().results.A.total,null)
  assert.deepEqual(result().highest,[])
  assert.throws(()=>compare(files,{...review,revision:'old'}))
  review.answer='测试答案'
  for(const item of Object.values(review.options)){
    for(const k of Object.keys(item.checks))item.checks[k]=true
    for(const k of Object.keys(item.scores))item.scores[k]=4
    item.observations.push({answer:'测试答案',correct:true,seconds:10})
    item.reason='测试用例'
  }
  const {A,B,C}=review.options
  assert.deepEqual(result().highest,['A','B','C'])
  A.scores.准确性=5
  assert.equal(result().results.A.total,85)
  assert.deepEqual(result().highest,['A'])
  A.checks.证据边界=false
  assert.equal(result().results.A.total,null)
  assert.deepEqual(result().highest,['B','C'])
  B.scores.契合度=null
  assert.deepEqual(result().highest,[])
  B.scores.契合度=6
  assert.throws(result)
  B.scores.契合度=4
  C.observations.push({answer:'另一答复',correct:false,error:'误读',seconds:15})
  assert.deepEqual(result().highest,[])
  C.observations.shift()
  assert.deepEqual(result().highest,[])
}
console.log('PASS: A/B/C from 33 feature keys and 26 event IDs, geometry, exclusions and evidence gates')
