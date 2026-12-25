import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {destinations,readEvidence,infer,tasks,suggest} from './evidence.mjs'
import {graphic} from './view.mjs'
import {html} from './interactive.mjs'

const args=process.argv.slice(2)
assert(!args.length||args.length===2&&args[0]==='--export'&&args[1].trim(),'check.mjs [--export 新目录]')
const work=[]
for(const [i,rows] of readEvidence().entries()){
  const plan=infer(rows,tasks[i])
  const svg=graphic(rows,plan)
  const page=html(rows,plan)
  assert(!/\b(NaN|undefined)\b|<script|<image/.test(svg))
  for(const output of [svg,page]){
    assert(!output.includes('fill="transparent"'),'透明命中区须兼容 SVG 1.1 导出')
    const hits=[...output.matchAll(/<rect\b[^>]* fill-opacity="0"[^>]*\/>/g)].map(m=>m[0])
    assert.equal(hits.length,i?rows.length-2:plan.bins.length)
    assert(hits.every(s=>s.includes('fill="#000000"')&&s.includes('pointer-events="visiblePainted"')&&!s.includes(' opacity=')))
  }
  function reject(f){
    const clone=structuredClone(rows)
    f(clone)
    assert.throws(()=>infer(clone,tasks[i]))
  }
  assert.throws(()=>infer(rows,'按名字猜测'))
  if(!i){
    assert.equal(plan.cells.length,100)
    assert.equal(suggest([...rows,{chapter:61,id:'extra'}])[0].method,'分段索引')
    assert.deepEqual(plan.bins.map(b=>b.length),[0,2,3,3,5,3,4,4,1,1])
    assert.deepEqual(plan.cells[60],['EV60','EV65'])
    const windows=[...svg.matchAll(/data-chapter="(\d+)">([\s\S]*?)(?=<g data-chapter=|<\/g><\/g><text x="380" y="941"|<\/g><\/g><\/g><text x="380" y="941")/g)]
    assert.equal(windows.length,100)
    windows.forEach(([,no,body],j)=>{
      assert.equal(+no,j+1)
      assert.deepEqual([...body.matchAll(/data-evidence="(EV\d+)"/g)].map(m=>m[1]),plan.cells[j])
    })
    const bars=[...svg.matchAll(/<rect x="205" y="(\d+)" width="([\d.]+)" height="22"/g)]
    assert.equal(bars.length,10)
    bars.forEach(([,y,w],j)=>{
      assert.equal(+y,224+67*j)
      assert.equal(+w,72*plan.bins[j].length)
    })
    reject(a=>a[0].id=a[1].id)
    reject(a=>a[0].chapter=61)
    reject(a=>a[0].status='已核验')
  }else{
    assert(plan.alternatives[0].common.some(c=>c.signal==='耳×4'))
    assert.deepEqual(suggest([{name:'九尾狐'}]),[])
    const matrix=[...svg.matchAll(/data-keys="([^"]*)"/g)].map(m=>m[1]?m[1].split(' '):[])
    assert.deepEqual(matrix,plan.cells.flat())
    assert.equal(matrix.flat().length,33)
    assert.equal(matrix.filter(a=>!a.length).length,42)
    assert.equal(matrix.flat().filter(k=>k===plan.tail).length,1)
    assert.deepEqual([...svg.matchAll(/data-tail="(\d+)"/g)].map(m=>+m[1]),[1,2,3,4,5,6,7,8,9])
    assert.equal(svg.split('data-trace="'+plan.tail+'"').length-1,9)
    assert(page.includes('无口'))
    reject(a=>a[0].features[1].value='8')
    reject(a=>a[0].features[1].id=a[1].features[0].id)
    reject(a=>a[0].features[0].quote='未明')
  }
  const files={'overview.svg':svg,'index.html':page,'plan.json':JSON.stringify(plan,null,2)+'\n'}
  for(const [k,content] of Object.entries(files)){
    if(!args.length){
      const saved=readFileSync(new URL('../../../'+destinations[i]+k,import.meta.url),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
      assert(saved===content,k+' 与源表或图形版本不一致')
    }
  }
  work.push(files)
  console.log('PASS',plan.kind,'evidence, geometry, linkage and invalid input')
}
if(args.length){
  const target=resolve(args[1])
  mkdirSync(target)
  work.forEach((files,i)=>{
    const dir=join(target,i?'fox':'tower')
    mkdirSync(dir)
    for(const [name,s] of Object.entries(files))writeFileSync(join(dir,name),s,{flag:'wx'})
  })
}
