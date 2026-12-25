import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {verifyStyle} from './08-自动化质量审核/verify-style.mjs'
import {review,collisions} from './08-自动化质量审核/review.mjs'
import {readDesign} from './04-视觉风格系统/design.mjs'

const url=p=>new URL(p,import.meta.url)
const read=p=>readFileSync(url(p),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
const suites=[
  '../99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/08-设计实施/主题图形变体验证/check.mjs',
  '08-自动化质量审核/test.mjs',
  '08-自动化质量审核/design.test.mjs',
  '../99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/08-设计实施/自动制图复核/check.mjs',
  '../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/形态采录复核/check.mjs'
]
for(const path of suites){
  const run=spawnSync(process.execPath,[fileURLToPath(url(path))],{stdio:'inherit'})
  if(run.error)throw run.error
  assert.equal(run.status,0,'未通过 '+path)
}
const root='04-视觉风格系统/'
const input=JSON.parse(read(root+'sample.json'))
const profiles=[[root,'jade'],['../99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/','ink'],['../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/','paper']]
for(const [folder,name] of profiles){
  const path=url(folder+'DESIGN.md')
  console.log('OK',verifyStyle(input,path,read(root+name+'.svg')))
  const warning=readDesign(path).warning
  if(warning)console.warn(name,warning)
}
const style=url(root+'DESIGN.md')
const html=review([input,{...input,title:'<示例> & 测试',type:'line'}],style)
assert(html.includes('最高值 8件 · 甲、丁'))
assert(html.includes('&lt;示例&gt; &amp; 测试'))
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
assert.equal(new Set(ids).size,ids.length)
assert(html.includes('aria-labelledby="fig1-t fig1-n"'))
assert.throws(()=>review([],style))
assert.throws(()=>review(Array(13).fill(input),style))
console.log('OK: 3 previews and HTML structure. Browser measurement and manual approval are separate.')

const rect=(x,y)=>({x,y,width:10,height:10})
const bounds={width:100,height:100}
assert.equal(collisions([rect(0,0),rect(10,0),rect(90,90)],bounds).size,0)
assert.deepEqual([...collisions([rect(1,1),rect(4,3),rect(-1,80),rect(91,90)],bounds)].sort(),[0,1,2,3])
console.log('OK: synthetic overlap, touching edges and overflow')
