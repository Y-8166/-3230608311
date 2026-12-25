import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {parseTable,analyze,propose,examples} from './logic.mjs'
import {draw} from './art.mjs'
import {sources} from './sources.mjs'
import {focusPlan,focusRefs} from './focus.mjs'
import {drawFocus} from './portrait.mjs'
import {page} from './page.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const data=sources()
function marks(svg){return svg.split('<g id="marks">')[1].split('</g><text x="60"')[0]}
function checkHitAreas(svg,count){
  assert(!svg.includes('fill="transparent"'),'透明命中区须兼容 SVG 1.1 导出')
  const hits=[...svg.matchAll(/<rect\b[^>]* fill-opacity="0"[^>]*\/>/g)].map(m=>m[0])
  assert.equal(hits.length,count)
  assert(hits.every(s=>s.includes('fill="#000000"')&&s.includes('pointer-events="visiblePainted"')&&!s.includes(' opacity=')))
}
for(const [i,item] of data.entries()){
  const config={...item,...propose(item.rows)}
  const plan=analyze(item.rows,config)
  const svg=draw(plan)
  checkHitAreas(svg,plan.groups.length)
  assert.equal(marks(svg),marks(draw(plan,false)))
  assert.equal(plan.total,[45,26,33][i])
  assert.equal(plan.records,[293,26,33][i])
  assert.equal(plan.max,[28,5,12][i])
  assert.equal(plan.groups.length,[10,10,6][i])
  assert.equal(plan.groups.flatMap(g=>g.ids).length,plan.total)
  assert.equal(examples(plan,data[0].rows).length,3)
  if(i===1)assert.deepEqual(plan.groups.map(g=>g.ids.length),[0,2,3,3,5,3,4,4,1,1])
  const groups=marks(svg).split('<g data-index="').slice(1)
  assert.equal(groups.length,plan.groups.length)
  groups.forEach((g,j)=>{
    const n=plan.groups[j].ids.length
    if(plan.mode==='bar'){
      const width=Number(/width="([.\d]+)" height="24"/.exec(g)[1])
      assert(Math.abs(width-524*n/plan.max)<.001)
    }else assert.equal(g.split('height="24"').length-1,n)
  })
}
const rows=parseTable('id,group,name\r\n1,A,"X, Y"\r\n2,B,"two\nlines"\r\n')
assert.equal(rows[1].name,'two\nlines')
assert.equal(rows[0].name,'X, Y')
assert.equal(parseTable('id\tgroup\n1\t"a""b"')[0].group,'a"b')
for(const bad of ['id,id\n1,2','id,group\n1,"a','id,group\n1'])assert.throws(()=>parseTable(bad))
const sample={...data[0],...propose(rows),name:'',domain:['A','B','C'],motif:'food'}
assert.deepEqual(analyze(rows,sample).groups.map(g=>g.ids.length),[1,1,0])
assert.equal(analyze([...rows,rows[1]],sample).total,2)
assert.throws(()=>analyze([...rows,{id:'1',group:'B'}],sample))
assert.throws(()=>analyze([...rows,{id:'3',group:''}],sample))
assert.throws(()=>analyze(rows,{...sample,domain:['A','A']}))
assert.throws(()=>analyze(data[0].rows,{...data[0],...propose(data[0].rows),mode:'unit'}))
assert(!draw(analyze(rows,{...sample,title:'<script>'})).includes('<script>'))

