import {render,select} from '../07-SVG生成系统/chart.mjs'
import assert from 'node:assert/strict'
const data={title:'测试',note:'A&B',unit:'件',rows:[['甲',0],['乙',2],['丙',5]]}
const svg=render(data)
assert(svg.includes('A&amp;B'))
assert.deepEqual([...svg.matchAll(/<rect x="252" y="\d+" width="([^"]+)"/g)].map(m=>+m[1]),[600,0,600,240,600,600])
assert.equal(render({...data,type:'matrix'}).match(/<circle/g).length,7)
assert(!render({...data,rows:[['零',0]]}).includes('NaN'))
for(const rows of [[],[['甲',null]],[['甲',-1]],[['甲',1],['甲',2]],[['甲',1.2]]])assert.throws(()=>render({...data,rows}))
assert.throws(()=>render({...data,type:'matrix',rows:[['甲',21]]}))
assert.equal(new Set(select(',').map(r=>r.split(',')[0])).size,54)
assert(select('桑基').some(r=>r.startsWith('sankey,')))
console.log('OK: catalog, scale, dots, escaping, zero and invalid data')
for(const rows of [[['甲',1,2]],[['甲',1],[' 甲 ',2]],[['甲 乙',1],['甲  乙',2]],[['Ａ',1],['A',2]]])
  assert.throws(()=>render({...data,rows}))
for(const [question,id] of Object.entries({'数量比较':'bar','柱状图':'bar','趋势':'line','分布':'scatter','形态特征':'heatmap','去向':'data-flow'}))
  assert(select(question)[0].startsWith(id+','))
assert(select('去向',['来源','去向'])[0].startsWith('data-flow,'))
assert(select('比较',['年份','人数'])[0].startsWith('line,'))
assert(select('比较',['来源','去向','数量'])[0].startsWith('sankey,'))
assert(!select('去向 无流量').some(r=>r.startsWith('sankey,')))
assert(render({...data,max:10}).includes('width="300"'))
assert.throws(()=>render({...data,max:4}))
assert(render({...data,type:'line'}).includes('90,390 480,295.6 870,154'))
assert(render({...data,type:'lollipop'}).includes('cx="492"'))
const heat={...data,type:'heatmap',columns:['尾','耳','足'],rows:[['甲',[null,0,1]]]}
assert(render(heat).includes('>—</text>')&&render(heat).includes('>0</text>'))
assert.throws(()=>render({...heat,columns:['尾','耳']}))
assert.throws(()=>render({...heat,columns:['尾','耳','耳']}))
assert.throws(()=>render({...heat,rows:[['甲',[0,1,-1]]]}))
console.log('OK: normalized labels, row arity, selection, scales, line, lollipop, heatmap')
for(const input of [heat,...['bar','lollipop','line','matrix'].map(type=>({...data,type}))])
  assert(render(input).trim().endsWith('</svg>'))

for(const [term,fields,first] of [
  ['来源',[],'data-flow'],['比较',['source','target','account'],'data-flow'],
  ['比较',['source_id','target_id','weight'],'sankey'],
  ['人物去向',['角色','去向','数量'],'bar'],['年度变化',['年份','数量'],'line']
])assert.equal(select(term,fields)[0].split(',')[0],first)
assert(!select('比较',['update','count']).some(row=>row.startsWith('line,')))
assert(!select('人物去向',['角色','去向','数量']).some(row=>row.startsWith('sankey,')))
for(const input of [{maxx:8},{theme:['paper']},{rows:[['\u200b',1]]},{rows:[['\ud800',1]]},
  {type:'line',rows:[['2020',1],['2021',2],['2024',3]]}])
  assert.throws(()=>render({...data,...input}))
console.log('OK: field names, incomplete flows, invisible text, malformed input, year intervals')
