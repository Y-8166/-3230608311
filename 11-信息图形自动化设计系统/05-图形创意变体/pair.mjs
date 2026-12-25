import {atlas} from './atlas.mjs'
import {verifyAtlas} from './verify-atlas.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {draw} from './variant.mjs'
import {verify} from './verify.mjs'

// Check input capacity before writing either file. These are fixed-format studies.
export function pair(rows,spec){
  assert(Array.isArray(rows))
  const unique=arr=>assert.equal(new Set(arr).size,arr.length,'标识有重复')
  const id=t=>assert(typeof t==='string'&&t.trim(),'缺少标识')
  if(spec.type==='dial'){
    rows.forEach(u=>id(u.id))
    unique(rows.map(u=>u.id))
    unique(rows.map(u=>u.name))
  }else if(spec.type==='wind'){
    for(let i=1;i<rows.length;i++){
      const step=rows[i]
      assert(Number.isInteger(step.chapter)&&step.chapter>=1&&step.chapter<=999&&step.chapter>=(rows[i-1].chapter??1))
      assert.notEqual(step.name,rows[i-1].name,'相邻持有者相同，不能计为交接')
    }
  }else if(spec.type==='pagoda'){
    rows.forEach(c=>{assert(Array.isArray(c.events));c.events.forEach(id)})
    unique(rows.flatMap(c=>c.events))
  }
  const result={}
  const portable=['plumes','slips','reeds'].includes(spec.type)
  for(const theme of [false,true]){
    const svg=(portable?atlas:draw)(rows,spec,theme)
    if(portable)verifyAtlas(svg,rows,spec,theme)
    else verify(svg,rows,spec.type,theme)
    result[theme?'variant.svg':'base.svg']=svg
  }
  return result
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [data,config,out]=process.argv.slice(2)
  assert(process.argv.length===5&&out.trim(),'用法 pair.mjs data.json spec.json 新目录')
  const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''))
  const output=pair(read(data),read(config))
  mkdirSync(out)
  for(const [file,s] of Object.entries(output))writeFileSync(join(out,file),s,{flag:'wx'})
  console.log('PASS: 图形结构核对完成。标题、来源、语义和印刷需人工核对。')
}
