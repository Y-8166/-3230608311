import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {stars,fan,tower} from './source.mjs'
import {pair} from '../../../../11-信息图形自动化设计系统/05-图形创意变体/pair.mjs'
import {verify} from '../../../../11-信息图形自动化设计系统/05-图形创意变体/verify.mjs'

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replaceAll('\r\n','\n')
const cases=[
  ['01-妖魔星盘','dial',stars,1060],
  ['02-真扇风带','wind',fan,920],
  ['03-百回塔灯','pagoda',tower,1220]
]
const args=process.argv.slice(2)
assert(!args.length||(args.length===2&&args[0]==='--export'&&args[1].trim()),'用法 check.mjs [--export 新目录]')
const outputs=new Map()
for(const [folder,type,source,height] of cases){
  const spec=JSON.parse(read(folder+'/spec.json'))
  assert.equal(spec.type,type)
  assert.equal(spec.folder,folder)
  assert.equal(spec.height,height)
  const rows=source()
  if(type==='dial')assert.deepEqual(Object.entries(Object.groupBy(rows,d=>d.group)).map(([k,a])=>[k,a.length]),
    [['归位',8],['收编',4],['死亡',4],['收伏',2],['修行',1],['逃逸',1]])
  const files={'data.json':JSON.stringify(rows,null,2)+'\n'}
  Object.assign(files,pair(rows,spec))
  const invalid=structuredClone(rows)
  if(type==='dial')invalid[1].id=invalid[0].id
  if(type==='wind')invalid[1].name=invalid[0].name
  if(type==='pagoda')invalid[0].events=['A','B','C']
  assert.throws(()=>pair(invalid,spec))
  // Corrupt one visible mark per variant. Failure must be detected independently of snapshot comparison.
  const svg=files['variant.svg']
  const changed=type==='dial'?svg.replace('>独角兕大王<','>金角大王<'):
    type==='wind'?svg.replace('rotate(180)" d="M-4','rotate(0)" d="M-4'):
    svg.replace('width="46" height="46"','width="40" height="46"')
  assert.notEqual(changed,svg)
  assert.throws(()=>verify(changed,rows,type,true))
  if(!args.length)for(const [name,s] of Object.entries(files)){
    const saved=read(folder+'/'+name)
    assert(saved===s,folder+'/'+name+' 与源表或生成规则不符，请检查版本，不要直接覆盖')
  }
  outputs.set(folder,files)
  console.log('PASS',folder,rows.length,'input records / L0 and variant / mutation rejected')
}
if(args.length){
  const root=resolve(args[1])
  mkdirSync(root)
  for(const [folder,files] of outputs){
    mkdirSync(join(root,folder))
    for(const [file,s] of Object.entries(files))writeFileSync(join(root,folder,file),s,{flag:'wx'})
  }
}
console.log('MANUAL: 原文、误读、装配、印刷与人工轮盘仍需单独核对')