assert.throws(()=>parseTable('id,\u0001group\n1,A'))
const wide=n=>Array.from({length:n},(_,i)=>({id:String(i),group:i%2?'A':'B',kind:'K'+i}))
const cross={...sample,split:'kind'}
assert.equal(analyze(wide(5),cross).layout,'matrix')
assert.equal(analyze(wide(8),cross).cols.length,8)
for(const n of [1,9])assert.throws(()=>analyze(wide(n),cross))
const code=['logic.mjs','art.mjs','focus.mjs','portrait.mjs'].map(k=>read(k).replace(/^(?:import |export \{).*$/gm,'').replaceAll('export function ','function ')).join('\n')+'\n;'
const files={'index.html':page(data,code)}
for(const [i,item] of data.entries()){
  const cfg={...item,...propose(item.rows),split:item.cross}
  const p=analyze(item.rows,cfg)
  assert.equal(p.layout,['barcell','barcell','dots'][i])
  const svg=draw(p)
  checkHitAreas(svg,p.groups.length*(1+p.cols.length))
  files[['overview.svg','chapters.svg','features.svg'][i]]=svg
  assert.equal(marks(svg),marks(draw(p,false)))
  assert.equal(p.cells.flat().reduce((n,a)=>n+a.records,0),item.rows.length)
  assert.equal(p.cells.flat().flatMap(c=>c.ids).length,p.total)
  assert.equal(new Set(p.cells.flat().flatMap(c=>c.ids)).size,p.total)
  if(i===0)assert.deepEqual(p.cols.map(c=>c.count),[13,32])
  if(i===1){
    assert.deepEqual(p.cols.map(c=>c.count),[13,13])
    assert.deepEqual(p.cells[6].map(c=>c.ids.length),[0,4])
  }
  if(i===2)assert.deepEqual(p.cols.map(c=>c.count),[15,8,10])
  assert.equal(draw(p,false).includes('id="illustration"'),false)
  p.groups.forEach((g,j)=>assert.deepEqual(p.cells[j].flatMap(c=>c.ids).sort(),[...g.ids].sort()))
  p.cols.forEach((c,j)=>assert.equal(c.count,p.cells.reduce((a,row)=>a+row[j].ids.length,0)))
  const refs=examples(p,data[0].rows)
  assert.equal(refs.length,3)
  assert.equal(refs[0].layout,p.layout)
  for(const ref of refs){
    if(!ref.eligible){
      assert.throws(()=>analyze(item.rows,{...cfg,layout:ref.layout}))
      continue
    }
    const chosen=analyze(item.rows,{...cfg,layout:ref.layout})
    assert.deepEqual(chosen.cells,p.cells)
    const out=draw(chosen)
    checkHitAreas(out,chosen.groups.length*(1+chosen.cols.length))
    const cells=[...out.matchAll(/<g data-index="(\d+)" data-col="(\d+)">(.*?)<\/g>/g)]
    assert.equal(cells.length,p.cells.flat().length)
    for(const [,row,col,body] of cells){
      const n=p.cells[+row][+col].ids.length
      assert(body.endsWith('>'+n+'</text>'))
      if(ref.layout==='dots')assert.equal(body.split('<ellipse ').length-1,n)
      if(ref.layout==='barcell'){
        const len=Number(/width="([.\d]+)" height="20"/.exec(body)[1])
        assert(Math.abs(len-(p.cols.length<=3?165:125)*n/p.peak)<.001)
      }
    }
  }
  const conflict=structuredClone(item.rows)
  conflict.push({...conflict[0],[item.cross]:'冲突'})
  assert.throws(()=>analyze(conflict,cfg))
  assert.throws(()=>analyze(item.rows,{...cfg,split:cfg.group}))
  assert.throws(()=>analyze([{...item.rows[0],[item.cross]:''},...item.rows.slice(1)],cfg))
}
console.log('PASS: cross-tab splits, method transfer, source rows and incompatible assignments')
const traits=data[2].rows
const subjects=new Set(traits.map(a=>a.条目ID))
assert.equal(subjects.size,12)
assert.equal(focusRefs(data[0].rows,data[2].basis).length,2)
assert.throws(()=>focusRefs(data[0].rows,[]))
const coverage=new Set()
for(const id of subjects){
  const p=focusPlan(traits,id),plate=drawFocus(p)
  const hitCount=p.groups.length*(1+p.cols.length)
  checkHitAreas(plate,hitCount+(id==='S01-05'?2*p.groups.length:0))
  checkHitAreas(drawFocus(p,false),hitCount)
  const matrix=svg=>svg.split('<g id="marks" transform="')[1].split('">').slice(1).join('">').split('</g><text x="54"')[0]
  assert.equal(matrix(plate),matrix(drawFocus(p,false)))
  assert.equal(plate.includes('id="illustration"'),id==='S01-05')
  assert.equal(p.groups.length,traits.filter(a=>a.条目ID===id).length)
  assert.equal(p.entries.length,new Set(p.entries.map(a=>a.id)).size)
  assert.equal(p.cells.flat().reduce((a,c)=>a+c.ids.length,0),p.total)
  assert.equal(p.cols.reduce((a,c)=>a+c.count,0),p.total)
  for(const [i,g] of p.groups.entries()){
    coverage.add(g.source)
    assert(g.ids.includes(g.source))
    for(const key of g.ids){
      const e=p.entries.find(a=>a.id===key)
      assert.equal(traits[e.lines[0]-1].特征ID,key)
      const back=focusPlan(traits,e.subject).groups.find(a=>a.source===key)
      assert.deepEqual(back.ids,g.ids)
    }
    for(const [j,c] of p.cells[i].entries()){
      const expected=traits.filter(a=>a.山系===p.cols[j].label&&g.ids.includes(a.特征ID))
      assert.deepEqual(c.ids,expected.map(a=>a.特征ID))
      const mark=plate.split('data-index="'+i+'" data-col="'+j+'">')[1].split('</g>')[0]
      assert(mark.endsWith('>'+(expected.map(a=>a.展示名).join('、')||'—')+'</text>'))
    }
  }
}
assert.equal(coverage.size,33)
const deer=focusPlan(traits,'S01-05')
assert.deepEqual(deer.groups.map(a=>a.ids.length),[1,2,1,1])
assert.deepEqual(deer.groups[1].ids,['S01-05-F02','S01-10-F02'])
assert.equal(focusPlan(traits,'S01-10').groups[2].ids.length,3)
assert.equal(focusPlan(traits,'S01-07').groups[0].ids.length,1)
assert.deepEqual(focusPlan(traits,'S01-02').groups.map(g=>g.records),[2,2,2,1])
assert.equal(focusPlan(traits,'S01-04').groups[1].label,'无口')
assert.deepEqual([...drawFocus(deer).matchAll(/data-source="([^"]+)"/g)].map(m=>m[1]),deer.groups.map(g=>g.source))
for(const patch of [{词项:'黑'},{证据状态:'待核'},{原文定位词:'黑首'},{展示词:'黑首'},{部位:'足'},{来源ID:'S02'}]){
  assert.throws(()=>focusPlan(traits.map(a=>a.特征ID==='S01-05-F02'?{...a,...patch}:a),'S01-05'))
}
assert.throws(()=>focusPlan(traits.filter(a=>a.特征ID!=='S01-05-F02'),'S01-05'))
assert.throws(()=>focusPlan([...traits,traits[0]],'S01-05'))
assert.throws(()=>focusPlan([...traits,{...traits[0],特征ID:traits[0].条目ID+'-repeat'}],'S01-05'))
console.log('PASS: 12 focus entries, 33 feature IDs, reciprocal links, evidence and SVG cells')
files['lushu.svg']=drawFocus(focusPlan(data[2].rows,'S01-05'))
files['quru.svg']=drawFocus(focusPlan(data[2].rows,'S01-10'))
const args=process.argv.slice(2)
if(args.length){
  assert(args.length===2&&args[0]==='--export'&&args[1].trim())
  const dir=resolve(args[1])
  mkdirSync(dir)
  for(const [k,s] of Object.entries(files))writeFileSync(join(dir,k),s,{flag:'wx'})
}else{
  for(const [name,s] of Object.entries(files))assert.equal(read(name)===s,true,name+' 与源表或代码不一致')
}
console.log('PASS: 45 cases, 293 module records, 26 events, 33 features, CSV and geometry')
