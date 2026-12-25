import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {render} from '../../../../11-信息图形自动化设计系统/07-SVG生成系统/chart.mjs'
function table(path,header){
  const [first,...lines]=readFileSync(new URL('../../'+path+'.csv',import.meta.url),'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/)
  assert.equal(first,header)
  return lines.map(line=>{
    assert(!line.includes('"'),'本例仅接收无引号的简单 CSV')
    const cells=line.split(',')
    assert.equal(cells.length,header.split(',').length)
    return cells
  })
}
const base='04-基础数据集构建/20角-'
const events=table(base+'事件明细表','事件ID,证据回次,事件摘要,字段项ID,版本,状态')
const links=table(base+'角色事件关联表','事件ID,角色ID,参与方式,字段项ID')
const bins=table('02-数据集与逻辑定稿/派生统计表','起始回,终止回,选录件数')
const roster=table('02-数据集与逻辑定稿/基础数据集','样本序号,角色ID,名称_源表,样本范围')
const roles=new Set(roster.map(r=>r[1]))
assert.equal(roster.length,20)
assert.equal(roles.size,20)
for(const role of roles)assert(/^XY-\d+$/.test(role),'无效角色编号')
const ids=new Set(),chapters=new Set(),counts=Array(10).fill(0)
for(const [id,num] of events){
  assert(/^EV\d+$/.test(id)&&!ids.has(id)&&/^(?:[1-9]\d?|100)$/.test(num))
  ids.add(id);chapters.add(+num);counts[Math.floor((+num-1)/10)]++
}
for(const [id,role,action,field] of links){
  assert(ids.has(id)&&roles.has(role),'事件或角色未登记 '+id+' '+role)
  assert(action.trim()&&field.startsWith(role+'-'),'角色与字段项不匹配 '+id+' '+role+' '+field)
}
for(const [id,,summary,field,source,status] of events){
  assert(summary.trim()&&source.trim()&&status.trim(),'缺少事件证据 '+id)
  assert(links.some(([event,,,key])=>event===id&&key===field),'事件字段没有对应关联 '+id)
}
assert.equal(new Set(links.map(r=>r[0])).size,ids.size)
assert.equal(new Set(links.map(r=>JSON.stringify(r.slice(0,2)))).size,links.length)
assert.deepEqual([chapters.size,ids.size,links.length,bins.length],[22,26,27,10])
const rows=counts.map((n,i)=>{
  const a=i*10+1,b=a+9
  assert.deepEqual(bins[i],[String(a),String(b),String(n)])
  return [a+'–'+b+' 回',n]
})
const svg=render({title:'百回浮屠 · 每十回选录事件数',unit:'件',rows,
  note:'样本覆盖 22 回，共 26 件事。27 条人物关联另计。原文待复核。'},new URL('../../DESIGN.md',import.meta.url))
const file=new URL('十回选例.svg',import.meta.url)
if(process.argv.includes('--init'))writeFileSync(file,svg,{flag:'wx'})
assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),svg)
console.log('OK: 22 chapters / 26 events / 27 links',counts.join(','))
