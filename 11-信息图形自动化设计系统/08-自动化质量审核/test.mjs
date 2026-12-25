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
