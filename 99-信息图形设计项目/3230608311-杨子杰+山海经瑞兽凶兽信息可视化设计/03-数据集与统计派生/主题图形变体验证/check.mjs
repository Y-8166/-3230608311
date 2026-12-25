import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {records,traits,totals} from './source.mjs'
import {pair} from '../../../../11-信息图形自动化设计系统/05-图形创意变体/pair.mjs'
import {verifyAtlas} from '../../../../11-信息图形自动化设计系统/05-图形创意变体/verify-atlas.mjs'

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
const suites=[
  ['01-征兆羽轮','plumes',records],
  ['02-形态简册','slips',traits],
  ['03-采录竹尺','reeds',totals]
]
const args=process.argv.slice(2)
assert(!args.length||args.length===2&&args[0]==='--export'&&args[1].trim(),'check.mjs [--export 新目录]')
const output=new Map()
for(const [folder,type,getRows] of suites){
  const spec=JSON.parse(read(folder+'/spec.json')),rows=getRows()
  assert.equal(spec.type,type)
  if(type==='plumes'){
    assert.deepEqual(spec.groups,['祥瑞征兆','社会事件征兆','灾异征兆','其余记载'])
    assert.equal(rows.filter(r=>r.name==='九尾狐').length,2)
  }
  const pairFiles=pair(rows,spec)
  const svg=pairFiles['variant.svg']
  const bad=structuredClone(rows)
  let corrupted
  if(type==='plumes'){
    bad[2].id=bad[1].id
    corrupted=svg.replace('M465 276l13','M465 277l13')
  }else if(type==='slips'){
    bad[0].cells[1]=[]
    corrupted=svg.replace('>无口<','>—<')
  }else{
    bad[0].value=spec.max+1
    const near=pair([{id:'a',name:'甲',value:1001},{id:'b',name:'乙',value:2000}],{...spec,max:2000,tick:1000})
    assert.equal(near['variant.svg'].split('width="8" height="42"').length-1,1,'竹节不得越过数值端点')
    corrupted=svg.replace('width="960" height="34"','width="959" height="34"')
  }
  assert.throws(()=>pair(bad,spec))
  assert.notEqual(svg,corrupted)
  assert.throws(()=>verifyAtlas(corrupted,rows,spec,true))
  const plain=pair(rows,{...spec,motif:'none'})['variant.svg']
  assert.equal(plain.split('<g id="marks">')[1],svg.split('<g id="marks">')[1],'移除插画后标记发生变化')
  const files={...pairFiles,'data.json':JSON.stringify(rows,null,2)+'\n'}
  if(!args.length)for(const [name,s] of Object.entries(files))assert(read(folder+'/'+name)===s,'存档变化 '+folder+'/'+name)
  output.set(folder,files)
  console.log('PASS',folder,rows.length,'records / original, no motif, malformed data, altered marks')
}
if(args.length){
  const dest=resolve(args[1])
  mkdirSync(dest)
  for(const [folder,files] of output){
    mkdirSync(join(dest,folder))
    for(const [name,s] of Object.entries(files))writeFileSync(join(dest,folder,name),s,{flag:'wx'})
  }
}
