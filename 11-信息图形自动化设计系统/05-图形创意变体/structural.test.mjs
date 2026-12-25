import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {samples,folders} from './structural.samples.mjs'
import {verifyStructure} from './structural.mjs'
import {build,checkFolder} from './study.mjs'

for(const [i,rows] of samples.entries()){
  const folder=folders[i]
  const read=k=>JSON.parse(readFileSync(new URL(k+'.json',folder),'utf8').replace(/^\uFEFF/,''))
  assert.deepEqual(read('data'),rows)
  const s=read('spec')
  const files=build(rows,s)
  assert.deepEqual(Object.keys(JSON.parse(files['plan.json']).options),['A','B','C'])
  checkFolder(fileURLToPath(folder))
  function reject(change){
    const data=structuredClone(rows)
    change(data)
    assert.throws(()=>build(data,s))
  }
  function tamper(k,find,replace){
    const svg=files[k+'.svg'],changed=svg.replace(find,replace)
    assert.notEqual(changed,svg)
    assert.throws(()=>verifyStructure(changed,rows,s,k))
  }
  function fallback(change){
    const data=structuredClone(rows)
    change(data)
    const result=build(data,s)
    assert(result['A.svg']&&result['B.svg']&&!result['C.svg'])
    assert(JSON.parse(result['plan.json']).skip)
  }
  if(i===0){
    reject(a=>a[1].name=a[0].name)
    reject(a=>a[2].chapter=59)
    tamper('B','M859 340l-22','M859 340l22')
    tamper('C','>↓<','>↑<')
    fallback(a=>a.pop())
  }else if(i===1){
    reject(a=>a.splice(0,1))
    reject(a=>a[0].events=['EV2'])
    reject(a=>a[0].events=null)
    assert.deepEqual(rows.filter(r=>r.events.length===2).map(r=>r.chapter),[27,61,73,77])
    tamper('C','translate(917 539)','translate(918 539)')
    tamper('B','>EV100<','>EV10<')
  }else if(i===2){
    reject(a=>a[2].id=a[1].id)
    reject(a=>a[2].group=['归位','收编'])
    tamper('C','>修行   1<','>归位   1<')
    fallback(a=>a[8].group='归位')
  }else{
    reject(a=>a[0].peak='青丘国')
    reject(a=>a[0].range='另一山系')
    tamper('C','>英水<','>本山<')
    tamper('B','>首列山系<','>南次二经<')
    fallback(a=>a.push({...a[0],id:'S01-13',name:'测试条目'}))
  }
  console.log('PASS',s.relation,'source, three snapshots, altered data and visible marks')
}
