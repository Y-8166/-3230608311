import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8')
  .replace(/^\uFEFF/,'').replaceAll('\r\n','\n').trim()
const table=(p,n,quoted=false)=>read(p).split('\n').slice(1).map(row=>{
  if(quoted)assert(/^"[^"]*"(,"[^"]*")*$/.test(row),'请复核引号格式')
  const a=quoted?row.slice(1,-1).split('","'):row.split(',')
  assert.equal(a.length,n,p+' 列数变化')
  return a
})
export const paths=[
  ['05-叙事框架搭建/02-二十角阅读索引.csv','05-叙事框架搭建/03-去向分组与名单.csv','06-视觉编码/图表变体草图/README.md'],
  ['04-设计规范与分项数字资产/数据轨资产/图形强化版/Chart-03.svg'],
  ['04-基础数据集构建/20角-事件明细表.csv','02-数据集与逻辑定稿/派生统计表.csv']
]
export function stars(){
  const [index,groups,chart]=paths[0]
  const people=table(index,11,true)
  const bins=table(groups,5,true)
  const order=[...read(chart).split('归位占选样')[0].matchAll(/(\d{2}) ([\u3400-\u9fff]+)/g)]
  assert.deepEqual([people.length,bins.length,order.length],[20,6,20])
  assert.equal(new Set(people.map(r=>r[0])).size,20)
  const units=order.map(([,no,name],i)=>{
    assert.equal(+no,i+1)
    const person=people.find(r=>r[1]===name)
    assert(person,'星盘姓名与索引不符 '+name)
    const group=person[6]
    assert(bins.some(([g,,,list])=>g===group&&list.split('、').includes(name)))
    return {id:person[0],no,name,group}
  })
  assert.equal(new Set(units.map(r=>r.id)).size,20)
  for(const [g,count,all,list] of bins){
    assert.equal(+all,20)
    const members=units.filter(u=>u.group===g)
    assert.equal(members.length,+count)
    assert.deepEqual(members.map(u=>u.name).sort(),list.split('、').sort())
  }
  return units
}
export function fan(){
  // Extract only the first study's ordered text. Never execute or embed the source SVG.
  const t=[...read(paths[1][0]).matchAll(/<text\b[^>]*>([^<]+)<\/text>/g)].map(m=>m[1].trim())
  assert(t[1]?.includes('真芭蕉扇')&&t[3]?.includes('假扇')&&t[20]==='03','原图版本变化，需复核')
  const steps=[{no:'00',name:t[4],chapter:null,action:'起点'}]
  for(let i=5;i<20;i+=3){
    const m=/^(\d\d)\s*\/\s*(\d+)\s*回$/.exec(t[i])
    assert(m&&+m[1]===steps.length)
    steps.push({no:m[1],name:t[i+2],chapter:+m[2],action:t[i+1]})
  }
  assert.deepEqual(steps.map(x=>x.chapter),[null,60,61,61,61,61])
  assert.deepEqual(steps.map(x=>x.name),['铁扇公主','孙悟空','牛魔王','铁扇公主','孙悟空','铁扇公主'])
  return steps
}
export function tower(){
  const events=table(paths[2][0],6)
  assert.equal(events.length,26)
  assert.equal(new Set(events.map(r=>r[0])).size,26)
  const cells=Array.from({length:100},(_,i)=>({chapter:i+1,events:[]}))
  for(const [id,n] of events){
    assert(/^(?:[1-9]\d?|100)$/.test(n)&&/^EV\d+$/.test(id))
    cells[n-1].events.push(id)
  }
  const bins=table(paths[2][1],3)
  assert.equal(bins.length,10)
  bins.forEach(([a,b,n],i)=>{
    assert(+a===i*10+1&&+b===i*10+10)
    assert.equal(cells.slice(+a-1,+b).flatMap(c=>c.events).length,+n)
  })
  assert.equal(cells.filter(c=>c.events.length>0).length,22)
  assert.deepEqual(bins.map(b=>Number(b[2])),[0,2,3,3,5,3,4,4,1,1])
  assert.deepEqual(cells.filter(c=>c.events.length===2).map(c=>c.chapter),[27,61,73,77])
  return cells
}
