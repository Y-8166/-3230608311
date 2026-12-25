import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseDesign,contrast} from '../04-视觉风格系统/design.mjs'
import {render} from '../07-SVG生成系统/chart.mjs'
import {verifyStyle} from './verify-style.mjs'

const file=new URL('../04-视觉风格系统/DESIGN.md',import.meta.url)
const source=readFileSync(file,'utf8')
assert.equal(contrast('#000000','#ffffff'),21)
assert.equal(parseDesign('\uFEFF'+source.replace(/\r?\n/g,'\r\n')).id,'example-jade')
for(const bad of [
  source.replace('C1:', 'C9:'),
  source.replace('C1:', 'C2:'),
  source.replace(/^C5: .*\r?\n/m,''),
  source.replace('#145857','#f6f7ef'),
  source.replace('#993519','#145857'),
  source.replace('sans"','url(x)"'),
  source.replace('T1: "30"','T1: "99"'),
  source.replace('infographic-v1','experimental'),
  source.replace('C4:', 'max: "90"\nC4:'),
  source.replace('---','')
])assert.throws(()=>parseDesign(bad))
const data={title:'甲 & 乙',note:'示例',unit:'条',rows:[['甲',0],['乙',2],['丙',2]]}
assert.throws(()=>render({...data,theme:'paper'},file),/不可同时/)
for(const type of ['bar','matrix','line','lollipop','heatmap']){
  const input=type==='heatmap'?{...data,type,columns:['头','尾'],rows:[['甲',[null,0]],['乙',[2,1]]]}:{...data,type}
  const svg=render(input,file)
  assert(svg.includes('#145857')&&svg.includes('Noto Sans')&&svg.includes('font-size="30"'))
  assert(verifyStyle(input,file,svg))
  assert.throws(()=>verifyStyle(input,file,svg.replace('甲 &amp; 乙','另一个标题')))
  assert.throws(()=>verifyStyle(input,file,svg.replace('#145857','#000000')))
}
const bar=render(data,file)
assert.throws(()=>verifyStyle(data,file,bar.replace('x="252"','x="253"')))
assert.throws(()=>verifyStyle(data,file,bar.replace('>2</text>','>3</text>')))
console.log('OK: 5 chart types, style validation, conflicting inputs and altered SVG')

const sample=new URL('../04-视觉风格系统/sample.json',import.meta.url)
const demo=JSON.parse(readFileSync(sample,'utf8'))
assert.equal(render(demo,file),readFileSync(new URL('jade.svg',sample),'utf8').replaceAll('\r\n','\n'))
console.log('OK: preview matches template')
