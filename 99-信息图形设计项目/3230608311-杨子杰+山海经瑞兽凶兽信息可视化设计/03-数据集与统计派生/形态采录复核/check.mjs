import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {render} from '../../../../11-信息图形自动化设计系统/07-SVG生成系统/chart.mjs'

const source=new URL('../山海异形谱-形态采录.csv',import.meta.url)
const [header,...lines]=readFileSync(source,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/)
assert(header==='特征ID,条目ID,展示名,山系,山水定位,展示列,部位,属性,词项,数值,单位,原文定位词,展示词,证据状态,来源ID,来源URL')
const columns=['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表']
const entries=new Map(),ids=new Set()
for(const line of lines){
  const cells=line.split(',')
  assert(cells.length===16&&!line.includes('"'),'源表格式变化，请复核')
  const [feature,id,name,,,col]=cells
  assert(id&&name&&feature.startsWith(id+'-')&&!ids.has(feature))
  ids.add(feature)
  assert([11,12,13,14,15].every(i=>cells[i].trim()),'缺少原文定位或证据 '+feature)
  const j=columns.indexOf(col)
  assert(j>=0,'未登记展示列 '+col)
  if(!entries.has(id))entries.set(id,[name,columns.map(()=>null)])
  const [label,counts]=entries.get(id)
  assert.equal(label,name)
  counts[j]=(counts[j]??0)+1
}
const rows=[...entries.values()]
assert.deepEqual([rows.length,ids.size],[12,33])
assert.equal(rows.flatMap(r=>r[1]).reduce((a,b)=>a+(b??0),0),33)
const svg=render({type:'heatmap',columns,rows,unit:'条',title:'山海异形谱 · 形态采录分布',
  note:'12 个条目，33 条特征记录。格内数字为采录条数，不代表器官数量。'},new URL('../../DESIGN.md',import.meta.url))
const file=new URL('形态采录.svg',import.meta.url)
if(process.argv.includes('--init'))writeFileSync(file,svg,{flag:'wx'})
assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),svg)
console.log('OK: 12 entries, 33 records, 72 cells')
