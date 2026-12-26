import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {parseTable} from '../05-图形创意变体/transfer/logic.mjs'
import {axes} from './atlas-plan.mjs'
import {checkOrbit,orbit} from './orbit.mjs'
import {wheel} from './wheel.mjs'

const project=new URL('../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/',import.meta.url)
const read=path=>readFileSync(new URL(path,project),'utf8').replaceAll('\r\n','\n')
const rows=parseTable(read('03-数据集与统计派生/山海异形谱-形态采录.csv'))
const {svg,spec,layout,entries}=wheel(rows)
const {phase,pitch}=layout
checkOrbit(spec,layout)
assert.equal(wheel([...rows].reverse()).svg,svg,'行序改变不应改变画面')

// Inspect actual generated marks against independent filters of the source table.
function verify(s){
  assert(s.includes('width="900mm" height="1200mm" viewBox="0 0 1800 2400"'))
  assert(!/NaN|undefined|Infinity/.test(s))
  const ids=[],sectors=s.split('<g data-sector="').slice(1)
  assert.equal(sectors.length,12)
  assert.equal(s.split('data-mark="').length,34)
  assert.equal(s.split('data-track="').length,73)
  assert.deepEqual([...s.matchAll(/data-label="([^"]+)"/g)].map(m=>m[1]),entries.map(e=>e.id))
  let empty=0,double=0
  for(const [i,sector] of sectors.entries()){
    const entry=sector.split('"')[0]
    assert.equal(entry,layout.blocks[i].key)
    const cells=sector.split('<g data-track="').slice(1)
    assert.equal(cells.length,6)
    for(const [j,body] of cells.entries()){
      const [,track,list]=body.match(/^(\d+)" data-ids="([^"]*)"/)
      assert.equal(+track,j)
      const expected=rows.filter(a=>a.条目ID===entry&&a.展示列===axes[j]).map(a=>a.特征ID).sort()
      assert.equal(list,expected.join(' '))
      const marks=[...body.matchAll(/data-mark="([^"]+)"><circle cx="([-\d.]+)" cy="([-\d.]+)" r="12"/g)]
      assert.deepEqual(marks.map(m=>m[1]),expected)
      if(!marks.length){
        empty++
        assert(body.split('</g>')[0].includes('stroke="#8aa8a3"'))
      }
      if(marks.length===2)double++
      for(const [k,[,id,x,y]] of marks.entries()){
        const distance=Math.hypot(+x,+y)
        const angle=Math.atan2(+x,-y)*180/Math.PI
        assert(Math.abs(distance-spec.core-(j+.5)*pitch)<.02,'珠子偏离圈层')
        const delta=(angle-phase-30*i+540)%360-180
        assert(Math.abs(delta*Math.PI/180*distance-(k-(marks.length-1)/2)*33)<.02,'珠子偏离条目')
        ids.push(id)
      }
    }
  }
  assert.deepEqual([empty,double],[42,3])
  assert.deepEqual(ids.sort(),rows.map(a=>a.特征ID).sort())
  const summaries=s.split('<g data-summary="').slice(1)
  assert.deepEqual(summaries.map(a=>a.split('"')[0]).sort(),[...new Set(rows.map(a=>a.山系))].sort())
  for(const group of summaries){
    const name=group.split('"')[0]
    const counts=group.split('<g data-value="').slice(1)
    assert.equal(counts.length,6)
    for(const [j,part] of counts.entries()){
      const n=rows.filter(a=>a.山系===name&&a.展示列===axes[j]).length
      const chunk=part.split('</g>')[0]
      assert.equal(Number(chunk.split('"')[0]),n)
      assert(chunk.includes('>'+n+'</text>'))
      const lengths=[...chunk.matchAll(/<path d="M[\d.]+ [\d.]+h([\d.]+)"/g)].map(m=>+m[1])
      assert.deepEqual(lengths,n?[116,n*116/5]:[116])
    }
  }
}
verify(svg)
for(const altered of [
  svg.replace(/data-mark="[^"]+"/,'data-mark="wrong"'),
  svg.replace(/(data-mark="[^"]+"><circle cx=")[-\d.]+/,'$1'+'9999'),
  svg.replace('h116"','h111"'),
  svg.replace('data-value="4"','data-value="0"')
])assert.throws(()=>verify(altered))
assert.throws(()=>wheel(rows.map((a,i)=>i?a:{...a,来源ID:'S00'})))
assert.throws(()=>wheel(rows.map((a,i)=>i?a:{...a,展示词:'标签宽度超限'})))
assert.throws(()=>orbit({...spec,items:spec.items.concat(spec.items[0])}))
assert.throws(()=>orbit({...spec,minChord:200}))
assert.throws(()=>orbit({...spec,minPitch:80}))
const bad=structuredClone(layout)
bad.blocks[0].x+=10
assert.throws(()=>checkOrbit(spec,bad))
for(const n of [6,8,15,20]){
  const alt={...spec,tracks:3,minChord:60,items:Array.from({length:n},(_,i)=>({key:'slot'+i,w:86+i,h:66}))}
  checkOrbit(alt,orbit(alt))
}
const files={'wheel.svg':svg,'layout.json':JSON.stringify({spec,layout,entries},null,2)+'\n'}
const args=process.argv.slice(2)
if(args.length){
  assert(args.length===2&&args[0]==='--export'&&args[1].trim())
  mkdirSync(args[1])
  for(const [name,body] of Object.entries(files))writeFileSync(join(args[1],name),body,{flag:'wx'})
}else{
  for(const [name,body] of Object.entries(files))assert(read('08-设计实施/展板排版试验/六征环谱/'+name)===body,name+' 与采录或排版代码不一致')
}
console.log('PASS: orbit / 12 sectors, 6 tracks, 33 marks, 18 summary cells and rejection tests')
