import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {sources} from '../05-图形创意变体/transfer/sources.mjs'
import {controlledBoard} from './controlled-board.mjs'
import {artisticBoard,getBoardBlock,modes} from './art-matrix-board.mjs'
import {validate} from './layout.mjs'

const rows=sources()[2].rows
const entries=[...new Set(rows.map(r=>r.条目ID))]
const axes=['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表']
const expected=new Map(entries.flatMap(e=>axes.map(a=>[
  e+'|'+a,rows.filter(r=>r.条目ID===e&&r.展示列===a).map(r=>r.特征ID).sort()
])))
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function attr(tag,key){return tag.match(new RegExp('(?:^|\\s)'+key+'="([^"]*)"'))?.[1]}
// Parse nested groups, preserving each cell's own content. This is only a generated SVG snapshot test.
function cellGroups(fragment){
  const stack=[],out=[]
  for(const m of fragment.matchAll(/<g\b[^>]*>|<\/g>/g)){
    const tag=m[0]
    if(tag.startsWith('</')){
      const x=stack.pop()
      assert(x,'SVG group closure mismatch')
      if(x.ids!==undefined)out.push({...x,body:fragment.slice(x.start,m.index)})
    }else if(!tag.endsWith('/>')){
      stack.push({entry:attr(tag,'data-entry'),axis:attr(tag,'data-axis'),ids:attr(tag,'data-features'),start:m.index+tag.length})
    }
  }
  assert.equal(stack.length,0)
  return out
}
function checkCells(svg){
  const fragment=getBoardBlock(svg,'matrix')
  assert(fragment)
  const cells=cellGroups(fragment)
  assert.equal(cells.length,72,'必须有72个实际实体×类别单元格')
  const seen=new Set(),all=[]
  for(const c of cells){
    const key=c.entry+'|'+c.axis
    assert(expected.has(key)&&!seen.has(key),'单元格身份缺失/重复 '+key)
    seen.add(key)
    const ids=c.ids.split(/\s+/).filter(Boolean).sort()
    assert.deepEqual(ids,expected.get(key),'单元格数据关系不同 '+key)
    all.push(...ids)
    if(!ids.length)assert(c.body.includes('—')||c.body.includes('未采录'),'未知信息不得隐去或填0 '+key)
    for(const id of ids){
      const raw=rows.find(r=>r.特征ID===id)
      assert(c.body.includes(escape(raw.展示词)),'单元格缺少明记原词 '+id)
    }
  }
  assert.equal(seen.size,72)
  assert.deepEqual(all.sort(),rows.map(r=>r.特征ID).sort())
  assert.equal(cells.filter(c=>c.ids.trim()).length,30)
  assert.equal(cells.filter(c=>c.ids.trim().split(/\s+/).filter(Boolean).length===2).length,3)
}
function checkExactMatches(svg){
  const fragment=getBoardBlock(svg,'matrix')
  const keys=['展示列','部位','属性','词项','数值','单位']
  const signatures=new Map()
  for(const r of rows){
    const k=JSON.stringify(keys.map(x=>r[x]))
    if(!signatures.has(k))signatures.set(k,[])
    signatures.get(k).push(r.特征ID)
  }
  const matched=[...fragment.matchAll(/<path\b[^>]*data-from-feature="[^"]+"[^>]*\/>/g)].map(m=>m[0])
  assert.equal(matched.length,6,'本次样本5组同征的串接应有6段')
  const edges=new Map()
  for(const p of matched){
    const a=rows.find(r=>r.特征ID===attr(p,'data-from-feature'))
    const b=rows.find(r=>r.特征ID===attr(p,'data-to-feature'))
    assert(a&&b&&a!==b,'关系边必须连接两条不同实际记录')
    const k=JSON.stringify(keys.map(x=>a[x]))
    assert.equal(k,JSON.stringify(keys.map(x=>b[x])),'不允许连接六键不同的特征')
    if(!edges.has(k))edges.set(k,[])
    edges.get(k).push([a.特征ID,b.特征ID])
  }
  assert.equal(edges.size,5)
  for(const [k,ids] of signatures){
    if(ids.length===1)continue
    const es=edges.get(k)
    assert.equal(es.length,ids.length-1)
    assert.deepEqual([...new Set(es.flat())].sort(),[...ids].sort())
  }
}
const base=controlledBoard(rows,'A-prime').svg,results={}
for(const {file,type} of modes){
  const {svg,blocks}=artisticBoard(rows,type)
  assert(svg.includes('width="900mm" height="1200mm" viewBox="0 0 1800 2400"'))
  assert(!svg.includes('fill="transparent"'),'不得复现导出黑块')
  validate(blocks,{x:84,y:268,w:1632,h:1940})
  checkCells(svg)
  if(type==='thread')checkExactMatches(svg)
  for(const key of ['counts','links'])assert.equal(getBoardBlock(svg,key),getBoardBlock(base,key),'基础统计区或同征例改变 '+key)
  if(type==='data'){
    assert(!getBoardBlock(svg,'hero'))
    assert.equal(blocks.length,3)
    assert.equal(blocks[0].h,1448)
  }else{
    assert.equal(blocks.length,4)
    assert.equal(getBoardBlock(svg,'hero'),getBoardBlock(base,'hero'))
  }
  results[file]=svg
}
assert.throws(()=>artisticBoard(rows,'unknown'))
assert.throws(()=>artisticBoard(rows.slice(1),'weave'))

const args=process.argv.slice(2)
if(args.length){
  assert(args.length===2&&args[0]==='--export'&&args[1].trim())
  mkdirSync(args[1])
  for(const [name,data] of Object.entries(results))writeFileSync(join(args[1],name),data,{flag:'wx'})
}else{
  for(const [name,data] of Object.entries(results)){
    const target=new URL('../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/08-设计实施/展板排版试验/矩阵艺术变体试排/'+name,import.meta.url)
    assert.equal(readFileSync(target,'utf8').replaceAll('\r\n','\n'),data,name+' 试排与可执行源不一致')
  }
}
console.log('PASS: artistic matrix board variants / 4 boards / each 72 cells and 33 feature records / preserved A-prime structure / data-only hero')
