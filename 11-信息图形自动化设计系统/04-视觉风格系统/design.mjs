import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Strict scalar subset only. No YAML tags, external includes or executable content.
const keys=['schema','style_id','version','C1','C2','C3','C4','C5','font','T1']
const fonts=new Map([
  ['yahei','Microsoft YaHei, sans-serif'],
  ['sans','Noto Sans CJK SC, Microsoft YaHei, sans-serif'],
  ['song','Noto Serif CJK SC, SimSun, serif']
])
function luminance(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(pair=>{
    const n=parseInt(pair,16)/255
    return n<=.04045?n/12.92:((n+.055)/1.055)**2.4
  })
  return .2126*r+.7152*g+.0722*b
}
export function contrast(a,b){
  const x=luminance(a),y=luminance(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
export function parseDesign(source){
  const lines=source.replace(/^\uFEFF/,'').replaceAll('\r\n','\n').split('\n')
  const end=lines.indexOf('---',1)
  assert(lines[0]==='---'&&end>1,'DESIGN.md 缺少完整文件头')
  const v=Object.create(null)
  for(const line of lines.slice(1,end)){
    const match=/^([A-Za-z0-9_]+): "([^"\\]+)"$/.exec(line)
    assert(match&&keys.includes(match[1]),'未知字段或格式错误 '+line)
    assert(!Object.hasOwn(v,match[1]),'重复字段 '+match[1])
    v[match[1]]=match[2]
  }
  for(const k of keys)assert(Object.hasOwn(v,k),'缺少 '+k)
  assert(v.schema==='infographic-v1','不支持的 schema')
  assert(/^[a-z][a-z0-9-]{1,63}$/.test(v.style_id),'style_id 无效')
  assert(/^\d+\.\d+\.\d+$/.test(v.version),'version 需为三段数字')
  assert(fonts.has(v.font),'未知字体预设')
  assert(/^(28|30|32|34)$/.test(v.T1),'标题字号越界')
  for(const k of ['C1','C2','C3','C4','C5'])assert(/^#[a-fA-F0-9]{6}$/.test(v[k]),'颜色格式错误 '+k)
  assert(v.C3.toLowerCase()!==v.C4.toLowerCase(),'强调色与数据色重复')
  const checks=[['C2','C1',4.5],['C3','C1',4.5],['C4','C1',4.5],
    ['C2','C5',4.5],['C3','C5',3],['C4','C5',3]]
  const ratios=checks.map(([a,b,min])=>{
    const n=contrast(v[a],v[b])
    assert(n>=min,a+'/'+b+' 对比不足 '+n.toFixed(2)+' < '+min)
    return a+'/'+b+'='+n.toFixed(2)
  })
  const warning=contrast(v.C3,v.C4)<1.5?'C3/C4 灰度接近，强调时请附文字或符号':''
  return Object.freeze({warning,id:v.style_id,version:v.version,ratios:Object.freeze(ratios),
    palette:Object.freeze([v.C1,v.C2,v.C4,v.C5,v.C3]),font:fonts.get(v.font),titleSize:Number(v.T1)})
}
export function readDesign(path){
  return parseDesign(readFileSync(path,'utf8'))
}
