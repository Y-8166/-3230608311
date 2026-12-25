import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {parseTable,analyze,propose,examples} from './logic.mjs'
import {draw} from './art.mjs'
import {sources} from './sources.mjs'
import {page} from './page.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const data=sources()
function marks(svg){return svg.split('<g id="marks">')[1].split('</g><text x="60"')[0]}
for(const [i,item] of data.entries()){
  const config={...item,...propose(item.rows)}
  const plan=analyze(item.rows,config)
  const svg=draw(plan)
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

const code=['logic.mjs','art.mjs'].map(k=>read(k).replaceAll('export function ','function ')).join('\n')+'\n;'
const initial=analyze(data[0].rows,{...data[0],...propose(data[0].rows)})
const files={'index.html':page(data,code),'overview.svg':draw(initial)}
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
